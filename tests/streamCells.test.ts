import { Vector3 } from 'three'
import { expect, it } from 'vitest'
import { packStreamCells } from '../rebuild/streamCells'
import { indexForkSurface } from '../rebuild/rewriteContact'
import { streamMesh } from '../rebuild/streamMesh'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('charges exact sparse-index bytes and distinguishes signed distant cells', () => {
  const cells = packStreamCells(new Map([[2 ** 38, [13]], [-51, [1, 8]]]))
  expect(cells.bytes).toBe(2 * 8 + 3 * 4 + 3 * 4)
  expect(Array.from(cells.get(-51)!)).toEqual([1, 8])
  expect(Array.from(cells.get(2 ** 38)!)).toEqual([13])
  expect(cells.get(-50)).toBeUndefined()
})

it('preserves first AGL and swept contacts in both separated passages', () => {
  const built = streamMesh(219, 0)
  const reference = indexForkSurface(built.geometry, built.water)
  const packed = indexForkSurface(built.geometry, built.water, true)
  expect(packed.cellBytes).toBeGreaterThan(0)
  for (const origin of [new Vector3(680, 240, 120), new Vector3(-680, -120, 120)]) {
    const end = origin.clone().add(new Vector3(0, -420, 0))
    expect(packed.below(origin)).toEqual(reference.below(origin))
    const hit = packed.sweep(origin, end, 4)
    expect(hit).toBeTruthy()
    expect(hit).toEqual(reference.sweep(origin, end, 4))
  }
})
