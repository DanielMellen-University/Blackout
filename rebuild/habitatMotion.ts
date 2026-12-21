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
  return {model:'habitat',travelScale:habitatScale,project:space.project,move:space.flight.move,offset:space.flight.offset,
    frameAt:space.orientation,inGrid:z=>profile.gridDistance(z)<=gridEdge}
}
