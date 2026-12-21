import * as T from 'three'
import { setGroundHeightSampler } from '../src/world/ground'
import { cylinderPace,cylinderRadius } from './cylinderCoordinates'
import { createCylinderTerrain } from './cylinderTerrain'
import { createTubeLandscape } from './cylinderTubeLandscape'
import { aircraftLight } from './cylinderTubeLighting'
import { habitatSky } from './cylinderTubePaint'
import { outlookHorizon } from './habitat/chamberHorizon'
import { createFarBackdrop } from './cylinderTubeFarScenery'
import { chooseTubeDeparture } from './cylinderTubeLaunch'
import { createHabitatProfile,createTubeProfile,tubePoint,type TubeMode } from './cylinderTubeProfile'
import { createHabitatMotion } from './habitatMotion'
import { habitatCruise,habitatScale } from './habitatDynamics'
import { createTubeFlight } from './cylinderTubeFlight'
import { createTubePreviewFrame } from './cylinderTubePreviewFrame'
import { createTubeStreamScenery } from './cylinderTubeStreamScenery'
import { createTubeTilePrefetch } from './cylinderTubeTilePrefetch'
import { tubeTileSpan,type TubeWarmup } from './cylinderTubeTiles'
import { start,type FlightSpace } from './race'
import type { TerrainQuery } from './terrainQuery'

const randomSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]!
const up=new T.Vector3(0,1,0)

/** World adapter only. Launch, input, HUD, cameras, sound and phase live in main.ts. */
export function createCylinderWorld(scene:T.Scene,seed=randomSeed(),workers=true,_lowDetail=false){
  const params=new URLSearchParams(location.search),choice=import.meta.env.DEV?params.get('shape'):null
  const mode:TubeMode=choice==='radius'||choice==='bend'||choice==='fixed'?choice:'twist'
  const regional=!import.meta.env.DEV||mode==='twist'&&params.get('landscape')!=='previous'&&params.get('preview')!=='variable-cylinder'
  const farLens=new T.PerspectiveCamera(),shellLens=new T.PerspectiveCamera(),frame=createTubePreviewFrame(),savedColor=new T.Color()
  const backdrop=regional&&params.get('distant')!=='off'?createFarBackdrop():null
  function prepare(worldSeed:number,deferred=false){
    const profile=regional?createHabitatProfile(worldSeed):createTubeProfile(worldSeed,mode),bay=profile.chamber(0)
    const field=regional?createTubeLandscape(worldSeed,profile):createCylinderTerrain(worldSeed)
    const home='home'in field?field.home:Math.ceil((bay.start+bay.length*.27)/tubeTileSpan)*tubeTileSpan-28000
    const prefetch=workers&&params.get('tileBuild')!=='sync'?createTubeTilePrefetch(worldSeed,mode,undefined,regional):null
    const stream=createTubeStreamScenery(profile,field,home,true,true,prefetch,params.get('previewStats')==='1',deferred,regional,backdrop)
    const origin=tubePoint(profile.section(home),field.launchArc/cylinderRadius,22000)
    const motion=createTubeFlight(profile,origin)
    const movement='byId' in profile?createHabitatMotion(profile,motion):motion.flight
    return {profile,field,home,prefetch,stream,movement,launchY:NaN,launchArc:field.launchArc,launchYaw:.115,
      warmup:null as TubeWarmup|null}
  }
  type Prepared=ReturnType<typeof prepare>
  type Progress=(done:number,total:number)=>void
  let reduced=_lowDetail
  let active:Prepared,pending:Prepared|null=null,alive=true,x=0,y=0,z=0,triangles=0,nearDraws=0,farDraws=0,farTriangles=0
  const terrain:TerrainQuery={
    height:(u,v)=>active.stream.window.terrain.height(u,v),
    surface:(u,v)=>active.stream.window.terrain.surface(u,v),
    isWater:(u,v)=>active.stream.window.terrain.isWater(u,v),
    agl:(u,h,v)=>active.stream.window.terrain.agl(u,h,v),
    sampleMany:(pairs,out)=>active.stream.window.terrain.sampleMany(pairs,out),
    clearsHull:(u,h,v,r)=>active.stream.window.terrain.clearsHull!(u,h,v,r)
  }
  function move(arc:number,elevation:number,station:number,time=0,_vx?:number,vz?:number){
    active.stream.seaTime.value=time
    x=arc;y=elevation;z=station
    frame.move(active.profile,active.stream.rebase(z,vz),terrain,{x,y,z})
  }
  const floor=frame.floor
  function free(entry:Prepared){entry.prefetch?.close();entry.stream.dispose()}
  function nextSeed(requested?:number){
    const draw=requested??randomSeed()
    return requested===undefined&&draw===seed?(draw+1)>>>0:draw
  }
  function finish(next:Prepared,newSeed:number){
    const old=active
    const ground=next.stream.window.terrain
    if(regional){
      const route=chooseTubeDeparture(next.profile,ground,next.home,next.field.launchArc,next.movement)
      next.launchArc=route.arc;next.launchYaw=route.yaw;next.launchY=route.height
    }else next.launchY=Math.max(23500,ground.surface(next.launchArc,next.home)+7000)
    active=next;seed=newSeed
    if(old)free(old)
    move(active.launchArc,active.launchY,active.home)
    setGroundHeightSampler(floor)
  }
  function restart(requested?:number){
    const newSeed=nextSeed(requested)
    finish(prepare(newSeed),newSeed)
  }
  async function stage(newSeed:number,progress:Progress){
    if(!alive||pending)throw new Error('A preview world is already being prepared or is closed.')
    const next=prepare(newSeed,true)
    pending=next
    try{
      const aborted=()=>!alive||pending!==next
      const [warmup]=await Promise.all([
        next.stream.window.prepare(progress,aborted),
        next.stream.far?.prepare(next.home,aborted)
      ])
      if(aborted())throw new Error('Variable tube preparation canceled.')
      next.warmup=warmup
      finish(next,newSeed)
    }catch(error){
      if(pending===next)free(next)
      throw error
    }finally{if(pending===next)pending=null}
  }
  const prime=(progress:Progress)=>stage(seed,progress)
  const prepareRestart=(requested:number|undefined,progress:Progress)=>stage(nextSeed(requested),progress)
  function launch(){
    const p=start(regional?habitatCruise:cylinderPace.cruise)
    p.x=active.launchArc;p.y=active.launchY;p.z=active.home
    p.attitude.setFromAxisAngle(up,active.launchYaw)
    p.hullPose.copy(p.attitude);p.direction.set(0,0,1).applyQuaternion(p.attitude)
    return p
  }
  const flight:FlightSpace={model:regional?'habitat':undefined,pace:regional?undefined:cylinderPace,travelScale:regional?habitatScale:8,
    project:(p,out)=>active.movement.project!(p,out),
    inGrid:z=>active.movement.inGrid?.(z)??false,
    frameAt:regional?(p,q)=>active.movement.frameAt!(p,q):undefined,
    move(p,a,b,c){
      if(regional)return active.movement.move(p,a,b,c)
      // Reserve the same 8.5 km around the axis as the survey. No
      // position/pace changes while inside the supported flight envelope.
      const room=active.profile.radiusAt(p.z)-8500-p.y
      if(b>0&&room<6200){
        const t=Math.max(0,Math.min(1,room/6200));b*=t*t*(3-2*t)
      }
      active.movement.move(p,a,b,c)
      p.y=Math.min(p.y,active.profile.radiusAt(p.z)-8500)
    },
    offset(p,v){active.movement.offset(p,v)}
  }
  function draw(renderer:T.WebGLRenderer,view:T.PerspectiveCamera){
    frame.backdrop(view,farLens)
    active.stream.reduced.value=reduced
    const far=active.stream.far
    if(far){
      shellLens.copy(farLens,false);shellLens.near=100_000
      shellLens.far=outlookHorizon+2000;shellLens.updateProjectionMatrix()
    }
    active.stream.select(farLens,far?shellLens:undefined)
    const auto=renderer.autoClear,alpha=renderer.getClearAlpha()
    renderer.getClearColor(savedColor)
    try{
      renderer.autoClear=false;renderer.setClearColor(regional?habitatSky:0xcbdced,1)
      if(far&&backdrop){
        const {draws,triangles}=backdrop.draw(renderer,far.scene,shellLens,active.stream.scene)
        farDraws=draws;farTriangles=triangles
      }else{renderer.clear();farDraws=0;farTriangles=0}
      renderer.render(active.stream.scene,farLens)
      const composite=far&&backdrop?1:0
      nearDraws=renderer.info.render.calls-composite;triangles=renderer.info.render.triangles-composite
      renderer.clearDepth();renderer.render(scene,view)
    }finally{renderer.autoClear=auto;renderer.setClearColor(savedColor,alpha)}
  }
  function crashAt(impact:NonNullable<ReturnType<typeof start>['impact']>){
    const point=frame.localPoint({x:impact.point.x,y:impact.point.y,z:impact.point.z},new T.Vector3())
    return {point,water:impact.water}
  }
  function pauseStreaming(){
    const [first,last]=active.stream.window.stats().core
    active.prefetch?.retain(first!,last!)
  }
  function snapshot(){
    const hit=active.stream.window.cast(x,z)
    const next='byId'in active.profile?active.profile.byId(1):null
    const survey=next?{turn:next.start,leg:next.a.half*.5,wide:(next.lo+next.hi)/2}:null
    const here='byId'in active.profile?active.profile.chamber(z):null
    return {seed,mode,regional,survey,zone:here?{id:here.id,tier:here.tier,nominalDiameter:2*here.peak,length:here.length}:null,warmup:active.warmup,home:active.home,diameter:2*active.profile.radiusAt(z),worldPosition:tubePoint(active.profile.section(z),x/cylinderRadius,y),drawnHeight:hit?.height,
      habitat:'habitatAt'in active.field?active.field.habitatAt(x,z).habitat:null,
      sceneTriangles:triangles,nearDraws,far:active.stream.far?{...active.stream.far.stats(),draws:farDraws,triangles:farTriangles,buffer:backdrop?.size()}:null,window:active.stream.window.stats(),worker:active.prefetch?.stats()??null}
  }
  function dispose(){
    if(!alive)return
    alive=false
    if(pending){free(pending);pending=null}
    if(active)free(active)
    backdrop?.dispose()
    setGroundHeightSampler(null)
  }
  window.addEventListener('pagehide',e=>{if(!e.persisted)dispose()})
  return {world:{terrain,restart,get seed(){return seed},get launchY(){return active.launchY}},
    setReduced(value:boolean){reduced=value},
    flight,launch,move,draw,crashAt,floor,pauseStreaming,dispose,
    shadeJet(clearance:number,_x:number,_z:number,key:T.Vector4){
      if(regional&&Number.isFinite(clearance))aircraftLight(clearance,active.profile.radiusAt(z),key)
      else key.set(0,0,0,-1)
    },
    stats:snapshot,snapshot,prime,prepareRestart}
}
