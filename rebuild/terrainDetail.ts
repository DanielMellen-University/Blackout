import { clipIndex, radius, ringIndex } from './inlet'
import type { Vector2 } from 'three'

// Removing the two fine levels entirely can move a steep visible slope
// tens of metres away from the 10 m contact triangles. Instead collapse
// the outer 75% of each square into the next level, from the inside out.
// Keep the inner 100 m at full detail, including the camera and hull.
const compact=radius/2
const centre=ringIndex(compact,0,0,0)
function rings(outer:number){
  return [0,1,2,3].map(i=>ringIndex(outer,compact/2,i&1,i>>1))
}
const narrow=rings(compact),wide=rings(radius)

export function detailIndex(step:number,detail:number,dx:number,dz:number){
  const phase=dx+2*dz
  if(step===10&&detail>=1)return centre
  if(step===20&&detail>=1)return (detail>=2?narrow:wide)[phase]!
  if(step===40&&detail>=2)return wide[phase]!
  return clipIndex(step,dx,dz)
}

// Collapse one annulus before moving its neighbour's inner edge.
// By the time the index changes, both sides are the same triangles.
export function detailBand(level:number,detail:number,band:Vector2){
  const t=Math.max(0,Math.min(1,detail-level))
  band.set(20-10*t,29-16*t)
}
export function nextDetail(previous:number,speed:number,agl:number,dt:number){
  // Hysteresis around the compact/full page boundary avoids switching
  // both textures back and forth when following a rippling ridgeline.
  const speedLimit=previous===2 ? 1425 : 1500
  const heightLimit=previous===2 ? 1100 : 1200
  const target=2*Math.max(0,Math.min(1,Math.max((speed-speedLimit+350)/350,(agl-heightLimit+450)/450)))
  return previous+Math.min(3*dt,Math.max(-3*dt,target-previous))
}
