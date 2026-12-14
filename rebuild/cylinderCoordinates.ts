import type { Vector3 } from 'three'
import type { FlightPace, FlightSpace } from './race'

export const cylinderRadius=48000
export const circumference=2*Math.PI*cylinderRadius
// Keep the 9.2 m wall grid: half the radius and half the angular columns.
export const cylinderColumns=32768
export const cylinderStep=circumference/cylinderColumns
// Keep the aircraft at least 10 km from the central axis.
export const cylinderCeiling=cylinderRadius-10000
// The near rings preserve their physical width. The distant shell keeps
// seeing along the open axis as well as around the smaller circumference.
export const cylinderNearRange=128000
export const cylinderFarRange=3140000
// The river valley opens down the cylinder. Align the aircraft with
// that geography instead of widening or turning the chase camera.
export const cylinderLaunchYaw=.39
export const cylinderStartArc=-350

export function parseCylinderSeed(value:string|null){
  if(!value||!/^\d{1,10}$/.test(value))return undefined
  const n=Number(value)
  return n<=0xffffffff?n:undefined
}

// Start variants are explicitly versioned, separate from the world seed.
// A normal saved world or an unknown selector must keep its coastal start.
export type CylinderStart='upland-v1'
export function parseCylinderStart(params:URLSearchParams):CylinderStart|undefined{
  if(params.get('start')==='upland'&&(params.get('startVersion')??'1')==='1')return 'upland-v1'
}

export function wrapArc(arc:number){
  if(arc>=0&&arc<circumference)return arc
  const wrapped=arc%circumference
  return wrapped<0?wrapped+circumference:wrapped+0
}

export function deltaArc(arc:number,origin:number){
  const d=wrapArc(arc-origin)
  return d>circumference*.5?d-circumference:d
}

const softCeiling=cylinderCeiling-6200
export const cylinderPace:FlightPace={cruise:3000,nitroMax:5000,rampSeconds:1}
export const cylinderFlight:FlightSpace={
  pace:cylinderPace,
  move(p,x,y,z){
    if(y>0&&p.y>softCeiling){
      const t=Math.max(0,Math.min(1,(cylinderCeiling-p.y)/6200))
      y*=t*t*(3-2*t)
    }
    // Fly in the transported local frame, as on the planar world.
    // A level cruise follows the shell instead of falling into it.
    p.x=wrapArc(p.x+x*cylinderRadius/(cylinderRadius-p.y-y*.5))
    p.y=Math.min(cylinderCeiling,p.y+y)
    p.z+=z
  },
  offset(p,offset){
    // A rigid hull sample is not a chart-space offset. At high altitude
    // a metre along the wing spans several metres on the wall below.
    const r=cylinderRadius-p.y-offset.y
    const x=offset.x
    offset.y=cylinderRadius-Math.hypot(r,x)
    offset.x=wrapArc(p.x+cylinderRadius*Math.atan2(x,r))
    offset.z+=p.z
  }
}

/** Convert a chart point to the render frame tangent to the shell at origin. */
export function projectCylinder(out:Vector3,arc:number,height:number,axial:number,originArc:number,originZ:number){
  const angle=deltaArc(arc,originArc)/cylinderRadius,r=cylinderRadius-height
  return out.set(r*Math.sin(angle),cylinderRadius-r*Math.cos(angle),axial-originZ)
}

/** Radial floor projected onto the short vertical ray used by the camera. */
export function cylinderCameraFloor(arc:number,axial:number,x:number,z:number,height:(u:number,v:number)=>number){
  let r=cylinderRadius
  // Camera probes are centimetres to tens of metres from the tangent
  // point. Refine the angle using the same terrain query as the aircraft.
  for(let i=0;i<4;i++)r=cylinderRadius-height(arc+cylinderRadius*Math.asin(x/r),axial+z)
  return cylinderRadius-Math.sqrt(r*r-x*x)
}
