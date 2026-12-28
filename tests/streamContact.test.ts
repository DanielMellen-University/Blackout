import { Vector3 } from 'three'
import { expect, it } from 'vitest'
import { streamContact } from '../rebuild/streamContact'
import { streamMesh } from '../rebuild/streamMesh'
import { indexForkSurface } from '../rebuild/rewriteContact'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('checks both sides of a seam for a rendered strike and a clear boosted movement', () => {
  const surfaces = [0, 1].map(block => {
    const built = streamMesh(219, block)
    return { contacts: indexForkSurface(built.geometry, built.water, true) }
  })
  const contact = streamContact(id => surfaces[id])
  const start = new Vector3(-620, -110, 508), end = start.clone()
  end.z = 532
  expect(contact.clear(start, 12)).toBe(true)
  expect(contact.sweep(start, end, 8)).toBeNull()
  end.y -= 500
  const hit = contact.sweep(start, end, 8)
  expect(hit?.block).toBe(1)
  expect(hit?.fraction).toBeGreaterThan(0)
  expect(contact.below(start)?.gap).toBeGreaterThan(100)
  expect(() => contact.clear(new Vector3(0, 0, 1023), 4)).toThrow('Unprepared contact slab 2')
})
