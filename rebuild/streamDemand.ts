import { streamBlockAt, streamBlockLength } from './streamBlock'

export type SlabDemand = { block: number, arrivalMs: number, contact: boolean }

/** No legal path can cover a longitudinal displacement faster than full nitro.
 * Both lateral arms and every junction exit are included in each slab. */
export function streamDemand(z: number, vz: number, preparationMs: number, visibilityMetres: number) {
  if (![z, vz, preparationMs, visibilityMetres].every(Number.isFinite) ||
      preparationMs < 0 || visibilityMetres < 0) throw new RangeError('Invalid flight horizon')
  const safetyMetres = 64 // includes hull, maximum movement step and camera probes
  const contactMetres = safetyMetres + preparationMs * .5
  const radius = Math.max(contactMetres, visibilityMetres)
  const demands: SlabDemand[] = []
  for (let block = streamBlockAt(z - radius); block <= streamBlockAt(z + radius); block++) {
    const lo = block * streamBlockLength
    const distance = Math.max(0, lo - z, z - lo - streamBlockLength)
    demands.push({ block, arrivalMs: Math.max(0, distance - safetyMetres) * 2, contact: distance <= contactMetres })
  }
  return demands.sort((a, b) => Number(b.contact) - Number(a.contact) || a.arrivalMs - b.arrivalMs ||
    (vz < 0 ? a.block - b.block : b.block - a.block))
}
