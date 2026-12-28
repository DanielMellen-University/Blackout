import { expect, it } from 'vitest'
import { streamGates } from '../rebuild/streamGates'
import { streamTurns } from '../rebuild/streamTurns'
import { passageHistory } from '../rebuild/regionalHistory'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('retains directional return history through the shared stream boundary', () => {
  const gates = new Map(Array.from({ length: 6 }, (_, i) => streamGates(219, 22 + i))
    .flat().map(gate => [gate.id, gate]))
  const turn = streamTurns(219, 12000, 12000)[0]!
  const history = passageHistory([...gates.values()], '1/front/lower')
  const outside = turn.station(1).center.clone(); outside.z -= 5
  history.move(outside, turn.station(.99).center)
  for (let i = 99; i > 0; i--) history.move(turn.station(i / 100).center, turn.station((i - 1) / 100).center)
  const inside = turn.station(0).center.clone(); inside.z -= 5
  history.move(turn.station(0).center, inside)
  expect(history.snapshot()).toEqual({ passage: '1/front/upper', crossed: [
    'regional-v1/219/1/2/lower', 'return/front/2/lower','return/front/2/upper','regional-v1/219/1/2/upper'] })
})
