import {observeBrakeDelivery, captureBrakeDelivery} from './biome-brake-delivery.mjs'
import {observeHandoff} from './biome-handoff.mjs'
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {preview} from 'vite'
import {chromium} from 'playwright-core'
import binary from '@sparticuz/chromium'

const [route='cruise',mode='normal']=process.argv.slice(2)
const brakeDelivery=['brake-delivery','brake-delivery-orbit','brake-delivery-cockpit'].includes(mode)
const cameraMode=brakeDelivery ? mode.split('-')[2]??'chase' : mode.replace(/^reference-/,'')
if(brakeDelivery)assert.equal(route,'islands')
const swap=mode==='swap'||mode==='swap-reference'
const reference=['reference','reference-orbit','reference-cockpit','swap-reference'].includes(mode),out='artifacts/terrain/step5-flight/'+route+'-'+mode
await mkdir(out,{recursive:true})
const tape=JSON.parse(await readFile('artifacts/terrain/step5-tapes/'+route+'.json','utf8'))
const server=await preview({build:{outDir:reference?'artifacts/terrain/biome-reference':'dist-biome-playtest'},preview:{host:'127.0.0.1',port:Number(process.env.BK003_FLIGHT_PORT??5395),strictPort:true}})
let browser
try{
  browser=await chromium.launch({executablePath:await binary.executablePath(),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  if(swap||brakeDelivery)await page.addInitScript(observeHandoff,swap&&!reference)
  if(brakeDelivery)await page.addInitScript(observeBrakeDelivery)
  await page.addInitScript(()=>{
    localStorage.setItem('blackout.paint.v1',JSON.stringify({pattern:'Original',scheme:'Ignition'}))
    window.blackoutObserveBiomes=true
    let now=0, callbacks=[],draw=false
    Object.defineProperty(performance,'now',{value:()=>now})
    window.requestAnimationFrame=fn=>callbacks.push(fn)
    for(const key of ['drawElements','drawArrays']){
      const fn=WebGL2RenderingContext.prototype[key]
      WebGL2RenderingContext.prototype[key]=function(...args){if(draw)return fn.apply(this,args)}
    }
    window.tick=(ms,visible=false)=>{now+=ms;draw=visible;const pending=callbacks;callbacks=[];for(const fn of pending)fn(now)}
    const ready=new Map(),crossings=[]
    let previous,checks=0
    window.addEventListener('blackout-stream-evidence',({detail:p})=>{
      if(p.type==='ready'){ready.set(p.block,{id:p.serial,at:Date.now()});return}
      for(const s of p.checked)if(!s.attached||!s.faces||!s.cells||ready.get(s.block)?.id!==s.serial)throw Error('Incomplete slab '+s.block)
      const block=Math.floor(p.z/512)
      if(!previous||previous.block!==block||previous.epoch!==p.epoch){
        if(previous?.epoch===p.epoch&&!previous.checked.some(s=>s.block===block))throw Error('Unprepared crossing')
        crossings.push({block,leadMs:Date.now()-ready.get(block).at})
      }
      previous={block,epoch:p.epoch,checked:p.checked};checks++
    })
    window.flightProof=()=>({crossings,checks})
  })
  const url=server.resolvedUrls.local[0]+(tape.seed===219?'':'?seed='+tape.seed)
  await page.goto(url)
  await page.waitForFunction(()=>{window.tick(16);return document.querySelector('#loading').hidden&&window.blackoutTubePreview},null,{timeout:180000,polling:25})
  await page.locator('#play').click({force:true})
  await page.waitForFunction(()=>{window.tick(0);return document.querySelector('#loading').hidden && document.querySelector('#panel').hidden && window.blackoutTubePreview.snapshot().phase==='flying'},null,{timeout:180000,polling:25})
  const marks=new Map(), samples=[], prior=new Map()
  for(const [label,z] of [['before',-2900],['arch',-500],['ridge',3200],['widest',6500],['choice',8100],['brake',9500],['cross',10800],['reveal',12200],['exit',16400]]){
    const nearest=tape.samples.reduce((a,b)=>Math.abs(a.position[2]-z)<=Math.abs(b.position[2]-z)?a:b)
    if(Math.abs(nearest.position[2]-z)<400)marks.set(nearest.frame,label)
  }
  if(route==='slalom'){
    // The closest regular sample can precede the end of the 6 km blend.
    marks.set(tape.frame,'province-exit')
    for(const [label,z] of [['transition-start',11300],['transition-middle',14300],['transition-end',17300]]){
      const shot=tape.samples.reduce((a,b)=>Math.abs(a.position[2]-z)<=Math.abs(b.position[2]-z)?a:b)
      marks.set(shot.frame,label)
    }
  }
  if(route==='gallery'){
    for(const [label,x] of [['mouth',-1230],['bore',-1760],['far-mouth',-2320]]){
      const inside=tape.samples.filter(s=>Math.abs(s.position[2]-5200)<140)
      const shot=inside.reduce((a,b)=>Math.abs(a.position[0]-x)<=Math.abs(b.position[0]-x)?a:b)
      marks.set(shot.frame,label)
    }
  }
  if(cameraMode==='orbit'||cameraMode==='cockpit'){
    for(let i=0;i<3;i++){
      const current=await page.evaluate(()=>window.blackoutTubePreview.snapshot().camera)
      if(current===cameraMode)break
      await page.keyboard.press('KeyC')
      await page.evaluate(()=>window.tick(0))
    }
    assert.equal(await page.evaluate(()=>window.blackoutTubePreview.snapshot().camera),cameraMode)
  }
  const handoffs=new Map()
  if(swap){
    assert.equal(route,'return')
    await page.evaluate(()=>{window.handoffFlying=true})
    const turn=tape.samples.reduce((a,b)=>a.position[2]>b.position[2]?a:b).frame
    for(const sample of tape.samples){
      const forward=sample.frame<turn
      const block=forward?20:-1
      const distance=forward?block*512-sample.position[2]:sample.position[2]-(block+1)*512
      if(distance>4500 && distance<7750){
        handoffs.set(sample.frame,block)
        marks.set(sample.frame,(forward?'out-':'back-')+sample.frame)
      }
    }
  }
  const inputs=new Map(tape.tape),held=new Set()
  let rebuilt=0,maxError=0,maxAglError=0
  const began=Date.now()
  for(let frame=0;frame<=tape.frame;){
    if(inputs.has(frame)){
      const next=new Set(inputs.get(frame).split(' ').filter(Boolean))
      for(const code of [...held])if(!next.has(code)){await page.keyboard.up(code);held.delete(code)}
      for(const code of next)if(!held.has(code)){await page.keyboard.down(code);held.add(code)}
    }
    if(brakeDelivery && marks.get(frame)==='brake')await captureBrakeDelivery(page,out)
    if(frame%20===0||frame===tape.frame){
      if(marks.has(frame))await page.evaluate(()=>{window.resetHandoff?.();window.tick(0,true)})
      const s=await page.evaluate(()=>window.blackoutTubePreview.snapshot())
      if(tape.impact && frame===tape.frame){
        assert(s.impact && s.impact.water===tape.impact.water)
        assert.equal(s.impact.face,tape.impact.face)
        await page.evaluate(()=>window.tick(0,true))
        await page.screenshot({path:out+'/impact.png'})
      }else assert.equal(s.phase,'flying',route+' frame '+frame)
      const target=tape.samples.find(t=>t.frame===frame)
      if(target){
        maxError=Math.max(maxError,Math.hypot(...s.worldPosition.map((v,i)=>v-target.position[i])))
        maxAglError=Math.max(maxAglError,Math.abs(s.clearance*((282.167694/129.408550)*16/240000)-target.agl))
      }
      const face=s.stream.current,old=prior.get(face.key)
      if(old&&old.serial!==face.serial){assert.equal(old.signature,face.signature);rebuilt++}
      prior.set(face.key,face)
      const handoff=handoffs.has(frame)?await page.evaluate(b=>window.readHandoff(b),handoffs.get(frame)):undefined
      samples.push({frame,handoff,mark:marks.get(frame),camera:s.camera,lens:s.terrainLens,position:s.worldPosition,clearance:s.clearance,surface:face,resident:s.stream.resident,passage:s.passage})
      if(marks.has(frame))await page.screenshot({path:out+'/'+marks.get(frame)+'.png'})
    }
    if(frame===tape.frame)break
    let to=frame+1
    while(to<tape.frame && to%10!==0&&!inputs.has(to))to++
    await page.evaluate(n=>{for(let i=0;i<n;i++)window.tick(40)},to-frame)
    frame=to
    const delay=began+40*frame-Date.now()
    if(delay>0)await new Promise(resolve=>setTimeout(resolve,delay))
  }
  const final=await page.evaluate(()=>window.blackoutTubePreview.snapshot()),proof=await page.evaluate(()=>window.flightProof())
  await writeFile(out+'/flight.json',JSON.stringify({url,route,mode,seed:tape.seed,wallMs:Date.now()-began,frames:tape.frame,distance:tape.distance,peak:tape.peak,minAGL:tape.minAGL,maxError,maxAglError,rebuilt,samples,final,proof,errors}))
  assert.deepEqual(errors,[])
  assert(maxError<.02&&maxAglError<.04)
  if(route==='return')assert(rebuilt>0)
  // The short water dive crosses fewer slabs than the full chamber routes.
  if(route==='water')assert(proof.crossings.length>=7 && final.impact?.water)
  else assert(proof.crossings.length>20)
  assert(proof.checks>=tape.frame&&final.stream.synchronousLoads===0)
  console.log(JSON.stringify({route,mode,peak:tape.peak,minAGL:tape.minAGL,distance:tape.distance,rebuilt,maxError,maxAglError,crossings:proof.crossings.length,peakBytes:final.stream.combinedPeak.bytes}))
}finally{await browser?.close();await server.close()}
