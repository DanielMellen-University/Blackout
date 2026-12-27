import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import binary from '@sparticuz/chromium'
import {createServer} from 'vite'

const out='docs/rewrite-streaming', raw='artifacts/terrain/step4-browser'
await mkdir(out+'/views',{recursive:true});await mkdir(raw,{recursive:true})
const server=await createServer({server:{port:5371,strictPort:true,host:'127.0.0.1',hmr:false}})
await server.listen()
let browser
try{
  browser=await chromium.launch({executablePath:await binary.executablePath(),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  for(const scenario of process.argv.slice(2).length?process.argv.slice(2):['boost-middle','reference','cruise-circuit','late-switch','boost-turn','return-reference']){
    const reference=scenario==='reference'||scenario==='return-reference'
    const name=scenario==='return-reference'?'boost-turn':reference?'boost-middle':scenario
    const tape=JSON.parse(await readFile('artifacts/terrain/step4-tapes/'+name+'.json','utf8'))
    const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1}),errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'&&m.text().includes('THREE.'))errors.push(m.text())})
    await page.addInitScript(()=>{
      localStorage.setItem('blackout.paint.v1',JSON.stringify({pattern:'Original',scheme:'Ignition'}))
      let now=0,queue=[],visible=false
      window.requestAnimationFrame=f=>queue.push(f)
      Object.defineProperty(performance,'now',{value:()=>now})
      for(const method of ['drawElements','drawArrays']){
        const gl=WebGL2RenderingContext.prototype,fn=gl[method]
        gl[method]=function(...args){if(visible)return fn.apply(this,args)}
      }
      const ready=new Map(),events=[],crossings=[]
      let previous,checks=0,bad=false
      window.evidence=()=>({events,crossings,checks})
      window.addEventListener('blackout-stream-evidence',e=>{
        const p=e.detail,at=Date.now()
        if(p.type==='ready'){const row={kind:'ready',id:p.serial,block:p.block,at,epoch:p.epoch,key:p.key};events.push(row);ready.set(p.block,row);return}
        const block=Math.floor(p.z/512);checks++
        for(const s of p.checked){
          if(!s.attached||!s.faces||!s.cells||ready.get(s.block)?.id!==s.serial)throw Error('Incomplete surface before movement')
        }
        if(!previous||previous.block!==block||previous.epoch!==p.epoch){
          if(previous?.epoch===p.epoch&&!previous.checked.some(s=>s.block===block))throw Error('Missing previous-step surface')
          const r=ready.get(block)
          crossings.push({block,id:r.id,epoch:p.epoch,at,readyAt:r.at,leadMs:at-r.at,z:p.z})
        }
        previous={block,epoch:p.epoch,checked:p.checked}
      })
      const desc=Object.getOwnPropertyDescriptor(Worker.prototype,'onmessage')
      Object.defineProperty(Worker.prototype,'onmessage',{...desc,set(fn){
        desc.set.call(this,e=>{
          const {serial:id,epoch,block,started,finished}=e.data
          events.push({kind:'reply',id,epoch,block,started,finished,at:Date.now(),flight:!!window.flight})
          const deliver=()=>{events.push({kind:'delivery',id,epoch,block,at:Date.now(),flight:!!window.flight});fn.call(this,e)}
          if(window.holdNext){window.holdNext=false;window.heldReply=deliver;return}
          setTimeout(deliver,window.flight&&id%4===0?2300:1)
        })
      }})
      const send=Worker.prototype.postMessage
      Worker.prototype.postMessage=function(...args){
        const job=args[0]
        if(typeof job.block==='number'){
          events.push({kind:'request',id:job.serial,epoch:job.epoch,block:job.block,at:Date.now(),flight:!!window.flight})
          if(!bad&&job.serial===2){bad=true;this.addEventListener('error',e=>{e.preventDefault();events.push({kind:'failed',at:Date.now(),message:e.message})},{once:true})
            return send.call(this,{...job,block:NaN})}
        }
        return send.apply(this,args)
      }
      window.tick=(ms,draw)=>{visible=draw;now+=ms;const batch=queue;queue=[];for(const f of batch)f(now)}
      window.step=(from,to,changes)=>{
        let held=new Set(window.held??[])
        const inputs=new Map(changes)
        for(let f=from;f<to;f++){
          if(inputs.has(f)){const next=new Set(inputs.get(f).split(' ').filter(Boolean))
            for(const code of held)if(!next.has(code))document.activeElement.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}))
            for(const code of next)if(!held.has(code))document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}))
            held=next}
          window.tick(40,false)
        }
        window.held=[...held]
      }
    })
    await page.goto(server.resolvedUrls.local[0]+'?terrain=rewrite&network=regional&seed=219&previewStats=1'+(reference?'&streamReference=1':''))
    const launch=async()=>{
      await page.waitForFunction(()=>{window.tick(16,false);return !!window.blackoutTubePreview},null,{timeout:120000,polling:25})
      await page.locator('#play').click({force:true})
      return page.evaluate(()=>window.blackoutTubePreview.snapshot())
    }
    const step=(from,to)=>page.evaluate(({from,to,changes})=>window.step(from,to,changes),{from,to,changes:tape.tape.filter(([i])=>i>=from&&i<to)})
    const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
    let initial=await launch()
    if(scenario==='boost-middle'){
      await page.reload();const second=await launch()
      assert.equal(second.stream.current.signature,initial.stream.current.signature)
      assert.deepEqual(second.worldPosition,initial.worldPosition)
      await page.evaluate(()=>{window.tick(0,true);window.flight=true;window.holdNext=true})
      await page.screenshot({path:out+'/views/reload.jpg',quality:88})
      for(let f=0;f<300;f+=4){await step(f,f+4);await sleep(50);if(await page.evaluate(()=>!!window.heldReply))break}
      assert(await page.evaluate(()=>!!window.heldReply))
      await page.keyboard.press('r')
      await page.evaluate(()=>{window.heldReply();window.heldReply=null;window.held=[]})
      await page.waitForFunction(()=>document.querySelector('#loading').hidden,null,{timeout:120000,polling:25})
      initial=await page.evaluate(()=>window.blackoutTubePreview.snapshot())
      assert(initial.stream.stale>0&&initial.stream.epoch>second.stream.epoch)
      assert.deepEqual(second.worldPosition,initial.worldPosition)
    }
    await page.evaluate(()=>{window.flight=true})
    const nearest=(z,min=0)=>tape.samples.filter(s=>s.frame>=min).reduce((a,b)=>Math.abs(a.position[2]-z)<=Math.abs(b.position[2]-z)?a:b)
    const targets=name.includes('circuit')||name==='boost-turn'?
      [['approach',nearest(11600)],['reversal',nearest(12630)],['return',nearest(-5250,Math.floor(tape.frame*.35))]]:
      [['approach',nearest(19700)],['fork',nearest(22000)],['before',nearest(23600)],['after',nearest(24400)]]
    const photos=new Map(targets.map(([label,s])=>[s.frame,label])),samples=[]
    let cursor=0,maxPositionError=0,maxAGLError=0
    const start=Date.now()
    for(const frame of [...new Set([...tape.samples.map(s=>s.frame),tape.frame])].sort((a,b)=>a-b)){
      while(cursor<frame){
        const to=Math.min(frame,cursor+10);await step(cursor,to);cursor=to
        await sleep(Math.max(0,start+cursor*40-Date.now()))
      }
      if(photos.has(frame))await page.evaluate(()=>window.tick(0,true))
      const s=await page.evaluate(()=>window.blackoutTubePreview.snapshot()),expected=tape.samples.find(row=>row.frame===frame)
      assert.equal(s.phase,'flying',scenario+' '+frame)
      if(expected){
        maxPositionError=Math.max(maxPositionError,Math.hypot(...s.worldPosition.map((v,i)=>v-expected.position[i])))
        maxAGLError=Math.max(maxAGLError,Math.abs(s.clearance*((282.167694/129.408550)*16/240000)-expected.agl))
      }
      if(photos.has(frame)){
        const label=scenario+'-'+photos.get(frame)
        await page.screenshot({path:raw+'/'+label+'.png'})
        await page.screenshot({path:out+'/views/'+label+'.jpg',quality:88})
      }
      samples.push({frame,position:s.worldPosition,passage:s.passage,history:s.crossed,surface:s.stream.current,
        active:s.stream.activeBytes,ready:s.stream.readyBytes,resident:s.stream.resident.bytes,evictions:s.stream.resident.evictions})
    }
    const final=await page.evaluate(()=>window.blackoutTubePreview.snapshot()),data=await page.evaluate(()=>window.evidence())
    const endError=Math.hypot(...final.worldPosition.map((x,i)=>x-tape.end[i]))
    const replies=data.events.filter(e=>e.kind==='delivery'&&e.flight)
    const reordered=replies.filter((r,i)=>i&&r.id<replies[i-1].id).length
    const prior=new Map();let rebuilt=0
    for(const {surface} of samples){const old=prior.get(surface.key)
      if(old&&old.serial!==surface.serial){assert.equal(old.signature,surface.signature);rebuilt++}prior.set(surface.key,surface)}
    const report={scenario,frames:tape.frame,distance:tape.distance,peak:tape.peak,minAGL:tape.minAGL,wallMs:Date.now()-start,maxPositionError,maxAGLError,endError,reordered,rebuilt,initial,final,...data,samples,errors}
    await writeFile(out+'/'+scenario+'.json',JSON.stringify(report))
    assert.deepEqual(errors,[]);assert(endError<.01&&maxPositionError<.01&&maxAGLError<.025)
    assert(reordered>0&&data.events.some(e=>e.kind==='request'&&e.flight)&&data.events.some(e=>e.kind==='failed'))
    assert(data.checks>=tape.frame&&data.crossings.length>20&&final.stream.synchronousLoads===0)
    if(name==='cruise-circuit')assert(rebuilt>0)
    console.log(scenario,report.distance,data.crossings.length,reordered,rebuilt,final.stream.resident)
    await page.close()
  }
}finally{await browser?.close();await server.close()}
