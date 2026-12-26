import { Vector3 } from 'three'
import type { RegionContract, RegionPort } from './regionalContract'

export type PathStation = { center: Vector3, radius: number }
/** The quintic blend gives both ends zero lateral velocity and curvature.
 * The longitudinal coordinate stays monotonic along each junction arm. */
export function armStation(contract: RegionContract, port: RegionPort, t: number): PathStation {
  if (!(t >= 0 && t <= 1)) throw new RangeError('Arm station outside passage')
  const u = t*t*t*(10 + t*(-15 + 6*t))
  const [x, y, z] = port.opening.center
  const [jx, jy, jz] = contract.junction
  return {
    center: new Vector3(jx + (x-jx)*u, jy + (y-jy)*u, jz + (z-jz)*t),
    radius: 365 + (port.opening.radius - 365)*u,
  }
}
