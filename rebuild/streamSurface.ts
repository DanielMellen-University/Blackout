import { MeshLambertMaterial, Vector3 } from 'three'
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
  const axialGates = gates.filter(gate => !gate.axis)
  for (const gate of axialGates) gate.center.z -= packet.originZ
  fitRegionalApertures(axialGates, geometry)
  for (const gate of axialGates) gate.center.z += packet.originZ
  let apertureBytes = 0
  for (const gate of gates) {
    if (!gate.section) continue
    gate.packedSection = Float64Array.from(gate.section.flat())
    apertureBytes += gate.packedSection.byteLength
    delete gate.section
  }
  const local = indexForkSurface(geometry, packet.water, true)
  const a = new Vector3(), b = new Vector3()
  function relative(point: Vector3, target: Vector3) {
    target.copy(point); target.z -= packet.originZ
    return target
  }
  const contacts = {
    cellBytes: local.cellBytes,
    below: (p: Vector3) => local.below(relative(p, a)),
    clear: (p: Vector3, r: number) => local.clear(relative(p, a), r),
    sweep(from: Vector3, to: Vector3, radius: number) {
      const hit = local.sweep(relative(from, a), relative(to, b), radius)
      if (hit) hit.point.z += packet.originZ
      return hit
    }
  }
  const draws = createForkDraw(geometry, material)
  draws.group.position.z = packet.originZ
  const vertices = packet.position.byteLength + packet.normal.byteLength + packet.color.byteLength
  const cpuBytes = apertureBytes + packetBytes(packet) + contacts.cellBytes + draws.indexBytes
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
    apertureBytes, cpuBytes, gpuBytes, bytes: cpuBytes + gpuBytes, triangles: packet.water.length }
}
