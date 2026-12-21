import { customize } from './customize'
import { makeImpact } from './impact'
import { flightSound } from './flightSound'
import * as T from 'three'
import { CameraSystem } from '../src/camera/CameraSystem'
import { createRacer } from './racer.ts'
import { advance, start, cruise, nitroMax } from './race.ts'
import { boostSeconds,habitatCruise,habitatNitro } from './habitatDynamics'
import { flightMetresPerSecond,worldMetres } from './scale'
import { selectRebuildWorld } from './worldSelection'

import { cylinderNearRange, cylinderPace, cylinderRadius, parseCylinderSeed } from './cylinderCoordinates'
const el = (id:string) => document.getElementById(id)!
const params=new URLSearchParams(location.search)
const oldCapture=import.meta.env.DEV&&(params.has('terrainShot')||params.get('biomeMap')==='1')
const selection=selectRebuildWorld(params.get('terrain'),import.meta.env.DEV,oldCapture)
const variableTube=selection==='variable-cylinder'
const isCylinder=variableTube||selection==='constant-cylinder'
// Keep existing shared preview links usable without a special build mode.
const previewLink=import.meta.env.DEV&&variableTube&&params.get('preview')==='variable-cylinder'
const place=previewLink?'Variable cylinder preview':'Random World'
document.title='Blackout · '+place
const lowQuality=isCylinder&&params.get('quality')==='low'
const cruiseSpeed=variableTube?habitatCruise:isCylinder?cylinderPace.cruise:cruise
let requestedWorld=isCylinder?parseCylinderSeed(params.get('seed')):undefined
const viewScaleKey='blackout.view-scale'
let reducedPixels=lowQuality
try{if(isCylinder&&!lowQuality)reducedPixels=localStorage.getItem(viewScaleKey)==='reduced'}catch{/* browsing without storage */}

el('stage').textContent='Preparing '+place
el('flight-world-label').textContent=previewLink?'Variable cylinder · preview':place
// Fetch the selected world while the loading screen paints and WebGL
// starts. The ordinary loading handler still owns any failure after that.
type CylinderModule=typeof import('./cylinderWorld')|typeof import('./cylinderTubePreviewWorld')
const pendingCylinder:Promise<CylinderModule>|null=isCylinder?(variableTube?import('./cylinderTubePreviewWorld'):import('./cylinderWorld')):null
void pendingCylinder?.catch(()=>{})
await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
const canvas = document.querySelector('canvas')!
function launchFailure(title:string,description:string,error:unknown):never{
  el('loading').dataset.loadError=''
  el('stage').textContent=title
  const help=el('loading-help')
  help.textContent=description
  help.hidden=false
  const retry=el('loading-retry')
  retry.hidden=false
  retry.onclick=()=>location.reload()
  retry.focus()
  throw error
}
function createRenderer():T.WebGLRenderer{
  try{
    return new T.WebGLRenderer({canvas,antialias:!lowQuality})
  }catch(error){
    return launchFailure('3D graphics unavailable','This browser couldn’t start 3D graphics. Reload to try again, or use a browser where WebGL 2 is available.',error)
  }
}
const renderer=createRenderer()
function worldChunk<T>(pending:Promise<T>):Promise<T>{
  return pending.catch(error=>{
    try{renderer.dispose()}catch{/* keep the loading error visible */}
    return launchFailure('Flight files couldn’t load','Reload Blackout to try fetching the flight files again.',error)
  })
}
const scene = new T.Scene()
const views = new CameraSystem(canvas)
views.attachToScene(scene)
// Keep the original inlet and both historical archipelago links playable.
const v2=selection==='archipelago'
// The horizontal clipmap footprint is unchanged, but the vertical
// separation of a summit and a valley can exceed the old 85 km plane.
views.camera.far=isCylinder ? cylinderNearRange : v2 ? 260000 : 85000
views.camera.updateProjectionMatrix()
const shot=import.meta.env.DEV && params.has('terrainShot')
  ? (await import('./terrainShots')).terrainShot(params.get('terrainShot'),v2,params.get('survey')==='regions') : null
// Keep the old terrain meshes and shaders available, but don't send
// them to players who launch the Cylinder.
const fallback=isCylinder?null:await worldChunk(Promise.all([
  import('./flightWorld'),
  v2?import('./archipelagoArt'):null,
  v2?null:import('./surfaces')
] as const))
const archipelago=fallback?.[1]??null,inletArt=fallback?.[2]??null
const atlas=archipelago?.createTerrainAtlas()
const stream=shot ? undefined : archipelago?.createTerrainStream()
const cylinder=pendingCylinder?(await worldChunk(pendingCylinder)).createCylinderWorld(scene,requestedWorld,params.get('cylinderWorkers')!=='off',lowQuality):null
const tubeLoader=variableTube&&cylinder&&'prime'in cylinder?cylinder:null
function tubeLoadingProgress(done:number,total:number){
  if((done===0||done%4===0||done===total)&&!el('loading').hasAttribute('data-waiting-for-graphics'))
    el('stage').textContent='Preparing terrain · '+done+'/'+total
}
if(tubeLoader)await worldChunk(tubeLoader.prime(tubeLoadingProgress))
const oldWorld=fallback?.[0].createFlightWorld(scene,shot?.seed,{
  landmarks:params.get('landmarks')==='1', field:stream?.createWorld ?? archipelago?.createArchipelago,
  createGrid:atlas?.createGrid
})??null
const world=cylinder?.world??oldWorld!
const daylight=archipelago?.daylight(world.seed)
const {terrain}=world
const updateSites=oldWorld?.updateSites
const burst=makeImpact(scene)
if(v2||isCylinder){burst.camera.far=views.camera.far;burst.camera.updateProjectionMatrix()}
const jet = createRacer()
const hangar=customize(jet.finish)
const jetKey=jet.finish.uniforms.habitatKey!.value as T.Vector4
scene.add(jet.mesh)
scene.add(new T.HemisphereLight(0xffeade,0xdf9b88,1.95))
const sun = new T.DirectionalLight(0xffce8a,3)
sun.position.set(-5,4,7)
scene.add(sun)
if(!isCylinder)scene.fog=new T.FogExp2(0xffc79b,0.00056)
let resized=true,frameQueued=false,frameReady=false,graphicsLost=renderer.getContext().isContextLost()
let windowFocused=document.hasFocus()
function queueFrame(){
  if(!frameReady||frameQueued||graphicsLost)return
  frameQueued=true
  requestAnimationFrame(now=>{frameQueued=false;frame(now)})
}
let surfaceWidth=-1,surfaceHeight=-1,surfaceRatio=0
function resize(force=false){
  if(graphicsLost)return
  const width=innerWidth,height=innerHeight,ratio=Math.min(devicePixelRatio,reducedPixels ? .82 : 1.5)
  if(!force&&width===surfaceWidth&&height===surfaceHeight&&ratio===surfaceRatio)return
  tubeLoader?.setReduced(reducedPixels)
  surfaceWidth=width;surfaceHeight=height;surfaceRatio=ratio
  resized=true
  // Setting the ratio and size separately clears the canvas twice.
  renderer.setDrawingBufferSize(width,height,ratio)
  views.resize(width,height)
  // A settled impact report redraws but no longer steps the animation.
  burst.resize(views.camera.aspect)
  queueFrame()
}
resize()
window.addEventListener('resize',()=>resize())

// Only the flat worlds use this shared stone/water grain field.
function createFallbackTexture(){
  const grain=new Uint8Array(256*256)
  let seed=73
  for(let i=0;i<grain.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    grain[i]=seed>>>24
  }
  const map=new T.DataTexture(grain,256,256,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}
const texture=isCylinder?null:createFallbackTexture()
const clock={value:0}
const focus={value:new T.Vector2()}
const vertexShader=archipelago?.atlasVertex ?? `
#ifdef GRID
  attribute vec3 coarse;
  attribute vec2 zones;
  attribute vec4 slopes;
  uniform vec2 focus;
  uniform float spacing;
#endif
varying vec3 world, slope;
varying float elevation;
varying vec3 province;
void main(){
  #ifdef GRID
    vec2 d=abs(position.xz-focus);
    float blend=smoothstep(20.,29.,max(d.x,d.y)/spacing);
    world=mix(position,coarse,blend);
    #ifndef RIVER
      vec2 arid=mod(zones,256.)/255.;
      vec2 uplift=floor(zones/256.)/255.;
      province=vec3(smoothstep(16e6,81e6,dot(world.xz,world.xz)),
        mix(arid.x,arid.y,blend),mix(uplift.x,uplift.y,blend));
    #endif
    slope=mix(vec3(slopes.x,16.,slopes.y),vec3(slopes.z,16.,slopes.w),blend);
  #else
    slope=normal;
    world=(modelMatrix*vec4(position,1.)).xyz;
  #endif
  elevation=world.y;
  #ifdef RIVER
    world.y=0.;
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
function surface(geometry:T.BufferGeometry,fragmentShader:string,defines={},step=0){
  const mesh = new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:{grain:{value:texture},clock,focus,spacing:{value:step},...daylight?.uniforms,...archipelago?.paintUniforms,...atlas?.layers.get(step)},
    defines:archipelago ? {...defines,ARCHIPELAGO:1}:defines,
    vertexShader, side:T.DoubleSide, fragmentShader:`
      varying vec3 world, slope;
      varying float elevation;
      varying vec3 province;
      uniform sampler2D grain;
      uniform float clock;
      float noiseAt(vec2 p){return texture2D(grain,p/256.).r-.5;}
      ${archipelago?.paintFragment ?? ''}
      ${archipelago?.atmosphere ?? inletArt?.inletAtmosphere ?? ''}
        ${fragmentShader}
      }`
  }))
  scene.add(mesh)
  return mesh
}
const sky=isCylinder?undefined:surface(new T.SphereGeometry(3400,48,24),archipelago?.skyShader ?? `
  vec3 col=mix(horizon,vec3(.17,.37,.62),smoothstep(-.05,.52,ray.y));
  col+=vec3(.6,.36,.13)*pow(glow,155.);
  col=mix(col,vec3(1.,.996,.85),smoothstep(.9991,.9993,glow));
  gl_FragColor=vec4(col,1.);
`)
if(sky){sky.material.depthWrite=false;sky.renderOrder=-2}
const terrainDiagnostics=import.meta.env.DEV && !variableTube && params.get('terrainStats')==='1'
  ? await import('./terrainStats') : null
const stats=!cylinder?terrainDiagnostics?.createTerrainStats(atlas?.bytes,stream?.stats):null
type StockCylinder=ReturnType<typeof import('./cylinderWorld').createCylinderWorld>
const cylinderStats=cylinder?terrainDiagnostics?.createCylinderStats((cylinder as StockCylinder).stats):null
const biomeMap=import.meta.env.DEV && v2 && !shot && params.get('biomeMap')==='1'
  ? (await import('./biomeMap')).createBiomeMap() : null
const levels=(oldWorld?.grids??[]).map(grid=>{
  const step=grid.step
  stats?.watch(grid.geo)
  const rock=surface(grid.geo,archipelago?.rockShader ?? inletArt!.rockShader,{GRID:1},step)
  const water=surface(grid.geo,archipelago?.waterShader ?? inletArt!.waterShader,{GRID:1,RIVER:1},step)
  rock.frustumCulled=water.frustumCulled=false
  return (x:number,z:number)=>{
    if(!grid.update(x,z))return
    water.visible=grid.geo.userData.wet
    rock.visible=grid.geo.userData.dry
  }
})
const keys=new Set<string>()
type Phase='burst'|'ready'|'pause'|ReturnType<typeof start>['state']
function launch(){
  if(cylinder)return cylinder.launch()
  const pilot=start()
  pilot.y=world.launchY
  return pilot
}
let p=launch(), phase:Phase='ready', last=performance.now()
let pendingHandoff: 'ready'|'flying'|null=null
let previewWaiting=false,previewPrepared=false,previewAfterGraphics:(()=>void)|null=null
let deckReturnTap: {time:number,x:number,y:number}|undefined
const manual=document.querySelector('dialog')!
const plan=el('plan'), deck=el('panel'), playButton=el('play')
const sound=flightSound(el('flight-sound') as HTMLButtonElement)
const scaleButton=el('view-scale') as HTMLButtonElement
function scaleLabel(){
  scaleButton.textContent='Screen detail · '+(reducedPixels?'Reduced':'Standard')
  scaleButton.setAttribute('aria-pressed',String(reducedPixels))
}
if(isCylinder){
  el('view-quality-line').hidden=false
  scaleLabel()
  scaleButton.addEventListener('click',()=>{
    reducedPixels=!reducedPixels
    try{localStorage.setItem(viewScaleKey,reducedPixels?'reduced':'standard')}catch{/* session preference still applies */}
    scaleLabel()
    resize()
  })
}
const objective=variableTube&&!import.meta.env.DEV
  ? 'No gravity or flight assist. You can fly through the centre. When you release boost or brake, the jet keeps its speed.'
  : 'A/D turn left and right. W/S pitch. Q/E roll.'
if(previewLink){
  const exit=document.createElement('button')
  exit.type='button';exit.id='exit-tube-preview';exit.textContent='Exit cylinder preview'
  exit.onclick=()=>{
    const url=new URL(location.href)
    for(const field of ['preview','previewStats','tileBuild','shape'])url.searchParams.delete(field)
    url.searchParams.set('terrain','constant')
    location.assign(url.href)
  }
  el('home').after(exit)
}
el('goal').textContent=objective
const hud=el('hud'), dial=el('dial')
function hudText(node:HTMLElement){
  let shown:number|string|undefined
  return (value:number|string)=>{
    if(value===shown)return
    shown=value
    node.textContent=String(value)
  }
}
const habitatFlight=cylinder?.flight.model==='habitat'
views.smoothTurns=habitatFlight
const lastFlightFrame=new T.Quaternion(),nextFlightFrame=new T.Quaternion(),flightFrameDelta=new T.Quaternion()
function transportFlightCamera(reset=false){
  if(!habitatFlight||!cylinder?.flight.frameAt)return
  cylinder.flight.frameAt(p,nextFlightFrame)
  if(reset)views.resetFlightReference()
  else views.transportFlightReference(flightFrameDelta.copy(nextFlightFrame).invert().multiply(lastFlightFrame))
  lastFlightFrame.copy(nextFlightFrame)
}
const maxBoost=habitatFlight?habitatNitro:isCylinder?cylinderPace.nitroMax:nitroMax
const showAltitude=hudText(el('agl')),showSpeed=hudText(el('velocity'))
const showDrive=hudText(el('drive')),showStatus=hudText(el('status'))
const travelScale=cylinder?.flight.travelScale??1
const metricSpeed=(speed:number)=>Math.round(flightMetresPerSecond(speed,travelScale))
const dialMax=isCylinder?maxBoost:cruise
const ticks=dial.querySelectorAll('.ticks span')
ticks[1]!.textContent=String(metricSpeed(dialMax/2))
ticks[2]!.textContent=String(metricSpeed(dialMax))
dial.toggleAttribute('data-wide-speed',metricSpeed(dialMax)>=100000)
let shownSeconds='',shownThrust=NaN,shownBurn:boolean|undefined
let measuredSpeed=0
const speedReading=()=>p.time>0?measuredSpeed:metricSpeed(p.speed)
const altitudeReading=(clearance=terrain.agl(p.x,p.y,p.z))=>Math.round(worldMetres(Math.max(0,clearance)))
if(tubeLoader&&params.get('previewStats')==='1'){
  const read=tubeLoader.snapshot
  Object.assign(window,{blackoutTubePreview:{snapshot:()=>({...read(),phase,camera:views.mode,
    station:p.z,arc:p.x,elevation:p.y,clearance:terrain.agl(p.x,p.y,p.z),speed:p.speed,
    worldSpeed:p.speed*(tubeLoader.flight.travelScale??1),time:p.time,direction:p.direction.toArray(),
    worldAttitude:(tubeLoader.flight.frameAt?.(p,new T.Quaternion())??new T.Quaternion()).multiply(p.attitude).toArray(),
    worldCamera:(tubeLoader.flight.frameAt?.(p,new T.Quaternion())??new T.Quaternion()).multiply(views.camera.quaternion).toArray(),
    impact:p.impact?{height:p.impact.point.y,drawnHeight:terrain.surface(p.impact.point.x,p.impact.point.z),water:p.impact.water}:null})}})
}
const reserve=el('reserve'),showReserve=hudText(reserve)
const tank=dial.querySelector<HTMLElement>('.liquid')!
let shownCharge=-1
if(habitatFlight){
  reserve.removeAttribute('aria-label')
  el('goal').textContent+=' Hold Left Shift for up to five seconds of boost. Release to recharge.'
}else el('goal').textContent+=' Hold Left Shift for unlimited nitro up to '+metricSpeed(maxBoost)+' m/s. Release to coast.'
if(habitatFlight)el('goal').textContent+=' Fly each bend by hand.'
else if(cylinder)el('goal').textContent+=' Follow the inside wall. Climb softens as you approach the centre.'

const graphicsNotice=el('graphics-notice'),graphicsMessage=el('graphics-message')
const graphicsRetry=el('graphics-retry'),hangarGraphics=el('hangar-graphics')
graphicsRetry.onclick=()=>location.reload()
function showGraphicsNotice(){
  graphicsNotice.hidden=false
  graphicsMessage.textContent=phase==='pause'
    ?'Waiting for 3D graphics. Your flight is paused.'
    :'Waiting for 3D graphics. Reload Blackout if they don’t return.'
  hangarGraphics.hidden=false
  hangarGraphics.textContent='Waiting for 3D graphics. Your paint choices are still selected.'
}
function showPanel(title:string,detail:string){
  const ready=phase==='ready'
  keys.clear()
  hud.hidden=true
  deck.hidden=false
  plan.hidden=!ready
  el('customize').hidden=!ready && phase!=='impact'
  el('report').hidden=ready
  el('restart').hidden=phase!=='pause'
  el('home').hidden=ready
  el('title').textContent=title
  el('tag').textContent=place+'  /  Free flight'
  const panelDetail=el('detail')
  const pickedWorld=ready&&requestedWorld!==undefined?`World ${requestedWorld} selected`:''
  panelDetail.textContent=pickedWorld&&detail?`${pickedWorld} · ${detail}`:pickedWorld||detail
  panelDetail.hidden=!panelDetail.textContent
  playButton.firstElementChild!.textContent=ready?'Launch flight':phase==='pause'?'Resume flight':'Fly again'
  if(graphicsLost){
    showGraphicsNotice()
    graphicsRetry.focus({preventScroll:true})
  }else playButton.focus({preventScroll:true})
  deck.scrollTop=0
}
function fly(resume=false,fromLaunch=false){
  // A second R/Enter before the new view appears belongs to the
  // same handoff, not to a second world.
  if(graphicsLost||pendingHandoff===phase||previewWaiting)return
  if(tubeLoader&&!resume&&!previewPrepared&&(!fromLaunch||requestedWorld===undefined||world.seed!==requestedWorld)){
    stageTubeLaunch(fromLaunch)
    return
  }
  burst.clear()
  keys.clear()
  phase='flying'
  if(!resume){
    pendingHandoff='flying'
    hangar.startFlight()
    if(cylinder&&fromLaunch&&requestedWorld!==undefined){
      // A seed link is drawn in the menu already. Keep its prepared
      // terrain, but start the flight and cameras like any other launch.
      if(world.seed!==requestedWorld)cylinder.world.restart(requestedWorld)
    }else if(!previewPrepared)world.restart()
    previewPrepared=false
    requestedWorld=undefined
    p=launch()
    daylight?.reset(world.seed)
    atlas?.adapt(0,0,1)
    updateTerrain(p.x,p.z)
    jet.mesh.visible=true
    pose()
    transportFlightCamera(true)
    views.setMode(views.mode,jet)
  }
  deck.hidden=true
  hud.hidden=false
  canvas.focus()
  sound.enter()
  last=performance.now()
  queueFrame()
}
function stageTubeLaunch(fromLaunch:boolean){
  previewWaiting=true
  keys.clear();sound.leave();pauseTerrainWork()
  hud.hidden=true
  const loading=el('loading')
  loading.hidden=false
  tubeLoadingProgress(0,33)
  void tubeLoader!.prepareRestart(fromLaunch?requestedWorld:undefined,tubeLoadingProgress).then(()=>{
    const finish=()=>{
      previewWaiting=false;previewPrepared=true;loading.hidden=true
      fly(false,fromLaunch)
    }
    if(graphicsLost)previewAfterGraphics=finish
    else finish()
  },()=>{
    loading.dataset.loadError=''
    el('stage').textContent='Terrain couldn’t prepare'
    const help=el('loading-help'),retry=el('loading-retry')
    help.textContent='Reload Blackout to try preparing the terrain again.'
    help.hidden=false;retry.hidden=false;retry.onclick=()=>location.reload()
    retry.focus()
  })
}
const worldReadout=()=>cylinder?`   ·   World ${world.seed}`:''
function pauseReadout(){return fmt(p.time)+'   ·   '+speedReading()+' m/s   ·   '+altitudeReading()+' m AGL'+worldReadout()}
function pauseTerrainWork(){
  // A stopped render loop won't reach move() to clear the queue itself.
  stream?.pause()
  cylinder?.pauseStreaming()
}
function pause(){
  if(phase!=='flying')return
  pauseTerrainWork()
  phase='pause'
  sound.leave()
  showPanel('Paused',pauseReadout())
}
function home(){
  if(phase!=='ready')pendingHandoff='ready'
  burst.clear()
  pauseTerrainWork()
  phase='ready'
  sound.leave()
  p=launch()
  jet.mesh.visible=true
  showPanel('',variableTube&&!import.meta.env.DEV?'':objective)
  queueFrame()
}
playButton.onclick=()=>fly(phase==='pause',phase==='ready')
el('restart').onclick=()=>fly()
el('home').onclick=event=>{
  deckReturnTap=event.detail>0?{time:event.timeStamp,x:event.clientX,y:event.clientY}:undefined
  home()
}
// The stopped-flight and launch buttons occupy different positions.
// A second tap at Main menu can land on Launch or Help on the new deck.
deck.addEventListener('click',event=>{
  if(phase!=='ready'||!deckReturnTap)return
  if(event.detail>0&&(event.detail>1||pendingHandoff==='ready'||event.timeStamp-deckReturnTap.time<=320)&&
    Math.hypot(event.clientX-deckReturnTap.x,event.clientY-deckReturnTap.y)<=18){
    event.preventDefault()
    event.stopPropagation()
    const focus=graphicsLost?graphicsRetry:playButton
    focus.focus({preventScroll:true})
  }else deckReturnTap=undefined
},true)
function help(){
  manual.showModal()
  manual.scrollTop=0
}
el('help').onclick=help
el('back').onclick=()=>manual.close()
window.addEventListener('blur',()=>{
  windowFocused=false
  pause()
})
window.addEventListener('focus',()=>{
  windowFocused=true
  queueFrame()
})
// A lost graphics context must not advance a plane the player cannot see.
function holdGraphics(){
  graphicsLost=true
  keys.clear()
  pause()
  const loading=el('loading')
  const duringImpact=phase==='burst'
  if((!loading.hidden||duringImpact)&&!loading.hasAttribute('data-load-error')){
    loading.dataset.waitingForGraphics=duringImpact?'impact':'startup'
    loading.hidden=false
    el('stage').textContent='Waiting for 3D graphics'
    const help=el('loading-help')
    help.textContent='Reload Blackout if graphics don’t return.'
    help.hidden=false
    const retry=el('loading-retry')
    retry.hidden=false
    retry.onclick=()=>location.reload()
    retry.focus()
  }else if(loading.hidden){
    showGraphicsNotice()
    // Move keyboard focus only if its old control is no longer usable.
    if(document.activeElement===playButton||document.activeElement===el('restart'))graphicsRetry.focus({preventScroll:true})
  }
  playButton.setAttribute('disabled','')
  el('restart').setAttribute('disabled','')
}
canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault()
  holdGraphics()
})
canvas.addEventListener('webglcontextrestored',()=>{
  graphicsLost=false
  const loading=el('loading')
  if(loading.hasAttribute('data-waiting-for-graphics')&&!loading.hasAttribute('data-load-error')){
    const resumeImpact=loading.dataset.waitingForGraphics==='impact'
    delete loading.dataset.waitingForGraphics
    el('stage').textContent='Preparing '+place
    el('loading-help').hidden=true
    el('loading-retry').hidden=true
    if(resumeImpact){
      // Resume the interrupted scene, not the startup path that opens Home
      // after the next frame. The contact and its world have already landed.
      loading.hidden=true
      canvas.focus({preventScroll:true})
    }
  }
  const returnToPlay=document.activeElement===graphicsRetry
  graphicsNotice.hidden=true
  hangarGraphics.hidden=true
  playButton.removeAttribute('disabled')
  el('restart').removeAttribute('disabled')
  if(returnToPlay&&!deck.hidden&&!hangar.dialog.open&&!manual.open)playButton.focus({preventScroll:true})
  if(previewAfterGraphics){
    const finish=previewAfterGraphics
    previewAfterGraphics=null;finish()
  }
  last=performance.now()
  resize(true)
})
// WebGL already exists while the world module is being fetched. Catch a
// loss during that gap, before the app’s listeners could receive it.
if(renderer.getContext().isContextLost())holdGraphics()
else if(graphicsLost){
  graphicsLost=false
  resize(true)
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)pause()
  else queueFrame()
})
el('customize').addEventListener('click',queueFrame)
hangar.dialog.addEventListener('close',()=>{resized=true;queueFrame()})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||hangar.dialog.open||manual.open||!el('loading').hidden)return
  if(e.repeat && e.code!=='Tab'){e.preventDefault();return}
  if(e.code==='Escape'){
    if(phase==='pause')fly(true)
    else pause()
  }else if(e.code==='KeyM')sound.toggle()
  else if(e.code==='KeyR')fly()
  else if(phase!=='flying'){
    // Keep native Enter/Space activation for links and buttons.
    if(e.code==='KeyH')help()
    else if(e.code==='Enter' && document.activeElement===document.body)playButton.click()
  }else if(e.code==='KeyC')views.toggleMode(jet)
  else{
    if(e.code==='Space')e.preventDefault()
    keys.add(e.code)
  }
})
function pose(){
  if(cylinder)jet.position.set(0,0,0)
  else jet.position.set(p.x,p.y,p.z)
  views.steeringLean=habitatFlight?p.lean:0
  jet.orientation.copy(p.hullPose)
  jet.velocity.copy(p.direction).multiplyScalar(p.speed)
  if(phase!=='ready')jet.animate(p.time,p.burning,cruiseSpeed)
}
const rotation=new T.Euler()
const fmt=(t:number)=>t.toFixed(2)+' s'
// Keep menu composition independent of the player's three camera rigs.
const portrait=new T.PerspectiveCamera(35,1,.1,views.camera.far)
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
reduceMotion.addEventListener('change',queueFrame)
// Share the exterior geometry and live paint, without moving the flight
// model or reviving its exhaust and impact effects after a crash.
function createStudio(){
  const room=new T.Scene()
  const model=jet.shell.clone()
  model.scale.copy(jet.mesh.scale)
  const layout=new T.Vector4()
  const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms:{layoutSize:{value:layout}},
    vertexShader:`varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 coord;
      uniform vec4 layoutSize;
      float grid(vec2 q){
        vec2 d=abs(fract(q+.5)-.5)/fwidth(q);
        return 1.-smoothstep(.0,1.,min(d.x,d.y));
      }
      void main(){
        vec2 p=(coord-layoutSize.zw)*layoutSize.xy;
        float r=length(p);
        vec3 paper=mix(vec3(.99,.998,1.),vec3(.73,.81,.88),smoothstep(.08,1.25,r));
        float ink=.055*grid(p*20.)+.095*grid(p*4.);
        float ring=1.-smoothstep(.0006,.003,abs(r-.51));
        float shadow=exp(-dot(p-vec2(.02,-.09),p-vec2(.02,-.09))*17.);
        gl_FragColor=vec4(paper-vec3(.66,.51,.36)*(ink+.18*ring+.38*shadow),1.);
      }`
  }))
  backdrop.frustumCulled=false
  backdrop.renderOrder=-1
  room.add(backdrop,model)
  return ()=>{
    const stacked=innerWidth<=700
    const span=stacked?Math.min(innerWidth*.77,innerHeight*.28):Math.min(innerWidth*.405,innerHeight*.68)
    const range=22*innerHeight/span
    layout.set(innerWidth/span,innerHeight/span,stacked?.5:.73,stacked?.84:.535)
    model.quaternion.setFromEuler(rotation.set(Math.atan2(.76,.65)-hangar.pose.elevation,hangar.pose.yaw,0,'XYZ'))
    portrait.position.set(0,range*.76,-range*.65)
    portrait.lookAt(0,0,0)
    portrait.setViewOffset(innerWidth,innerHeight,stacked?0:-innerWidth*.23,stacked?innerHeight*.34:innerHeight*.035,innerWidth,innerHeight)
    jetKey.set(0,0,0,-1)
    renderer.render(room,portrait)
  }
}
let drawStudio:ReturnType<typeof createStudio>|undefined
function titleView(now:number){
  const narrow=innerWidth<=720 && innerHeight>540
  const drift=reduceMotion.matches?0:Math.sin(now*.00032)
  const angle=-.13+.038*drift
  const compact=innerWidth<1020
  const distance=narrow?24*innerHeight/innerWidth:Math.max(18,(compact?48:43)*innerHeight/innerWidth)
  jet.position.y=cylinder?70:world.launchY+70
  jet.orientation.setFromEuler(rotation.set(-.015,angle-.86+.05*drift,.21,'YXZ'))
  portrait.position.set(-Math.sin(angle)*distance,jet.position.y+distance*.1,-Math.cos(angle)*distance)
  portrait.lookAt(jet.position)
  const shift=compact ? .238 : .205
  portrait.setViewOffset(innerWidth,innerHeight,narrow?0:-innerWidth*shift,narrow?innerHeight*.275:0,innerWidth,innerHeight)
  jet.animate(reduceMotion.matches?0:now*.001)
  return portrait
}
let lastHabitatStation=NaN
function updateTerrain(x:number,z:number,dt=0){
  if(cylinder){
    const timer=cylinderStats?performance.now():0
    if(phase==='flying'){
      const worldSpeed=p.speed*(cylinder.flight.travelScale??1)
      const vz=habitatFlight&&dt>0&&Number.isFinite(lastHabitatStation)?(z-lastHabitatStation)/dt:p.direction.z*worldSpeed
      cylinder.move(x,p.y,z,p.time,habitatFlight?undefined:p.direction.x*worldSpeed*cylinderRadius/(cylinderRadius-p.y),vz)
      lastHabitatStation=z
    }
    else cylinder.move(x,p.y,z,p.time)
    cylinderStats?.record(timer)
    return
  }
  const begin=stats ? performance.now() : 0
  if(phase==='flying')stream?.tick(x,z,p.direction.x*p.speed,p.direction.z*p.speed)
  else stream?.pause()
  if(atlas){
    if(phase==='flying')atlas.adapt(p.speed,terrain.agl(x,p.y,z),dt)
    else if(phase==='ready')atlas.adapt(0,0,1)
    atlas.move(x,z,focus.value)
  }else focus.value.set(x,z)
  updateSites?.(x,z)
  for(const update of levels)update(x,z)
  stats?.record(begin)
  biomeMap?.(world.seed,x,z)
}
function frame(now:number){
  if(graphicsLost||previewWaiting)return
  const dt=Math.min(.08,Math.max(0,(now-last)/1000))
  last=now
  if(hangar.dialog.open){
    drawStudio??=createStudio()
    drawStudio()
    if(!document.hidden&&windowFocused)queueFrame()
    return
  }
  if(!resized && phase!=='burst' && phase!=='ready' && phase!=='flying')return
  resized=false
  if(phase==='flying'){
    const started=p.time
    const path=advance(p,keys,dt,terrain,cylinder?.flight)
    if(p.time>started)measuredSpeed=Math.round(worldMetres(path)/(p.time-started))
    phase=p.state
    if(p.impact){
      phase='burst'
      sound.leave()
      keys.clear()
      hud.hidden=true
      jet.mesh.visible=false
      if(cylinder){
        cylinder.move(p.x,p.y,p.z,p.time)
        burst.begin(cylinder.crashAt(p.impact),p.direction,cylinder.floor)
      }else burst.begin(p.impact,p.direction,terrain.surface)
    }
  }
  pose()
  updateTerrain(p.x,p.z,dt)
  if(phase==='flying'){
    transportFlightCamera()
    views.update(jet,dt)
    // The existing sound was tuned to the old speed range. Preserve
    // its cruise note and reserve the higher wind for actual boost.
    const soundSpeed=!cylinder?p.speed:p.speed<=cruiseSpeed?p.speed*cruise/cruiseSpeed:
      cruise+(p.speed-cruiseSpeed)*(nitroMax-cruise)/(maxBoost-cruiseSpeed)
    sound.update(soundSpeed,p.burning,views.mode==='cockpit')
  }
  if(phase==='burst' && burst.update(dt)){
    phase='impact'
    showPanel(p.impact?.water?'Water impact':'Terrain impact',String(world.seed))
  }
  const camera=phase==='ready'?titleView(now):p.impact?burst.camera:views.camera
  atlas?.camera(camera.position)
  sky?.position.copy(camera.position)
  // Keep simulation time available to the external flight profiler without a visible clock.
  const seconds=p.time.toFixed(2)
  if(seconds!==shownSeconds){
    shownSeconds=seconds
    hud.dataset.flightSeconds=seconds
  }
  const clearance=terrain.agl(p.x,p.y,p.z)
  showAltitude(altitudeReading(clearance))
  cylinder?.shadeJet(phase==='flying'||phase==='pause'?clearance:Infinity,p.direction.x,p.direction.z,jetKey)
  clock.value=p.time
  showSpeed(speedReading())
  showDrive(p.burning?'Boost':keys.has('Space')?'Brake':(habitatFlight?Math.abs(p.speed-cruiseSpeed)>1:p.speed>cruiseSpeed+1)?'Coast':'Cruise')
  showStatus(p.burning?'Nitro':habitatFlight&&p.reserve<boostSeconds?'Recharging':'Nitro ready')
  if(habitatFlight){
    const charge=Math.ceil(p.reserve*100/boostSeconds)
    if(charge!==shownCharge){
      shownCharge=charge
      showReserve(charge+'%')
      tank.style.transform='translateX('+(charge-100)+'%)'
    }
  }
  const thrust=Math.min(1,p.speed/dialMax)
  if(thrust!==shownThrust){
    shownThrust=thrust
    dial.style.setProperty('--thrust',String(thrust))
  }
  if(p.burning!==shownBurn){
    shownBurn=p.burning
    dial.classList.toggle('burn',shownBurn)
  }
  if(cylinder)cylinder.draw(renderer,camera)
  else renderer.render(scene,camera)
  pendingHandoff=null
  if(!el('loading').hidden){
    el('loading').hidden=true
    home()
  }
  if(phase==='flying'||phase==='burst'||
    (phase==='ready'&&!document.hidden&&windowFocused&&!reduceMotion.matches))queueFrame()
}
if(import.meta.env.DEV && shot){
  // Freeze the ordinary renderer at time zero with the same world flags as free flight.
  // This separate lens never changes the three flight cameras.
  const camera=shot.camera(innerWidth/innerHeight,views.camera.far)
  jet.mesh.visible=false
  updateTerrain(shot.x,shot.z)
  atlas?.camera(camera.position)
  sky?.position.copy(camera.position)
  renderer.render(scene,camera)
  el('loading').hidden=true
  canvas.dataset.terrainShot=String(shot.id)
}else{
  frameReady=true
  queueFrame()
}
