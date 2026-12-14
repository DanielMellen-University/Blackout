import { cylinderCeiling, cylinderLaunchYaw, cylinderRadius, wrapArc } from './cylinderCoordinates'
import { cylinderReliefCeiling, type CylinderTerrain } from './cylinderTerrain'

export interface TraversalStart {y:number,yaw:number}
// A full eight-second boost after launch covers about 315 km. Inspect
// a little more than that; the aircraft is not guided after departure.
export const traversalDepartureReach=324000
const heights=[3000,4300,5800,7600,9700,12100,14800,17800,21000,24500,28100,31300,33800]
const departures=[
  cylinderLaunchYaw,.30,.21,.12,.03,.50,-.09,-.21,-.33,.62,-.45,.74,-.57,.86,-.69,
  Math.PI,Math.PI-.14,Math.PI+.14,Math.PI-.28,Math.PI+.28,
  Math.PI-.42,Math.PI+.42,Math.PI-.56,Math.PI+.56,Math.PI-.70,Math.PI+.70
].map(yaw=>({yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),side:Math.sin(yaw),forward:Math.cos(yaw)}))
const offsets=[0,-.5,.5,-1,1] as const

/**
 * Search several routes at each height before raising the aircraft.
 * Nothing about the terrain, water or camera changes. Check a wide apron
 * for modest inputs and a clear path past it for steering decisions.
 */
export function findTraversalStart(field:CylinderTerrain):TraversalStart{
  const {launchArc,launchY,terrain}=field
  function clear(y:number,{side,forward}:(typeof departures)[number],interval:number,lanes:number){
    const radialScale=cylinderRadius/(cylinderRadius-y)
    for(let d=0;d<traversalDepartureReach+interval;d+=interval){
      const distance=Math.min(d,traversalDepartureReach)
      const x=launchArc+side*distance*radialScale,z=forward*distance
      const width=190+Math.min(distance*.037,4100)
      // Reserve room for a small downward tap and keep the late straight
      // corridor usable without forcing a ceiling launch in every world.
      const maxGround=y-420-Math.min(.0162*distance,2350)
      for(let i=0;i<lanes;i++){
        const lateral=offsets[i]!*width
        if(terrain.surface(wrapArc(x+lateral*forward*radialScale),z-lateral*side)>maxGround)return false
      }
    }
    return true
  }
  for(const y of heights){
    if(y<launchY)continue
    for(const bearing of departures){
      if(clear(y,bearing,3280,1)&&clear(y,bearing,1840,offsets.length)&&clear(y,bearing,470,offsets.length))
        return {y,yaw:bearing.yaw}
    }
  }
  // The terrain has an absolute vertical limit, even in an unbounded hull.
  return {y:Math.min(cylinderCeiling-600,cylinderReliefCeiling+2850),yaw:.03}
}
