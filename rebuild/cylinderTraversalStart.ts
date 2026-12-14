import { cylinderCeiling, cylinderLaunchYaw, cylinderRadius, wrapArc } from './cylinderCoordinates'
import { cylinderReliefCeiling, type CylinderTerrain } from './cylinderTerrain'

export interface TraversalStart {y:number,yaw:number}
// Eight seconds of immediate boost crosses almost 157 km of chart space
// measured along the flight. Reserve a little more before the pilot climbs.
export const traversalDepartureReach=162000
const departureTapReach=118500
const heights=[3000,4300,5800,7600,9700,12100,14800,17800,21000,24500,28100,31300,33800]
const bearings=[cylinderLaunchYaw,.30,.21,.12,.03,.50,-.09] as const
const offsets=[0,-.5,.5,-1,1] as const

/**
 * Pick an airborne departure, not a different world. A brief glance at
 * the deck should not commit the pilot to a wall at this travel scale.
 * Read the same surfaces the hull will use, leaving a broad route below
 * the initial pose for modest input and choosing the first usable band.
 */
export function findTraversalStart(field:CylinderTerrain):TraversalStart{
  const {launchArc,launchY,terrain}=field
  function clear(y:number,yaw:number,interval:number){
    const side=Math.sin(yaw),forward=Math.cos(yaw)
    const radialScale=cylinderRadius/(cylinderRadius-y)
    for(let d=0;d<=traversalDepartureReach+interval;d+=interval){
      const distance=Math.min(d,traversalDepartureReach)
      const x=launchArc+side*distance*radialScale,z=forward*distance
      const width=190+distance*.037
      // Leave space for altitude lost after a brief nose-down tap
      // and for curvature between the sampled passes.
      const maxGround=y-370-.0162*Math.min(distance,departureTapReach)
      for(const offset of offsets){
        const lateral=offset*width
        if(terrain.surface(wrapArc(x+lateral*forward*radialScale),z-lateral*side)>maxGround)return false
      }
    }
    return true
  }
  for(const y of heights){
    if(y<launchY)continue
    for(const yaw of bearings)if(clear(y,yaw,1840)&&clear(y,yaw,410))return {y,yaw}
  }
  // Nothing can approach this fixed envelope on the departure sweep.
  return {y:Math.min(cylinderCeiling-600,cylinderReliefCeiling+2850),yaw:.03}
}
