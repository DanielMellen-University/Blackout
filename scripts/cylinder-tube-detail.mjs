import { build,preview } from 'vite'
import { chromium } from 'playwright-core'
import binary from '@sparticuz/chromium'
import { mkdir,writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { compareTubePictures } from './cylinder-tube-pixels.mjs'

const offscreen=process.argv.includes('--offscreen')
const dir=resolve(process.env.TUBE_DETAIL_OUT??(offscreen?'artifacts/variable-tube-offscreen/low':'artifacts/variable-tube-detail')),out=resolve(dir,'dist')
await mkdir(dir,{recursive:true})
await build({logLevel:'error',build:{outDir:out,emptyOutDir:true,
  rolldownOptions:{input:[resolve('radius-stream.html'),resolve('radius-detail.html')]}}})
const server=await preview({logLevel:'error',build:{outDir:out},preview:{host:'127.0.0.1',port:5895,strictPort:true}})
let browser
try{
  browser=await chromium.launch({executablePath:await binary.executablePath(),
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1152,height:648},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await page.addInitScript(()=>{
    let next=[],clock=1000
    window.requestAnimationFrame=f=>(next.push(f),next.length)
    window.detailTick=(ms)=>{
      const batch=next;next=[];clock+=ms
      for(const f of batch)f(clock)
      return window.tubeSurveyFlight.snapshot()
    }
  })
  const tick=(ms=80)=>page.evaluate(ms=>window.detailTick(ms),ms)
  const proofs=[]
  for(const [seed,down,hold,photos]of [[616,12,4,[27,31,34,39]],[43819,16,0,[31,33,36,40]]]){
    const paths=[],pictures=new Map(),pixelChecks=[]
    for(const candidate of [false,true]){
      const detail=offscreen||candidate,sectorMode=offscreen&&candidate
      const route=detail?'radius-detail.html':'radius-stream.html'
      const tag=offscreen?(candidate?'sector':'stock'):(detail?'detail':'coarse')
      const params='?seed='+seed+(offscreen?'&submitStats=1':'')+(sectorMode?'&submit=sectors':'')
      await page.goto(new URL(route+params,server.resolvedUrls.local[0]).href,{waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>!!window.tubeSurveyFlight,null,{timeout:50000})
      const before=await tick(0)
      assert.equal(before.state,'ready')
      assert.equal(before.detailed,detail);assert.equal(before.window.refined,detail?5:0)
      assert.equal(before.offscreen,sectorMode)
      await page.getByRole('button',{name:'Launch',exact:true}).click()
      await tick(0)
      await page.keyboard.down('s')
      const frames=[]
      for(let i=0;i<down*2+hold+13;i++){
        if(i===down)await page.keyboard.up('s')
        if(i===down+hold)await page.keyboard.down('w')
        if(i===down*2+hold)await page.keyboard.up('w')
        const row=await tick()
        assert.equal(row.state,'flying',JSON.stringify({phase:i,...row}))
        assert(row.clearance>850)
        assert(row.window.resident<=35)
        frames.push(row)
        if(photos.includes(i)){
          const shot=await page.screenshot({path:resolve(dir,seed+'-'+String(i).padStart(2,'0')+'-'+tag+'.png'),timeout:45000})
          if(!candidate)pictures.set(i,shot)
          else if(offscreen)pixelChecks.push({frame:i,...await compareTubePictures(page,pictures.get(i),shot,'World '+seed+' frame '+i)})
        }
      }
      const low=frames.filter(r=>Math.abs(r.direction[1])<.13&&r.clearance<6000)
      assert(low.length>=5,'the aircraft never levelled out for a low pass')
      paths.push({detail,sectorMode,before,frames,minimum:Math.min(...frames.map(r=>r.clearance))})
    }
    const physical=p=>[p.arc,p.station,p.elevation,p.direction,p.speed,p.worldSpeed,p.time]
    assert.deepEqual(paths[0].frames.map(physical),paths[1].frames.map(physical),'upgraded terrain changed the actual matched trajectory')
    if(offscreen){
      for(const [i,p]of paths[1].frames.entries()){
        const base=paths[0].frames[i]
        assert.equal(p.height,base.height)
        assert.equal(p.clearance,base.clearance)
        assert(p.sceneryTriangles<=base.sceneryTriangles)
        assert(p.sceneryDraws<=base.sceneryDraws)
      }
    }else assert(paths[1].frames.some((p,i)=>Math.abs(p.height-paths[0].frames[i].height)>500),'no meaningful change to the resolved terrain')
    const count=(frames,key)=>{
      const v=frames.map(r=>r[key]).sort((a,b)=>a-b)
      return {min:v[0],median:v[Math.floor(v.length/2)],p95:v[Math.floor(v.length*.95)],max:v.at(-1)}
    }
    const costs=paths.map(p=>({detail:p.detail,offscreen:p.sectorMode,minimumClearance:p.minimum,
      triangles:count(p.frames,'sceneryTriangles'),draws:count(p.frames,'sceneryDraws'),
      ...(offscreen?{selectionMs:count(p.frames,'selectMilliseconds'),indexExtraBytes:p.before.indexExtraBytes}:{})}))
    console.log(seed,costs)
    const pairedSavings=offscreen?paths[1].frames.map((p,i)=>1-p.sceneryTriangles/paths[0].frames[i].sceneryTriangles).sort((a,b)=>a-b):null
    if(pairedSavings)assert(pairedSavings[Math.floor(pairedSavings.length/2)]>.12,'less than 12% median paired savings')
    proofs.push({seed,photos,costs,paths,pairedSavings,pixelChecks})
  }
  assert.deepEqual(errors,[])
  await writeFile(resolve(dir,'low-pass-proof.json'),JSON.stringify({proofs,errors},null,2)+'\n')
}finally{
  await browser?.close()
  await server.close()
}
