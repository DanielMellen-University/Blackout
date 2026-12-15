import { build,preview } from 'vite'
import { chromium } from 'playwright-core'
import binary from '@sparticuz/chromium'
import { mkdir,writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const dir=resolve(process.env.SURVEY_OUT??'artifacts/variable-tube-flight'),out=resolve(dir,'dist')
await mkdir(dir,{recursive:true})
await build({logLevel:'error',build:{outDir:out,emptyOutDir:true,rolldownOptions:{input:resolve('radius-flight.html')}}})
const server=await preview({logLevel:'error',build:{outDir:out},preview:{host:'127.0.0.1',port:5893,strictPort:true}})
let browser
try{
  browser=await chromium.launch({executablePath:await binary.executablePath(),
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1152,height:648},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',o=>{if(o.type()==='error')errors.push(o.text())})
  // Only frame delivery is controlled. Buttons, key bindings, physics,
  // contact and rendering all run through the production entry.
  await page.addInitScript(()=>{
    let next=[],time=1000
    window.requestAnimationFrame=f=>(next.push(f),next.length)
    window.surveyTick=(ms)=>{
      const batch=next;next=[];time+=ms
      for(const f of batch)f(time)
      return window.tubeSurveyFlight.snapshot()
    }
  })
  await page.goto(new URL('radius-flight.html?shape=twist&seed=616',server.resolvedUrls.local[0]).href,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.tubeSurveyFlight,null,{timeout:25000})
  const tick=(ms=80)=>page.evaluate(ms=>window.surveyTick(ms),ms)
  const nudge=async n=>{
    const frames=[]
    for(let i=0;i<n;i++)frames.push(await tick())
    return frames
  }
  const before=await tick(0)
  assert.equal(before.state,'ready')
  assert(before.sceneryTriangles>25000)
  assert(before.clearance>3500)
  assert.equal(before.worldSpeed,24000)
  await page.getByRole('button',{name:'Launch',exact:true}).click()
  const travel=await nudge(26),cruise=travel.at(-1)
  assert(travel.every(row=>row.state==='flying'&&row.clearance>0))
  assert(cruise.station-before.station>42000)
  assert(cruise.diameter>before.diameter+6000)
  assert(travel.some(i=>i.arc<2000),'did not cross the angular wrap')
  await page.keyboard.down('Shift')
  const boost=await nudge(16)
  await page.keyboard.up('Shift')
  const boosted=boost.at(-1)
  assert(boost.every(row=>row.state==='flying'&&row.clearance>0))
  assert(boosted.speed>4900)
  assert(boosted.worldSpeed>39000)
  await page.keyboard.down('w')
  const nose=await nudge(3)
  await page.keyboard.up('w')
  assert(nose.at(-1).direction[1]>boosted.direction[1]+.01)
  await nudge(6)
  const shown=await tick(0)
  await page.screenshot({path:resolve(dir,'Blackout-Variable-Tube-Flight.png'),timeout:15000})
  await page.keyboard.press('Escape')
  const paused=await tick(80),still=await tick(1000)
  assert.equal(paused.state,'paused')
  assert(paused.time===still.time&&paused.station===still.station)
  await page.getByRole('button',{name:'Resume',exact:true}).click()
  assert.equal((await tick(0)).state,'flying')
  await page.keyboard.press('r')
  const reset=await tick(0)
  assert(reset.state==='ready'&&reset.station===before.station&&reset.time===0)
  await page.getByRole('button',{name:'Launch',exact:true}).click()
  await page.keyboard.down('s')
  let impact=null
  for(let i=0;i<74;i++){
    const row=await tick()
    if(row.state==='impact'){impact=row;break}
    assert.equal(row.state,'flying',JSON.stringify(row))
  }
  await page.keyboard.up('s')
  assert(impact&&impact.impact,'did not hit the visible survey ground')
  assert.equal(impact.impact.point[1],impact.impact.drawnHeight)
  const starts=[]
  for(const site of ['wide','neck']){
    const results=[]
    for(const rows of ['visible','all']){
      await page.goto(new URL('radius-flight.html?shape=twist&seed=616&start='+site+'&rows='+rows,
        server.resolvedUrls.local[0]).href,{waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>!!window.tubeSurveyFlight,null,{timeout:25000})
      const initial=await tick(0)
      assert.equal(initial.state,'ready');assert.equal(initial.launchSite,site)
      assert.equal(initial.diameter,site==='wide'?384000:96000)
      await page.getByRole('button',{name:'Launch',exact:true}).click()
      const travel=await nudge(13),flight=travel.at(-1)
      assert(travel.every(row=>row.state==='flying'&&row.clearance>0))
      assert(flight.station-initial.station>21500)
      if(site==='wide')assert(flight.diameter<initial.diameter)
      const path=rows==='visible'&&site==='wide'?resolve(dir,'Blackout-Widest-Chamber-Flight.png'):undefined
      results.push({rows,initial,flight,png:await page.screenshot({path,timeout:15000})})
    }
    const [a,b]=results
    const state=({sceneryTriangles,culling,...sample})=>sample
    assert.deepEqual(state(a.initial),state(b.initial))
    assert.deepEqual(state(a.flight),state(b.flight))
    assert(a.flight.sceneryTriangles<b.flight.sceneryTriangles)
    assert(a.png.equals(b.png),'axial-strip culling changed the rendered '+site+' chamber')
    starts.push({site,initial:a.initial,flight:a.flight,allTriangles:b.flight.sceneryTriangles,identicalPixels:true})
  }
  await page.goto(new URL('radius-flight.html?shape=twist&seed=73&start=neck',server.resolvedUrls.local[0]).href,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.tubeSurveyFlight,null,{timeout:25000})
  await tick(0)
  await page.getByRole('button',{name:'Launch',exact:true}).click()
  await page.keyboard.down('s')
  let waterImpact=null
  for(let i=0;i<52;i++){
    const row=await tick()
    if(row.state==='impact'){waterImpact=row;break}
    assert.equal(row.state,'flying',JSON.stringify(row))
  }
  await page.keyboard.up('s')
  assert(waterImpact?.impact?.water,'world 73 did not hit the visible water as expected')
  assert.equal(waterImpact.impact.point[1],waterImpact.impact.drawnHeight)
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({before,cruise,boosted,shown,paused,impact,starts,waterImpact},null,1))
  await writeFile(resolve(dir,'flight-proof.json'),JSON.stringify({before,travel,boost,nose,shown,paused,impact,starts,waterImpact,errors},null,2)+'\n')
  console.log('Passed real launch, wrapped longitude, widening travel, boost, pitch, pause/resume, reset, and both land and water impacts against drawn triangles.')
  console.log('Flew straight from the 96 and 384 km starts. Axial-strip culling replicated both test images exactly.')
}finally{
  await browser?.close()
  await server.close()
}
