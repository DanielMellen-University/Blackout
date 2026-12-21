import { Matrix4, Vector3, type Quaternion } from 'three'
import { cylinderPace,cylinderRadius,cylinderTraversalScale,wrapArc } from './cylinderCoordinates'
import { tubePoint,type TubeVector } from './cylinderTubeProfile'
import type { TubeProfile } from './cylinderTubeSurface'
import type { FlightSpace } from './race'

export type TubePose={x:number;y:number;z:number}
const dot=(a:TubeVector,b:TubeVector)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const make=(x:number,y:number,z:number):TubeVector=>[x,y,z]

export function tubeRadialFrame(profile:TubeProfile,u:number,z:number){
  const section=profile.section(z),theta=u/cylinderRadius,c=Math.cos(theta),s=Math.sin(theta)
  const {down,right,tangent}=section
  return {section,
    up:make(-c*down[0]-s*right[0],-c*down[1]-s*right[1],-c*down[2]-s*right[2]),
    across:make(-s*down[0]+c*right[0],-s*down[1]+c*right[1],-s*down[2]+c*right[2]),
    forward:tangent}
}

/** Flight transport. Both motion and mesh queries use tubePoint. */
export function createTubeFlight(profile:TubeProfile,origin:TubeVector,travelScale:1|4|8=cylinderTraversalScale){
  let lastZ=NaN,lastX=NaN,frame:ReturnType<typeof tubeRadialFrame>
  function localFrame(u:number,z:number){
    if(z!==lastZ||u!==lastX){lastZ=z;lastX=u;frame=tubeRadialFrame(profile,u,z)}
    return frame
  }
  const basis=new Matrix4(),right=new Vector3(),up=new Vector3(),forward=new Vector3()
  function orientation(p:TubePose,target:Quaternion){
    const frame=localFrame(p.x,p.z)
    return target.setFromRotationMatrix(basis.makeBasis(right.fromArray(frame.across),up.fromArray(frame.up),
      forward.fromArray(frame.forward)))
  }
  function project(p:TubePose,target:Vector3){
    const f=localFrame(p.x,p.z),q=tubePoint(f.section,p.x/cylinderRadius,p.y)
    return target.set(q[0]-origin[0],q[1]-origin[1],q[2]-origin[2])
  }
  function heading(u:number,z:number,x:number,y:number,k:number,target:Vector3){
    const {across,up,forward}=localFrame(u,z)
    return target.set(across[0]*x+up[0]*y+forward[0]*k,across[1]*x+up[1]*y+forward[1]*k,across[2]*x+up[2]*y+forward[2]*k)
  }
  function invert(point:Vector3,guess:number,target:TubePose,previousArc=target.x){
    const world=make(point.x+origin[0],point.y+origin[1],point.z+origin[2])
    let station=guess,section=profile.section(station)
    let v=make(world[0]-section.center[0],world[1]-section.center[1],world[2]-section.center[2])
    // In the widest sweeps the wall radius is under half of the
    // bend radius. Allow for the stronger contraction there.
    for(let i=0;i<36;i++){
      const along=dot(section.tangent,v)
      if(Math.abs(along)<1e-7)break
      // solve T(z)·(point-C(z))=0. Regional station is world axial
      // distance, so a steep bend can cover >2 m of path per chart metre.
      const metric=section.stationScale??1
      const change=section.tangentSlope?dot(section.tangentSlope,v):0
      station+=along/Math.max(.25,metric-change);section=profile.section(station)
      v=make(world[0]-section.center[0],world[1]-section.center[1],world[2]-section.center[2])
    }
    if(Math.abs(dot(section.tangent,v))>1e-5)throw new RangeError('Left the supported tube flight frame.')
    const down=dot(section.down,v),right=dot(section.right,v)
    const radial=Math.hypot(down,right)
    // At the exact axis the bearing is undefined. Keep the previous
    // chart reference for that one point, without changing its radius.
    target.x=radial===0?previousArc:wrapArc(cylinderRadius*Math.atan2(right,down))
    target.y=section.radius-radial
    target.z=station
    return target
  }
  const point=new Vector3(),delta=new Vector3()
  function localOffset(p:TubePose,x:number,y:number,z:number){
    return project(p,point).add(heading(p.x,p.z,x,y,z,delta))
  }
  const adjusted={x:0,y:0,z:0}
  const flight:FlightSpace={
    pace:cylinderPace,travelScale,project,
    move(p,x,y,z){invert(localOffset(p,x,y,z),p.z+z,p)},
    offset(p,v){
      invert(localOffset(p,v.x,v.y,v.z),p.z+v.z,adjusted,p.x)
      v.set(adjusted.x,adjusted.y,adjusted.z)
    }
  }
  return {flight,project,heading,invert,orientation}
}
