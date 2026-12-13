import { customize } from './customize'
import { makeImpact } from './impact'
import * as T from 'three'
import { CameraSystem } from '../src/camera/CameraSystem'
import { createRacer } from './racer.ts'
import { setGroundHeightSampler } from '../src/world/ground'
import { advance, start, cruise, nitroSeconds, bed, river, gates, radius } from './race.ts'

import { ground, level, steps } from './inlet'
import { rockShader, waterShader } from './surfaces'
const free=new URLSearchParams(location.search).has('flight')
const groundAt=free?ground:bed
const el = (id:string) => document.getElementById(id)!
const place=free?'Silver Inlet':'Copper Narrows'
document.title='Blackout · '+place
el('stage').textContent='Preparing '+place
await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
const canvas = document.querySelector('canvas')!
const renderer = new T.WebGLRenderer({canvas, antialias:true})
const scene = new T.Scene()
const views = new CameraSystem(canvas)
views.attachToScene(scene)
setGroundHeightSampler((x,z) => Math.max(0, groundAt(x,z)))
const burst=free?makeImpact(scene):null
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
  attribute vec4 slopes;
  uniform vec2 focus;
  uniform float spacing;
#endif
varying vec3 world, slope;
varying float elevation;
void main(){
  #ifdef GRID
    vec2 d=abs(position.xz-focus);
    float blend=smoothstep(20.,29.,max(d.x,d.y)/spacing);
    world=mix(position,coarse,blend);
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
          float veil=.62*(1.-exp(-dist*.000108))+.46*smoothstep(10800.,18500.,dist);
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
// Spend the existing grid columns near the racing line. Adjacent tiles
// evaluate identical edge normals from the continuous collision surface.
const levels=free?steps.map(step=>{
  const grid=level(step)
  for(const mesh of [surface(grid.geo,rockShader,{GRID:1},step),surface(grid.geo,waterShader,{GRID:1,RIVER:1},step)]){
    mesh.frustumCulled=false
  }
  return grid
}):[]
if(!free)for(let tile=-2;tile<20;tile++){
  const geo=new T.PlaneGeometry(192,480,192,32)
  const pos=geo.attributes.position!
  const strip=new T.PlaneGeometry(48,480,48,32)
  const channel=strip.attributes.position!
  let waterIndex=0
  for(let j=0;j<pos.count;j++){
    const u=pos.getX(j), z=tile*480+240-pos.getY(j)
    const x=river(z)+u*6.5+Math.sign(u)*Math.max(0,Math.abs(u)-68)**2*2
    const y=bed(x,z)
    pos.setXYZ(j,x,y,z)
    geo.attributes.normal!.setXYZ(j,bed(x-8,z)-bed(x+8,z),16,bed(x,z-8)-bed(x,z+8))
    // Identical triangles on each bank make the depth tint meet the shoreline.
    if(Math.abs(u)<=24)channel.setXYZ(waterIndex++,x,y,z)
  }
  geo.normalizeNormals()
  surface(geo,`
    vec3 n=normalize(slope);
    vec2 plan=world.xz;
    float broad=noiseAt(plan*.012);
    vec2 face=vec2(world.z+world.x*.67,world.y+world.x*.23);
    float cuts=noiseAt(face*vec2(.084,.018))+.45*noiseAt(face*vec2(.27,.052));
    float grit=noiseAt(face*.52)+.45*noiseAt(plan*1.32);
    float layer=world.y+9.*sin(world.z*.007)+3.*sin(world.x*.026)+broad*7.+cuts*2.;
    float strata=noiseAt(vec2(layer*.115,world.z*.0018))+.38*noiseAt(vec2(layer*.63,1.));
    float light=dot(n,normalize(vec3(-.81,.46,.42)))+.22*cuts;
    float ledge=smoothstep(.64,.97,n.y);
    vec3 stone=mix(vec3(.53,.21,.16),vec3(1.,.62,.34),clamp(.43+strata+.34*broad,0.,1.));
    stone+=vec3(.22,.21,.16)*ledge;
    vec3 col=mix(vec3(.135,.109,.195)+stone*.28,stone,smoothstep(-.26,.83,light));
    col*=.91+.25*cuts+.19*grit+.16*broad;
    col+=.13*smoothstep(120.,410.,world.y);
    float sand=1.-smoothstep(2.,14.,world.y+3.*broad+grit);
    col=mix(col,vec3(.87,.55,.33)+.18*grit+.12*broad,sand);
    col*=.73+.27*smoothstep(0.,2.4,world.y);
    gl_FragColor=vec4(mix(col,horizon,haze),1.);
  `)
  surface(strip,`
    vec2 flow=world.xz+vec2(0.,clock*1.9);
    float curl=noiseAt(flow*.071);
    float ripples=noiseAt(flow*vec2(.21,.86)+curl)+.48*noiseAt(flow*vec2(.51,1.6)-clock);
    float depth=max(0.,-elevation);
    float shallow=1.-smoothstep(0.,6.,depth+curl);
    vec3 col=mix(vec3(.035,.205,.285),vec3(.19,.73,.65),shallow);
    col+=.085*ripples+.07*curl;
    col=mix(col,vec3(.56,.73,.81),.58*pow(1.-abs(ray.y),3.));
    vec3 wave=normalize(vec3(.08*curl,1.,.14*ripples));
    float glint=max(dot(reflect(ray,wave),lightDir),0.);
    col+=vec3(1.,.69,.36)*pow(glint,114.)*(.74+ripples);
    float foam=1.-smoothstep(.04,.39,depth+.4*ripples+.21*curl);
    gl_FragColor=vec4(mix(mix(col,vec3(.92,.97,.87),foam*.8),horizon,haze),1.);
  `,{RIVER:1})
}

const rim=new T.TorusGeometry(radius,3,8,96)
const edge=new T.TorusGeometry(radius,4.7,8,96)
const rings=(free?[]:gates).map(({x,y,z})=>{
  const group=new T.Group()
  const core=new T.Mesh(rim,new T.MeshBasicMaterial({color:0xffcf62,fog:false}))
  const outline=new T.Mesh(edge,new T.MeshBasicMaterial({color:0x482937,side:T.BackSide}))
  group.add(core,outline)
  group.position.set(x,y,z)
  scene.add(group)
  el('track').append(document.createElement('i'))
  return {group,core}
})

const keys=new Set<string>()
const boosting=()=>free?p.burning:keys.has('ShiftLeft')&&!keys.has('Space')
type Phase='burst'|'ready'|'pause'|ReturnType<typeof start>['state']
let p=start(free), phase:Phase='ready', last=performance.now(), best=Infinity
const manual=document.querySelector('dialog')!
const plan=el('plan'), deck=el('panel'), playButton=el('play')
const objective=free?'A/D turn toward the left/right wing. Q/E roll. W/S pitch. Shallow banks ease level after 5 seconds.':
  'Fly through all eight gold rings in order. Pale blue marks the next ring.'
el('goal').textContent=objective+(free?'':' Release a turn to straighten out.')
el('location').textContent=place
el('track').hidden=free
const dial=el('dial')
dial.hidden=!free
el('power').hidden=free
if(free)el('goal').textContent+=' Hold Left Shift for '+nitroSeconds+' s of nitro. Release to recharge in 20 s.'
const selected=el(free?'silver':'copper')
selected.setAttribute('aria-current','true')
selected.onclick=e=>{e.preventDefault();playButton.focus()}

function showPanel(title:string,detail:string){
  const ready=phase==='ready'
  keys.clear()
  el('hud').hidden=true
  deck.hidden=false
  plan.hidden=!ready
  el('customize').hidden=!ready
  el('report').hidden=ready
  el('restart').hidden=phase!=='pause'
  el('home').hidden=ready
  el('title').textContent=title
  el('tag').textContent=place+'  /  '+(free?'Free flight':p.cleared+' of 8 cleared')
  el('detail').textContent=detail
  playButton.firstElementChild!.textContent=ready?'Launch flight':phase==='pause'?'Resume flight':'Fly again'
  playButton.focus({preventScroll:true})
  deck.scrollTop=0
}
function fly(resume=false){
  burst?.clear()
  keys.clear()
  phase='racing'
  if(!resume){
    p=start(free)
    jet.mesh.visible=true
    pose()
    views.setMode(views.mode,jet)
  }
  deck.hidden=true
  el('hud').hidden=false
  canvas.focus()
  last=performance.now()
}
function pause(){
  if(phase!=='racing')return
  phase='pause'
  showPanel('Paused',fmt(p.time)+'   ·   '+el('speed').textContent+' kt   ·   '+el('agl').textContent+' m AGL')
}
function home(){
  burst?.clear()
  phase='ready'
  p=start(free)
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
  else if(phase!=='racing'){
    // Keep native Enter/Space activation for links and buttons.
    if(e.code==='KeyH')help()
    else if(e.code==='Enter' && document.activeElement===document.body)playButton.click()
    else if(phase==='ready' && ['ArrowUp','ArrowDown'].includes(e.code)){
      e.preventDefault()
      el(e.code==='ArrowUp'?'copper':'silver').focus()
    }
  }else if(e.code==='KeyC')views.toggleMode(jet)
  else{
    if(e.code==='Space')e.preventDefault()
    keys.add(e.code)
  }
})
function pose(){
  jet.position.set(p.x,p.y,p.z)
  if(free)jet.orientation.copy(p.hullPose)
  else jet.orientation.setFromEuler(rotation.set(-p.pitch,p.yaw,p.bank+p.roll,'YXZ'))
  jet.velocity.copy(p.direction).multiplyScalar(p.speed)
  if(phase!=='ready')jet.animate(p.time,boosting(),free?cruise:198)
}
const rotation=new T.Euler()
const fmt=(t:number)=>t.toFixed(2)+' s'
// Keep menu composition independent of the player's three camera rigs.
const portrait=new T.PerspectiveCamera(35,1,.1,views.camera.far)
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
function titleView(now:number){
  const narrow=innerWidth<=720 && innerHeight>540
  const drift=reduceMotion.matches?0:Math.sin(now*.00032)
  const angle=(free?-.13:.12)+.038*drift
  const compact=innerWidth<1020
  const distance=narrow?24*innerHeight/innerWidth:Math.max(18,(compact?48:43)*innerHeight/innerWidth)
  jet.position.y=free?208:270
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
function frame(now:number){
  const dt=Math.min(.08,Math.max(0,(now-last)/1000))
  last=now
  if(!resized && phase!=='burst' && phase!=='ready' && phase!=='racing'){
    requestAnimationFrame(frame)
    return
  }
  resized=false
  if(phase==='racing'){
    advance(p,keys,dt,free?ground:undefined)
    phase=p.state
    if(p.impact && burst){
      phase='burst'
      keys.clear()
      el('hud').hidden=true
      jet.mesh.visible=false
      burst.begin(p.impact,p.direction,ground)
    }else if(phase==='finish'){
      best=Math.min(best,p.time)
      showPanel('Circuit complete',fmt(p.time)+'   ·   Session best '+fmt(best))
    }else if(phase!=='racing')showPanel(phase==='miss'?'Gate missed':'Terrain contact',fmt(p.time)+'   ·   R to retry')
  }
  pose()
  focus.value.set(p.x,p.z)
  for(const grid of levels)grid.update(p.x,p.z)
  if(phase==='racing')views.update(jet,dt)
  if(phase==='burst' && burst?.update(dt,innerWidth/innerHeight)){
    phase='impact'
    showPanel(p.impact?.water?'Water impact':'Terrain impact',fmt(p.time)+'   ·   R to retry')
  }
  const camera=phase==='ready'?titleView(now):burst && p.impact?burst.camera:views.camera
  sky.position.copy(camera.position)
  rings.forEach((ring,i)=>{
    ring.group.visible=phase!=='ready' && i>=p.cleared && i<=p.cleared+1
    ring.core.material.color.set(i===p.cleared?0xffce55:0xc3edff)
    el('track').children[i]!.className=i<p.cleared?'done':i===p.cleared?'live':''
  })
  el('progress').textContent=free?'Free flight':p.cleared+' / 8 cleared'
  el('timer').textContent=fmt(p.time)
  el('mode').textContent=views.mode
  el('speed').textContent=String(Math.round(p.speed*1.944))
  el('agl').textContent=String(Math.round(p.y-Math.max(0,groundAt(p.x,p.z))))
  const gate=gates[p.cleared]
  if(free)el('guide').textContent=String((360-Math.round(p.yaw*180/Math.PI)%360)%360).padStart(3,'0')+'°'
  else if(gate){
    const dx=gate.x-p.x,dy=gate.y-p.y,dz=gate.z-p.z
    const cue=Math.abs(dx)<20?'•':dx>0?'◀':'▶'
    const climb=Math.abs(dy)<20?'':dy>0?' ↑':' ↓'
    el('guide').textContent=cue+'  GATE '+(p.cleared+1)+'  ·  '+Math.round(Math.hypot(dx,dy,dz))+' m'+climb
  }
  clock.value=p.time
  if(free){
    el('velocity').textContent=String(Math.round(p.speed))
    el('knots').textContent=el('speed').textContent+' KT'
    el('reserve').textContent=Math.round(p.charge*100)+'%'
    el('drive').textContent=p.burning?'Boost':keys.has('Space')?'Brake':p.speed>cruise+1?'Coast':'Cruise'
    el('status').textContent=p.depleted?'Release Shift':p.burning?'Nitro':p.charge<.999?'Recharging':'Nitro ready'
    dial.style.setProperty('--fill',String(p.charge))
    dial.style.setProperty('--thrust',String(Math.min(1,p.speed/cruise)))
    dial.classList.toggle('burn',p.burning)
  }
  el('power').classList.toggle('active',boosting())
  renderer.render(scene,camera)
  if(!el('loading').hidden){
    el('loading').hidden=true
    home()
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
