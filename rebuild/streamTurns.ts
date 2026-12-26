import { regionContract } from './regionalContract'
import { regionLength } from './regionalOpening'
import type { Passage } from './regionalNetwork'
import { returnStation } from './regionalReturn'

/** Retain the playable return arcs at the original fixture boundaries.
 * Successive calibrated neighborhoods repeat these junction opportunities
 * without making the outer return an end cap on the through passages. */
export function streamTurns(seed: number, lo: number, hi: number): Passage[] {
  const turns: Passage[] = []
  // The diameter is below 1.8 km for every collar pair. Include both its
  // excursion and its radius in the field support.
  const first = Math.ceil((lo - 1280) / regionLength)
  const last = Math.floor((hi + 1280) / regionLength)
  for (let boundary = first; boundary <= last; boundary++) {
    const phase = ((boundary % 6) + 6) % 6
    if (phase !== 2 && phase !== 5) continue
    const side = phase === 2 ? 'front' : 'back'
    const region = regionContract(seed, side === 'front' ? boundary - 1 : boundary)
    const [upper, lower] = region.ports.filter(p => p.side === side)
    turns.push({ id: 'return/' + side + '/' + boundary, lane: 'return',
      ends: [upper!.opening.id, lower!.opening.id], station: t => returnStation(region, side, t) })
  }
  return turns
}
