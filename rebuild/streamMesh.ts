import { regionalField } from './regionalField'
import { colorRegionalMesh } from './regionalMesh'
import { regionLength } from './regionalOpening'
import { buildRegionalShells } from './rewriteForkMesh'
import { streamBlockLength } from './streamBlock'
import { streamTurns } from './streamTurns'
import { streamArms } from './streamArms'

/** Polygonize only cells owned by this slab. Neighbor arms contribute to the
 * field on either side of a shared plane, so the plane is never capped. */
export function streamMesh(seed: number, block: number) {
  const lo = block * streamBlockLength, hi = lo + streamBlockLength
  // The widest station is 365 m. Include its support and the 128 m field margin.
  const first = Math.floor((lo - 512) / regionLength)
  const last = Math.floor((hi + 512) / regionLength)
  const regions = [], passages = []
  for (let id = first; id <= last; id++) {
    const part = streamArms(seed, id)
    regions.push(...part.regions)
    passages.push(...part.passages)
  }
  const turns = streamTurns(seed, lo, hi)
  passages.push(...turns)
  const field = regionalField({ regions, passages })
  const bins = field.bins.filter(([, , z]) => z >= lo && z < hi)
  const windows: [number, number][] = []
  for (const { region } of regions) {
    const origin = region * regionLength
    for (const offset of [384, regionLength - 1440]) {
      const start = Math.ceil((origin + offset) / 32) * 32
      const end = Math.floor((origin + offset + 1056) / 32) * 32
      for (let z = start; z + 96 <= end; z += 128) {
        // Both source rings need an adjacent volume cell in this slab.
        if (!passages.some(p => p.lane === 'middle') && !turns.length && z > lo && z + 96 < hi) windows.push([z, z + 96])
      }
    }
  }
  return colorRegionalMesh(buildRegionalShells({ ...field, bins }, windows))
}
