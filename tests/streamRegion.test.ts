import { expect, it } from 'vitest'
import { generateRegionalNetwork } from '../rebuild/regionalGeneration'
import { regionContract } from '../rebuild/regionalContract'
import { streamRegion } from '../rebuild/streamRegion'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('retains the calibrated arms when rebuilt separately from their neighbors', () => {
  const previous = generateRegionalNetwork([-1, 0, 1].map(id => regionContract(219, id)))
  for (const id of [-1, 0, 1]) {
    const region = streamRegion(219, id)
    expect(region.attempt).toBe(previous.attempt)
    for (const arm of region.passages) {
      const original = previous.passages.find(passage => passage.id === arm.id)!
      for (const t of [0, .25, .5, .75, 1]) expect(arm.station(t)).toEqual(original.station(t))
    }
  }
})

it('mates both openings across independently generated neighborhoods in both directions', () => {
  for (const id of [-101, -2, 1, 100]) {
    const next = streamRegion(433, id + 1)
    const here = streamRegion(433, id)
    expect(here.passages).toHaveLength(4)
    for (const arm of here.passages.filter(p => p.id.includes('/front/'))) {
      const mate = next.passages.find(p => p.ends[1] === arm.ends[1])!
      expect(arm.station(1)).toEqual(mate.station(1))
    }
  }
})
