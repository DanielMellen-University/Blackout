import { Vector3 } from 'three'
import { streamRegion } from './streamRegion'
import { regionLength } from './regionalOpening'
import type { Passage } from './regionalNetwork'

/** Every sixth shared boundary has a third elevated collar. Its arms open
 * smoothly from the same junctions as the original upper and lower routes. */
export function streamArms(seed: number, region: number) {
  const base = streamRegion(seed, region)
  for (const side of ['front', 'back'] as const) {
    const boundary = region + Number(side === 'front')
    if (((boundary % 6) + 6) % 6 !== 4) continue
    const overpassX = base.regions[0]!.ports.find(port => port.side === side)!.opening.center[0]
    const collar = new Vector3(overpassX, 890, boundary * regionLength)
    const hub = new Vector3(...base.regions[0]!.junction)
    const arm: Passage = { lane: 'middle', id: [region, side, 'middle'].join('/'),
      ends: ['junction/' + region, ['regional-stream-v1', seed, boundary - 1, boundary, 'middle'].join('/')],
      station(t) {
        const u = t*t*t*(10 + t*(-15 + 6*t))
        const center = hub.clone().lerp(collar, u)
        center.z = hub.z + (collar.z - hub.z) * t
        return { center, radius: 365 - 155*u }
      } }
    base.passages.push(arm)
  }
  return base
}
