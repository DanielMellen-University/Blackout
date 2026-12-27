import { MeshLambertMaterial, Scene, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { streamRuntime } from '../rebuild/streamRuntime'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('synchronously recovers an unprepared seam before either reachable lane moves', () => {
  const land = new Scene(), material = new MeshLambertMaterial()
  const runtime = streamRuntime(219, land, material, false, 0)
  runtime.beforeMovement(0)
  for (const [x, y] of [[680, 240], [-680, -120]]) {
    const p = new Vector3(x, y, -8)
    expect(runtime.contact.sweep(p, p.clone().setZ(29), 8)).toBeNull()
    expect(runtime.contact.below(p)?.gap).toBeGreaterThan(100)
  }
  expect(runtime.stats().synchronousLoads).toBe(2)
  runtime.beforeMovement(0)
  expect(runtime.stats().synchronousLoads).toBe(2)
  runtime.reset()
  expect(land.children).toHaveLength(0)
  expect(runtime.stats().resident.bytes).toBe(0)
  material.dispose()
})
