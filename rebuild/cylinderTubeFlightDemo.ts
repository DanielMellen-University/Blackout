/** Opt-in, finite survey flight. Nothing here is loaded on normal Launch. */
import * as T from 'three'
import { cylinderPace,cylinderRadius,cylinderStep,cylinderTraversalScale,parseCylinderSeed } from './cylinderCoordinates'
import { createCylinderTerrain } from './cylinderTerrain'
import { createTubeProfile,tubePoint,type TubeMode } from './cylinderTubeProfile'
import { buildTubeLattice,createTubeSurface } from './cylinderTubeSurface'
import { createTubeFlight } from './cylinderTubeFlight'
import { createTubeScenery } from './cylinderTubeScenery'
import { createRacer } from './racer'
import { advance,start } from './race'

const el=<ElementType extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id)! as ElementType
const params=new URLSearchParams(location.search),seed=parseCylinderSeed(params.get('seed'))??616
const choice=params.get('shape'),shape:TubeMode=choice==='radius'||choice==='bend'||choice==='fixed'?choice:'twist'
const profile=createTubeProfile(seed,shape),field=createCylinderTerrain(seed),bay=profile.chamber(0)
const launchSite=params.get('start')==='wide'?'wide':params.get('start')==='neck'?'neck':'approach'
const home=bay.start+bay.length*(launchSite==='wide'?.5:launchSite==='neck'?0:.27),reference=Math.floor(home/cylinderStep)
const culling=params.get('rows')!=='all'
const origin=tubePoint(profile.section(home),field.launchArc/cylinderRadius,22000)
const rows=[0]
let offset=0
for(const [n,step]of [[36,128],[38,512],[61,1024],[89,4096]] as const){
  for(let i=0;i<n;i++){offset+=step;rows.push(offset)}
}
const stations=[...rows.slice(1).reverse().map(r=>reference-r),...rows.map(r=>reference+r)]
const lattice=buildTubeLattice(profile,field,stations,128,origin,home),surface=createTubeSurface(profile,lattice)
const {terrain}=surface,space=createTubeFlight(profile,origin)
const scenery=createTubeScenery(lattice),aircraft=new T.Scene(),jet=createRacer()
aircraft.add(jet.mesh)
const canvas=el<HTMLCanvasElement>('sky'),renderer=new T.WebGLRenderer({canvas,antialias:true})
renderer.autoClear=false;renderer.setClearColor(0xcbdced,1)
renderer.setPixelRatio(Math.min(devicePixelRatio,1.25))
const camera=new T.PerspectiveCamera(64,1,.12,5000),farCamera=new T.PerspectiveCamera()
const pos=new T.Vector3(),aim=new T.Vector3(),up=new T.Vector3(),right=new T.Vector3(),forward=new T.Vector3(),look=new T.Vector3()
const axes=new T.Matrix4(),cameraPose={x:0,y:0,z:0}
const meters=(n:number)=>Math.round(n).toLocaleString('en-CA')+' m'
const kms=(n:number)=>(n*.001).toFixed(1)+' km'
const keys=new Set<string>(),controls=new Set(['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','ShiftLeft','Space'])
const launch=el<HTMLButtonElement>('launch'),reset=el<HTMLButtonElement>('reset')
let p=pilot(),state:'ready'|'flying'|'paused'|'impact'|'limit'|'error'='ready',dirty=true,last=0,status='Ready · isolated flight preview'
let sceneryTriangles=0
const distanceLimit=620000
function pilot(){
  const q=start(cylinderPace.cruise)
  q.x=field.launchArc;q.z=home
  q.y=Math.max(18000,terrain.surface(q.x,q.z)+5500)
  q.attitude.setFromAxisAngle(new T.Vector3(0,1,0),.115)
  q.hullPose.copy(q.attitude);q.direction.set(0,0,1).applyQuaternion(q.attitude)
  return q
}
function stamp(){
  el('world').textContent='World '+seed+' · '+shape+' geometry · '+cylinderTraversalScale+'× travel · finite test corridor'
  el('speed').textContent=Math.round(p.speed).toLocaleString('en-CA')+' m/s'
  el('agl').textContent=meters(Math.max(0,terrain.agl(p.x,p.y,p.z)))
  el('diameter').textContent=kms(profile.radiusAt(p.z)*2)
  el('travel').textContent=kms(p.z-home)
  el('status').textContent=status;el('status').dataset.state=state
  launch.textContent=state==='flying'?'Pause':state==='paused'?'Resume':state==='ready'?'Launch':'Launch again'
}
function relaunch(fly=false){
  p=pilot();state=fly?'flying':'ready';keys.clear();last=0;dirty=true
  status=fly?'Free flight':'Ready · isolated flight preview'
  stamp()
}
function toggle(){
  if(state==='impact'||state==='limit'||state==='error'){relaunch(true);return}
  state=state==='flying'?'paused':'flying';keys.clear();last=0;dirty=true
  status=state==='paused'?'Paused':'Free flight';stamp()
}
launch.onclick=toggle;reset.onclick=()=>relaunch()
launch.disabled=false;reset.disabled=false
function keyName(code:string){return code==='ShiftRight'?'ShiftLeft':code}
window.addEventListener('keydown',e=>{
  const key=keyName(e.code)
  if(controls.has(key)){e.preventDefault();if(state==='flying')keys.add(key)}
  else if(!e.repeat&&key==='Enter'){e.preventDefault();toggle()}
  else if(!e.repeat&&key==='Escape'&&state==='flying'){e.preventDefault();toggle()}
  else if(!e.repeat&&key==='KeyR'){e.preventDefault();relaunch()}
})
window.addEventListener('keyup',e=>keys.delete(keyName(e.code)))
window.addEventListener('blur',()=>keys.clear())
window.addEventListener('resize',()=>{dirty=true})
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();keys.clear();state='error';status='Graphics context lost · reload this preview'
  el('status').textContent=status;el('status').dataset.state=state
})
function placeCamera(){
  space.project(p,pos);jet.position.copy(pos)
  space.heading(p.x,p.z,0,1,0,up);space.heading(p.x,p.z,1,0,0,right);space.heading(p.x,p.z,0,0,1,forward)
  axes.makeBasis(right,up,forward)
  jet.orientation.setFromRotationMatrix(axes).multiply(p.hullPose)
  space.heading(p.x,p.z,p.direction.x,p.direction.y,p.direction.z,aim)
  jet.velocity.copy(aim).multiplyScalar(p.speed)
  jet.animate(p.time,p.burning,cylinderPace.cruise)
  const follow=p.burning?18:14
  camera.position.copy(pos).addScaledVector(aim,-follow).addScaledVector(up,3.8)
  space.invert(camera.position,p.z,cameraPose)
  const floor=terrain.surface(cameraPose.x,cameraPose.z)+2
  if(cameraPose.y<floor){cameraPose.y=floor;space.project(cameraPose,camera.position)}
  camera.up.copy(up)
  look.copy(pos).addScaledVector(aim,20).addScaledVector(up,1.1)
  camera.lookAt(look);camera.updateMatrixWorld()
  farCamera.copy(camera,false);farCamera.near=120;farCamera.far=4_200_000;farCamera.updateProjectionMatrix()
}
function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio())){
    renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix()
  }
  placeCamera()
  scenery.select(farCamera,culling)
  renderer.clear();renderer.render(scenery.scene,farCamera)
  sceneryTriangles=renderer.info.render.triangles
  renderer.clearDepth();renderer.render(aircraft,camera)
}
function frame(time:number){
  const dt=last?Math.max(0,Math.min(.10,(time-last)*.001)):0
  last=time
  try {
    if(state==='flying'&&dt>0){
      advance(p,keys,dt,terrain,space.flight);dirty=true
      if(p.impact){
        state='impact';status=p.impact.water?'Water contact':'Terrain contact';keys.clear()
      }else if(Math.abs(p.z-home)>distanceLimit||p.y>profile.radiusAt(p.z)-8500){
        state='limit';status='End of test envelope · reset to fly again';keys.clear()
      }
    }
    if(dirty){draw();stamp();dirty=false}
  }catch(error){
    state='error';keys.clear();dirty=false;status=error instanceof Error?error.message:'Preview stopped.'
    el('status').textContent=status;el('status').dataset.state=state
    console.error(error)
  }
  requestAnimationFrame(frame)
}
function snapshot(){
  const under=surface.cast(p.x,p.z),impact=p.impact
  return {seed,shape,launchSite,culling,state,station:p.z,arc:p.x,elevation:p.y,diameter:2*profile.radiusAt(p.z),height:under?.height,
    clearance:under?p.y-under.height:null,speed:p.speed,worldSpeed:p.speed*cylinderTraversalScale,time:p.time,
    direction:p.direction.toArray(),window:[home-distanceLimit,home+distanceLimit],
    sceneryTriangles,samples:lattice.bed.length/3,
    impact:impact?{water:impact.water,point:impact.point.toArray(),drawnHeight:surface.cast(impact.point.x,impact.point.z)?.height}:null}
}
stamp();draw();dirty=false
declare global {interface Window {tubeSurveyFlight:{snapshot:typeof snapshot}}}
window.tubeSurveyFlight={snapshot}
requestAnimationFrame(frame)
