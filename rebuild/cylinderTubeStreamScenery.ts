import * as T from 'three'
import { cylinderGrain } from './cylinderPaint'
import { createTubeFlight } from './cylinderTubeFlight'
import { habitatHorizon } from './cylinderTubePaint'
import { createTubeScenery } from './cylinderTubeScenery'
import type { TubeProfile,TubeSampler } from './cylinderTubeSurface'
import { createTubeWindow,tubeTileAt,tubeTileSpan,tubeWindowRadius } from './cylinderTubeTiles'
import type { TubeTilePrefetch } from './cylinderTubeTilePrefetch'

export function createTubeStreamScenery(profile:TubeProfile,field:TubeSampler,home:number,detailed=false,offscreen=false,
  prefetch:TubeTilePrefetch|null=null,recordBuilds=false,deferred=false,regional=false){
  const scene=new T.Scene(),grain=cylinderGrain(),frustum=new T.Frustum(),clip=new T.Matrix4()
  const visuals=new Map<number,{scenery:ReturnType<typeof createTubeScenery>;origin:readonly [number,number,number]}>()
  const start=tubeTileAt(home)
  // Even through a bend the axial projection runs at least cos(.68), and
  // shell-to-eye offsets can subtract at most 80 km along that axis.
  const radius=regional?Math.ceil((habitatHorizon+80000)/(.77*tubeTileSpan)):tubeWindowRadius
  const window=createTubeWindow(profile,field,home,{
    added(t){
      const scenery=createTubeScenery(t.lattice,{translated:true,grain,shore:t.shore,
        offscreen:offscreen&&t.detailed,landEdges:t.landEdges,waterEdges:t.waterEdges,regional,windowOrigin:field.windowOrigin})
      visuals.set(t.id,{scenery,origin:t.origin});scene.add(scenery.scene)
    },
    removed(t){
      const entry=visuals.get(t.id)!
      scene.remove(entry.scenery.scene);entry.scenery.dispose();visuals.delete(t.id)
    }
  },radius,detailed?[start-1,start+3]:null,prefetch,recordBuilds,deferred)
  let previous:ReturnType<typeof window.maintain>|undefined
  let space=createTubeFlight(profile,[0,0,0])
  function rebase(z:number){
    const owner=window.maintain(z)
    if(owner!==previous){space=createTubeFlight(profile,owner.origin);previous=owner}
    return space
  }
  const select=(camera:T.PerspectiveCamera)=>{
    if(!previous)throw new Error('Streamed tube camera needs a render origin.')
    const [x,y,z]=previous.origin
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const {scenery,origin}of visuals.values()){
      scenery.scene.position.set(origin[0]-x,origin[1]-y,origin[2]-z)
      scenery.select(camera,true,frustum)
    }
  }
  function indexExtraBytes(){
    let total=0
    for(const v of visuals.values())total+=v.scenery.indexExtraBytes
    return total
  }
  function dispose(){
    for(const {scenery}of visuals.values())scenery.dispose()
    visuals.clear();scene.clear();grain.dispose()
  }
  return {scene,select,rebase,window,indexExtraBytes,dispose}
}
