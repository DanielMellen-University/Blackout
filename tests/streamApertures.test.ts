import { MeshLambertMaterial } from 'three'
import { expect, it } from 'vitest'
import { streamMesh } from '../rebuild/streamMesh'
import { packStreamMesh } from '../rebuild/streamPacket'
import { streamSurface } from '../rebuild/streamSurface'
import { traceCrossings } from '../rebuild/regionalCrossings'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('charges the three collision-matched aperture contours to the resident byte ceiling', () => {
  const block = Math.floor(24000 / 512), seed = 219
  const packet = packStreamMesh({ seed, block, serial: 1, epoch: 0, revision: 1 }, streamMesh(seed, block))
  const material = new MeshLambertMaterial(), surface = streamSurface(packet, material)
  expect(surface.apertureBytes).toBeGreaterThan(0)
  expect(surface.apertureBytes).toBe(surface.gates.reduce((n,g) => n+(g.packedSection?.byteLength??0),0))
  for (const gate of surface.gates.filter(g => g.center.z === 24000)) {
    const a=gate.center.clone(),b=gate.center.clone()
    a.z--;b.z++
    expect(traceCrossings(surface.gates,a,b).map(e=>e.id)).toEqual([gate.id])
  }
  surface.dispose(); material.dispose()
})
