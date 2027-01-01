import { MeshLambertMaterial } from 'three'
import { beforeAll, expect, it } from 'vitest'
import { horizonReady } from '../rebuild/streamHorizon'
import { streamMesh } from '../rebuild/streamMesh'
import { packStreamMesh, packetBytes } from '../rebuild/streamPacket'
import { streamSurface } from '../rebuild/streamSurface'

const job = { seed:219, block:0, revision:2, epoch:0, serial:1 }
const build = () => packStreamMesh(job,streamMesh(job.seed,job.block,true,true))
let packet:ReturnType<typeof build>
beforeAll(async()=>{await horizonReady;packet=build()})

for(const i of [0,1])it('retains original terrain vertices and lighting for horizon '+i,()=>{
  const shell=packet.horizon[i]!
  const source=streamMesh(job.seed,shell.block,true,true,true).geometry
  try {
    const points=source.getAttribute('position'), normals=source.getAttribute('normal')
    const ids=new Map<string,number>()
    for(let j=0;j<points.count;j++)ids.set([points.getX(j),points.getY(j),points.getZ(j)].join('/'),j)
    let missing=0,maxError=0
    for(let j=0;j<shell.position.length;j+=3){
      const id=ids.get(shell.position.subarray(j,j+3).join('/'))
      if(id===undefined){missing++;continue}
      for(let c=0;c<3;c++)maxError=Math.max(maxError,Math.abs(shell.normal[j+c]!/32767-normals.array[3*id+c]!))
    }
    expect(missing).toBe(0)
    expect(maxError).toBeLessThanOrEqual(.5/32767+1e-7)
    expect(shell.index.length).toBeLessThan(source.index!.count/2)
    expect(shell.normal.length).toBe(shell.position.length)
  }finally{source.dispose()}
})

it('charges both distant shores, regenerates their signatures and releases their draw storage', () => {
  const material = new MeshLambertMaterial()
  const surface = streamSurface(packet,material)
  const repeat = streamSurface(build(),material)
  try {
    expect(surface.horizon.map(s=>s.block)).toEqual([-15,15])
    expect(surface.horizon.every(s=>s.mesh.geometry.getAttribute('normal').normalized)).toBe(true)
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
