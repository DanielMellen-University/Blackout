import { MeshLambertMaterial } from 'three'
import { streamGates } from './streamGates'
import { fitRegionalApertures } from './regionalApertures'
import { indexForkSurface } from './rewriteContact'
import { createForkDraw } from './rewriteDraw'
import { packetBytes, unpackStreamMesh, type StreamPacket } from './streamPacket'

export type StreamSurface = ReturnType<typeof streamSurface>

/** Construct contact and visible geometry as one revision. The draw parts
 * share vertex storage with contact but allocate independent draw indices. */
export function streamSurface(packet: StreamPacket, material: MeshLambertMaterial) {
  const geometry = unpackStreamMesh(packet)
  const gates = streamGates(packet.seed, packet.block)
  fitRegionalApertures(gates.filter(gate => !gate.axis), geometry)
  const contacts = indexForkSurface(geometry, packet.water, true)
  const draws = createForkDraw(geometry, material)
  const vertices = packet.position.byteLength + packet.normal.byteLength + packet.color.byteLength
  const cpuBytes = packetBytes(packet) + contacts.cellBytes + draws.indexBytes
  const gpuBytes = vertices + draws.indexBytes
  let disposed = false
  function dispose() {
    if (disposed) return
    disposed = true
    draws.group.removeFromParent()
    draws.dispose()
    geometry.dispose()
    draws.group.clear()
  }
  return { block: packet.block, key: packet.key, geometry, contacts, gates, draws, dispose,
    cpuBytes, gpuBytes, bytes: cpuBytes + gpuBytes, triangles: packet.water.length }
}
