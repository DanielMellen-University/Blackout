import { Scene } from 'three'
import { expect, it } from 'vitest'
import { createGround } from '../rebuild/inlet'
import { advance, start } from '../rebuild/race'
import { landmarks, site } from '../rebuild/landmarks'
import { cameraMinY, setGroundHeightSampler } from '../src/world/ground'
import { createTerrainQuery } from '../rebuild/terrainQuery'

it('matches the existing sampled height exactly on random points across three worlds',()=>{
  let state=42
  function coordinate(){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return (state/4294967296-.5)*400000
  }
  const xz=Float64Array.from({length:4096},coordinate)
  const out=new Float64Array(xz.length/2)
  for(const seed of [0,73,987654]){
    const old=createGround(seed), query=createTerrainQuery(createGround(seed))
    query.sampleMany(xz,out)
    for(let i=0;i<out.length;i++){
      const x=xz[2*i]!, z=xz[2*i+1]!, h=old(x,z)
      expect(query.height(x,z)).toBe(h)
      expect(out[i]).toBe(Math.max(0,h))
    }
  }
})

it('reports signed clearance over ground and sea level, not the lake bed',()=>{
  const query=createTerrainQuery(x=>x)
  const out=new Float64Array(4).fill(-1)
  query.sampleMany(new Float64Array([-65,2, 0,10, 40,7]),out)
  expect(Array.from(out)).toEqual([0,0,40,-1])
  expect(query.height(-65,2)).toBe(-65)
  expect(query.agl(-65,138,2)).toBe(138)
  expect(query.agl(40,30,7)).toBe(-10)
  expect(query.isWater(-65,2)).toBe(true)
  expect(query.isWater(0,10)).toBe(true)
  expect(query.isWater(40,7)).toBe(false)
  expect(()=>query.sampleMany(new Float64Array(3),out)).toThrow(RangeError)
  expect(()=>query.sampleMany(new Float64Array(10),out)).toThrow(RangeError)
})

it('preserves the current roof override without raising the bare height',()=>{
  const height=createGround(73)
  const {ground,update}=landmarks(new Scene(),73,height)
  const {x,z}=site(-2,-2,73,height)[0]!
  const query=createTerrainQuery(height,ground)
  update(x,z)
  const roof=ground(x,z)
  expect(roof).toBeGreaterThan(height(x,z))
  expect(query.height(x,z)).toBe(height(x,z))
  expect(query.surface(x,z)).toBe(roof)
  expect(query.agl(x,roof+25,z)).toBeCloseTo(25)
  expect(query.isWater(x,z)).toBe(false)
  const out=new Float64Array(2)
  query.sampleMany(new Float64Array([x,z,x+150,z]),out)
  expect(Array.from(out)).toEqual([roof,height(x+150,z)])
})

it('gives the camera floor and instrument the same surface, including on a shore',()=>{
  const query=createTerrainQuery((x,z)=>x+z)
  setGroundHeightSampler(query.surface)
  try {
    for(const x of [-7,0,7]){
      const floor=cameraMinY(x,2,1.5)
      expect(floor).toBe(Math.max(0,x+2)+1.5)
      expect(query.agl(x,floor,2)).toBe(1.5)
    }
  } finally {
    setGroundHeightSampler(null)
  }
})

it('batches the hull once per sweep and takes the first contact in hull order',()=>{
  const jet=start(), query=createTerrainQuery(()=>-35)
  let batches=0
  query.sampleMany=(xz,out)=>{
    batches++
    expect(xz.length).toBe(out.length*2)
    expect(out.length).toBeGreaterThan(1)
    out.fill(0)
    out[0]=138
    out[1]=150
  }
  query.isWater=()=>false
  advance(jet,new Set(),.08,query)
  expect(batches).toBe(1)
  expect(jet.impact?.point.toArray()).toEqual([jet.x,138,jet.z])
  expect(jet.impact?.water).toBe(false)
})
