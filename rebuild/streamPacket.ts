import { BufferAttribute, BufferGeometry } from 'three'
import { streamMesh } from './streamMesh'
import { streamBlockKey } from './streamBlock'

export type StreamRequest = { seed: number, block: number, revision: number, epoch: number, serial: number, maxPacketBytes?: number }
export type StreamPacket = ReturnType<typeof packStreamMesh>

export function packStreamMesh(request: StreamRequest, built: ReturnType<typeof streamMesh>) {
  const { geometry, water, metrics } = built
  const attributes = geometry.attributes
  // Each detailed slab carries two low-resolution neighbours 7.68 km away.
  // Their positions are local to their own slab. They supply distant terrain
  // only; all contact and passage gates keep using the full-resolution mesh.
  const horizon = request.revision === 2 ? [-15,15].map(offset => {
    const block = request.block + offset
    const far = streamMesh(request.seed,block,true,true,true)
    const arrays = far.geometry.attributes
    // The horizon has no contact faces. Signed normalized shorts preserve
    // lighting direction to half a quantization step per component.
    const normal = Int16Array.from(arrays.normal!.array, value => Math.round(Math.max(-1, Math.min(1, value)) * 32767))
    const shell = { block, position: arrays.position!.array as Float32Array,
      normal, color: arrays.color!.array as Float32Array,
      index: far.geometry.index!.array as Uint16Array | Uint32Array }
    far.geometry.dispose()
    return shell
  }) : []
  return {
    horizon, ...request, originZ: built.originZ, key: streamBlockKey(request.seed, request.block, 'surface', request.revision),
    position: attributes.position!.array as Float32Array,
    normal: attributes.normal!.array as Float32Array,
    color: attributes.color!.array as Float32Array,
    index: geometry.index!.array as Uint16Array | Uint32Array, water,
    buildMs: metrics.buildMs,
  }
}

export function streamBuffers(packet: StreamPacket) {
  return [packet.position, packet.normal, packet.color, packet.index, packet.water, ...packet.horizon.flatMap(s => [s.position,s.normal,s.color,s.index])]
}

export function packetBytes(packet: StreamPacket) {
  return streamBuffers(packet).reduce((sum, array) => sum + array.buffer.byteLength, 0)
}

export function unpackStreamMesh(packet: StreamPacket) {
  if (packet.position.length !== packet.color.length || packet.position.length !== packet.normal.length ||
      packet.position.length % 3 || packet.index.length !== 3 * packet.water.length)
    throw new Error('Incomplete streamed surface')
  const geometry = new BufferGeometry()
  for (const name of ['position', 'normal', 'color'] as const)
    geometry.setAttribute(name, new BufferAttribute(packet[name], 3))
  geometry.setIndex(new BufferAttribute(packet.index, 1))
  geometry.computeBoundingBox()
  return geometry
}
