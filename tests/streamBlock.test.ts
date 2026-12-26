import { expect, it } from 'vitest'
import { streamBlockAt, streamBlockKey } from '../rebuild/streamBlock'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('gives a shared slab one owner across both lanes and negative region seams', () => {
  expect([-513, -512, -.1, 0, 511, 512].map(streamBlockAt)).toEqual([-2, -1, -1, 0, 0, 1])
  expect(streamBlockAt(5999)).toBe(streamBlockAt(6001))
  expect(streamBlockKey(219, -1, 'surface', 1)).toBe('regional-stream-v1/219/-1/-1/surface/1')
})

it('keeps different seeds, blocks, revisions and detail products distinct', () => {
  const keys = new Set([streamBlockKey(219, 0, 'surface', 0), streamBlockKey(220, 0, 'surface', 0),
    streamBlockKey(219, 1, 'surface', 0), streamBlockKey(219, 0, 'detail', 0),
    streamBlockKey(219, 0, 'surface', 1)])
  expect(keys.size).toBe(5)
  expect(() => streamBlockAt(Infinity)).toThrow()
  expect(() => streamBlockKey(1, 4.5, 'surface', 0)).toThrow()
})
