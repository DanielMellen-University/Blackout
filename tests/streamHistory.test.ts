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
