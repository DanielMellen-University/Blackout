import { expect, it } from 'vitest'
import * as terrain from '../rebuild/terrainNoise'

function noiseDigest({hash,noise,warp,fbm,ridges,cell}:typeof terrain){
  let h=0x811c9dc5
  for(const seed of [0,73,0x80000000,0xffffffff]){
    for(let i=-64;i<=64;i++){
      const x=i*217.413+1.87,z=398.19-i*i*.219
      const {u,v}=warp(x,z,seed),c=cell(x,z,seed)
      const samples=[hash(i,-i,seed),noise(x,z,seed),fbm(x,z,seed),ridges(x,z,seed),u,v,c.r2,c.dx,c.dz,c.id]
      for(const sample of samples)h=Math.imul(h^Math.round(sample*1000000),0x01000193)
    }
  }
  return h>>>0
}

it('keeps seeded gradient, warp, cellular and octave functions reproducible',()=>{
  expect(noiseDigest(terrain)).toBe(757117847)
})

it('finds the same feature on either side of a cell boundary and keeps its distance continuous',()=>{
  for(const seed of [0,73,0xffffffff])for(let i=-18;i<=18;i++){
    const x=i*.371
    const a=terrain.cell(x,i-1e-8,seed),b=terrain.cell(x,i+1e-8,seed)
    expect(Math.abs(a.r2-b.r2)).toBeLessThan(3e-8)
    expect(terrain.cell(x-a.dx,i-1e-8-a.dz,seed).id).toBe(a.id)
    expect(a.r2).toBeLessThan(1.126)
  }
})
