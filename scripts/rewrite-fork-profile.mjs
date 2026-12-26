// Measure ordinary native frame delivery and GPU submission through the fork.
// Fixed 40 ms physics frames reproduce the same poses on both renderers.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import binary from '@sparticuz/chromium'
const server=await createServer({server:{port:5364,strictPort:true,host:'127.0.0.1',hmr:false}})
await server.listen()
const regional=process.argv[2]==='regional'
const output=regional?'artifacts/terrain/step3-profile':'artifacts/terrain/step2-profile'
let browser
try{
  const tape=JSON.parse(await readFile(regional?'artifacts/terrain/step3-tapes/upper-forward.json':'artifacts/terrain/step2-tapes/shells-brake-forward.json','utf8')).tape
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({executablePath:await binary.executablePath(),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  for(const representation of (regional?['regional']:['blocks','shells'])){
    const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
    const errors=[]
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(tape=>{
      let pending=[],now=0,paint=true,held=new Set()
      const clock=performance.now.bind(performance),raf=requestAnimationFrame.bind(window)
      window.requestAnimationFrame=f=>pending.push(f)
      Object.defineProperty(performance,'now',{value:()=>now})
      for(const method of ['drawElements','drawArrays']){
        const gl=WebGL2RenderingContext.prototype,draw=gl[method]
        gl[method]=function(...args){if(paint)return draw.apply(this,args)}
      }
      const keys=new Map(tape)
      window.tick=(ms,visible)=>{
        paint=visible;now+=ms
        const batch=pending;pending=[]
        for(const f of batch)f(now)
      }
      function advance(frame,visible){
        if(keys.has(frame)){
          const next=new Set(keys.get(frame).split(' ').filter(Boolean))
          for(const code of held)if(!next.has(code))document.activeElement.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}))
          for(const code of next)if(!held.has(code))document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}))
          held=next
        }
        window.tick(40,visible)
      }
      window.profile=async()=>{
        for(let i=0;i<370;i++)advance(i,false)
        const rows=[]
        for(let i=370;i<430;i++){
          await new Promise(resolve=>raf(resolve))
          const begin=clock();advance(i,true)
          rows.push({frame:i,begin,callback:clock()-begin})
        }
        const gl=document.querySelector('canvas').getContext('webgl2'),info=gl.getExtension('WEBGL_debug_renderer_info')
        return {rows,renderer:gl.getParameter(info.UNMASKED_RENDERER_WEBGL),buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],state:window.blackoutTubePreview.snapshot()}
      }
    },tape)
    await page.goto(server.resolvedUrls.local[0]+'?terrain=rewrite&previewStats=1&seed=219&'+(regional?'network=regional':'forkMesh='+representation),{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>{window.tick(16,false);return document.querySelector('#loading').hidden},null,{polling:25,timeout:90000})
    await page.locator('#play').click({force:true})
    const report=await page.evaluate(()=>window.profile())
    assert.deepEqual(errors,[])
    assert.equal(report.state.phase,'flying')
    assert.deepEqual(report.buffer,[1920,1080])
    const intervals=report.rows.slice(1).map((r,i)=>r.begin-report.rows[i].begin)
    const sorted=[...intervals].sort((a,b)=>a-b)
    report.intervalMs=[.5,.95,1].map(q=>sorted[Math.ceil(q*sorted.length)-1])
    console.log(representation,report.intervalMs,report.state.worldPosition)
    await writeFile(output+'/'+representation+'.json',JSON.stringify(report,null,2))
    await page.close()
  }
}finally{await browser?.close();await server.close()}
