import { regionLength } from './regionalOpening'
import { streamRegion } from './streamRegion'
import { streamBlockLength } from './streamBlock'
import { streamTurns } from './streamTurns'
import type { Crossing } from './regionalCrossings'

export function streamGates(seed: number, block: number) {
  const lo = block * streamBlockLength, hi = lo + streamBlockLength
  const gates: Crossing[] = []
  for (let id = Math.floor(lo / regionLength); id <= Math.floor(hi / regionLength); id++) {
    const region = streamRegion(seed, id)
    for (const arm of region.passages) {
      const front = arm.id.includes('/front/')
      const near = arm.station(.65), hub = 'junction/' + id
      if (near.center.z >= lo && near.center.z < hi)
        gates.push({ id: arm.id + '/mouth', ...near, below: front ? hub : arm.id, above: front ? arm.id : hub })
      // Assign each shared collar to its positive-side slab exactly once.
      const collar = arm.station(1)
      if (!front && collar.center.z >= lo && collar.center.z < hi)
        gates.push({ id: arm.ends[1], ...collar, below: [id - 1, 'front', arm.lane].join('/'), above: arm.id })
    }
  }
  for (const turn of streamTurns(seed, lo, hi)) {
    const [, side, text] = turn.id.split('/'), boundary = Number(text)
    const adjacent = side === 'front' ? [boundary, 'back'] : [boundary - 1, 'front']
    for (const [t, lane] of [[.36, 'upper'], [.64, 'lower']] as const) {
      const station = turn.station(t)
      // A lateral crossing may occur anywhere across the width of its disc.
      if (station.center.z + station.radius < lo || station.center.z - station.radius >= hi) continue
      const arm = [...adjacent, lane].join('/')
      gates.push({ ...station, axis: 'x', id: turn.id + '/' + lane, below: lane === 'upper' ? turn.id : arm,
        above: lane === 'upper' ? arm : turn.id })
    }
  }
  return gates
}
