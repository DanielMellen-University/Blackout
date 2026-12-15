import { build,preview } from 'vite'
import { chromium } from 'playwright-core'
import binary from '@sparticuz/chromium'
import { mkdir,readFile,writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { compareTubePictures } from './cylinder-tube-pixels.mjs'

const detail=process.argv.includes('--detail')
const offscreen=detail&&process.argv.includes('--offscreen')
const entry=detail?'radius-detail.html':'radius-stream.html'
const dir=resolve(process.env.TUBE_STREAM_OUT??(offscreen?'artifacts/variable-tube-offscreen/route':
  detail?'artifacts/variable-tube-detail/route':'artifacts/variable-tube-stream')),out=resolve(dir,'dist')
const tileSpan=72000*Math.PI
await mkdir(dir,{recursive:true})
await build({logLevel:'error',build:{outDir:out,emptyOutDir:true,rolldownOptions:{input:resolve(entry)}}})
const server=await preview({logLevel:'error',build:{outDir:out},preview:{host:'127.0.0.1',port:5894,strictPort:true}})
let browser
try{
  browser=await chromium.launch({executablePath:await binary.executablePath(),
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1152,height:648},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',event=>{if(event.type()==='error')errors.push(event.text())})
  // Provide steady frame intervals; all inputs still go through the live
  // browser buttons/keys. Never write aircraft position or terrain state.
  await page.addInitScript(()=>{
    let next=[],time=1000
    const realFrame=window.requestAnimationFrame.bind(window)
    window.surveyPresent=()=>new Promise(resolve=>{
      document.getElementById('sky')?.getContext('webgl2')?.finish()
      realFrame(()=>realFrame(resolve))
    })
    window.requestAnimationFrame=f=>(next.push(f),next.length)
    window.surveyTick=(ms)=>{
      const batch=next;next=[];time+=ms
      for(const f of batch)f(time)
      return window.tubeSurveyFlight.snapshot()
    }
  })
  const tick=(ms=80)=>page.evaluate(ms=>window.surveyTick(ms),ms)
  const buffers=(row)=>{
    assert(row.window.resident>=33&&row.window.resident<=35&&row.window.peak<=35)
    assert(row.resources.geometries<=70)
    assert.equal(row.window.resident,row.window.created-row.window.evicted)
  }
  const limits=(row)=>{
    assert.equal(row.state,'flying',JSON.stringify(row))
    assert(row.clearance>0&&row.sceneryTriangles>2500,JSON.stringify(row))
    buffers(row)
    const z=row.station,t=row.window
    assert(z-t.first*tileSpan>3_600_000)
    assert((t.last+1)*tileSpan-z>3_600_000)
  }
  async function grab(name){
    await page.evaluate(()=>window.surveyPresent())
    return page.screenshot({path:resolve(dir,name+'.png'),timeout:45000})
  }
  async function foreground(shot){
    return page.evaluate(async src=>{
      const img=new Image();img.src=src;await img.decode()
      const probe=document.createElement('canvas');probe.width=img.width;probe.height=img.height
      const ctx=probe.getContext('2d');ctx.drawImage(img,0,0)
      let colored=0,total=0
      const {data}=ctx.getImageData(0,0,probe.width,probe.height)
      // Off-axis side strips contain neither the cockpit nor HUD.
      for(let y=175;y<500;y+=5)for(let x=30;x<1120;x+=5){
        if(x>290&&x<860)continue
        const i=4*(y*probe.width+x)
        if(Math.abs(data[i]-203)+Math.abs(data[i+1]-220)+Math.abs(data[i+2]-237)>18)colored++
        total++
      }
      return colored/total
    },'data:image/png;base64,'+shot.toString('base64'))
  }
  async function launch(seed){
    const params='?shape=twist&seed='+seed+(offscreen?'&submit=sectors&submitStats=1':'')
    await page.goto(new URL(entry+params,server.resolvedUrls.local[0]).href,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>!!window.tubeSurveyFlight,null,{timeout:35000})
    const before=await tick(0)
    assert.equal(before.state,'ready');assert.equal(before.worldSpeed,24000)
    assert(before.clearance>=6999);assert(before.window.shifts===0)
    assert.equal(before.window.detailed,detail)
    assert.equal(before.offscreen,offscreen)
    await page.getByRole('button',{name:'Launch',exact:true}).click()
    assert.equal((await tick(0)).state,'flying')
    return before
  }
  const start=await launch(616),straight=[],turn=[],returning=[]
  await page.keyboard.down('Shift')
  for(let i=0;i<110;i++){
    const row=await tick();limits(row);straight.push(row)
    if(row.window.owner>=start.window.owner+2&&row.station-row.window.owner*tileSpan>12000)break
  }
  const widened=straight.at(-1)
  assert.equal(widened.window.owner,start.window.owner+2)
  assert.equal(widened.window.shifts,2);assert.equal(widened.speed,5000);assert.equal(widened.worldSpeed,40000)
  assert(widened.diameter>start.diameter+50000)
  assert(straight.some(row=>row.arc<2000)&&start.arc>290000,'expected an angular wrap')
  await grab('Blackout-Streamed-Two-Window-Flight')
  await page.keyboard.down('a')
  for(let i=0;i<36;i++){
    const row=await tick();limits(row);turn.push(row)
    if(i===18)await grab('Blackout-Streaming-Turn')
  }
  await page.keyboard.up('a')
  assert(turn.at(-1).direction[2]<-.75)
  for(let i=0;i<60;i++){
    const row=await tick();limits(row);returning.push(row)
    if(row.window.owner===start.window.owner+1)break
  }
  const back=returning.at(-1)
  assert.equal(back.window.owner,start.window.owner+1);assert.equal(back.window.shifts,3)
  assert(back.station<widened.station&&back.direction[2]<-.75)
  await grab('Blackout-Streamed-Return')
  await page.keyboard.up('Shift');await page.keyboard.press('Escape')
  const paused=await tick(),still=await tick(1000)
  assert.equal(paused.state,'paused')
  assert.equal(paused.station,still.station)
  await page.getByRole('button',{name:'Resume',exact:true}).click()
  assert.equal((await tick(0)).state,'flying')
  await page.keyboard.press('r')
  const reset=await tick(0)
  assert.equal(reset.state,'ready');assert.equal(reset.station,start.station)
  assert.equal(reset.height,start.height);assert.equal(reset.clearance,start.clearance)
  console.log('Actual flight crossed two window boundaries and returned through one; reset recovered the exact original terrain.')
  const longStart=await launch(43819)
  await page.keyboard.down('Shift')
  const long=[],goal=detail?728000:670000
  let crossedDetailEdge
  for(let i=0;i<(detail?250:235);i++){
    const row=await tick();limits(row);long.push(row)
    if(detail&&!row.window.detailed&&!crossedDetailEdge){
      crossedDetailEdge=row
      console.log('Passed the actual stitched edge into the coarse exterior at',
        ((row.station-longStart.station)/1000).toFixed(1),'km')
    }
    if(row.station-longStart.station>goal)break
  }
  await page.keyboard.up('Shift')
  const beyond=long.at(-1)
  assert(beyond.station-longStart.station>goal&&beyond.window.shifts>=3)
  assert(beyond.window.evicted>=2&&beyond.window.created>=37)
  if(detail){
    assert(crossedDetailEdge&&crossedDetailEdge.window.owner===longStart.window.owner+4)
    assert(beyond.clearance>0&&!beyond.window.detailed)
  }
  await grab('Blackout-Past-The-Finite-Corridor')
  console.log('Independent actual flight went past the former 620 km limit; resident tile count stayed bounded.')
  const contacts=[]
  for(const [seed,water]of [[616,false],[2020180402,true]]){
    const begin=await launch(seed)
    await page.keyboard.down('s')
    let impact
    const descent=[]
    for(let i=0;i<75;i++){
      const row=await tick()
      descent.push(row)
      if(row.state==='impact'){impact=row;break}
      assert.equal(row.state,'flying',JSON.stringify(row))
      assert(row.clearance>0&&row.sceneryTriangles>0,JSON.stringify(row))
      buffers(row)
    }
    await page.keyboard.up('s')
    assert(impact?.impact,'expected a visible contact in descent')
    assert.equal(impact.impact.water,water)
    assert.equal(impact.impact.point[1],impact.impact.drawnHeight)
    const foregroundFraction=await foreground(await grab('Blackout-Streamed-Drawn-'+(water?'Water':'Land')+'-Impact'))
    assert(foregroundFraction>.65,'close surface was clipped at impact: '+foregroundFraction)
    contacts.push({begin,impact,foregroundFraction,descent})
  }
  assert.deepEqual(errors,[])
  const all=[...straight,...turn,...returning,...long]
  const counts=Object.fromEntries(['sceneryTriangles','sceneryDraws'].map(key=>{
    const a=all.map(x=>x[key]).sort((a,b)=>a-b)
    return [key,{min:a[0],median:a[Math.floor(a.length/2)],max:a.at(-1)}]
  }))
  const summary={frames:all.length,start,widened,back,longStart,beyond,crossedDetailEdge,
    impacts:contacts.map(row=>({...row.impact.impact,foregroundFraction:row.foregroundFraction})),
    minimumTurnClearance:Math.min(...[...straight,...turn,...returning].map(x=>x.clearance)),
    minimumLongClearance:Math.min(...long.map(x=>x.clearance)),counts,
    peakTiles:Math.max(...all.map(x=>x.window.peak)),peakGeometries:Math.max(...all.map(x=>x.resources.geometries)),errors}
  const saved=process.env.TUBE_CULL_REFERENCE,paired={}
  if(offscreen&&saved){
    const base=JSON.parse(await readFile(resolve(saved,'stream-flight-proof.json'),'utf8'))
    const track=p=>[p.state,p.station,p.arc,p.elevation,p.direction,p.speed,p.worldSpeed,p.height,p.clearance,p.time,p.impact]
    for(const [name,frames]of Object.entries({straight,turn,returning,long})){
      assert.deepEqual(frames.map(track),base[name].map(track),'offscreen submission changed '+name+' trajectory')
      const delta=frames.map((p,i)=>{
        const q=base[name][i]
        assert(p.sceneryTriangles<=q.sceneryTriangles);assert(p.sceneryDraws<=q.sceneryDraws)
        return 1-p.sceneryTriangles/q.sceneryTriangles
      }).sort((a,b)=>a-b)
      paired[name]={frames:delta.length,medianSaving:delta[Math.floor(delta.length/2)],highestSaving:delta.at(-1)}
    }
    assert.deepEqual(summary.impacts,base.summary.impacts)
    const names=['Blackout-Streamed-Two-Window-Flight','Blackout-Streaming-Turn','Blackout-Streamed-Return',
      'Blackout-Past-The-Finite-Corridor','Blackout-Streamed-Drawn-Land-Impact','Blackout-Streamed-Drawn-Water-Impact']
    paired.pictures=[]
    for(const key of names){
      const file=key+'.png',a=await readFile(resolve(dir,file)),b=await readFile(resolve(saved,file))
      paired.pictures.push({name:key,...await compareTubePictures(page,a,b,key)})
    }
    assert(paired.long.medianSaving>.10)
    console.log('Paired offscreen checks',JSON.stringify(paired))
  }
  await writeFile(resolve(dir,'stream-flight-proof.json'),JSON.stringify({summary,straight,turn,returning,long,contacts,paired},null,2)+'\n')
  console.log(JSON.stringify(summary,null,1))
}finally{
  await browser?.close()
  await server.close()
}
