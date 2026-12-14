// Fixed normal, orbital-view, ceiling and contact routes through the actual Blackout menu and cameras.
import { mkdir,writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { build,createServer,preview } from 'vite'
import { chromium } from 'playwright-core'

const viewport={width:960,height:540}
const request=process.argv.slice(2)
const lowQuality=request.includes('--low')
const args=request.filter(arg=>arg!=='--low')
assert(request.length-args.length<=1,'Supply --low at most once')
const ceiling=args.length===1&&args[0]==='--ceiling'
const descent=args.length===1&&args[0]==='--descent'
const orbit=args.length===1&&args[0]==='--orbit'
const landscape=args.length===1&&args[0]==='--landscape'
const impacts=args.length===1&&args[0]==='--impacts'
assert(ceiling||descent||orbit||impacts||landscape||args.length<=8&&args.every(x=>/^\d{1,10}$/.test(x)&&Number(x)<=0xffffffff),
  'Supply up to eight unsigned 32-bit decimal seeds, --ceiling, --descent, --orbit, --landscape or --impacts, with optional --low')
const seeds=landscape?[2450242805,616,43819]:ceiling?[73]:(orbit||descent)?[73,43819]:impacts?[616,73]:args.length?args.map(Number):[987654,3721,43819]
const output=join(lowQuality?'artifacts/terrain/cylinder-low':'artifacts/terrain/cylinder',landscape?'landscape':ceiling?'ceiling':descent?'descent':orbit?'orbit':impacts?'impacts':args.length?'seeds-'+seeds.join('-'):'')
const pad=n=>String(n).padStart(2,'0')
const browserArgs=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
async function browserOptions(){
  if(process.env.CHROMIUM_PATH)return {executablePath:process.env.CHROMIUM_PATH}
  if(process.platform==='linux'&&process.arch==='x64'){
    const {default:binary}=await import('@sparticuz/chromium')
    return {executablePath:await binary.executablePath()}
  }
  return {channel:'chrome'}
}

// Vite's dev server can set NODE_ENV on first use. Build the actual
// release before opening the separate reference source loader.
process.env.NODE_ENV='production'
let reference,browser,server
try{
  await build({logLevel:'error',mode:'production'})
  reference=await createServer({server:{middlewareMode:true,hmr:false},logLevel:'error'})
  server=await preview({preview:{host:'127.0.0.1',port:5305,strictPort:true},logLevel:'error'})
  const {createCylinderTerrain}=await reference.ssrLoadModule('/rebuild/cylinderTerrain.ts')
  const {cylinderPilot}=await reference.ssrLoadModule('/rebuild/cylinderWorld.ts')
  const {findTraversalStart}=await reference.ssrLoadModule('/rebuild/cylinderTraversalStart.ts')
  const launch=field=>cylinderPilot(field,findTraversalStart(field))
  const {cylinderTraversalFlight:cylinderFlight,cylinderCeiling,cylinderPace,cylinderRadius}=await reference.ssrLoadModule('/rebuild/cylinderCoordinates.ts')
  const {advance}=await reference.ssrLoadModule('/rebuild/race.ts')
  const terrainBand=descent?(await reference.ssrLoadModule('/rebuild/cylinderClipmap.ts')).cylinderRenderBand:null
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({...await browserOptions(),args:browserArgs})
  const frames=[],contacts=[],descents=[],journeys=[]
  for(const [scenario,seed] of seeds.entries()){
    const page=await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.addInitScript(({seed,impacts})=>{
      const fixed=impacts?[12345,43819]:[0x4fae91b3,seed]
      const random=crypto.getRandomValues.bind(crypto)
      Object.defineProperty(crypto,'getRandomValues',{value:out=>{
        if(out instanceof Uint32Array&&out.length===1&&fixed.length){
          out[0]=fixed.shift()
          return out
        }
        return random(out)
      }})
      let now=0,pending=[]
      window.requestAnimationFrame=callback=>pending.push(callback)
      Object.defineProperty(performance,'now',{value:()=>now})
      window.captureCylinder=elapsed=>{
        now+=elapsed
        const callbacks=pending
        pending=[]
        for(const f of callbacks)f(now)
        return {ready:document.getElementById('loading').hidden,
          hud:!document.getElementById('hud').hidden,
          title:document.getElementById('title').textContent,
          detail:document.getElementById('detail').textContent,
          time:Number(document.getElementById('hud').dataset.flightSeconds),
          agl:Number(document.getElementById('agl').textContent),
          speed:Number(document.getElementById('velocity').textContent)}
      }
    },{seed,impacts})
    const url=new URL(server.resolvedUrls.local[0])
    if(impacts||landscape)url.searchParams.set('seed',String(seed))
    if(lowQuality)url.searchParams.set('quality','low')
    await page.goto(url.href,{waitUntil:'domcontentloaded'})
    const tick=dt=>page.evaluate(value=>window.captureCylinder(value),dt)
    let state
    for(let i=0;i<160;i++){
      state=await tick(16)
      if(state.ready)break
      await page.waitForTimeout(10)
    }
    assert.ok(state.ready,'Flight deck did not load')
    const buffer=await page.locator('canvas').evaluate(canvas=>[canvas.width,canvas.height])
    const ratio=lowQuality?.82:1
    assert.deepEqual(buffer,[Math.floor(viewport.width*ratio),Math.floor(viewport.height*ratio)])
    console.log('Graphics preset:',lowQuality?'low':'standard',buffer.join('×'))
    await page.keyboard.press('Enter')
    state=await tick(0)
    const field=createCylinderTerrain(seed),p=launch(field)
    const capture=async(label,pilot=p,world=seed)=>{
      const file=pad(frames.length+1)+'.png'
      // A software renderer may still be draining the long axial climb.
      const bytes=await page.screenshot({path:join(output,file),timeout:landscape||descent?180000:30000})
      frames.push({seed:world,label,file,bytes,time:pilot.time,agl:state.agl,speed:state.speed,x:pilot.x,y:pilot.y,z:pilot.z})
      console.log(file,label,'seed',world,state.agl+' m AGL')
    }
    const verify=()=>{
      assert.ok(state.hud)
      assert.equal(state.time,Number(p.time.toFixed(2)))
      assert.equal(state.agl,Math.round(field.terrain.agl(p.x,p.y,p.z)))
      assert.equal(state.speed,Math.round(p.speed))
      assert.equal(p.state,'flying')
    }
    verify()
    if(!landscape)await capture('Launch')
    const controls=new Set()
    const swap=async (key,code,down)=>{
      if(down){await page.keyboard.down(key);controls.add(code)}
      else{await page.keyboard.up(key);controls.delete(code)}
    }
    if(landscape){
      // Replay fixed key durations, not altitude-seeking controls. A new
      // shoreline must not move the camera to a more flattering viewpoint.
      let steps=0,minAgl=state.agl,peakSpeed=state.speed
      const fly=async(count,ms=80)=>{
        for(let i=0;i<count;i++){
          advance(p,controls,ms/1000,field.terrain,cylinderFlight)
          state=await tick(ms)
          verify()
          minAgl=Math.min(minAgl,state.agl)
          peakSpeed=Math.max(peakSpeed,state.speed)
          steps++
        }
      }
      const hold=async(key,count)=>{
        const code='Key'+key.toUpperCase()
        await swap(key,code,true)
        await fly(count)
        await swap(key,code,false)
      }
      // The short final steps hit the original capture times exactly.
      await fly(1,1)
      await capture('Launch')
      if(seed===2450242805){
        await swap('Shift','ShiftLeft',true)
        await hold('w',17)
        await fly(64)
        await hold('s',17)
        await swap('Shift','ShiftLeft',false)
        await fly(14)
        // This world starts closer to the axis in the 4× comparison.
        // Keep the two original observation times and steer for 320 ms.
        await hold('d',4)
        await fly(17)
        await fly(1,1)
        assert(state.agl>23000&&Math.abs(p.yaw)<.03)
        await capture('Down the axis / 10.64 s')
        await fly(91)
        await fly(1,8)
        assert(state.agl>23000&&peakSpeed===cylinderPace.nitroMax)
        await capture('Down the axis / 17.93 s')
      }else{
        await fly(8)
        await capture('Departure / 0.64 s')
        await hold('w',8)
        await fly(20)
        await hold('s',8)
        await fly(5)
        assert(state.agl>2500&&Math.abs(p.pitch)<.05)
        await capture('Level flight / 3.92 s')
      }
      journeys.push({seed,steps,minAgl,peakSpeed})
    }else if(impacts){
      const kind=scenario===0?'Terrain':'Water'
      // The higher 616 departure needs a longer turn before diving to land.
      // The lower 73 departure still meets the inlet on a shorter turn.
      const turn='d',code='KeyD',turnFrames=scenario===0?8:4,dive=scenario===0?22:12
      for(let i=0;i<90&&!p.impact;i++){
        if(i===0||i===turnFrames)await swap(turn,code,i===0)
        if(i===dive)await swap('s','KeyS',true)
        advance(p,controls,1/16,field.terrain,cylinderFlight)
        state=await tick(62.5)
        assert.equal(state.speed,Math.round(p.speed))
        assert.equal(state.agl,Math.round(Math.max(0,field.terrain.agl(p.x,p.y,p.z))))
        assert.equal(state.hud,!p.impact)
      }
      await swap('s','KeyS',false)
      assert(p.impact&&p.impact.water===(scenario!==0),'Expected the '+kind.toLowerCase()+' surface')
      for(let step=1;step<=32;step++){
        state=await tick(62.5)
        if(step===6)await capture(kind+' impact / animation')
      }
      assert.equal(state.title,kind+' impact')
      assert.equal(await page.getByRole('button',{name:'Copy world link',exact:true,includeHidden:true}).count(),0)
      await capture(kind+' impact / menu')
      await page.locator('#play').click()
      state=await tick(0)
      const restart=async(expected,label)=>{
        const next=createCylinderTerrain(expected),pilot=launch(next)
        assert(state.hud&&state.time===0)
        assert.equal(state.agl,Math.round(next.terrain.agl(pilot.x,pilot.y,pilot.z)))
        assert.equal(state.speed,Math.round(pilot.speed))
        await capture(label,pilot,expected)
        await page.keyboard.press('Escape')
        state=await tick(0)
        assert(!state.hud&&state.detail.endsWith('World '+expected))
        await page.keyboard.press('Escape')
        state=await tick(0)
        assert(state.hud&&state.time===0)
      }
      await restart(12345,kind+' / Fly again')
      await page.keyboard.press('r')
      state=await tick(0)
      await restart(43819,kind+' / R restart')
      contacts.push({seed,kind,seconds:p.time,point:p.impact.point.toArray(),speed:p.speed})
    }else if(orbit){
      const step=async(ms=80)=>{
        advance(p,controls,ms/1000,field.terrain,cylinderFlight)
        state=await tick(ms)
        verify()
      }
      const steps=async n=>{for(let i=0;i<n;i++)await step()}
      await steps(8)
      await capture('Chase before climb')
      // Both seeds already start above the old orbit band. Use matched
      // inputs for an 11.4 km climb relative to each elevated departure.
      const departure=p.y
      await swap('w','KeyW',true);await steps(8);await swap('w','KeyW',false)
      await steps(20)
      assert(Math.abs(p.y-departure-8600)<100&&state.agl>12000,'Climb above the near ridges')
      await swap('s','KeyS',true);await steps(8);await swap('s','KeyS',false)
      await steps(5)
      assert(Math.abs(p.y-departure-11400)<100&&state.agl>13000&&Math.abs(p.pitch)<.05)
      await capture('Level chase before Orbit')
      await page.keyboard.press('c')
      state=await tick(0)
      await page.mouse.move(335,390)
      await page.mouse.down({button:'middle'})
      await page.mouse.move(335,107)
      await page.mouse.up({button:'middle'})
      await steps(11)
      // Actual mouse input makes one turn without changing the aircraft's
      // direction. The pointer is lifted/repositioned between finite drags
      // so it never runs off the right edge of the browser.
      for(let turn=0;turn<8;turn++){
        await page.mouse.move(300,185)
        await page.mouse.down({button:'middle'})
        for(let i=1;i<=16;i++){
          await page.mouse.move(300+157*i/16,185)
          await step(1000/24)
        }
        await page.mouse.up({button:'middle'})
        assert(state.agl>2500&&Math.abs(p.pitch)<.05)
        await capture('Look up · Orbit '+(turn+1)+'/8')
      }
      assert(p.time>8&&p.time<14)
      for(const view of ['Cockpit','Return to chase']){
        await page.keyboard.press('c')
        state=await tick(0)
        verify()
        await capture(view+' after overhead Orbit')
      }
    }else if(ceiling||descent){
      const step=async(ms=80)=>{
        advance(p,controls,ms/1000,field.terrain,cylinderFlight)
        state=await tick(ms)
        verify()
      }
      const steps=async(n,ms=80)=>{for(let i=0;i<n;i++)await step(ms)}
      await swap('Shift','ShiftLeft',true)
      await swap('w','KeyW',true);await steps(17);await swap('w','KeyW',false)
      let middle=false
      for(let i=0;i<400&&p.y<cylinderCeiling-650;i++){
        await step()
        if(ceiling&&!middle&&p.y>18000){middle=true;await capture('Climb through the highlands')}
      }
      await swap('s','KeyS',true);await steps(17);await swap('s','KeyS',false)
      await steps(13)
      assert(p.y>cylinderCeiling-1000&&p.y<cylinderCeiling&&Math.abs(p.pitch)<.04)
      if(ceiling){
        await capture('Near ceiling / Chase')
        for(const view of ['Orbit','Cockpit','Chase']){
          await page.keyboard.press('c')
          state=await tick(0)
          verify()
          if(view!=='Chase')await capture('Near ceiling / '+view)
        }
      }
      for(let i=0;i<110&&state.agl<25500;i++)await step()
      assert(state.agl>=25500)
      // At full boost the jet moves 20 km per second. Give the descent
      // a level run-in and a shallower pitch to catch each detail switch.
      // 43819 needs a longer run-in so both sides of each detail switch
      // remain visible above the rising shoulders at this travel speed.
      if(descent&&seed===43819)await steps(20)
      const diveSteps=descent?5:10
      await swap('s','KeyS',true);await steps(diveSteps);await swap('s','KeyS',false)
      if(ceiling){
        for(let i=0;i<220&&p.y>33100;i++)await step()
        await swap('Shift','ShiftLeft',false)
        await swap('w','KeyW',true);await steps(10);await swap('w','KeyW',false)
        await steps(18)
        assert(p.y>=25500&&p.y<30000&&Math.abs(p.pitch)<.05)
        await capture('Recovered to '+Math.round(p.y/1000)+' km above shell')
      }else{
        const gates=[
          [24050,3,'Above the 23.7 km switch'],[23300,2,'Below the 23.7 km switch'],
          [12650,2,'Above the 12.3 km switch'],[11900,1,'Below the 12.3 km switch'],
          [5650,1,'Above the 5.3 km switch'],[5050,0,'Below the 5.3 km switch']
        ]
        const clearances=[]
        let band=terrainBand(state.agl,0),gate=0,low=Infinity
        for(let i=0;i<520&&gate<gates.length;i++){
          await step(40)
          const height=field.terrain.agl(p.x,p.y,p.z)
          band=terrainBand(height,band)
          low=Math.min(low,height)
          if(height<gates[gate][0]){
            const [,expected,label]=gates[gate]
            assert.equal(band,expected,label)
            assert.equal(state.speed,cylinderPace.nitroMax,label)
            await capture(label)
            clearances.push({label,band,agl:height,time:p.time,speed:p.speed})
            gate++
          }
        }
        assert(gate===gates.length)
        await swap('Shift','ShiftLeft',false)
        await swap('w','KeyW',true)
        for(let i=0;i<diveSteps;i++){await step();low=Math.min(low,state.agl)}
        await swap('w','KeyW',false)
        for(let i=0;i<22;i++){await step();low=Math.min(low,state.agl)}
        // Recover clear of the next ridge as well as leaving space at
        // the lowest point of this faster pass through a steeper world.
        assert(low>1200&&low<5200&&state.agl>3200&&Math.abs(p.pitch)<.05)
        assert(state.speed<cylinderPace.cruise+45)
        await page.keyboard.press('c')
        state=await tick(0)
        verify()
        await capture('Level recovery / Orbit')
        descents.push({seed,changes:clearances,minAgl:low,recoveredAgl:field.terrain.agl(p.x,p.y,p.z),seconds:p.time})
      }
    }else{
      for(let i=1;i<=86;i++){
        if(i===25)await swap('Shift','ShiftLeft',true)
        if(i===34||i===41)await swap('w','KeyW',i===34)
        if(i===69||i===74)await swap('q','KeyQ',i===69)
        advance(p,controls,.08,field.terrain,cylinderFlight)
        state=await tick(80)
        verify()
        if(i===24)await capture('Approach before boost')
        if(i===86)await capture('Boosted climb')
      }
    }
    assert.deepEqual(errors,[])
    await page.close()
  }

  const sheet=await browser.newPage({viewport:{width:1580,height:100},deviceScaleFactor:1})
  await sheet.setContent(`<!doctype html><meta charset="utf-8"><style>
    *{box-sizing:border-box}
    body{margin:0;padding:16px;background:#0a1324;color:#eff6fc;font:18px system-ui}
    header{margin-bottom:14px;font-size:26px;font-weight:800;letter-spacing:.04em}
    small{font:14px monospace;color:#a1d5e8}
    section{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
    figure{margin:0;background:#132139;border-radius:6px;overflow:hidden}
    img{display:block;width:100%;aspect-ratio:16/9}
    figcaption{padding:10px 12px;font-size:15px}
  </style><header>BLACKOUT / CYLINDER · 4× <small>${landscape?'LANDSCAPE / STOCK CHASE':ceiling?'CEILING & RECOVERY':descent?'DESCENT THROUGH DETAIL BANDS':orbit?'ORBIT / OVERHEAD':impacts?'CONTACT & RESTARTS':'STOCK CHASE'} · ${cylinderRadius/1000} km RADIUS · METRES ${lowQuality?'· LOW GRAPHICS':''}</small></header><section></section>`)
  for(const {bytes,...frame} of frames){
    await sheet.evaluate(async ({label,seed,png,agl,speed})=>{
      const fig=document.createElement('figure'),img=document.createElement('img'),cap=document.createElement('figcaption')
      img.src='data:image/png;base64,'+png
      await img.decode()
      cap.textContent=label+' / SEED '+seed+' / '+agl+' m AGL / '+speed+' m/s'
      fig.append(img,cap)
      document.querySelector('section').append(fig)
    },{...frame,png:bytes.toString('base64')})
  }
  await sheet.screenshot({path:join(output,'contact-sheet.png'),fullPage:true})
  await writeFile(join(output,'routes.json'),JSON.stringify({viewport,frames:frames.map(({bytes,...pose})=>pose),...(landscape?{journeys}:{}),...(impacts?{contacts}:{}),...(descent?{descents}:{})},null,2)+'\n')
  console.log('Saved '+frames.length+' production flight views and '+join(output,'contact-sheet.png'))
}finally{
  await browser?.close()
  await server?.close()
  await reference?.close()
}
