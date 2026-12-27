import { expect, it } from 'vitest'
import { streamResident } from '../rebuild/streamResident'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('keeps reversal history by recency, pins exits, and disposes rejected or evicted slabs', () => {
  const removed: number[] = []
  const make = (block: number, bytes = 10) => ({ block, bytes, triangles: 2, dispose: () => { removed.push(block) } })
  const cache = streamResident<ReturnType<typeof make>>(30), pinned = new Set([1])
  for (const id of [0, 1, 2]) cache.admit(make(id), pinned)
  cache.touch(0)
  expect(cache.admit(make(3), pinned)).toBe(true)
  expect(removed).toEqual([2])
  expect(cache.admit(make(4, 25), pinned)).toBe(false)
  expect([...cache.records.keys()]).toEqual([1, 0, 3])
  for (let i = 5; i < 200; i++) cache.admit(make(i), pinned)
  expect(cache.stats()).toMatchObject({ bytes: 30, peakBytes: 30, records: 3, peakTriangles: 6 })
  cache.trimOutside(new Set([1]), 1)
  expect([...cache.records.keys()]).toEqual([1, 199])
  cache.clear()
  expect(cache.stats().bytes).toBe(0)
})
