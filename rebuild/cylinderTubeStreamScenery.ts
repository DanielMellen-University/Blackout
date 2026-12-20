import * as T from 'three'
import { cylinderGrain } from './cylinderPaint'
import { createTubeFlight } from './cylinderTubeFlight'
import { habitatHorizon } from './cylinderTubePaint'
import { createTubeFarScenery,type createFarBackdrop } from './cylinderTubeFarScenery'
import { createTubeScenery } from './cylinderTubeScenery'
import type { TubeProfile,TubeSampler } from './cylinderTubeSurface'
import { createTubeWindow,tubeTileAt,tubeTileSpan,tubeWindowRadius } from './cylinderTubeTiles'
import type { TubeVector } from './cylinderTubeProfile'
import type { TubeTilePrefetch } from './cylinderTubeTilePrefetch'

// A ray continuing past the middle of a connector must cross its
// transverse disk. Bound the disk with a padded square, and reject a
// box only if even its most favorable corner misses one of the four sides.
export function neckVisibility(profile:TubeProfile,z:number,origin:TubeVector,eye:T.Vector3){
  const bay=profile.chamber(z)
  const cuts=[bay.start,bay.start+bay.length].map(station=>{
    const {center,radius}=profile.section(station)
    const x=center[0]-origin[0]-eye.x,y=center[1]-origin[1]-eye.y
    const dz=center[2]-origin[2]-eye.z,sign=Math.sign(dz),distance=Math.abs(dz)
    // Include the neighboring row chords at the sharpest bend.
    const r=radius+3000
    return (box:T.Box3)=>{
      if(distance<1000)return true
      const near=sign*((sign>0?box.min:box.max).z-eye.z)
      if(near<=distance)return true
      const far=sign*((sign>0?box.max:box.min).z-eye.z)
      const low=(v:number)=>(v-r)*(v<r?far:near)
      const high=(v:number)=>(v+r)*(v< -r?near:far)
      return (box.max.x-eye.x)*distance>=low(x)&&(box.min.x-eye.x)*distance<=high(x)
        &&(box.max.y-eye.y)*distance>=low(y)&&(box.min.y-eye.y)*distance<=high(y)
    }
  })
  return (box:T.Box3)=>cuts[0]!(box)&&cuts[1]!(box)
}

export function createTubeStreamScenery(profile:TubeProfile,field:TubeSampler,home:number,detailed=false,offscreen=false,
  prefetch:TubeTilePrefetch|null=null,recordBuilds=false,deferred=false,regional=false,backdrop:ReturnType<typeof createFarBackdrop>|null=null){
  const scene=new T.Scene(),grain=cylinderGrain(),frustum=new T.Frustum(),clip=new T.Matrix4()
  const visuals=new Map<number,{scenery:ReturnType<typeof createTubeScenery>;origin:readonly [number,number,number]}>()
  const seaTime=new T.Uniform(0),reduced=new T.Uniform(false)
  const far=regional&&backdrop?createTubeFarScenery(profile,field):null
  const start=tubeTileAt(home),distanceScale=new T.Uniform(1)
  // Over nine tiles we cross at most one connector and parts of two
  // adjoining sweeps. Their projected losses total <83 km. Each end
  // can tip a wall or camera by up to 175 km along the axis.
  const radius=regional?Math.ceil((habitatHorizon+450000)/tubeTileSpan):tubeWindowRadius
  const window=createTubeWindow(profile,field,home,{
    added(t){
      const scenery=createTubeScenery(t.lattice,{translated:true,grain,shore:t.shore,
        offscreen:offscreen&&t.detailed,farShell:far&&backdrop?{farBackdrop:backdrop.farBackdrop,farViewport:backdrop.farViewport}:undefined,landEdges:t.landEdges,waterEdges:t.waterEdges,regional,distanceScale,seaTime,reduced,gridWeight:field.gridWeight})
      visuals.set(t.id,{scenery,origin:t.origin});scene.add(scenery.scene)
    },
    removed(t){
      const entry=visuals.get(t.id)!
      scene.remove(entry.scenery.scene);entry.scenery.dispose();visuals.delete(t.id)
    }
  },radius,regional?'follow':detailed?[start-1,start+3]:null,prefetch,recordBuilds,deferred)
  let previous:ReturnType<typeof window.maintain>|undefined
  let station=home
  let space=createTubeFlight(profile,[0,0,0])
  function rebase(z:number,velocity=0){
    station=z
    const owner=window.maintain(z,velocity)
    if(owner!==previous){space=createTubeFlight(profile,owner.origin);previous=owner}
    return space
  }
  const select=(camera:T.PerspectiveCamera,farCamera?:T.PerspectiveCamera)=>{
    if(!previous)throw new Error('Streamed tube camera needs a render origin.')
    const [x,y,z]=previous.origin
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    // At the axis of a superchamber the nearest wall can be 750 km
    // away. Scale the depth cues while keeping the hard cutoff fixed.
    if(regional)distanceScale.value=Math.min(1,224000/profile.radiusAt(station))
    const visible=regional?neckVisibility(profile,station,previous.origin,camera.position):undefined
    if(farCamera)far?.select(farCamera,station,previous.origin,visible)
    for(const {scenery,origin}of visuals.values()){
      scenery.scene.position.set(origin[0]-x,origin[1]-y,origin[2]-z)
      scenery.select(camera,true,frustum,visible)
    }
  }
  function indexExtraBytes(){
    let total=0
    for(const v of visuals.values())total+=v.scenery.indexExtraBytes
    return total
  }
  function dispose(){
    for(const {scenery}of visuals.values())scenery.dispose()
    visuals.clear();scene.clear();grain.dispose();far?.dispose()
  }
  return {seaTime,reduced,scene,far,select,rebase,window,indexExtraBytes,dispose}
}
