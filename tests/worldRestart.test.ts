import { InstancedMesh, Scene } from 'three'
import { expect, it } from 'vitest'
import { createGround, level, steps } from '../rebuild/inlet'
import { landmarks, site } from '../rebuild/landmarks'
import { createFlightWorld } from '../rebuild/flightWorld'
import { advance, start } from '../rebuild/race'
import { cameraMinYCached, createGroundHeightCache, setGroundHeightSampler } from '../src/world/ground'

it('refills every terrain and water level at the same location without replacing its buffers',()=>{
  for(const step of steps){
    const grid=level(step,73), reference=level(step,987654)
    const x=-12000, z=5000
    grid.update(x,z)
    const positions=grid.geo.getAttribute('position')
    const storage=positions.array
    expect(grid.update(x,z)).toBe(0)
    grid.reseed(987654)
    expect(grid.update(x,z)).toBe(65*65)
    reference.update(x,z)
    expect(grid.geo.getAttribute('position')).toBe(positions)
    expect(positions.array).toBe(storage)
    // The interleaved storage also contains the coarse target, slopes and zones.
    const fresh=reference.geo.getAttribute('position').array
    expect(storage.every((v,i)=>v===fresh[i])).toBe(true)
    expect(grid.geo.userData).toEqual(reference.geo.userData)
    expect(grid.update(x,z)).toBe(0)
  }
})

it('drops the previous roof and cached sites while reusing one landmark mesh',()=>{
  const scene=new Scene(), height=createGround(73)
  const sites=landmarks(scene,73,height)
  const mesh=scene.children[0] as InstancedMesh
  const {x,z}=site(-2,-2,73,height)[0]!
  sites.update(x,z)
  const roof=sites.ground(x,z)
  expect(roof).toBeGreaterThan(height(x,z))
  const matrix=mesh.instanceMatrix
  for(const seed of [987654,43819,73]){
    const next=createGround(seed)
    sites.reseed(seed,next)
    expect(mesh.count).toBe(0)
    expect(sites.ground(x,z)).toBe(next(x,z))
    sites.update(x,z)
    const fresh=landmarks(new Scene(),seed,next)
    fresh.update(x,z)
    expect(sites.ground(x,z)).toBe(fresh.ground(x,z))
    expect(scene.children).toHaveLength(1)
    expect(mesh.instanceMatrix).toBe(matrix)
    expect(mesh.count).toBeGreaterThan(0)
  }
  expect(sites.ground(x,z)).toBe(roof)
})

it('keeps the query and camera coherent across restarts, including a repeated seed draw',()=>{
  const world=createFlightWorld(new Scene(),73)
  const cameraCache=createGroundHeightCache()
  const {terrain}=world
  const x=-12000,z=5000
  try {
    expect(terrain.isWater(x,z)).toBe(true)
    expect(cameraMinYCached(x,z,1,cameraCache)).toBe(1)
    for(const [draw,expected] of [[987654,987654],[987654,987655],[0xffffffff,0xffffffff],[0xffffffff,0],[73,73]] as const){
      world.restart(draw)
      const height=createGround(expected)
      const surface=Math.max(0,height(x,z))
      expect(terrain.height(x,z)).toBe(height(x,z))
      expect(terrain.surface(x,z)).toBe(surface)
      expect(terrain.isWater(x,z)).toBe(surface===0)
      expect(terrain.agl(x,2000,z)).toBe(2000-surface)
      const samples=new Float64Array(1)
      terrain.sampleMany(new Float64Array([x,z]),samples)
      expect(samples[0]).toBe(surface)
      expect(cameraMinYCached(x,z,1,cameraCache)).toBe(surface+1)
    }
  } finally {
    setGroundHeightSampler(null)
  }
})

it.each([false,true])('keeps mesh, roof clearance, camera and contact in sync across restarts (landmarks: %s)',enabled=>{
  const scene=new Scene()
  const world=createFlightWorld(scene,73,enabled ? {landmarks:true} : undefined)
  const cache=createGroundHeightCache()
  try {
    // Waterfront towers, sandstone terraces and the high-country beacon.
    for(const [seed,i,j] of [[73,-2,-2],[987654,-2,-2],[43819,-2,-4],[3721,-2,2]] as const){
      if(seed!==73)world.restart(seed)
      const height=createGround(seed)
      const {x,z}=site(i,j,seed,height)[0]!
      const legacy=landmarks(new Scene(),seed,height)
      legacy.update(x,z)
      const roof=legacy.ground(x,z), bare=height(x,z)
      expect(roof).toBeGreaterThan(bare+50)
      world.updateSites?.(x,z)
      expect(scene.children).toHaveLength(enabled ? 1 : 0)
      if(enabled)expect((scene.children[0] as InstancedMesh).count).toBeGreaterThan(0)
      const surface=enabled ? roof : bare
      expect(world.terrain.height(x,z)).toBe(bare)
      expect(world.terrain.surface(x,z)).toBe(surface)
      expect(world.terrain.agl(x,roof+20,z)).toBe(roof+20-surface)
      expect(cameraMinYCached(x,z,2,cache)).toBe(surface+2)

      const jet=Object.assign(start(),{x,y:roof-2,z})
      advance(jet,new Set(),.01,world.terrain)
      expect(jet.state).toBe(enabled ? 'impact' : 'flying')
    }
  } finally {
    setGroundHeightSampler(null)
  }
})
