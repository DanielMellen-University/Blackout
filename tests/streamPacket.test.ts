import { expect, it } from 'vitest'
import { packStreamMesh, packetBytes, streamBuffers, unpackStreamMesh } from '../rebuild/streamPacket'
import { streamMesh } from '../rebuild/streamMesh'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('transfers exactly the recorded surface buffers and retains one immutable face ordering', () => {
  const request = { seed: 219, block: -16, revision: 1, epoch: 3, serial: 5 }
  const built = streamMesh(request.seed, request.block)
  const packet = packStreamMesh(request, built)
  const bytes = packetBytes(packet)
  expect(bytes).toBe(built.metrics.bufferBytes + built.water.byteLength)
  const copy = structuredClone(packet, { transfer: streamBuffers(packet).map(a => a.buffer as ArrayBuffer) })
  expect(packetBytes(packet)).toBe(0)
  expect(packetBytes(copy)).toBe(bytes)
  const restored = unpackStreamMesh(copy)
  expect(restored.getAttribute('position').array).toBe(copy.position)
  expect(restored.index!.array).toBe(copy.index)
  expect(copy.key).toBe('regional-stream-v1/219/-2/-16/surface/1')
  expect(() => unpackStreamMesh({ ...copy, water: new Uint8Array(0) })).toThrow()
})
