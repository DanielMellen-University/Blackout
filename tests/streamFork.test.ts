import { expect, it } from 'vitest'
import { streamArms } from '../rebuild/streamArms'
import { streamGates } from '../rebuild/streamGates'
import { streamMesh } from '../rebuild/streamMesh'
import { indexForkSurface } from '../rebuild/rewriteContact'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('makes all three routes through a remote fork collision complete in one shared slab', () => {
  const left = streamArms(219, 3), right = streamArms(219, 4)
  const routes = left.passages.filter(p => p.id.includes('/front/'))
  expect(routes.map(p => p.lane)).toEqual(['upper','lower','middle'])
  const block = Math.floor(24000 / 512), built = streamMesh(219, block)
  const contact = indexForkSurface(built.geometry, built.water, true)
  const upper = routes[0]!.station(1).center, over = routes[2]!.station(1).center
  expect([over.x, over.z]).toEqual([upper.x, upper.z])
  const floor = contact.below(over)!
  expect(over.y - floor.gap).toBeGreaterThan(upper.y + 205)
  expect(contact.sweep(upper, over, 4)?.fraction).toBeLessThan(.5)
  for (const route of routes) {
    const collar = route.station(1)
    const mate = right.passages.find(p => p.ends[1] === route.ends[1])!
    expect(mate.station(1)).toEqual(collar)
    expect(streamGates(219, block).some(g => g.id === route.ends[1])).toBe(true)
    expect(contact.clear(collar.center, 50)).toBe(true)
    expect(contact.below(collar.center)?.gap).toBeGreaterThan(100)
  }
})
