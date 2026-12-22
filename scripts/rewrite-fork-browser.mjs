import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import binary from '@sparticuz/chromium'
import {createServer} from 'vite'
const representation=process.env.FORK_MESH??'shells'
const output='artifacts/terrain/step2-browser'+(representation==='blocks'?'-blocks':'')
const server=await createServer({server:{port:5362,strictPort:true,host:'127.0.0.1',hmr:false}})
await server.listen()
let browser
try{
  browser=await chromium.launch({executablePath:await binary.executablePath(),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  await mkdir(output,{recursive:true})
  for(const route of (process.argv.length>2?process.argv.slice(2):['brake-forward','boost-forward','brake-reverse','boost-reverse','over','wing','tail','water','cruise','return','no-brake','late-boost','late-brake'])){
    const tape=JSON.parse(await readFile('artifacts/terrain/step2-tapes/shells-'+route+'.json','utf8'))
    const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1})
    const errors=[]
    await page.addInitScript(()=>localStorage.setItem('blackout.paint.v1',JSON.stringify({pattern:'Original',scheme:'Ignition'})))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(()=>{
      let clock=0,pending=[],paint=true
      window.requestAnimationFrame=f=>pending.push(f)
      Object.defineProperty(performance,'now',{value:()=>clock})
      for(const name of ['drawElements','drawArrays']){
        const gl=WebGL2RenderingContext.prototype,draw=gl[name]
        gl[name]=function(...args){if(paint)return draw.apply(this,args)}
      }
      const send=Worker.prototype.postMessage
      window.workerMessages={beforeLaunch:0,whileFlying:0}
      Worker.prototype.postMessage=function(...args){
        if(window.inFlight){window.workerMessages.whileFlying++;return}
        window.workerMessages.beforeLaunch++
        setTimeout(()=>send.apply(this,args),750)
      }
      window.tick=(dt,visible)=>{
        clock+=dt;paint=visible
        const batch=pending;pending=[]
        for(const f of batch)f(clock)
      }
    })
    const reverse=route.endsWith('reverse')
    await page.goto(server.resolvedUrls.local[0]+'?terrain=rewrite&previewStats=1&seed=219&forkMesh='+representation+(reverse?'&forkStart=recovery':''),{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>{window.tick(16,false);return document.querySelector('#loading').hidden},null,{polling:25,timeout:90000})
    await page.getByRole('button',{name:/^Launch flight/}).click({force:true})
    await page.evaluate(()=>{window.inFlight=true})
    const end=tape.latest[0]+1
    const frames=route==='brake-forward'?[0,315,326,350,361,421,570,610,1000,1300,1358,1400,end]:
      route==='brake-reverse'?[0,325,350,354,496,920,end]:
      route==='over'?[0,328,336,338,340,350,end]:
      route==='wing'||route==='tail'?[0,327,end-1,end]:
      route==='return'?[0,Math.round(end*.4),Math.round(end*.58),end]:
      [0,Math.round(end*.35),Math.round(end*.65),end]
    let cursor=0
    const samples=[]
    for(const frame of frames){
      const state=await page.evaluate(({frame,cursor,tape})=>{
        const changed=new Map(tape)
        let held=new Set(window.held??[])
        for(let i=cursor;i<frame;i++){
          if(changed.has(i)){
            const next=new Set(changed.get(i).split(' ').filter(Boolean))
            for(const key of held)if(!next.has(key))document.activeElement.dispatchEvent(new KeyboardEvent('keyup',{code:key,bubbles:true}))
            for(const key of next)if(!held.has(key))document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{code:key,bubbles:true}))
            held=next
          }
          window.tick(40,false)
        }
        window.held=[...held];window.tick(0,true)
        return window.blackoutTubePreview.snapshot()
      },{frame,cursor,tape:tape.tape})
      cursor=frame
      const impact=tape.firstHit&&frame===end
      assert.equal(state.phase,impact?'burst':'flying',route+' frame '+frame+' '+JSON.stringify(state))
      if(impact){
        assert.equal(state.impact.sample,tape.firstHit.sample)
        assert.equal(state.impact.water,tape.firstHit.water)
      }
      samples.push({frame,...state})
      if(route==='brake-forward'||route==='over'||route==='wing'||route==='tail'||frame===frames.at(-1))
        await page.screenshot({path:output+'/'+route+'-'+frame+'.jpg',quality:86})
      if((route==='brake-forward'&&[315,350,570].includes(frame))||(route==='brake-reverse'&&frame===350)){
        for(let i=0;i<3;i++){
          await page.keyboard.press('c')
          const view=await page.evaluate(()=>{window.tick(0,true);return window.blackoutTubePreview.snapshot().camera})
          await page.screenshot({path:output+'/'+route+'-'+frame+'-'+view+'.jpg',quality:86})
        }
      }
    }
    const final=samples.at(-1)
    if(!tape.firstHit)assert.equal(final.passage,reverse||route==='return'?'entry':'exit')
    const workers=await page.evaluate(()=>window.workerMessages)
    assert.deepEqual(workers,{beforeLaunch:1,whileFlying:0})
    final.workerMessages=workers
    assert.deepEqual(errors,[])
    await writeFile(output+'/'+route+'.json',JSON.stringify(samples,null,2))
    console.log(route,final.phase,final.passage,final.worldPosition)
    await page.close()
  }
}finally{await browser?.close();await server.close()}
