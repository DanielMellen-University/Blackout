import { build,preview } from 'vite'
import { chromium } from 'playwright-core'
import binary from '@sparticuz/chromium'
import { mkdir,writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { compareTubePictures } from './cylinder-tube-pixels.mjs'

const dir=resolve(process.env.TUBE_WORKER_OUT??'artifacts/variable-tube-worker'),out=resolve(dir,'dist')
await mkdir(dir,{recursive:true})
await build({logLevel:'error',build:{outDir:out,emptyOutDir:true,rolldownOptions:{input:resolve('radius-detail.html')}}})
const server=await preview({logLevel:'error',build:{outDir:out},preview:{host:'127.0.0.1',port:5896,strictPort:true}})
let browser
try{
  browser=await chromium.launch({executablePath:await binary.executablePath(),
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const shots=new Map(),runs=[]
  for(const mode of ['sync','worker','late','unavailable']){
    const late=mode==='late',blocked=mode==='unavailable',opt=mode!=='sync'
    const page=await browser.newPage({viewport:{width:1152,height:648},deviceScaleFactor:1})
    let workers=0
    const errors=[],pictures=[]
    page.on('worker',()=>workers++)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    await page.addInitScript(({late,blocked})=>{
      let pending=[],time=1000
      const frame=window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame=f=>(pending.push(f),pending.length)
      window.workerSurveyTick=ms=>{
        const batch=pending;pending=[];time+=ms
        for(const f of batch)f(time)
        return window.tubeSurveyFlight.snapshot()
      }
      window.workerSurveyPresent=()=>new Promise(resolve=>{
        document.getElementById('sky')?.getContext('webgl2')?.finish()
        frame(()=>frame(resolve))
      })
      if(blocked){
        window.Worker=class {constructor(){throw new Error('Test-only unavailability')}}
      }else if(late){
        const Native=window.Worker
        window.Worker=class extends Native{
          #forward=null
          constructor(...args){
            super(...args)
            let first=true
            super.onmessage=event=>{
              if(first&&event.data.type==='tile'){
                first=false
                window.releaseSurveyTile=()=>{
                  const call=this.#forward
                  if(call)call(event)
                  delete window.releaseSurveyTile
                }
                return
              }
              this.#forward?.(event)
            }
          }
          set onmessage(value){this.#forward=value}
          get onmessage(){return this.#forward}
        }
      }
    },{late,blocked})
    await page.goto(new URL('radius-detail.html?seed=616&submit=sectors&tileStats=1'+(opt?'&tileBuild=worker':''),
      server.resolvedUrls.local[0]).href,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>!!window.tubeSurveyFlight,null,{polling:30,timeout:50000})
    if(mode==='worker')await page.waitForFunction(()=>window.tubeSurveyFlight.snapshot().tileWorker?.ready!=null,null,{polling:30,timeout:20000})
    if(late)await page.waitForFunction(()=>typeof window.releaseSurveyTile==='function',null,{polling:30,timeout:20000})
    const tick=(ms=80)=>page.evaluate(ms=>window.workerSurveyTick(ms),ms)
    const before=await tick(0)
    assert.equal(before.state,'ready')
    assert.equal(before.tileWorker?.enabled,mode==='sync'?undefined:!blocked)
    if(blocked)assert.equal(before.tileWorker.cause,'unavailable')
    if(mode==='worker')assert(before.tileWorker.adopted||before.tileWorker.received>0)
    await page.getByRole('button',{name:'Launch',exact:true}).click()
    await tick(0)
    await page.keyboard.down('Shift')
    const flight=[]
    let first,widened
    async function grab(tag){
      await page.evaluate(()=>window.workerSurveyPresent())
      const image=await page.screenshot({path:resolve(dir,mode+'-'+tag+'.png'),timeout:45000})
      if(!opt)shots.set(tag,image)
      else pictures.push({tag,...await compareTubePictures(page,shots.get(tag),image,mode+' '+tag)})
    }
    const check=row=>{
      assert.equal(row.state,'flying',JSON.stringify(row))
      assert(row.clearance>0)
      assert(row.window.peak<=35&&row.window.resident<=35)
      assert(row.window.first<=row.window.owner-16&&row.window.last>=row.window.owner+16)
      if(row.tileWorker)assert(row.tileWorker.peakJobs<=2)
      flight.push(row)
    }
    for(let i=0;i<110;i++){
      const row=await tick();check(row)
      if(!first&&row.window.shifts===1){
        first=row
        await grab('first-crossing')
        if(late){
          assert.equal(row.tileWorker.late,1)
          assert.equal(row.tileWorker.adopted,0)
          assert(row.window.builds.some(a=>a.id===row.window.owner+16&&a.source==='sync'&&a.needed))
          await page.evaluate(()=>window.releaseSurveyTile())
          assert.equal((await tick(0)).tileWorker.dropped,1)
        }
        if(blocked||late)break
      }
      if(row.window.shifts>=2&&row.station-row.window.owner*72000*Math.PI>12000){widened=row;break}
    }
    assert(first&&first.station-before.station>28000)
    let returned
    if(!late&&!blocked){
      assert(widened&&widened.window.shifts===2)
      await grab('second-crossing')
      await page.keyboard.down('a')
      for(let i=0;i<36;i++)check(await tick())
      await page.keyboard.up('a')
      for(let i=0;i<40;i++){
        const row=await tick();check(row)
        if(row.window.shifts>=3){returned=row;break}
      }
      assert(returned&&returned.direction[2]<-.75)
      await grab('returned')
    }
    await page.keyboard.up('Shift')
    const end=await tick(0)
    assert.deepEqual(errors,[])
    assert.equal(workers,(opt&&!blocked)?1:0)
    if(mode==='worker'){
      assert(first.tileWorker.adopted>=1,'real worker did not supply the first live window')
      assert(end.tileWorker.adopted>=2,'only the launch lookahead was prepared by the worker')
      assert.equal(end.tileWorker.late,0,'ordinary flight missed a worker deadline')
      assert(end.window.builds.some(a=>a.source==='worker'&&!a.needed))
    }
    const state=row=>[row.station,row.arc,row.elevation,row.speed,row.worldSpeed,row.direction,row.time,row.height,
      row.clearance,row.window.owner,row.window.shifts,row.state,row.sceneryTriangles,row.sceneryDraws]
    if(opt)assert.deepEqual(flight.map(state),runs[0].flight.slice(0,flight.length).map(state))
    console.log(mode,JSON.stringify({workers,firstKm:(first.station-before.station)/1000,
      shifts:end.window.shifts,worker:end.tileWorker,builds:end.window.builds,pictures}))
    runs.push({mode,workers,first,widened,returned,end,pictures,errors,flight})
    await page.close()
  }
  await writeFile(resolve(dir,'native-worker-proof.json'),JSON.stringify({runs},null,2)+'\n')
}finally{
  await browser?.close();await server.close()
}
