import { MeshLambertMaterial } from 'three'
import { expect, it } from 'vitest'
import { streamMesh } from '../rebuild/streamMesh'
import { streamRegion } from '../rebuild/streamRegion'
import { packStreamMesh } from '../rebuild/streamPacket'
import { streamSurface } from '../rebuild/streamSurface'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('preserves local coordinates more than a million kilometres from launch', () => {
  const region = 200000, arm = streamRegion(219, region).passages[0]!
  const station = arm.station(.95), block = Math.floor(station.center.z / 512)
  const built = streamMesh(219, block, true)
  expect(built.geometry.boundingBox!.min.z).toBe(0)
  expect(built.geometry.boundingBox!.max.z).toBe(512)
  const material = new MeshLambertMaterial()
  const packet = packStreamMesh({seed:219, block, revision:1, serial:1, epoch:0}, built)
  const surface = streamSurface(packet, material)
  expect(surface.draws.group.position.z).toBe(block*512)
  expect(surface.contacts.below(station.center)?.gap).toBeGreaterThan(100)
  expect(surface.contacts.clear(station.center, 45)).toBe(true)
  surface.dispose(); material.dispose()
})
