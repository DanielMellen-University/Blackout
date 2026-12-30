import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import binary from '@sparticuz/chromium'
import {createServer,preview} from 'vite'

const mode=process.argv[2]??'normal'
assert(['normal','reference','step4','normal-dev','reference-dev'].includes(mode))
const dev=mode==='step4'||mode.endsWith('-dev')
const options={port:5398,strictPort:true,host:'127.0.0.1'}
const server=dev?await createServer({server:{...options,hmr:false}}):
  await preview({build:{outDir:mode==='reference'?'artifacts/terrain/biome-reference':'dist-biome-playtest'},preview:options})
if(dev)await server.listen()
let browser
try {
  browser=await chromium.launch({executablePath:await binary.executablePath(),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
  await page.addInitScript(()=>{
    window.blackoutObserveBiomes=true
    const transfers=[],gl=WebGL2RenderingContext.prototype
    let draws=0
    for(const method of ['drawArrays','drawElements']){
      const fn=gl[method]
      gl[method]=function(...args){draws++;return fn.apply(this,args)}
    }
    for(const method of ['bufferData','bufferSubData']){
      const fn=gl[method]
      gl[method]=function(...args){
        const begin=performance.now(),result=fn.apply(this,args),data=args[method==='bufferData'?1:2]
        transfers.push({ms:performance.now()-begin,bytes:typeof data==='number'?data:data?.byteLength??0})
        return result
      }
    }
    window.profile=()=>new Promise(resolve=>{
      const rows=[];transfers.length=0
      let previous=draws
      function sample(time){
        const s=window.blackoutTubePreview.snapshot()
        rows.push({time,draws:draws-previous,phase:s.phase,position:s.worldPosition,stream:s.stream,heap:performance.memory?.usedJSHeapSize})
        previous=draws
        if(rows.length<61){requestAnimationFrame(sample);return}
        const ctx=document.querySelector('canvas').getContext('webgl2'),info=ctx.getExtension('WEBGL_debug_renderer_info')
        resolve({rows,transfers,browser:navigator.userAgent,renderer:ctx.getParameter(info.UNMASKED_RENDERER_WEBGL),buffer:[ctx.drawingBufferWidth,ctx.drawingBufferHeight]})
      }
      requestAnimationFrame(sample)
    })
  })
  const query=dev?'?terrain=rewrite&network='+(mode==='step4'?'regional':'biomes')+'&seed=219&previewStats=1'+(mode==='reference-dev'?'&streamReference=1':''):''
  await page.goto(server.resolvedUrls.local[0]+query)
  await page.waitForFunction(()=>!!window.blackoutTubePreview && document.querySelector('#loading').hidden,null,{timeout:180000})
  await page.locator('#play').click({force:true})
  await page.waitForFunction(()=>document.querySelector('#loading').hidden && document.querySelector('#panel').hidden && window.blackoutTubePreview.snapshot().phase==='flying',null,{timeout:180000})
  await page.keyboard.down('Shift')
  const report=await page.evaluate(()=>window.profile())
  await page.keyboard.up('Shift')
  assert.deepEqual(report.buffer,[1920,1080]);assert(report.rows.every(r=>r.phase==='flying'))
  assert(report.rows.slice(1).every(r=>r.draws>0))
  const intervals=report.rows.slice(1).map((r,i)=>r.time-report.rows[i].time).sort((a,b)=>a-b)
  report.intervalMs=[.5,.95,.99,1].map(q=>intervals[Math.ceil(q*intervals.length)-1])
  report.overBudget=intervals.filter(v=>v>1000/60).length
  const out='artifacts/terrain/step5-performance'
  await mkdir(out,{recursive:true});await writeFile(out+'/'+mode+'.json',JSON.stringify(report))
  console.log(report.renderer,report.intervalMs,report.overBudget)
}finally{await browser?.close();await server.close()}
