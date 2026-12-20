import type { createTubeFlight } from './cylinderTubeFlight'
import { habitatScale } from './habitatDynamics'
import type { createHabitatProfile } from './cylinderTubeProfile'
import type { FlightSpace } from './race'

export const axisReserve=8500
// The painted grid fades from 10 to 32 km beyond each bend.
const gridEdge=32000

/** Fly straight world-space chords. The chart bends and the radial basis
 * rotates, but neither is a force on the pilot. Keep the small coordinate
 * reserve as a position limit only; it supplies no attitude or momentum. */
export function createHabitatMotion(profile:ReturnType<typeof createHabitatProfile>,
  space:ReturnType<typeof createTubeFlight>):FlightSpace{
  return {model:'habitat',travelScale:habitatScale,offset:space.flight.offset,frameAt:space.orientation,
    inGrid(z){
      const bay=profile.chamber(z)
      return Math.min(z-bay.lo,bay.hi-z)<=gridEdge
    },
    move(p,across,up,forward){
      space.flight.move(p,across,up,forward)
      p.y=Math.min(p.y,profile.radiusAt(p.z)-axisReserve)
    }}
}
