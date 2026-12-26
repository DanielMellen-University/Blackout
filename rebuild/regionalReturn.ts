import { Vector3 } from 'three'
import type { RegionContract, RegionSide } from './regionalContract'
import type { PathStation } from './regionalPath'

/** A half circle outside each end slab rejoins its other collar. The
 * diameter lies in the boundary plane, even when the collars differ in height. */
export function returnStation(contract: RegionContract, side: RegionSide, t: number): PathStation {
  if (!(t >= 0 && t <= 1)) throw new RangeError('Return station outside passage')
  const [upper, lower] = contract.ports.filter(port => port.side === side)
  if (!upper || !lower) throw new Error('Missing bounded return collars')
  const a = new Vector3(...upper.opening.center), b = new Vector3(...lower.opening.center)
  const u = (1 - Math.cos(Math.PI*t))/2
  const center = a.clone().lerp(b, u)
  center.z += (side === 'front' ? 1 : -1)*Math.sin(Math.PI*t)*a.distanceTo(b)/2
  return { center, radius: upper.opening.radius + (lower.opening.radius-upper.opening.radius)*u }
}
