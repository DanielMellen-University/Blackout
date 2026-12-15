import { build,preview } from 'vite'
import { chromium } from 'playwright-core'
import binary from '@sparticuz/chromium'
import { mkdir,writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const dir=resolve(process.env.TUBE_WARMUP_OUT??'artifacts/variable-tube-warmup')
const out=resolve(process.env.TUBE_WARMUP_DIST??resolve(dir,'dist'))
const label=process.env.TUBE_WARMUP_LABEL??'candidate'
await mkdir(dir,{recursive:true})
if(!process.env.TUBE_WARMUP_DIST)await build({logLevel:'error',mode:'tube-preview',build:{outDir:out}})
const server=await preview({logLevel:'error',build:{outDir:out},preview:{host:'127.0.0.1',port:5900,strictPort:true}})
let browser
try{
  browser=await chromium.launch({executablePath:await binary.executablePath(),
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const results=[]
  for(const [seed,next]of [[616,43819],[43819,616]]){
    const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1,reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    await page.addInitScript(({next,stall})=>{
      const trace=window.tubeWarmupTrace={long:[],beats:[],stages:[],restartAt:null,available:true}
      let last=performance.now(),used=false,oldStage='',oldHidden
      const read=list=>list.forEach(e=>trace.long.push({start:e.startTime,ms:e.duration}))
      try{
        const observer=new PerformanceObserver(batch=>read(batch.getEntries()))
        observer.observe({type:'longtask',buffered:true})
        trace.flush=()=>read(observer.takeRecords())
      }catch{trace.available=false}
      setInterval(()=>{
        const now=performance.now()
        trace.beats.push({start:last,ms:now-last})
        last=now
      },16)
      new MutationObserver(()=>{
        const stage=document.getElementById('stage'),loader=document.getElementById('loading')
        if(!stage||!loader)return
        if(stage.textContent!==oldStage||loader.hidden!==oldHidden){
          oldStage=stage.textContent;oldHidden=loader.hidden
          trace.stages.push({time:performance.now(),text:oldStage,hidden:oldHidden})
        }
      }).observe(document,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden']})
      window.addEventListener('keydown',e=>{if(e.code==='KeyR'&&trace.restartAt===null)trace.restartAt=performance.now()},true)
      const raw=Crypto.prototype.getRandomValues
      Crypto.prototype.getRandomValues=function(a){
        if(!used&&a instanceof Uint32Array&&a.length===1){a[0]=next;used=true;return a}
        return raw.call(this,a)
      }
      if(stall){
        const send=Worker.prototype.postMessage
        Worker.prototype.postMessage=function(message,...rest){
          if(message?.type==='build')return
          return send.call(this,message,...rest)
        }
      }
    },{next,stall:!!process.env.TUBE_WARMUP_STALL})
    const q='?preview=variable-cylinder&seed='+seed+'&previewStats=1'+(process.env.TUBE_WARMUP_SYNC?'&tileBuild=sync':'')
    await page.goto(new URL('/'+q,server.resolvedUrls.local[0]).href,{waitUntil:'domcontentloaded'})
    await page.locator('#loading').waitFor({state:'hidden',timeout:50000})
    const cold=await page.evaluate(()=>{
      const trace=window.tubeWarmupTrace
      trace.flush?.()
      return {time:performance.now(),s:window.blackoutTubePreview.snapshot(),available:trace.available}
    })
    assert(cold.s.phase==='ready'&&cold.s.seed===seed&&cold.s.sceneTriangles>0)
    await page.locator('#play').focus()
    await page.keyboard.press('Enter')
    await page.waitForFunction(()=>window.blackoutTubePreview.snapshot().time>.25,null,{polling:20,timeout:12000})
    const flying=await page.evaluate(()=>window.blackoutTubePreview.snapshot())
    assert.equal(flying.seed,seed)
    await page.keyboard.press('r')
    await page.waitForFunction(next=>document.getElementById('loading').hidden
      &&window.blackoutTubePreview.snapshot().seed===next
      &&window.blackoutTubePreview.snapshot().phase==='flying',next,{polling:20,timeout:45000})
    const res=await page.evaluate(()=>{
      const trace=window.tubeWarmupTrace
      trace.flush?.()
      return {time:performance.now(),s:window.blackoutTubePreview.snapshot(),trace:{...trace,flush:undefined}}
    })
    assert.equal(res.s.seed,next);assert(res.s.clearance>0&&res.s.speed===3000)
    assert.deepEqual(errors,[])
    function phase(from,to){
      const overlapping=entries=>entries.filter(e=>e.start<to&&e.start+e.ms>=from)
        .map(e=>({start:Math.max(from,e.start),ms:Math.min(to,e.start+e.ms)-Math.max(from,e.start)}))
      const tasks=overlapping(res.trace.long),beats=overlapping(res.trace.beats)
      return {begin:from,end:to,elapsed:to-from,longest:Math.max(0,...tasks.map(e=>e.ms)),
        over50:tasks.length,beatGap:Math.max(0,...beats.map(e=>e.ms)),tasks,
        stages:res.trace.stages.filter(e=>e.time>=from-3&&e.time<=to)}
    }
    const result={seed,next,cold:phase(0,cold.time),restart:phase(res.trace.restartAt,res.time),
      first:cold.s,reseed:res.s,all:res.trace}
    if(process.env.TUBE_WARMUP_STALL){
      assert.deepEqual(cold.s.warmup,{worker:0,sync:33,total:33})
      assert.deepEqual(res.s.warmup,{worker:0,sync:33,total:33})
      assert.equal(res.s.worker.enabled,false)
      assert(result.restart.stages.some(v=>v.text.includes('33/33')))
    }
    results.push(result)
    console.log(label,JSON.stringify({seed,next,cold:{ms:result.cold.elapsed,longest:result.cold.longest,gap:result.cold.beatGap},
      restart:{ms:result.restart.elapsed,longest:result.restart.longest,gap:result.restart.beatGap},
      stages:result.restart.stages,possible:res.trace.available}))
    await page.close()
  }
  await writeFile(resolve(dir,label+'-warmup-profile.json'),JSON.stringify({label,results},null,2)+'\n')
}finally{await browser?.close();await server.close()}
