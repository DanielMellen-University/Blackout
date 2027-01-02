import { MeshLambertMaterial, Scene } from 'three'
import { expect, it } from 'vitest'
import { packStreamMesh } from '../rebuild/streamPacket'
import { streamMesh } from '../rebuild/streamMesh'
import { streamSurface } from '../rebuild/streamSurface'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('accounts for unique CPU and GPU buffers and disposes every draw on eviction', () => {
  const request = { seed: 219, block: 3, revision: 1, epoch: 0, serial: 1 }
  const packet = packStreamMesh(request, streamMesh(219, 3))
  const material = new MeshLambertMaterial()
  const surface = streamSurface(packet, material)
  const scene = new Scene()
  scene.add(surface.draws.group)
  expect(surface.cpuBytes).toBeGreaterThan(surface.gpuBytes)
  expect(surface.gpuBytes).toBe(packet.position.byteLength * 3 + packet.index.length * Uint16Array.BYTES_PER_ELEMENT)
  let disposals = 0
  for (const part of surface.draws.group.children) {
    const mesh = part as import('three').Mesh
    expect(mesh.geometry.getAttribute('position')).toBe(surface.geometry.getAttribute('position'))
    mesh.geometry.addEventListener('dispose', () => disposals++)
  }
  surface.geometry.addEventListener('dispose', () => disposals++)
  surface.dispose(); surface.dispose()
  expect(disposals).toBe(surface.draws.parts + 1)
  expect(scene.children).toHaveLength(0)
  material.dispose()
})
