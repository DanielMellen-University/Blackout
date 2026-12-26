import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import binary from '@sparticuz/chromium'
import {createServer} from 'vite'
const server=await createServer({server:{port:5363,strictPort:true,host:'127.0.0.1',hmr:false}})
await server.listen()
const output='artifacts/terrain/step3-browser'
let browser
try{
  browser=await chromium.launch({executablePath:await binary.executablePath(),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  await mkdir(output,{recursive:true})
  for(const route of (process.argv.length>2?process.argv.slice(2):['upper-forward','lower-forward','upper-reverse','lower-reverse','loop','impact','wing','tail'])){
    const tape=JSON.parse(await readFile('artifacts/terrain/step3-tapes/'+route+'.json','utf8'))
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
        const wait=args[0]?.id===0?180:args[0]?.id===-1?360:20
        setTimeout(()=>send.apply(this,args),wait)
      }
      window.tick=(dt,visible)=>{
        clock+=dt;paint=visible
        const batch=pending;pending=[]
        for(const f of batch)f(clock)
      }
    })
    const reverse=route.endsWith('reverse')
    await page.goto(server.resolvedUrls.local[0]+'?terrain=rewrite&network=regional&previewStats=1&seed=219'+(reverse?'&regionalStart=reverse':''),{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>{window.tick(16,false);return document.querySelector('#loading').hidden},null,{polling:25,timeout:90000})
    await page.getByRole('button',{name:/^Launch flight/}).click({force:true})
    await page.evaluate(()=>{window.inFlight=true})
    const end=tape.frame
    const firstJunction=reverse?9000:-3000, direction=reverse?-1:1
    const nearest=z=>tape.samples.reduce((a,b)=>Math.abs(a.position[2]-z)<=Math.abs(b.position[2]-z)?a:b)
    const approach=nearest(firstJunction-600*direction), mouth=nearest(firstJunction+1950*direction)
    const frames=[...new Set([0,...[.18,.33,.50,.66,.83].map(f=>Math.round(f*end)),end,
      ...(tape.contact?[end-1]:[approach.frame,nearest(firstJunction).frame,mouth.frame])])].sort((a,b)=>a-b)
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
      const impact=tape.contact&&frame===end
      assert.equal(state.phase,impact?'burst':'flying',route+' frame '+frame+' '+JSON.stringify(state))
      if(impact){
        assert.equal(state.impact.sample,tape.contact.sample)
        assert.equal(state.impact.face,tape.contact.face)
      }
      const reference=tape.samples.find(sample=>sample.frame===frame)
      if(reference && !tape.contact){
        const metresPerUnit=(282.167694/129.408550)*16/240000
        assert(Math.abs(state.clearance*metresPerUnit-reference.agl)<.02)
      }
      samples.push({frame,...state})
      await page.screenshot({path:output+'/'+route+'-'+frame+'.jpg',quality:86})
    }
    const final=samples.at(-1)
    if(!tape.contact){
      const endError=Math.hypot(...final.worldPosition.map((v,i)=>v-tape.end[i]))
      assert(endError<.01,route+' diverged from the keyboard tape by '+endError+' m')
      assert.equal(final.passage,route==='loop'?'1/back/lower':reverse?'-1/back/lower':'1/front/lower')
      const lane=route==='loop'?'lower':route.split('-')[0]
      const crossings=['-1/back/lower/mouth','-1/front/'+lane+'/mouth',
        'regional-v1/219/-1/0/'+lane,'0/back/'+lane+'/mouth','0/front/'+lane+'/mouth',
        'regional-v1/219/0/1/'+lane,'1/back/'+lane+'/mouth','1/front/lower/mouth']
      if(route==='loop')crossings.push('regional-v1/219/1/2/lower','regional-v1/219/1/2/upper','1/front/upper/mouth','1/back/lower/mouth')
      assert.deepEqual(final.crossed,reverse?crossings.reverse():crossings)
    }
    const workers=await page.evaluate(()=>window.workerMessages)
    assert.deepEqual(workers,{beforeLaunch:4,whileFlying:0})
    final.workerMessages=workers
    if(!tape.contact)final.approach={fromFrame:approach.frame,toFrame:mouth.frame,
      distance:mouth.distance-approach.distance,seconds:(mouth.frame-approach.frame)*tape.dt}
    assert.deepEqual(errors,[])
    await writeFile(output+'/'+route+'.json',JSON.stringify(samples,null,2))
    console.log(route,final.phase,final.passage,final.worldPosition)
    await page.close()
  }
}finally{await browser?.close();await server.close()}
