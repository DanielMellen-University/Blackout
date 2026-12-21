// A production-browser regression check. No hooks ship in the game.
import assert from 'node:assert/strict'
import {build,preview} from 'vite'
import {chromium} from 'playwright-core'

const calibrated=(nominal)=>Math.round(nominal/10000*34.887)

process.env.NODE_ENV='production'
await build({logLevel:'error',mode:'production'})
const server=await preview({preview:{host:'127.0.0.1',port:5310,strictPort:true},logLevel:'error'})
async function browserOptions(){
  if(process.env.CHROMIUM_PATH)return {executablePath:process.env.CHROMIUM_PATH}
  if(process.platform==='linux'&&process.arch==='x64'){
    const {default:binary}=await import('@sparticuz/chromium')
    return {executablePath:await binary.executablePath()}
  }
  return {channel:'chrome'}
}
async function checkSavedHangarFocus(browser){
  const narrow=await browser.newPage({viewport:{width:854,height:480},reducedMotion:'reduce'})
  try{
    await narrow.addInitScript(()=>{
      localStorage.setItem('blackout.paint.v1',JSON.stringify({pattern:'Slipstream',scheme:'Midnight'}))
    })
    await narrow.goto(server.resolvedUrls.local[0]+'?seed=157',{waitUntil:'domcontentloaded'})
    await narrow.locator('#loading').waitFor({state:'hidden',timeout:20000})
    await narrow.keyboard.press('Tab')
    assert(await narrow.locator('#customize').evaluate(button=>button===document.activeElement))
    await narrow.keyboard.press('Enter')
    const chosen=narrow.locator('#patterns [aria-pressed=true]')
    assert.equal(await chosen.textContent(),'Slipstream')
    assert(await chosen.evaluate(button=>{
      const dialog=button.closest('dialog'),a=button.getBoundingClientRect(),b=dialog.getBoundingClientRect()
      const footer=dialog.querySelector('.actions').getBoundingClientRect()
      const target=document.elementFromPoint(a.x+a.width*.5,a.y+a.height*.5)
      return button===document.activeElement&&a.top>=b.top&&a.bottom<=footer.top&&button.contains(target)
    }),'Focused saved paint must be visible above the Hangar footer')
    assert.equal(await narrow.locator('#patterns button:visible').count(),12)
    assert.equal(await narrow.locator('#schemes button:visible').count(),12)
    await narrow.locator('#ptNext').press('Enter')
    assert.equal(await narrow.locator('#patterns button:visible').first().textContent(),'Voltage')
    await narrow.locator('#ctPrev').press('Enter')
    assert.equal(await narrow.locator('#schemes button:visible').count(),12)
    assert.equal(await chosen.textContent(),'Slipstream','Browsing changed the selected pattern')
    await narrow.locator('#ptPrev').press('Enter')
    await narrow.locator('#ctNext').press('Enter')
    assert.equal(await narrow.locator('#schemes [aria-pressed=true]').textContent(),'Midnight')
    const draft=narrow.locator('#patterns [data-choice="Kestrel"]')
    await draft.focus()
    await narrow.keyboard.press('Enter')
    assert.equal(await draft.getAttribute('aria-pressed'),'true')
    await narrow.keyboard.press('Escape')
    await narrow.keyboard.press('Enter')
    assert.equal(await chosen.textContent(),'Slipstream','Reopen kept the canceled paint draft')
    assert(await chosen.evaluate(button=>button===document.activeElement),'Reopen focused the canceled paint draft')
    await narrow.keyboard.press('Escape')
    await narrow.waitForFunction(()=>!document.getElementById('hangar').open&&document.activeElement.id==='customize',
      null,{polling:20,timeout:5000})
    assert.deepEqual(await narrow.evaluate(()=>JSON.parse(localStorage.getItem('blackout.paint.v1'))),
      {pattern:'Slipstream',scheme:'Midnight'})
  }finally{await narrow.close()}
}
async function checkEarlyGraphicsLoss(browser){
  const boot=await browser.newPage({viewport:{width:640,height:360},reducedMotion:'reduce'})
  const errors=[]
  boot.on('pageerror',e=>errors.push(e.message))
  let release
  const deferred=new Promise(resolve=>{release=resolve})
  const isCylinderChunk=url=>/\/assets\/cylinderWorld-[^/?]+\.js(?:\?|$)/.test(url)
  try{
    await boot.route(isCylinderChunk,async route=>{await deferred;await route.continue()})
    await boot.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        const gl=get.call(this,type,...args)
        if(type==='webgl2'&&gl&&!window.cylinderStartupGraphics){
          const ext=gl.getExtension('WEBGL_lose_context')
          window.cylinderStartupGraphics={supported:!!ext,lost:()=>gl.isContextLost(),
            lose:()=>ext?.loseContext(),restore:()=>ext?.restoreContext(),lossEvent:false}
          this.addEventListener('webglcontextlost',()=>{window.cylinderStartupGraphics.lossEvent=true})
        }
        return gl
      }
    })
    await boot.goto(server.resolvedUrls.local[0]+'?seed=73',{waitUntil:'commit'})
    await boot.waitForFunction(()=>!!window.cylinderStartupGraphics,null,{polling:25,timeout:20000})
    if(!await boot.evaluate(()=>window.cylinderStartupGraphics.supported)){
      console.log('Startup graphics-loss check skipped: this browser does not expose WEBGL_lose_context.')
      return
    }
    assert(await boot.locator('#loading').isVisible())
    await boot.keyboard.press('Enter')
    await boot.keyboard.press('Enter')
    await boot.keyboard.press('r')
    await boot.mouse.dblclick(320,234)
    assert(await boot.locator('#hud').evaluate(hud=>hud.hidden),'Rapid input launched flight behind the loader')
    await boot.evaluate(()=>window.cylinderStartupGraphics.lose())
    await boot.waitForFunction(()=>window.cylinderStartupGraphics.lost()&&window.cylinderStartupGraphics.lossEvent,null,{polling:25,timeout:12000})
    const loaded=boot.waitForResponse(r=>isCylinderChunk(r.url()),{timeout:15000})
    release()
    assert((await loaded).ok())
    await boot.getByText('Waiting for 3D graphics',{exact:true}).waitFor()
    assert(await boot.locator('#loading').isVisible())
    assert(await boot.locator('#play').isDisabled())
    assert(await boot.locator('#loading-retry').isVisible())
    assert(await boot.locator('#loading-retry').evaluate(e=>e===document.activeElement))
    await boot.keyboard.press('r')
    assert(await boot.locator('#hud').isHidden(),'Flight started without graphics')
    await boot.evaluate(()=>window.cylinderStartupGraphics.restore())
    await boot.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:25,timeout:18000})
    assert(!(await boot.locator('#play').isDisabled()))
    assert.equal(await boot.locator('#detail').textContent(),'World 73 selected')
    await boot.getByRole('button',{name:'Launch flight'}).click()
    await boot.waitForFunction(()=>!document.getElementById('hud').hidden,null,{polling:25,timeout:15000})
    assert.deepEqual(errors,[])
  }finally{
    release()
    await boot.close()
  }
}

let browser
try{
  browser=await chromium.launch({...await browserOptions(),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1,reducedMotion:'no-preference'})
  const errors=[],legacy=[]
  const copyWorldButton=page.getByRole('button',{name:'Copy world link',exact:true,includeHidden:true})
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
  page.on('request',request=>{if(/\/assets\/(?:inlet|flightWorld|surfaces|archipelagoArt)-[^/]+\.js/.test(request.url()))legacy.push(request.url())})
  await page.addInitScript(()=>{
    const smoke=window.cylinderSmoke={seedDraws:0,audioContexts:0,canvasWrites:0,hangarPointer:null,holdTiles:false,tileJobs:0,tileSeeds:[],tileReplies:[]}
    const receive=typeof Worker==='function'?Object.getOwnPropertyDescriptor(Worker.prototype,'onmessage'):null
    if(receive?.set){
      const send=Worker.prototype.postMessage
      Worker.prototype.postMessage=function(job,...rest){
        if(typeof job?.stride==='number'){smoke.tileJobs++;smoke.tileSeeds.push(job.seed)}
        return send.call(this,job,...rest)
      }
      Object.defineProperty(Worker.prototype,'onmessage',{...receive,set(listener){
        receive.set.call(this,listener&&function(event){
          if(smoke.holdTiles&&typeof event.data?.stride==='number')smoke.tileReplies.push(()=>listener.call(this,event))
          else listener.call(this,event)
        })
      }})
    }
    const nativeRandom=crypto.getRandomValues.bind(crypto),seed=[72,73,616]
    Object.defineProperty(crypto,'getRandomValues',{value:out=>{
      if(out instanceof Uint32Array&&out.length===1){
        smoke.seedDraws++
        if(seed.length){
          out[0]=seed.shift()
          return out
        }
      }
      return nativeRandom(out)
    }})
    if(typeof AudioContext==='function'){
      const Native=AudioContext
      window.AudioContext=class extends Native{
        constructor(...args){super(...args);smoke.audioContexts++}
      }
    }
    addEventListener('pointerdown',e=>{
      if(e.button<=2&&e.target instanceof HTMLElement&&e.target.id==='turntable')smoke.hangarPointer=e.pointerId
    },true)
    for(const key of ['width','height']){
      const d=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,key)
      Object.defineProperty(HTMLCanvasElement.prototype,key,{...d,set(value){
        if(this.getAttribute('aria-label')==='Flight view')smoke.canvasWrites++
        d.set.call(this,value)
      }})
    }
    let t=0,id=0,q=new Map(),observer,projectionAspect
    const gl=WebGL2RenderingContext.prototype,projections=new WeakSet()
    const getUniform=gl.getUniformLocation,uploadMatrix=gl.uniformMatrix4fv
    gl.getUniformLocation=function(program,name){
      const location=getUniform.call(this,program,name)
      if(location&&name==='projectionMatrix')projections.add(location)
      return location
    }
    gl.uniformMatrix4fv=function(location,transpose,values,...rest){
      if(projections.has(location))projectionAspect=values[5]/values[0]
      return uploadMatrix.call(this,location,transpose,values,...rest)
    }
    Object.defineProperty(performance,'now',{value:()=>t})
    window.requestAnimationFrame=f=>{q.set(++id,f);return id}
    window.cancelAnimationFrame=i=>q.delete(i)
    smoke.observe=()=>{
      observer=new MutationObserver(()=>{})
      observer.observe(document.getElementById('hud'),{subtree:true,childList:true})
    }
    smoke.tick=(ms=0)=>{
      t+=ms
      observer?.takeRecords()
      const frames=q;q=new Map()
      for(const f of frames.values())f(t)
      const el=id=>document.getElementById(id),hud=el('hud'),canvas=document.querySelector('canvas')
      return {ready:el('loading').hidden,visible:!document.hidden,queued:q.size,draws:frames.size,
        live:!hud.hidden,speed:+el('velocity').textContent,agl:+el('agl').textContent,
        drive:el('drive').textContent,time:hud.dataset.flightSeconds,
        title:el('title').textContent,detail:el('detail').textContent,
        hangar:el('hangar').open,captured:smoke.hangarPointer!==null&&el('turntable').hasPointerCapture(smoke.hangarPointer),
        canvas:[canvas.width,canvas.height],audio:smoke.audioContexts,projectionAspect,
        rewritten:(observer?.takeRecords()??[]).filter(r=>['velocity','drive'].includes(r.target.id)).length}
    }
  })
  await page.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'})
  const tick=(ms=0)=>page.evaluate(dt=>window.cylinderSmoke.tick(dt),ms)
  // A new habitat streams its launch tiles before handing the HUD to the
  // pilot. Wait for that handoff without advancing simulation time.
  const firstFlightFrame=async()=>{
    await page.waitForFunction(()=>!document.getElementById('hud').hidden,null,{polling:25,timeout:30000})
    return tick()
  }
  const loseGraphics=()=>page.evaluate(()=>{
    const ext=document.querySelector('canvas').getContext('webgl2')?.getExtension('WEBGL_lose_context')
    if(!ext)return false
    window.cylinderSmoke.restore=()=>ext.restoreContext()
    ext.loseContext()
    return true
  })
  const restoreGraphics=async()=>{
    await page.evaluate(()=>window.cylinderSmoke.restore())
    await page.waitForFunction(()=>document.getElementById('play').disabled===false,null,{polling:25,timeout:15000})
  }
  const deckRecovery=page.locator('#graphics-notice'),deckReload=deckRecovery.getByRole('button',{name:'Reload Blackout'})
  let state
  for(let i=0;i<190;i++){
    state=await tick(16)
    if(state.ready)break
    await page.waitForTimeout(10)
  }
  assert(state?.ready&&state.visible)
  assert.deepEqual(legacy,[],'Default Cylinder must not load the old worlds')
  assert.equal(state.detail,'')
  assert(await page.locator('#detail').isHidden())
  assert(await page.getByRole('button',{name:'How to play'}).isVisible())
  assert(await deckRecovery.isHidden())
  if(await loseGraphics()){
    await deckRecovery.waitFor()
    const launch=page.getByRole('button',{name:'Launch flight'})
    assert(await launch.isDisabled())
    assert(await deckReload.evaluate(e=>e===document.activeElement),'Disabled Launch left keyboard focus stranded')
    await page.keyboard.press('r')
    assert(!(await tick(100)).live)
    await restoreGraphics()
    assert(await deckRecovery.isHidden())
    assert(await launch.evaluate(e=>e===document.activeElement))
  }
  const emit=type=>page.evaluate(type=>window.dispatchEvent(new Event(type)),type)
  await emit('focus')
  assert.equal((await tick(16)).queued,1)
  await emit('blur')
  await tick(16)
  assert.equal((await tick(16)).draws,0,'Unfocused menu kept rendering')
  await emit('focus')
  assert.equal((await tick(16)).draws,1)
  await page.evaluate(()=>{
    const smoke=window.cylinderSmoke
    smoke.canvasWrites=0
    for(let i=0;i<12;i++)window.dispatchEvent(new Event('resize'))
  })
  assert.equal(await page.evaluate(()=>window.cylinderSmoke.canvasWrites),0,'Unchanged size reset the drawing buffer')
  await page.getByRole('button',{name:'Customize'}).click()
  state=await tick()
  assert(state.hangar)
  const box=await page.locator('#turntable').boundingBox()
  assert(box&&box.width>100&&box.height>100)
  const x=box.x+box.width*.48,y=box.y+box.height*.42
  await page.mouse.move(x,y);await page.mouse.down({button:'left'});await page.mouse.move(x+38,y-15)
  assert((await tick()).captured)
  await emit('blur');await tick()
  assert(!(await tick()).captured,'Hangar kept pointer capture after losing focus')
  await page.mouse.up({button:'left'});await emit('focus')
  for(const button of ['left','middle','right']){
    await page.mouse.move(x,y)
    await page.mouse.down({button})
    await page.mouse.move(x+38,y-15)
    assert((await tick()).captured,button+' did not capture the turntable')
    await page.mouse.up({button})
    assert(!(await tick()).captured,button+' did not release the turntable')
  }
  await page.locator('#ctPrev').press('Enter')
  const lastPaint=page.locator('#schemes button').last()
  const focused=()=>lastPaint.evaluate(node=>document.activeElement===node)
  const totalButtons=await page.locator('#hangar button').count()
  for(let tab=0;tab<totalButtons+1&&!await focused();tab++)await page.keyboard.press('Tab')
  assert(await focused(),'Could not select the last paint choice by keyboard')
  assert(await lastPaint.evaluate(node=>{
    const rect=node.getBoundingClientRect()
    const footer=document.querySelector('#hangar .actions').getBoundingClientRect()
    return rect.bottom<footer.top&&document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)?.closest('button')===node
  }),'Focused paint choice is behind the hangar footer')
  if(await loseGraphics()){
    const hangarStatus=page.locator('#hangar-graphics')
    await hangarStatus.waitFor()
    assert(await hangarStatus.evaluate(node=>{
      const box=node.getBoundingClientRect()
      return box.width>0&&box.height>0&&box.left>=0&&box.top>=0&&box.right<=innerWidth&&box.bottom<=innerHeight
    }),'Hangar recovery text scrolled outside the preview')
    assert(await focused(),'Graphics loss moved focus away from the paint choice')
    await page.keyboard.press('Enter')
    assert(await lastPaint.getAttribute('aria-pressed')==='true')
    await restoreGraphics()
    assert(await hangarStatus.isHidden()&&await page.locator('#hangar').isVisible())
    assert(await lastPaint.getAttribute('aria-pressed')==='true','Graphics recovery reset the paint draft')
  }
  await page.locator('#cancel').click()
  await page.evaluate(()=>{window.cylinderSmoke.holdTiles=true})
  await page.getByRole('button',{name:'Launch flight'}).click()
  state=await firstFlightFrame()
  assert(state.live&&state.speed===calibrated(10000)&&state.agl>0)
  assert.equal(state.audio,0,'Default flight should not allocate audio')
  await page.evaluate(()=>window.cylinderSmoke.observe())
  for(let i=0;i<24;i++){
    state=await tick(45)
    assert(state.live&&state.speed>=35&&state.speed<=50&&state.drive==='Accel')
    assert(state.rewritten<=1,'Only the changing speed should be rewritten')
  }
  await page.keyboard.down('Shift');for(let i=0;i<12;i++)state=await tick(45);await page.keyboard.up('Shift')
  assert(state.live&&state.speed>=68&&state.speed<=71&&state.drive==='Boost',JSON.stringify(state))
  assert.equal(await page.locator('#reserve,.tank,.fuel').count(),0)
  await page.keyboard.press('Escape')
  const pause=await tick()
  assert(!pause.live&&pause.detail==='Seed 73')
  const jobsAtPause=await page.evaluate(()=>window.cylinderSmoke.tileJobs)
  if(jobsAtPause){
    await page.waitForFunction(expected=>window.cylinderSmoke.tileReplies.length===expected,jobsAtPause,{polling:20,timeout:10000})
  }
  await page.evaluate(()=>{
    const smoke=window.cylinderSmoke
    smoke.holdTiles=false
    for(const deliver of smoke.tileReplies.splice(0))deliver()
  })
  assert.equal(await page.evaluate(()=>window.cylinderSmoke.tileJobs),jobsAtPause,'Paused flight kept sending terrain jobs')
  assert.equal(await copyWorldButton.count(),0,'Pause must not offer a copy-world action')
  assert.equal((await tick(1000)).time,pause.time)
  if(jobsAtPause)await page.evaluate(()=>{window.cylinderSmoke.holdTiles=true})
  await page.keyboard.press('Escape');state=await tick(16);assert(state.live)
  const beforeRestart=await page.evaluate(()=>window.cylinderSmoke.tileJobs)
  const heldOnRestart=beforeRestart-jobsAtPause
  if(jobsAtPause){
    assert.equal(heldOnRestart,jobsAtPause,'Terrain prediction did not restore both slots on Resume')
    await page.waitForFunction(expected=>window.cylinderSmoke.tileReplies.length===expected,heldOnRestart,{polling:20,timeout:10000})
  }
  const seedDraws=()=>page.evaluate(()=>window.cylinderSmoke.seedDraws)
  const drawsBeforeRestart=await seedDraws()
  await page.keyboard.press('r')
  await page.keyboard.press('r')
  state=await firstFlightFrame()
  assert.equal(await seedDraws(),drawsBeforeRestart+1,'Rapid R before the first flight frame generated two worlds')
  assert(state.live&&state.time==='0.00'&&state.speed===calibrated(10000)&&state.agl>0)
  if(jobsAtPause){
    assert.equal(await page.evaluate(()=>window.cylinderSmoke.tileJobs),beforeRestart,'Expected the previous world to have both prediction slots')
    const newSeeds=await page.evaluate(index=>{
      const smoke=window.cylinderSmoke
      smoke.holdTiles=false
      for(const deliver of smoke.tileReplies.splice(0))deliver()
      return smoke.tileSeeds.slice(index)
    },beforeRestart)
    assert.deepEqual(newSeeds,Array(heldOnRestart).fill(616),'Old worker replies did not release slots for the new world')
  }
  // An actual 160 ms frame advances 80 ms of flight. The speedometer
  // must account for the full elapsed interval without changing travel.
  state=await tick(160)
  assert.equal(state.time,'0.08')
  assert.equal(state.speed,18)
  await page.keyboard.press('Escape');state=await tick()
  assert(state.detail==='Seed 616')
  const beforeGuide=state
  await page.setViewportSize({width:854,height:480})
  await page.waitForFunction(()=>document.querySelector('canvas').width===854,null,{polling:25})
  await page.keyboard.press('h')
  const guideTitle=page.locator('#manual')
  assert(await guideTitle.evaluate(title=>{
    const guide=title.closest('dialog'),a=title.getBoundingClientRect(),b=guide.getBoundingClientRect()
    return guide.open&&guide.scrollTop===0&&document.activeElement===title&&
      a.height>0&&a.top>=b.top&&a.bottom<=b.top+guide.clientHeight
  }),'Keyboard focus must start on the visible guide title, not on an offscreen Back button')
  const rows=page.locator('dialog[open] .columns [tabindex]')
  assert.equal(await rows.count(),11)
  for(const row of await rows.all()){
    await page.keyboard.press('Tab')
    assert(await row.evaluate(node=>node.matches(':focus-visible')&&getComputedStyle(node).outlineStyle==='solid'))
  }
  await page.keyboard.press('Tab')
  assert(await page.locator('#back').evaluate(button=>document.activeElement===button))
  assert.equal(await page.locator('dialog[open] p, #flight-sound, #view-scale').count(),0)
  assert.deepEqual((await tick()).canvas,[854,480])
  await page.keyboard.press('Escape')
  state=await tick()
  assert(await guideTitle.evaluate(title=>!title.closest('dialog').open))
  assert(!state.live&&state.time===beforeGuide.time&&state.detail===beforeGuide.detail)
  assert(await page.locator('#play').evaluate(button=>document.activeElement===button))
  await page.setViewportSize({width:960,height:540})
  await page.waitForFunction(()=>document.querySelector('canvas').width===960,null,{polling:25})
  assert.deepEqual((await tick()).canvas,[960,540])
  if(await loseGraphics()){
    await deckRecovery.getByText('Waiting for 3D graphics. Your flight is paused.',{exact:true}).waitFor()
    assert(await page.getByRole('button',{name:'Resume flight'}).isDisabled())
    assert(await deckReload.isVisible())
    assert((await tick(1000)).detail==='Seed 616','Recovery hid the paused run data')
    await restoreGraphics()
    assert(await deckRecovery.isHidden())
    state=await tick()
    assert(!state.live&&state.detail==='Seed 616')
    assert.deepEqual(state.canvas,[960,540])
    await page.keyboard.press('Escape');assert((await tick()).live)

    await page.goto(server.resolvedUrls.local[0]+'?seed=616',{waitUntil:'domcontentloaded'})
    for(let i=0;i<190;i++){
      state=await tick(16)
      if(state.ready)break
      await page.waitForTimeout(10)
    }
    assert(state.ready)
    await page.getByRole('button',{name:'Launch flight'}).click()
    state=await tick()
    assert(state.live)
    // Same right turn and dive as the 8× land contact capture on 616.
    await page.keyboard.down('d')
    for(let i=0;i<90&&state.live;i++){
      if(i===4)await page.keyboard.up('d')
      if(i===12)await page.keyboard.down('s')
      state=await tick(62.5)
    }
    await page.keyboard.up('s')
    assert(!state.live&&await page.locator('#panel').isHidden(),'Did not reach the terrain impact animation')
    const contactTime=state.time
    assert(await loseGraphics())
    await page.getByText('Waiting for 3D graphics',{exact:true}).waitFor()
    assert(await page.locator('#loading-retry').evaluate(e=>e===document.activeElement))
    assert.equal((await tick(1000)).time,contactTime)
    await restoreGraphics()
    assert(await page.locator('#loading').isHidden())
    for(let i=0;i<42&&await page.locator('#panel').isHidden();i++)state=await tick(62.5)
    assert(state.title==='Terrain impact'&&state.time===contactTime&&state.detail==='616',
      'The impact report must show only the seed, including after graphics recovery')
    assert.equal(await copyWorldButton.count(),0,'Impact must not offer a copy-world action')
    for(const [width,height,bufferWidth] of [[1280,720,1280],[1060,360,1060],[960,540,960]]){
      await page.setViewportSize({width,height})
      await page.waitForFunction(expected=>document.querySelector('canvas').width===expected,bufferWidth,{polling:25,timeout:15000})
      const resizedImpact=await tick(0)
      assert.equal(resizedImpact.detail,state.detail,'Resizing changed the completed impact')
      assert.equal(resizedImpact.time,contactTime,'Resizing advanced the completed flight')
      assert(Math.abs(resizedImpact.projectionAspect-width/height)<1e-5,'Impact report kept the previous window aspect')
    }
    await page.locator('#customize').click()
    assert((await tick()).hangar)
    await page.keyboard.press('ArrowLeft')
    assert.equal((await tick()).time,contactTime)
    await page.locator('#cancel').click()
    assert.equal((await tick()).detail,state.detail)
    await page.getByRole('button',{name:'Fly again'}).press('Enter')
    state=await firstFlightFrame()
    assert(state.live&&state.time==='0.00')
  }else{
    console.log('Graphics-loss check skipped: this browser does not expose WEBGL_lose_context.')
  }
  if((await tick()).live)await page.keyboard.press('Escape')
  const home=page.getByRole('button',{name:'Main menu',exact:true})
  const homeBox=await home.boundingBox()
  assert(homeBox)
  const hx=homeBox.x+homeBox.width*.5,hy=homeBox.y+homeBox.height*.5
  const drawsBeforeHome=await seedDraws()
  await page.mouse.click(hx,hy)
  assert(await page.evaluate(([x,y])=>!!document.elementFromPoint(x,y)?.closest('button'),[hx,hy]),
    'Expected the Main menu position to overlap a deck button in this viewport')
  await page.mouse.click(hx,hy)
  state=await tick()
  assert(!state.live&&!state.hangar&&await page.locator('#manual').evaluate(e=>!e.closest('dialog').open),
    'The second Main menu click leaked onto a new deck control')
  assert.equal(await seedDraws(),drawsBeforeHome)
  assert(await page.locator('#play').evaluate(e=>e===document.activeElement))
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  state=await firstFlightFrame()
  assert(state.live,'Launch did not work once the deck appeared')
  assert.equal(await seedDraws(),drawsBeforeHome+1,'Two presses of Launch started two worlds')
  await page.keyboard.press('Escape')
  await home.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  state=await tick()
  assert(!state.live&&await page.locator('#panel').evaluate(e=>!e.hidden),
    'The second Main menu key activation launched a new flight before the deck appeared')
  assert.equal(await seedDraws(),drawsBeforeHome+1)
  assert.deepEqual(errors,[])
  await page.close()
  await checkEarlyGraphicsLoss(browser)
  await checkSavedHangarFocus(browser)
  console.log('Cylinder release smoke passed: default assets, background rendering, hangar drag, HUD, Pause/Resume, seed URL, no copy-world action, fresh restart during delayed terrain work, startup/deck/Hangar/impact graphics recovery, native impact report resizing, controls-only guide, saved Hangar focus, full detail and rapid deck handoffs.')
}finally{
  await browser?.close()
  await server.close()
}
