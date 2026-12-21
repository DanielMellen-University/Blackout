import { Mesh, Raycaster, Scene, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { createArchipelago } from '../rebuild/archipelago'
import { daylight } from '../rebuild/archipelagoArt'
import { createFlightWorld } from '../rebuild/flightWorld'
import type { TerrainSample } from '../rebuild/terrainField'
import { level } from '../rebuild/inlet'
import { advance, start } from '../rebuild/race'
import { cameraMinYCached, createGroundHeightCache, setGroundHeightSampler } from '../src/world/ground'

const seeds=[0,73,987654,43819,3721,0xffffffff]

it('repeats height in millimetres and climate across six seeded 100 km regions',()=>{
  const digests=seeds.map(seed=>{
    const field=createArchipelago(seed)
    let hash=0x811c9dc5
    for(let i=-20;i<=20;i++)for(let j=-20;j<=20;j++){
      const x=i*2591.25,z=j*2467.75
      const {dry,high}=field.climate(x,z)
      for(const n of [field.height(x,z)*1000,dry*65535,high*65535]){
        hash=Math.imul(hash^Math.round(n),0x01000193)
      }
    }
    return hash>>>0
  })
  expect(digests).toEqual([676317962,1295093288,2152842832,2572877993,1288852891,3637379173])
})

it('spans open sea, low country and high ridges without exceeding the vertical envelope',()=>{
  for(const seed of seeds){
    const field=createArchipelago(seed)
    let sea=0, plains=0, peaks=0, plateaus=0, towers=0, lowest=Infinity, highest=-Infinity
    for(let x=-100000;x<=100000;x+=1250)for(let z=-100000;z<=100000;z+=1250){
      const y=field.height(x,z)
      lowest=Math.min(y,lowest)
      highest=Math.max(y,highest)
      if(y<=0)sea++
      else if(y<300)plains++
      else if(y>1800)peaks++
      if(y>=3000&&y<=7000)plateaus++
      if(y>=40000)towers++
    }
    expect(lowest).toBeGreaterThan(-400)
    expect(lowest).toBeLessThan(-180)
    expect(highest).toBeGreaterThan(50000)
    expect(highest).toBeLessThan(210000)
    expect(plateaus).toBeGreaterThan(790)
    expect(towers).toBeGreaterThan(5)
    expect(towers).toBeLessThan(2700)
    expect(sea).toBeGreaterThan(2000)
    expect(sea).toBeLessThan(10000)
    expect(plains).toBeGreaterThan(1000)
    expect(peaks).toBeGreaterThan(2300)
  }
})

it('restarts over a fresh valley, clears the first 6 km at full speed and samples the actual mesh',()=>{
  const scene=new Scene()
  const world=createFlightWorld(scene,73,{field:createArchipelago,faceted:true})
  const cache=createGroundHeightCache()
  const mesh=new Mesh(world.grids[0]!.geo)
  const ray=new Raycaster()
  try{
    for(const seed of seeds){
      world.restart(seed)
      expect(world.seed).toBe(seed)
      const {terrain}=world
      expect(terrain.height(0,0)).toBeGreaterThan(0)
      expect(world.launchY).toBe(createArchipelago(seed).launchY)
      expect(terrain.agl(0,world.launchY,0)).toBeGreaterThan(40)
      expect(cameraMinYCached(0,0,2,cache)).toBe(terrain.height(0,0)+2)
      const jet=start()
      jet.y=world.launchY
      jet.speed=3000
      for(let frame=0;frame<25;frame++)advance(jet,new Set(['ShiftLeft']),.08,terrain)
      expect(jet.state).toBe('flying')
      expect(jet.z).toBeCloseTo(6000)
      for(const [x,z] of [[0,0],[850.6,951.2],[-851.2,951.6],[2345.3,3101.85],[-9998,5056]] as const){
        world.grids[0]!.update(x,z)
        mesh.geometry.computeBoundingSphere()
        ray.set(new Vector3(x,210000,z),new Vector3(0,-1,0))
        const y=ray.intersectObject(mesh)[0]!.point.y
        expect(terrain.height(x,z)).toBeCloseTo(y,3)
        expect(terrain.agl(x,210000,z)).toBeCloseTo(210000-Math.max(0,y),3)
        expect(cameraMinYCached(x,z,2,cache)).toBeCloseTo(Math.max(0,y)+2,3)
      }
      expect(scene.children).toHaveLength(0)
    }
  }finally{setGroundHeightSampler(null)}
})

it.each(Array.from({length:16},(_,i)=>Math.imul(i,0x9e3779b1)>>>0))(
  'keeps the first six kilometres of archipelago seed %i clear of the real ground, without a level floor',seed=>{
  const field=createArchipelago(seed)
  let lowest=Infinity,highest=-Infinity
  for(let z=0;z<=6000;z+=10){
    const y=field.height(0,z)
    lowest=Math.min(lowest,y)
    highest=Math.max(highest,y)
  }
  expect(highest-lowest).toBeGreaterThan(5)
  expect(highest).toBeLessThanOrEqual(field.launchY-40)
})

it('flies a low beach, middle country and high pass into a sustained climb with boost',()=>{
  const world=createFlightWorld(new Scene(),73,{field:createArchipelago,faceted:true})
  try{
    for(const [seed,band] of [[987654,0],[73,1],[3721,2]] as const){
      world.restart(seed)
      const jet=start(),keys=new Set(['ShiftLeft'])
      jet.y=world.launchY
      expect(jet.y<300?0:jet.y<5000?1:2).toBe(band)
      for(let frame=0;frame<241;frame++){
        if(frame===19)keys.add('KeyW')
        if(frame===42)keys.delete('KeyW')
        advance(jet,keys,.08,world.terrain)
        expect(jet.state).toBe('flying')
      }
      expect(jet.y-world.launchY).toBeGreaterThan(37000)
      expect(world.terrain.agl(jet.x,jet.y,jet.z)).toBeGreaterThan(0)
    }
  }finally{setGroundHeightSampler(null)}
})

it('retains metre-scale AGL, camera clearance and collision at an extreme summit',()=>{
  const world=createFlightWorld(new Scene(),43819,{field:createArchipelago,faceted:true})
  const {terrain}=world
  try{
    const x=-250190,z=4330,y=terrain.height(x,z)
    expect(y).toBeGreaterThan(160000)
    expect(terrain.agl(x,y+42,z)).toBeCloseTo(42,5)
    expect(cameraMinYCached(x,z,2,createGroundHeightCache())).toBeCloseTo(y+2,4)
    const grid=world.grids[0]!
    grid.update(x,z)
    const mesh=new Mesh(grid.geo)
    const ray=new Raycaster(new Vector3(x,y+200,z),new Vector3(0,-1,0))
    // At 163 km the Float32 mesh has a 15.625 mm increment.
    expect(Math.abs(ray.intersectObject(mesh)[0]!.point.y-y)).toBeLessThan(.008)
    const jet=start()
    Object.assign(jet,{x,y,z})
    advance(jet,new Set(),.002,terrain)
    expect(jet.state).toBe('impact')
    expect(jet.impact?.water).toBe(false)
  }finally{setGroundHeightSampler(null)}
})

it('reuses daylight uniforms on restart and reproduces the original light for a given seed',()=>{
  const sky=daylight(73)
  const read=()=>Object.values(sky.uniforms).map(u=>u.value.toArray())
  const original=read(), direction=sky.uniforms.lightDir.value
  for(const seed of [3721,43819,987654]){
    sky.reset(seed)
    expect(read()).not.toEqual(original)
    expect(direction).toBe(sky.uniforms.lightDir.value)
    expect(direction.length()).toBeCloseTo(1)
    expect(direction.y).toBeGreaterThan(.3)
  }
  sky.reset(73)
  expect(read()).toEqual(original)
})

it('streams the same triangles and climate with one height probe instead of five per new sample',()=>{
  let calls=0
  const source=createArchipelago(73)
  const counted={...source,
    sample(x:number,z:number,out:TerrainSample){calls++;source.sample(x,z,out)},
    height(x:number,z:number){calls++;return source.height(x,z)}
  }
  const lean=level(10,73,counted,true)
  const full=level(10,73,source)
  expect(lean.geo.hasAttribute('slopes')).toBe(false)
  expect(lean.geo.getAttribute('position').array.byteLength).toBe(65*65*8*4)
  for(const [x,z] of [[0,0],[-11,12],[1200,1005],[1221,1005],[1221,1005]] as const){
    calls=0
    const count=lean.update(x,z)
    expect(calls).toBe(count)
    expect(count).toBe(full.update(x,z))
    expect(lean.geo.index).toBe(full.geo.index)
    expect(lean.geo.userData).toEqual(full.geo.userData)
    for(const attr of ['position','coarse','zones']){
      const a=lean.geo.getAttribute(attr), b=full.geo.getAttribute(attr)
      for(let i=0;i<a.count;i++){
        if(a.getX(i)!==b.getX(i)||a.getY(i)!==b.getY(i)||(a.itemSize===3&&a.getZ(i)!==b.getZ(i))){
          throw new Error(attr+' differs at vertex '+i)
        }
      }
    }
  }
})
