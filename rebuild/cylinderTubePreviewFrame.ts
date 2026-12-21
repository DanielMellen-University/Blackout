import { Matrix4,PerspectiveCamera,Quaternion,Vector3 } from 'three'
import { habitatHorizon } from './cylinderTubePaint'
import { tubeRadialFrame,type TubePose } from './cylinderTubeFlight'
import type { createTubeFlight } from './cylinderTubeFlight'
import type { TubeProfile } from './cylinderTubeSurface'
import type { TerrainQuery } from './terrainQuery'

/** Keep the native cameras tangent to the jet; transform only the backdrop lens. */
export function createTubePreviewFrame(){
  const x=new Vector3(),y=new Vector3(),z=new Vector3(),anchor=new Vector3(),point=new Vector3()
  const basis=new Matrix4(),rotation=new Quaternion(),inverse=new Quaternion()
  const projected={x:0,y:0,z:0},own={x:0,y:0,z:0}
  let space:ReturnType<typeof createTubeFlight>,terrain:TerrainQuery,base=0
  function move(profile:TubeProfile,local:ReturnType<typeof createTubeFlight>,source:TerrainQuery,pose:TubePose){
    space=local;terrain=source
    Object.assign(own,pose)
    const frame=tubeRadialFrame(profile,pose.x,pose.z)
    x.fromArray(frame.across);y.fromArray(frame.up);z.fromArray(frame.forward)
    rotation.setFromRotationMatrix(basis.makeBasis(x,y,z))
    inverse.copy(rotation).invert()
    space.project(own,anchor)
    base=terrain.surface(own.x,own.z)-own.y
  }
  function localPoint(p:TubePose,out:Vector3){
    return space.project(p,out).sub(anchor).applyQuaternion(inverse)
  }
  function chartAt(localX:number,localY:number,localZ:number,out:TubePose){
    point.copy(anchor).addScaledVector(x,localX).addScaledVector(y,localY).addScaledVector(z,localZ)
    return space.invert(point,own.z+localZ,out)
  }
  function floor(localX:number,localZ:number){
    if(localX===0&&localZ===0)return base
    // Solve along this small tangent-plane probe's local +Y, rather
    // than passing flat camera coordinates into the wrapped terrain.
    let h=base
    for(let i=0;i<7;i++){
      chartAt(localX,h,localZ,projected)
      const delta=projected.y-terrain.surface(projected.x,projected.z)
      if(Math.abs(delta)<.0002)break
      h-=delta
    }
    return h
  }
  function backdrop(view:PerspectiveCamera,dst:PerspectiveCamera){
    dst.copy(view,false)
    view.getWorldPosition(dst.position).applyQuaternion(rotation).add(anchor)
    view.getWorldQuaternion(dst.quaternion).premultiply(rotation)
    dst.up.copy(view.up).applyQuaternion(rotation)
    dst.near=Math.max(.12,Math.min(120,.22*(view.position.y-floor(view.position.x,view.position.z))))
    dst.far=habitatHorizon+2000
    dst.updateProjectionMatrix()
    return dst
  }
  return {move,backdrop,localPoint,chartAt,floor}
}
