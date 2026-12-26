import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import binary from '@sparticuz/chromium'
import { createServer } from 'vite'

const server = await createServer({server:{host:'127.0.0.1',port:5365,strictPort:true,hmr:false}})
await server.listen()
let browser
try {
  browser=await chromium.launch({executablePath:await binary.executablePath(),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:960,height:540}})
  await page.addInitScript(()=>{
    const reload=sessionStorage.getItem('checked')==='1'
    const submits=reload?[1,-1,0]:[-1,0,1], replies=reload?[0,-1,1]:[1,0,-1]
    const pending=new Map(), ready=new Map()
    const proof=window.regionOrder={submitted:[],delivered:[],hashes:{}}
    // Reorder real independent messages on both sides of the worker boundary.
    window.Worker=class extends Worker {
      postMessage(packet,...rest){
        if(!Number.isInteger(packet?.id))return super.postMessage(packet,...rest)
        pending.set(packet.id,()=>super.postMessage(packet,...rest))
        if(pending.size===3)for(const id of submits){proof.submitted.push(id);pending.get(id)()}
      }
      set onmessage(callback){
        super.onmessage=async event=>{
          if(Number.isInteger(event.data?.region)){
            ready.set(event.data.region,()=>callback.call(this,event))
            if(ready.size===3)for(const id of replies){proof.delivered.push(id);ready.get(id)()}
          }else{
            for(const key of ['position','normal','color','index','water']){
              const bytes=await crypto.subtle.digest('SHA-256',event.data[key])
              proof.hashes[key]=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
            }
            callback.call(this,event)
          }
        }
      }
    }
    let clock=0, callbacks=[]
    window.requestAnimationFrame=f=>callbacks.push(f)
    Object.defineProperty(performance,'now',{value:()=>clock})
    window.advance=ms=>{
      clock+=ms
      const current=callbacks
      callbacks=[]
      for(const f of current)f(clock)
    }
  })
  const records=[]
  for(let pass=0;pass<2;pass++){
    if(pass)await page.reload({waitUntil:'domcontentloaded'})
    else await page.goto(server.resolvedUrls.local[0]+'?terrain=rewrite&network=regional&previewStats=1&seed=219',{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>{window.advance(16);return document.querySelector('#loading').hidden},null,{polling:40,timeout:90000})
    await page.getByRole('button',{name:/^Launch flight/}).click({force:true})
    const record=await page.evaluate(()=>{
      window.advance(40)
      const state=window.blackoutTubePreview.snapshot()
      sessionStorage.setItem('checked','1')
      return {...window.regionOrder,phase:state.phase,position:state.worldPosition,passage:state.passage,
        clearance:state.clearance,triangles:state.metrics.triangles}
    })
    assert.equal(record.phase,'flying')
    assert.equal(Object.keys(record.hashes).length,5)
    records.push(record)
  }
  const [{submitted:a,delivered:b,...first},{submitted:c,delivered:d,...second}]=records
  assert.deepEqual([a,b,c,d],[[-1,0,1],[1,0,-1],[1,-1,0],[0,-1,1]])
  assert.deepEqual(first,second)
  await mkdir('artifacts/terrain/step3-browser',{recursive:true})
  await writeFile('artifacts/terrain/step3-browser/reload.json',JSON.stringify(records,null,2))
  console.log('Reload matched five complete worker buffers, Launch position, passage, altitude and triangle count.')
} finally {await browser?.close();await server.close()}
