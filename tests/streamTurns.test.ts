import { expect, it } from 'vitest'
import { streamTurns } from '../rebuild/streamTurns'
import { returnStation } from '../rebuild/regionalReturn'
import { regionContract } from '../rebuild/regionalContract'
import { streamRegion } from '../rebuild/streamRegion'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('keeps both original outer loops and the straight continuation at each collar', () => {
  for (const [boundary, side] of [[-1, 'back'], [2, 'front']] as const) {
    const plane = boundary * 6000
    const turn = streamTurns(219, plane, plane)[0]!
    const region = regionContract(219, side === 'front' ? boundary - 1 : boundary)
    expect(turn.station(.5)).toEqual(returnStation(region, side, .5))
    for (const node of turn.ends) for (const id of [boundary - 1, boundary]) {
      expect(streamRegion(219, id).passages.some(p => p.ends.includes(node))).toBe(true)
    }
  }
})

it('regenerates signed remote turn IDs consistently without accumulating earlier regions', () => {
  const turns = streamTurns(91, -48000, -47000)
  expect(turns).toHaveLength(0)
  expect(streamTurns(91, 48000, 48300)[0]!.id).toBe('return/front/8')
})
