import { landmarks } from './landmarks'
import { customize } from './customize'
import { makeImpact } from './impact'
import * as T from 'three'
import { CameraSystem } from '../src/camera/CameraSystem'
import { createRacer } from './racer.ts'
import { setGroundHeightSampler } from '../src/world/ground'
import { advance, start, cruise, nitroMax, assistDelay } from './race.ts'

import { createGround, level, steps } from './inlet'
import { createTerrainQuery } from './terrainQuery'
import { rockShader, waterShader } from './surfaces'
const el = (id:string) => document.getElementById(id)!
const place='Random World'
document.title='Blackout · '+place
el('stage').textContent='Preparing '+place
await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
const canvas = document.querySelector('canvas')!
const renderer = new T.WebGLRenderer({canvas, antialias:true})
const scene = new T.Scene()
const views = new CameraSystem(canvas)
views.camera.far=85000
views.camera.updateProjectionMatrix()
views.attachToScene(scene)
const devParams=import.meta.env.DEV ? new URLSearchParams(location.search) : null
const shot=import.meta.env.DEV && devParams?.has('terrainShot')
  ? (await import('./terrainShots')).terrainShot(devParams.get('terrainShot')) : null
const worldSeed=shot?.seed ?? crypto.getRandomValues(new Uint32Array(1))[0]!
const height=createGround(worldSeed)
const {ground,update:updateSites}=landmarks(scene,worldSeed,height)
const terrain=createTerrainQuery(height,ground)
setGroundHeightSampler(terrain.surface)
const burst=makeImpact(scene)
const jet = createRacer()
const hangar=customize(jet.finish)
scene.add(jet.mesh)
scene.add(new T.HemisphereLight(0xffeade,0xdf9b88,1.95))
const sun = new T.DirectionalLight(0xffce8a,3)
sun.position.set(-5,4,7)
scene.add(sun)
scene.fog = new T.FogExp2(0xffc79b,0.00056)
let resized=true
function resize(){
  resized=true
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
  renderer.setSize(innerWidth,innerHeight,false)
  views.resize(innerWidth,innerHeight)
}
resize()
window.addEventListener('resize',resize)

// World-space sky, rock strata and ripples all use the same low sun.
// One repeatable, mipmapped grain field for both stone and water.
const grain=new Uint8Array(256*256)
let seed=73
for(let i=0;i<grain.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  grain[i]=seed>>>24
}
const texture=new T.DataTexture(grain,256,256,T.RedFormat)
texture.wrapS=texture.wrapT=T.RepeatWrapping
texture.magFilter=T.LinearFilter
texture.minFilter=T.LinearMipmapLinearFilter
texture.generateMipmaps=true
texture.needsUpdate=true
const clock={value:0}
const focus={value:new T.Vector2()}
const vertexShader = `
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
    uniforms:{grain:{value:texture},clock,focus,spacing:{value:step}}, defines,
    vertexShader, side:T.DoubleSide, fragmentShader:`
      varying vec3 world, slope;
      varying float elevation;
      varying vec3 province;
      uniform sampler2D grain;
      uniform float clock;
      float noiseAt(vec2 p){return texture2D(grain,p/256.).r-.5;}
      const vec3 lightDir = vec3(-.31,.135,.941);
      void main(){
        vec3 ray=normalize(world-cameraPosition);
        float glow=max(dot(ray,lightDir),0.);
        float haze=1.-exp(-dot(world-cameraPosition,world-cameraPosition)*.00000025);
        vec3 horizon=vec3(1.,.706,.54)+vec3(.17,.21,.18)*pow(glow,18.);
        #ifdef GRID
          float dist=length(world-cameraPosition);
          float veil=.40*(1.-exp(-dist*.00011))+.32*smoothstep(5000.,60000.,dist)+.29*smoothstep(64000.,74500.,dist);
          vec3 skyColor=mix(horizon,vec3(.17,.37,.62),smoothstep(-.05,.52,ray.y));
          vec3 air=mix(vec3(.61,.71,.84),skyColor,smoothstep(3000.,15600.,dist));
          // Pool scattered light below the peaks. Leave the nearest shore
          // and the outer skyline blend unchanged on both land and water.
          float basin=1.-smoothstep(80.,1050.,world.y);
          float layer=smoothstep(450.,3800.,dist)*(1.-smoothstep(8500.,15600.,dist));
          veil=min(1.,veil+layer*(.04+.21*basin));
          air=mix(air,vec3(.51,.64,.84)+vec3(.34,.105,-.045)*glow*glow*glow*glow,layer*.74);
        #endif
        ${fragmentShader}
      }`
  }))
  scene.add(mesh)
  return mesh
}
const sky=surface(new T.SphereGeometry(3400,48,24),`
  vec3 col=mix(horizon,vec3(.17,.37,.62),smoothstep(-.05,.52,ray.y));
  col+=vec3(.6,.36,.13)*pow(glow,155.);
  col=mix(col,vec3(1.,.996,.85),smoothstep(.9991,.9993,glow));
  gl_FragColor=vec4(col,1.);
`)
sky.material.depthWrite=false
sky.renderOrder=-2
const stats=import.meta.env.DEV && devParams?.get('terrainStats')==='1'
  ? (await import('./terrainStats')).createTerrainStats() : null
const levels=steps.map(step=>{
  const grid=level(step,worldSeed)
  stats?.watch(grid.geo)
  const rock=surface(grid.geo,rockShader,{GRID:1},step)
  const water=surface(grid.geo,waterShader,{GRID:1,RIVER:1},step)
  rock.frustumCulled=water.frustumCulled=false
  return (x:number,z:number)=>{
    if(!grid.update(x,z))return
    water.visible=grid.geo.userData.wet
    rock.visible=grid.geo.userData.dry
  }
})
const keys=new Set<string>()
type Phase='burst'|'ready'|'pause'|ReturnType<typeof start>['state']
let p=start(), phase:Phase='ready', last=performance.now()
const manual=document.querySelector('dialog')!
const plan=el('plan'), deck=el('panel'), playButton=el('play')
const objective='A/D turn left and right. W/S pitch. Q/E roll. Shallow banks ease level after '+assistDelay+' seconds.'
el('goal').textContent=objective
const hud=el('hud'), dial=el('dial')
const speedReading=()=>Math.round(p.speed)
const altitudeReading=()=>Math.round(Math.max(0,terrain.agl(p.x,p.y,p.z)))
el('goal').textContent+=' Hold Left Shift for unlimited nitro up to '+nitroMax+' m/s. Release to coast.'

function showPanel(title:string,detail:string){
  const ready=phase==='ready'
  keys.clear()
  hud.hidden=true
  deck.hidden=false
  plan.hidden=!ready
  el('customize').hidden=!ready
  el('report').hidden=ready
  el('restart').hidden=phase!=='pause'
  el('home').hidden=ready
  el('title').textContent=title
  el('tag').textContent=place+'  /  Free flight'
  el('detail').textContent=detail
  playButton.firstElementChild!.textContent=ready?'Launch flight':phase==='pause'?'Resume flight':'Fly again'
  playButton.focus({preventScroll:true})
  deck.scrollTop=0
}
function fly(resume=false){
  burst.clear()
  keys.clear()
  phase='flying'
  if(!resume){
    p=start()
    jet.mesh.visible=true
    pose()
    views.setMode(views.mode,jet)
  }
  deck.hidden=true
  hud.hidden=false
  canvas.focus()
  last=performance.now()
}
function pause(){
  if(phase!=='flying')return
  phase='pause'
  showPanel('Paused',fmt(p.time)+'   ·   '+speedReading()+' m/s   ·   '+altitudeReading()+' m AGL')
}
function home(){
  burst.clear()
  phase='ready'
  p=start()
  jet.mesh.visible=true
  showPanel('',objective)
}
playButton.onclick=()=>fly(phase==='pause')
el('restart').onclick=()=>fly()
el('home').onclick=home
function help(){
  manual.showModal()
  manual.scrollTop=0
}
el('help').onclick=help
el('back').onclick=()=>manual.close()
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||hangar.dialog.open||manual.open||!el('loading').hidden)return
  if(e.repeat && e.code!=='Tab'){e.preventDefault();return}
  if(e.code==='Escape'){
    if(phase==='pause')fly(true)
    else pause()
  }else if(e.code==='KeyR')fly()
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
  jet.position.set(p.x,p.y,p.z)
  jet.orientation.copy(p.hullPose)
  jet.velocity.copy(p.direction).multiplyScalar(p.speed)
  if(phase!=='ready')jet.animate(p.time,p.burning,cruise)
}
const rotation=new T.Euler()
const fmt=(t:number)=>t.toFixed(2)+' s'
// Keep menu composition independent of the player's three camera rigs.
const portrait=new T.PerspectiveCamera(35,1,.1,views.camera.far)
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
function titleView(now:number){
  const narrow=innerWidth<=720 && innerHeight>540
  const drift=reduceMotion.matches?0:Math.sin(now*.00032)
  const angle=-.13+.038*drift
  const compact=innerWidth<1020
  const distance=narrow?24*innerHeight/innerWidth:Math.max(18,(compact?48:43)*innerHeight/innerWidth)
  jet.position.y=208
  jet.orientation.setFromEuler(rotation.set(-.015,angle-.86+.05*drift,.21,'YXZ'))
  portrait.position.set(-Math.sin(angle)*distance,jet.position.y+distance*.1,-Math.cos(angle)*distance)
  portrait.lookAt(jet.position)
  if(hangar.dialog.open){
    const stacked=innerWidth<=700
    const span=stacked?Math.min(innerWidth*.77,innerHeight*.28):Math.min(innerWidth*.405,innerHeight*.68)
    const range=22*innerHeight/span
    jet.orientation.setFromEuler(rotation.set(Math.atan2(.76,.65)-hangar.pose.elevation,hangar.pose.yaw,0,'XYZ'))
    portrait.position.set(0,jet.position.y+range*.76,-range*.65)
    portrait.lookAt(jet.position)
    portrait.setViewOffset(innerWidth,innerHeight,stacked?0:-innerWidth*.23,stacked?innerHeight*.34:innerHeight*.035,innerWidth,innerHeight)
    jet.animate(0)
    return portrait
  }
  const shift=compact ? .238 : .205
  portrait.setViewOffset(innerWidth,innerHeight,narrow?0:-innerWidth*shift,narrow?innerHeight*.275:0,innerWidth,innerHeight)
  jet.animate(reduceMotion.matches?0:now*.001)
  return portrait
}
function updateTerrain(x:number,z:number){
  const begin=stats ? performance.now() : 0
  focus.value.set(x,z)
  updateSites(x,z)
  for(const update of levels)update(x,z)
  stats?.record(begin)
}
function frame(now:number){
  const dt=Math.min(.08,Math.max(0,(now-last)/1000))
  last=now
  if(!resized && phase!=='burst' && phase!=='ready' && phase!=='flying'){
    requestAnimationFrame(frame)
    return
  }
  resized=false
  if(phase==='flying'){
    advance(p,keys,dt,terrain)
    phase=p.state
    if(p.impact){
      phase='burst'
      keys.clear()
      hud.hidden=true
      jet.mesh.visible=false
      burst.begin(p.impact,p.direction,terrain.surface)
    }
  }
  pose()
  updateTerrain(p.x,p.z)
  if(phase==='flying')views.update(jet,dt)
  if(phase==='burst' && burst.update(dt,innerWidth/innerHeight)){
    phase='impact'
    showPanel(p.impact?.water?'Water impact':'Terrain impact',fmt(p.time)+'   ·   R to retry')
  }
  const camera=phase==='ready'?titleView(now):p.impact?burst.camera:views.camera
  sky.position.copy(camera.position)
  // Keep simulation time available to the external flight profiler without a visible clock.
  hud.dataset.flightSeconds=p.time.toFixed(2)
  el('agl').textContent=String(altitudeReading())
  clock.value=p.time
  el('velocity').textContent=String(speedReading())
  el('drive').textContent=p.burning?'Boost':keys.has('Space')?'Brake':p.speed>cruise+1?'Coast':'Cruise'
  el('status').textContent=p.burning?'Nitro':'Nitro ready'
  dial.style.setProperty('--thrust',String(Math.min(1,p.speed/cruise)))
  dial.classList.toggle('burn',p.burning)
  renderer.render(scene,camera)
  if(!el('loading').hidden){
    el('loading').hidden=true
    home()
  }
  requestAnimationFrame(frame)
}
if(import.meta.env.DEV && shot){
  // Freeze the ordinary renderer at time zero with its real terrain and sites.
  // This separate lens never changes the three flight cameras.
  const camera=shot.camera(innerWidth/innerHeight,views.camera.far)
  jet.mesh.visible=false
  updateTerrain(shot.x,shot.z)
  sky.position.copy(camera.position)
  renderer.render(scene,camera)
  el('loading').hidden=true
  canvas.dataset.terrainShot=String(shot.id)
}else{
  requestAnimationFrame(frame)
}
