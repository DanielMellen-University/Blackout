import type { createTubeFlight } from './cylinderTubeFlight'
import { habitatScale } from './habitatDynamics'
import type { createHabitatProfile } from './cylinderTubeProfile'
import type { FlightSpace } from './race'

// The painted grid fades from 10 to 32 km beyond each bend.
const gridEdge=32000

/** Fly straight world-space chords, including through the axis. The
 * terrain coordinate frame is not a physical force on the aircraft. */
export function createHabitatMotion(profile:ReturnType<typeof createHabitatProfile>,
  space:ReturnType<typeof createTubeFlight>):FlightSpace{
  return {model:'habitat',travelScale:habitatScale,move:space.flight.move,offset:space.flight.offset,
    frameAt:space.orientation,inGrid(z){
      const bay=profile.chamber(z)
      return Math.min(z-bay.lo,bay.hi-z)<=gridEdge
    }}
}
