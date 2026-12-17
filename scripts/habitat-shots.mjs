// Replay real controls against the production terrain, workers and cameras.
import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { build,preview } from 'vite'
import { chromium } from 'playwright-core'
import binary from '@sparticuz/chromium'

const ocean=process.argv.includes('--ocean'),low=process.argv.includes('--low')
const lighting=process.argv.includes('--lighting')
const dir=process.env.HABITAT_OUT??(lighting?'artifacts/terrain/lighting':'artifacts/terrain/habitat')
await mkdir(dir,{recursive:true})
await build({mode:'production',logLevel:'error'})
const server=await preview({preview:{host:'127.0.0.1',port:Number(process.env.HABITAT_PORT??5358),strictPort:true},logLevel:'error'})
let browser
const shots=[],surfaces=[]
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await binary.executablePath(),
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const routes=ocean?['cruise','boost','brake']:lighting?[73,'saddle',34]:[73,'saddle',34,64,1,18,6,4,30,88,3,9]
  for(const route of routes){
    const seed=ocean?12:route==='saddle'?73:route
    const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.addInitScript(()=>{
      localStorage.setItem('blackout.paint.v1',JSON.stringify({pattern:'Original',scheme:'Ignition'}))
      let now=0,pending=[],paint=true
      window.requestAnimationFrame=f=>pending.push(f)
      Object.defineProperty(performance,'now',{value:()=>now})
      // Skip GPU submissions between photographs. This measures no FPS.
      const gl=WebGL2RenderingContext.prototype
      for(const name of ['drawElements','drawArrays']){
        const draw=gl[name]
        gl[name]=function(...args){if(paint)return draw.apply(this,args)}
      }
      window.tick=(ms,draw=true)=>{
        paint=draw
        now+=ms
        const batch=pending
        pending=[]
        for(const f of batch)f(now)
      }
    })
    await page.goto(server.resolvedUrls.local[0]+'?previewStats=1&seed='+seed+(low?'&quality=low':''),{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>{
      window.tick(16)
      return document.querySelector('#loading').hidden
    },null,{polling:25})
    if(lighting)await page.locator('#play').click()
    else await page.keyboard.press('Enter')
    async function fly(frames,key){
      if(key)await page.keyboard.down(key)
      await page.evaluate(n=>{for(let i=0;i<n;i++)window.tick(80,false)},frames)
      if(key)await page.keyboard.up(key)
    }
    async function capture(label){
      const matched=lighting&&['right','saddle','neck','chamber'].includes(label)
      if(matched){
        // A late worker reply can leave a sixth fine tile visible for one
        // frame. Adopt queued tiles at zero simulation time before comparing.
        await page.waitForFunction(()=>{
          window.tick(0,false)
          const {window:tiles,worker,phase}=window.blackoutTubePreview.snapshot()
          return phase!=='flying'||!worker.enabled||
            (tiles.refined===5&&worker.inFlight===null&&worker.queued===null&&worker.ready===null)
        },null,{polling:20,timeout:12000})
      }
      const state=await page.evaluate(()=>{
        window.tick(0)
        return window.blackoutTubePreview.snapshot()
      })
      const {phase,station,diameter,clearance,habitat,time,window:tiles,worker}=state
      console.log(seed,label,phase,habitat,'diameter',Math.round(diameter),'AGL',Math.round(clearance))
      assert.equal(phase,'flying')
      assert(clearance>0&&Math.abs(clearance+state.drawnHeight-state.elevation)<.01)
      assert.equal(worker.enabled,true)
      assert(tiles.detailed&&tiles.refined<=6&&tiles.resident<=21,JSON.stringify(tiles))
      if(lighting&&!matched)return state
      const file=seed+'-'+label+'.png'
      await page.screenshot({path:dir+'/'+file,timeout:90000})
      if(matched){
        assert.equal(tiles.refined,5)
        assert(state.sceneTriangles>0)
        surfaces.push({file,focus:tiles.focus,refined:tiles.refined,samples:tiles.samples,triangles:state.sceneTriangles})
      }
      const pose={file,seed,worldSpeed:state.worldSpeed,station,diameter,clearance,habitat,time}
      shots.push(lighting?
        {...pose,camera:state.camera,arc:state.arc,elevation:state.elevation,direction:state.direction,contact:state.drawnHeight,owner:tiles.owner}:
        {...pose,resident:tiles.resident,refined:tiles.refined,owner:tiles.owner})
      return state
    }
    if(ocean){
      // Normal Launch and controls through the first bend, then a dive
      // and pullout before the western shore. No pose injection.
      await page.keyboard.down('Shift')
      await fly(5,'w');await fly(28);await fly(4,'s');await fly(25)
      await page.keyboard.up('Shift')
      await fly(791);await fly(7,'s');await fly(73);await fly(6,'w')
      if(route==='cruise')await capture('estuary')
      await fly(40)
      const west=await capture(route+'-west')
      assert.equal(west.habitat,'ocean')
      if(route==='boost')await page.keyboard.down('Shift')
      if(route==='brake')await fly(10,'Space')
      let state=west
      for(const [name,goal] of [['open',7086000],['east',7320000],['land',7420000]]){
        while(state.station<goal){
          await fly(Math.min(10,Math.max(1,Math.floor((goal-state.station)/19500))))
          state=await page.evaluate(()=>window.blackoutTubePreview.snapshot())
          assert.equal(state.phase,'flying')
        }
        state=await capture(route+'-'+name)
        if(name==='land')assert.notEqual(state.habitat,'ocean')
        else assert.equal(state.habitat,'ocean')
      }
      if(route==='boost'){
        assert(state.worldSpeed>215000)
        await page.keyboard.up('Shift')
      }
    }else if(route==='saddle'){
      await fly(3,'w');await fly(4);await fly(6,'a');await fly(4)
      await capture('saddle')
      await fly(9,'d');await fly(3,'s');await fly(4);await fly(5,'a');await fly(15)
      await capture('merge')
    }else await capture('launch')
    if(route===73){
      await fly(13);await fly(5,'d');await capture('bank');await fly(4)
      await capture('right')
      await fly(10,'a');await fly(20)
      await capture('left')
    }
    if(seed===34){
      await page.keyboard.down('Shift')
      await fly(5,'w');await fly(28);await fly(4,'s');await fly(25)
      const fast=await capture('boost')
      assert(fast.worldSpeed>220000)
      assert.equal(await page.locator('#reserve').textContent(),'1%')
      assert.equal(await page.locator('.liquid').evaluate(node=>node.style.transform),'translateX(-99%)')
      await page.keyboard.up('Shift')
      await fly(8)
      const {survey:{turn,leg,wide}}=await capture('climb')
      for(const [label,target]of [['neck',turn-leg],['turn',turn],['exit',turn+leg],['chamber',wide]]){
        let z=await page.evaluate(()=>window.blackoutTubePreview.snapshot().station)
        while(z<target){
          await fly(Math.max(1,Math.min(32,Math.floor((target-z)/6200))))
          const next=await page.evaluate(()=>window.blackoutTubePreview.snapshot().station)
          assert(next>z,'Stopped before '+label)
          z=next
        }
        const s=await capture(label)
        if(label==='chamber')assert(s.diameter>1400000)
        else assert(s.diameter>=30000&&s.diameter<40000)
      }
    }
    if(seed===9){
      await page.keyboard.down('Shift')
      await fly(5,'w');await fly(28);await fly(4,'s');await fly(25)
      await page.keyboard.up('Shift')
      await fly(678)
      const islands=await capture('islands')
      assert.equal(islands.habitat,'archipelago')
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  if(lighting)await writeFile(dir+'/surfaces.json',JSON.stringify(surfaces,null,2)+'\n')
  await writeFile(dir+'/routes.json',JSON.stringify(shots,null,2)+'\n')
}finally{
  await browser?.close()
  await server.close()
}
