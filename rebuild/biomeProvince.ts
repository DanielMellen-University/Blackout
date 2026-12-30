import { regionLength } from './regionalOpening'

/** Four adjacent network regions share a province. Smoothstep the last
 * region into its neighbour using world metres on either side of zero. */
export function crystalFraction(seed: number, z: number) {
  const length = 4 * regionLength
  const offset = (Math.imul(seed, 2654435761) >>> 0) % length
  const coordinate = (z + offset) / length
  const province = Math.floor(coordinate)
  const t = Math.max(0, (coordinate - province) * 4 - 3)
  const blend = t * t * (3 - 2 * t)
  return province % 2 === 0 ? blend : 1 - blend
}
