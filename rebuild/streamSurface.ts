import { BufferGeometry, BufferAttribute, Mesh, MeshLambertMaterial, Vector3 } from 'three'
import { streamGates } from './streamGates'
import { fitRegionalApertures } from './regionalApertures'
import { indexForkSurface } from './rewriteContact'
import { createForkDraw } from './rewriteDraw'
import { streamBuffers, packetBytes, unpackStreamMesh, type StreamPacket } from './streamPacket'

export type StreamSurface = ReturnType<typeof streamSurface>

/** Construct contact and visible geometry as one revision. The draw parts
 * share vertex storage with contact but allocate independent draw indices. */
export function streamSurface(packet: StreamPacket, material: MeshLambertMaterial) {
  const geometry = unpackStreamMesh(packet)
  const gates = streamGates(packet.seed, packet.block)
  const axialGates = gates.filter(gate => !gate.axis)
  for (const gate of axialGates) gate.center.z -= packet.originZ
  fitRegionalApertures(axialGates, geometry, packet.revision >= 2)
  for (const gate of axialGates) gate.center.z += packet.originZ
  let apertureBytes = 0
  const packed = new Map<NonNullable<typeof gates[number]["section"]>,Float64Array>()
  for (const gate of gates) {
    if (!gate.section) continue
    let edges = packed.get(gate.section)
    if (!edges) {
      edges = Float64Array.from(gate.section.flat())
      packed.set(gate.section,edges)
      apertureBytes += edges.byteLength
    }
    gate.packedSection = edges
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
  let horizonBytes = 0, horizonTriangles = 0
  const horizon = packet.horizon.map(shell => {
    const geometry = new BufferGeometry()
    for (const name of ['position','normal','color'] as const)
      geometry.setAttribute(name,new BufferAttribute(shell[name],3,name === 'normal'))
    geometry.setIndex(new BufferAttribute(shell.index,1))
    geometry.computeBoundingSphere()
    const mesh = new Mesh(geometry,material)
    mesh.position.z = 512*(shell.block-packet.block)
    draws.group.add(mesh)
    horizonBytes += shell.position.byteLength+shell.normal.byteLength+shell.color.byteLength+shell.index.byteLength
    horizonTriangles += shell.index.length/3
    return { block:shell.block, mesh }
  })
  const vertices = packet.position.byteLength + packet.normal.byteLength + packet.color.byteLength
  const cpuBytes = apertureBytes + packetBytes(packet) + contacts.cellBytes + draws.indexBytes
  const gpuBytes = vertices + draws.indexBytes + horizonBytes
  let digest:string|undefined
  function signature(){
    if(digest)return digest
    let hash=2166136261
    for(const array of streamBuffers(packet))
      for(const byte of new Uint8Array(array.buffer,array.byteOffset,array.byteLength))hash=Math.imul(hash^byte,16777619)
    return digest=(hash>>>0).toString(16).padStart(8,'0')
  }
  let disposed = false
  function dispose() {
    if (disposed) return
    disposed = true
    draws.group.removeFromParent()
    for (const part of horizon) part.mesh.geometry.dispose()
    draws.dispose()
    geometry.dispose()
    draws.group.clear()
  }
  return { block: packet.block, key: packet.key, serial:packet.serial,signature, horizon, geometry, contacts, gates, draws, dispose,
    apertureBytes, cpuBytes, gpuBytes, bytes: cpuBytes + gpuBytes, triangles: packet.water.length + horizonTriangles }
}
