import { BufferAttribute, BufferGeometry, Mesh, MeshLambertMaterial } from 'three'
import { expect, it } from 'vitest'
import { createForkDraw } from '../rebuild/rewriteDraw'

it.each([65535, 65536])('preserves the highest referenced vertex in a %i-vertex draw', count => {
  const surface = new BufferGeometry()
  surface.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3))
  surface.setIndex([0, 1, count - 1])
  const material = new MeshLambertMaterial()
  const batch = createForkDraw(surface, material)
  const elements = (batch.group.children[0] as Mesh).geometry.index!.array
  expect(elements).toBeInstanceOf(count <= 65535 ? Uint16Array : Uint32Array)
  expect([...elements]).toEqual([0, 1, count - 1])
  expect(batch.indexBytes).toBe(elements.byteLength)
  batch.dispose()
  surface.dispose()
  material.dispose()
})
