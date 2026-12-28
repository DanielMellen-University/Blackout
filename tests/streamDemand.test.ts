import { expect, it } from 'vitest'
import { streamDemand } from '../rebuild/streamDemand'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('includes all slabs reachable by boost or immediate reversal before visible-only slabs', () => {
  const forward = streamDemand(512, 500, 2000, 2500)
  const backward = streamDemand(512, -500, 2000, 2500)
  expect(forward.map(d => d.block).sort()).toEqual(backward.map(d => d.block).sort())
  expect(forward.slice(0, 2).map(d => d.block)).toEqual([1, 0])
  expect(backward.slice(0, 2).map(d => d.block)).toEqual([0, 1])
  expect(forward.filter(d => d.contact).map(d => d.block).sort()).toEqual([-1, -2, 0, 1, 2, 3].sort())
  expect(forward.map(d => d.arrivalMs)).toEqual(forward.map(d => d.arrivalMs).sort((a, b) => a - b))
  expect(forward.at(-1)!.contact).toBe(false)
})

it('preserves the same lookahead size across a long journey and expands it after slower builds', () => {
  const build = (z: number, latency: number) => streamDemand(z, 300, latency, 100)
  expect(build(512e5, 1000)).toHaveLength(build(0, 1000).length)
  expect(build(0, 2000).length).toBeGreaterThan(build(0, 1000).length)
})
