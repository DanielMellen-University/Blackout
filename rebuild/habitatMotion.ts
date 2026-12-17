import { sweepTravel } from './chamberSweeps'
import { cylinderRadius,wrapArc } from './cylinderCoordinates'
import { ramp } from './terrainNoise'
import { habitatScale } from './habitatDynamics'
import type { createHabitatProfile } from './cylinderTubeProfile'
import type { FlightSpace } from './race'

export const axisReserve=8500
// The painted grid fades from 10 to 32 km beyond each bend.
const gridEdge=32000
function beyondGrid(profile:ReturnType<typeof createHabitatProfile>,z:number){
  const bay=profile.chamber(z)
  return Math.min(z-bay.lo,bay.hi-z)-gridEdge
}

/** Integrate in true metres around the shell. The inside of a bend has a
 * shorter path than its outside. Correct the station increment for that
 * curvature, and cancel shell twist so the wall rolls under a level jet. */
export function createHabitatMotion(profile:ReturnType<typeof createHabitatProfile>,
  offset:FlightSpace['offset']):FlightSpace{
  return {model:'habitat',travelScale:habitatScale,offset,
    // The grid is a location, never steering authority. Include the
    // entire painted apron and recover the field gradually on either side.
    inGrid:z=>beyondGrid(profile,z)<=0,
    gravity(height,station){
      const weight=ramp(0,165000,beyondGrid(profile,station))
      if(!weight)return 0
      const span=profile.radiusAt(station)-axisReserve
      const radial=Math.min(1,Math.max(0,1-height/span))
      return weight*11000*radial*radial*(2-radial)
    },
    move(p,across,up,forward){
      const z=p.z,bay=profile.chamber(z)
      const radius=profile.radiusAt(z,bay)-p.y
      if(up>0&&radius<14700){
        const room=Math.max(0,(radius-axisReserve)/6200)
        up*=room*room*(3-2*room)
      }
      const midRadius=radius-.5*up
      const theta=p.x/cylinderRadius+profile.twistAt(z,bay)
      const angle=across/midRadius
      // The circular arcs meet at a change in curvature. Split a step
      // there so a hull sweep cannot skip or double back across the join.
      const low=bay.lo,high=bay.hi
      if(z<low||z>high||z+forward<low||z+forward>high){
        const bend=z<low||z+forward<low?bay.a:bay.b
        const bearing=theta+.5*angle
        const k=midRadius*(bend.ex*Math.sin(bearing)-bend.ey*Math.cos(bearing))/bend.turnRadius
        const dir=Math.sign(forward)
        const along=(z-bend.station)*dir
        const leg=bend.leg
        const inner=Math.abs(along)<leg||along===-leg
        const inTurn=Math.abs(along)<2*leg||along===-2*leg
        const factor=inner?1+k:inTurn?1-k:1
        const boundary=along< -2*leg?-2*leg:along< -leg?-leg:along<leg?leg:along<2*leg?2*leg:Infinity
        const toJoin=boundary-along,remaining=Math.abs(forward)-toJoin*factor
        const next=boundary===2*leg?1:boundary===-leg?1+k:1-k
        forward=remaining>0?dir*(toJoin+remaining/next):forward/factor
      }else forward=sweepTravel(bay.sweeps,z,forward,midRadius,theta+.5*angle)
      p.z=z+forward
      p.x=wrapArc((theta+angle-profile.twistAt(p.z))*cylinderRadius)
      p.y=profile.radiusAt(p.z)-Math.max(axisReserve,radius-up)
    }}
}
