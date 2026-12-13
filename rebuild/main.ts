import * as T from 'three'
import { CameraSystem } from '../src/camera/CameraSystem'
import { createRacer } from './racer.ts'
import { setGroundHeightSampler } from '../src/world/ground'
import { advance, start, bed, river, gates, radius } from './race.ts'

import { ground, level, steps } from './inlet'
import { rockShader, waterShader } from './surfaces'
const free=new URLSearchParams(location.search).has('flight')
const groundAt=free?ground:bed
const el = (id:string) => document.getElementById(id)!
if(free){
  document.title='Blackout · Silver Inlet'
  document.querySelector('.brand')!.lastChild!.textContent='Silver Inlet'
  el('title').textContent='Silver Inlet'
  el('tag').textContent='Blackout  /  Free flight'
  el('detail').textContent='Explore the coast. Hold A or D to turn and release to keep your heading.'
  el('switch').textContent='Copper Narrows'
  el('switch').setAttribute('href','./')
  el('track').hidden=true
  el('track').style.display='none'
}
const canvas = document.querySelector('canvas')!
const renderer = new T.WebGLRenderer({canvas, antialias:true})
const scene = new T.Scene()
const views = new CameraSystem(canvas)
views.attachToScene(scene)
setGroundHeightSampler((x,z) => Math.max(0, groundAt(x,z)))
const jet = createRacer()
scene.add(jet.mesh)
scene.add(new T.HemisphereLight(0xffeade,0xdf9b88,1.95))
const sun = new T.DirectionalLight(0xffce8a,3)
sun.position.set(-5,4,7)
scene.add(sun)
scene.fog = new T.FogExp2(0xffc79b,0.00056)
function resize(){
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
  attribute vec3 coarse,coarseNormal;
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
    slope=mix(normal,coarseNormal,blend);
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
          veil=min(veil,1.);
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
let p=start(), phase='ready', last=performance.now(), best=Infinity
function play(){
  keys.clear()
  p=start()
  phase='racing'
  el('panel').hidden=true
  last=performance.now()
  pose()
  views.setMode(views.mode,jet)
}
function panel(title:string,detail:string){
  el('title').textContent=title
  el('tag').textContent=free?'Silver Inlet  /  Free flight':'Copper Narrows   /   '+p.cleared+' of 8 cleared'
  el('detail').textContent=detail
  el('play').textContent=phase==='pause'?'Resume ↵':'Fly again ↵'
  el('panel').hidden=false
}
function pause(){
  keys.clear()
  if(phase==='racing'){
    phase='pause'
    panel('Paused','Press Enter to resume or R to start over.')
  }
}
function action(){
  if(phase==='pause'){
    phase='racing'
    last=performance.now()
    el('panel').hidden=true
  }else if(phase!=='racing')play()
}
el('play').onclick=action
window.addEventListener('blur',pause)
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return
  if(['Space','Enter'].includes(e.code))e.preventDefault()
  if(e.repeat)return
  if(e.code==='Enter')action()
  else if(e.code==='KeyR')play()
  else if(e.code==='Escape')phase==='pause'?action():pause()
  else if(e.code==='KeyC')views.toggleMode(jet)
  else if(phase==='racing')keys.add(e.code)
})
function pose(){
  jet.position.set(p.x,p.y,p.z)
  jet.orientation.setFromEuler(rotation.set(-p.pitch,p.yaw,p.bank+p.roll,'YXZ'))
  jet.velocity.set(0,0,p.speed).applyQuaternion(jet.orientation)
  jet.animate(p.time)
}
const rotation=new T.Euler()
const fmt=(t:number)=>t.toFixed(2)+' s'
function frame(now:number){
  const dt=Math.min(.08,Math.max(0,(now-last)/1000))
  last=now
  if(phase==='racing'){
    advance(p,keys,dt,free?ground:undefined)
    phase=p.state
    if(phase==='finish'){
      best=Math.min(best,p.time)
      panel('Circuit complete',fmt(p.time)+'   ·   Session best '+fmt(best))
    }else if(phase!=='racing')panel(phase==='miss'?'Gate missed':'Terrain contact',fmt(p.time)+'   ·   R to retry')
  }
  pose()
  focus.value.set(p.x,p.z)
  for(const grid of levels)grid.update(p.x,p.z)
  views.update(jet,dt)
  sky.position.copy(views.camera.position)
  rings.forEach((ring,i)=>{
    ring.group.visible=i>=p.cleared && i<=p.cleared+1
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
  renderer.render(scene,views.camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
