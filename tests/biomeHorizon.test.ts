import { MeshLambertMaterial } from 'three'
import { expect, it } from 'vitest'
import { streamMesh } from '../rebuild/streamMesh'
import { packStreamMesh, packetBytes } from '../rebuild/streamPacket'
import { streamSurface } from '../rebuild/streamSurface'

it('charges both distant shores, regenerates their signatures and releases their draw storage', () => {
  const job = { seed:219, block:0, revision:2, epoch:0, serial:1 }
  const build = () => packStreamMesh(job,streamMesh(job.seed,job.block,true,true))
  const material = new MeshLambertMaterial()
  const packet = build()
  const surface = streamSurface(packet,material)
  const repeat = streamSurface(build(),material)
  try {
    expect(surface.horizon.map(s=>s.block)).toEqual([-15,15])
    for (const [i, shell] of packet.horizon.entries()) {
      const source = streamMesh(job.seed,shell.block,true,true,true).geometry
      try {
        const actual = surface.horizon[i]!.mesh.geometry
        expect(shell.position).toEqual(source.attributes.position!.array)
        expect(shell.index).toEqual(source.index!.array)
        const lighting = actual.getAttribute('normal')
        expect(lighting.normalized).toBe(true)
        expect(shell.normal.byteLength * 2).toBe(source.attributes.normal!.array.byteLength)
        let maxError = 0
        for (let j = 0; j < shell.normal.length; j++) {
          maxError = Math.max(maxError, Math.abs(shell.normal[j]! / 32767 - source.attributes.normal!.array[j]!))
        }
        expect(maxError).toBeLessThanOrEqual(0.5 / 32767 + 1e-7)
      } finally { source.dispose() }
    }
    const distant = packet.horizon.reduce((total,shell)=>total+shell.position.byteLength+
      shell.normal.byteLength+shell.color.byteLength+shell.index.byteLength,0)
    expect(distant).toBeGreaterThan(0)
    expect(packetBytes(packet)).toBeLessThanOrEqual(4*1024*1024)
    expect(surface.cpuBytes).toBeGreaterThanOrEqual(packetBytes(packet))
    expect(surface.gpuBytes).toBeGreaterThan(distant)
    expect(surface.signature()).toBe(repeat.signature())
    let released = 0
    for (const part of surface.horizon) part.mesh.geometry.addEventListener('dispose',()=>released++)
    surface.dispose()
    expect(released).toBe(2)
  } finally { surface.dispose(); repeat.dispose(); material.dispose() }
})
