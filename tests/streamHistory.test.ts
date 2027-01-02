import { Vector3 } from 'three'
import { expect, it } from 'vitest'
import { passageHistory } from '../rebuild/regionalHistory'
import { streamGates } from '../rebuild/streamGates'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('keeps the current passage and arrival tape when a streamed gate is unloaded', () => {
  let gates = streamGates(219, 35)
  const history = passageHistory(() => gates, '2/front/lower')
  const gate = gates.find(g => g.id.endsWith('/2/3/lower'))!
  const along = new Vector3(0, 0, 2)
  history.move(gate.center.clone().sub(along), gate.center.clone().add(along))
  gates = []
  expect(history.snapshot()).toEqual({ passage: '3/back/lower', crossed: [gate.id] })
  gates = streamGates(219, 35)
  history.move(gate.center.clone().add(along), gate.center.clone().sub(along))
  expect(history.snapshot()).toEqual({ passage: '2/front/lower', crossed: [gate.id, gate.id] })
})

it('matches all-resident crossing events at both sides of axial and lateral gates', async () => {
  const { gatesBetween } = await import('../rebuild/streamGates')
  const { traceCrossings } = await import('../rebuild/regionalCrossings')
  const records = new Map(Array.from({length: 32}, (_, i) => [i - 16, { gates: streamGates(219, i - 16) }] as const))
  const all = [...new Map([...records.values()].flatMap(s => s.gates.map(g => [g.id, g] as const))).values()]
  expect(all.some(g => g.axis === 'x')).toBe(true)
  for (const gate of all) {
    const axis = gate.axis ?? 'z'
    for (const direction of [-1, 1]) {
      const from = gate.center.clone(), to = from.clone()
      from[axis] -= direction * 40
      to[axis] += direction * 40
      expect(traceCrossings(gatesBetween(records, from.z, to.z), from, to)).toEqual(traceCrossings(all, from, to))
    }
  }
})
