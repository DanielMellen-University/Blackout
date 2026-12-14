import * as T from 'three'
import { setGroundHeightSampler } from '../src/world/ground'
import { createCylinderAxial } from './cylinderAxial'
import { createCylinderClipmap, cylinderBands, cylinderDetailFloor, cylinderPrepBand, cylinderRenderBand, cylinderWallAxialCells } from './cylinderClipmap'
import { cylinderCameraFloor, cylinderFarRange, cylinderFlight, cylinderLaunchYaw, cylinderPace, cylinderRadius, projectCylinder, type CylinderStart } from './cylinderCoordinates'
import { createCylinderPaint } from './cylinderPaint'
import { createCylinderStream } from './cylinderStream'
import { findUpland, type Departure } from './cylinderStart'
import { createCylinderTerrain, type CylinderTerrain } from './cylinderTerrain'
import { createCylinderWindow } from './cylinderWindow'
import { createCylinderBanks } from './cylinderBanks'
import { start } from './race'

const randomSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]!
const up=new T.Vector3(0,1,0)

export function cylinderPilot(field:CylinderTerrain,departure?:Departure){
  const pilot=start(cylinderPace.cruise)
  pilot.x=departure?.x??field.launchArc
  pilot.y=departure?.y??field.launchY
  pilot.z=departure?.z??0
  pilot.yaw=departure?.yaw??cylinderLaunchYaw
  pilot.attitude.setFromAxisAngle(up,pilot.yaw)
  pilot.hullPose.copy(pilot.attitude)
  pilot.direction.set(0,0,1).applyQuaternion(pilot.attitude)
  return pilot
}

export function createCylinderWorld(scene:T.Scene,seed=randomSeed(),workers=true,lowDetail=false,startMode?:CylinderStart){
  const scenery=new T.Group(), backdrop=new T.Scene()
  scene.add(scenery)
  const clipmap=createCylinderClipmap('samples'),art=createCylinderPaint(clipmap.wall,lowDetail)
  const axial=createCylinderAxial(clipmap.wall)
  const banks=createCylinderBanks(clipmap.wall)
  const frustum=new T.Frustum(),clip=new T.Matrix4(),bounds=new T.Box3()
  const axialMeshes=axial.map(band=>{
    const rock=art.surface(band.grid,false,true),water=art.surface(band.grid,true,true)
    backdrop.add(rock,water)
    return {rock,water,band}
  })
  const stream=workers?createCylinderStream():null
  stream?.restart(seed)
  const farLens=new T.PerspectiveCamera()
  backdrop.add(art.sky)
  const pairs=[...clipmap.rings,banks.grid].map(ring=>{
    const far=ring===banks.grid
    const rock=art.surface(ring,false,far),water=art.surface(ring,true,far)
    ;(far?backdrop:scenery).add(rock,water)
    return {ring,rock,water,rows:createCylinderWindow(ring)}
  })
  let field=createCylinderTerrain(seed),changed=true,band=0
  const locate=()=>startMode==='upland-v1'?findUpland(field,seed):undefined
  let departure=locate()
  let x=departure?.x??field.launchArc,y=departure?.y??field.launchY,z=departure?.z??0
  const ground=(sx:number,sz:number)=>cylinderCameraFloor(x,z,sx,sz,field.terrain.surface)
  const floor=(sx:number,sz:number)=>ground(sx,sz)-y
  setGroundHeightSampler(floor)
  art.seed(seed)
  const terrain={
    height:(u:number,v:number)=>field.terrain.height(u,v),
    surface:(u:number,v:number)=>field.terrain.surface(u,v),
    agl:(u:number,h:number,v:number)=>field.terrain.agl(u,h,v),
    isWater:(u:number,v:number)=>field.terrain.isWater(u,v),
    clearsHull:(u:number,h:number,v:number,r:number)=>field.terrain.clearsHull!(u,h,v,r),
    sampleMany:(pairs:Float64Array,results:Float64Array)=>field.terrain.sampleMany(pairs,results)
  }
  function restart(requested?:number){
    if(requested!==undefined)seed=requested
    else{
      const next=randomSeed()
      seed=next===seed?(next+1)>>>0:next
    }
    field=createCylinderTerrain(seed)
    departure=locate()
    stream?.restart(seed)
    changed=true
    art.seed(seed)
    setGroundHeightSampler(floor)
  }
  function move(u:number,h:number,v:number,t:number,vx?:number,vz?:number){
    x=u;y=h;z=v
    // The complete graphics scene is tangent to the jet. Only the
    // sampler keeps unbounded double-precision axial coordinates.
    art.origin.value.set(x,y,z%65536)
    art.clock.value=t
    // A complete coarser ring covers the center only when finer
    // triangles are far below the aircraft. Contact always stays exact.
    const agl=h<=cylinderDetailFloor?h:field.terrain.agl(x,h,z)
    band=cylinderRenderBand(agl,changed?0:band)
    const prepare=cylinderPrepBand(agl,band)
    // Workers follow the visible or preparing rings, not the sleeping
    // ones. Lowering the band on descent restores their work immediately.
    if(vx!==undefined&&vz!==undefined)stream?.tick(x,z,vx,vz,cylinderBands[prepare>=0?prepare:band])
    else stream?.pause()
    clipmap.move(field,x,z,changed,stream??undefined,band,prepare)
    banks.update(field,x,z,changed)
    for(const sector of axial)sector.update(field,x,z,changed)
    art.refreshWall()
    changed=false
  }
  function crashAt(impact:NonNullable<ReturnType<typeof start>['impact']>){
    const {point,water}=impact
    const out=projectCylinder(new T.Vector3(),point.x,point.y,point.z,x,z)
    out.y-=y
    return {point:out,water}
  }
  function draw(renderer:T.WebGLRenderer,view:T.PerspectiveCamera){
    // A separate depth range for the far side. Distant relief must not
    // reduce the lens and runway precision of the near flight scene.
    farLens.copy(view,false)
    farLens.near=170
    farLens.far=cylinderFarRange
    farLens.updateProjectionMatrix()
    // The vertex shader unfolds the chart, so Three's raw geometry
    // bounds are not world-space bounds. Test each complete continuation
    // conservatively; in Chase the one behind the camera can be skipped.
    farLens.updateMatrixWorld()
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(farLens.projectionMatrix,farLens.matrixWorldInverse))
    const extent=cylinderRadius+1000
    for(const {rock,water,band} of axialMeshes){
      const edge=band.grid.offset.y+band.direction*band.grid.spacing*cylinderWallAxialCells
      const end=band.direction*cylinderFarRange
      bounds.min.set(-extent,cylinderRadius-y-extent,Math.min(edge,end))
      bounds.max.set( extent,cylinderRadius-y+extent,Math.max(edge,end))
      rock.visible=water.visible=frustum.intersectsBox(bounds)
    }
    art.sky.position.copy(view.position)
    for(const [i,{ring,rock,water,rows}] of pairs.entries()){
      if(i>=band)rows.select(frustum,y)
      rock.visible=i>=band&&ring.geometry.userData.dry===true&&rock.geometry.drawRange.count>0
      water.visible=i>=band&&ring.geometry.userData.wet===true&&water.geometry.drawRange.count>0
    }
    const autoClear=renderer.autoClear
    try{
      renderer.autoClear=false
      renderer.clear()
      renderer.render(backdrop,farLens)
      renderer.clearDepth()
      renderer.render(scene,view)
    }finally{
      renderer.autoClear=autoClear
      for(let i=band;i<pairs.length;i++)pairs[i]!.rows.restore()
    }
  }
  function stats(){
    const state=clipmap.stats(),details=axial.map(band=>band.stats())
    const coast=banks.stats()
    state.vertices+=coast.vertices
    state.sampled+=coast.changed
    state.bytes+=coast.bytes
    state.indices+=coast.indices
    state.farTriangles=coast.triangles
    for(const [i,info] of details.entries()){
      state.vertices+=info.vertices
      state.sampled+=info.changed
      state.bytes+=info.bytes
      state.indices+=axial[i]!.grid.indexBytes
      if(axialMeshes[i]!.rock.visible)state.farTriangles+=info.triangles
    }
    return {...state,backdropBytes:art.wallBytes,axial:details,stream:stream?.stats()}
  }
  const world={terrain,restart,get seed(){return seed},get launchY(){return departure?.y??field.launchY},
    get startMode(){return departure?startMode:undefined}}
  return {world,flight:cylinderFlight,launch:()=>cylinderPilot(field,departure),draw,move,crashAt,
    pauseStreaming:()=>stream?.pause(),shadeJet:art.shadeJet,
    floor,stats,
    dispose(){
      stream?.dispose()
      setGroundHeightSampler(null)
      for(const {rock,water} of pairs){rock.material.dispose();water.material.dispose()}
      scenery.removeFromParent()
      for(const {rock,water} of axialMeshes){rock.material.dispose();water.material.dispose()}
      for(const sector of axial)sector.dispose()
      backdrop.clear()
      banks.dispose()
      clipmap.dispose()
      art.dispose()
    }}
}
