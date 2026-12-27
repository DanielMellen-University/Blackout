import { expect, it } from 'vitest'
import type { BufferGeometry } from 'three'
import { streamMesh } from '../rebuild/streamMesh'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

function slice(geometry: BufferGeometry, plane: number) {
  const points = geometry.getAttribute('position')
  const normals = geometry.getAttribute('normal')
  const coordinates = []
  for (let i = 0; i < points.count; i++) {
    if (points.getZ(i) === plane) coordinates.push([points.getX(i), points.getY(i), normals.getX(i), normals.getY(i), normals.getZ(i)].join('/'))
  }
  return coordinates.sort()
}

it('builds identical shared contours in independent slabs beyond the bounded fixture', () => {
  const right = streamMesh(219, 36), left = streamMesh(219, 35)
  const plane = 36 * 512
  expect(left.geometry.boundingBox!.max.z).toBe(plane)
  expect(right.geometry.boundingBox!.min.z).toBe(plane)
  const boundary = slice(left.geometry, plane)
  expect(boundary.length).toBeGreaterThan(20)
  expect(slice(right.geometry, plane)).toEqual(boundary)
  expect(right.water.length).toBe(right.geometry.index!.count / 3)
})
