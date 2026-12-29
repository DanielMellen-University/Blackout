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
