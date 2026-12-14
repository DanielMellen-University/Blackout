import { Scene } from 'three'
import { expect, it } from 'vitest'
import { cylinderStep, parseCylinderStart } from '../rebuild/cylinderCoordinates'
import { findUpland } from '../rebuild/cylinderStart'
import { createCylinderTerrain, cylinderLaunchClearance } from '../rebuild/cylinderTerrain'
import { createCylinderWorld, cylinderPilot } from '../rebuild/cylinderWorld'
import { advance } from '../rebuild/race'

it('keeps ordinary, seed-only and unknown start links on the coast',()=>{
  const parse=(query:string)=>parseCylinderStart(new URLSearchParams(query))
  expect(parse('start=upland')).toBe('upland-v1')
  expect(parse('seed=0&start=upland&startVersion=1')).toBe('upland-v1')
  for(const query of ['','seed=73','startVersion=1','start=high','start=upland&startVersion=2',
    'start=upland&startVersion=','start=upland&startVersion=01']){
    expect(parse(query)).toBeUndefined()
  }
})

it('rejects even a narrow off-centre rock or water hazard between coarse probes',()=>{
  // The central line and every coarse site are level. Only the adjacent
  // chart column at an intermediate row rises through the aircraft.
  let i=0,j=0
  const aridity=(x:number,z:number)=>{
    i=Math.round(x/cylinderStep)
    j=Math.round(z/cylinderStep)
    return .45
  }
  const spike=(u:number,v:number)=>u===i+1&&Math.abs(v-j)===601
  const plain={aridity,vertex:()=>1300,waterVertex:()=>0}
  expect(findUpland(plain,73)).toBeDefined()
  expect(findUpland({...plain,vertex:(u,v)=>spike(u,v)?2200:1300},73)).toBeUndefined()
  expect(findUpland({...plain,waterVertex:(u,v)=>spike(u,v)?2200:0},73)).toBeUndefined()
  expect(findUpland({...plain,waterVertex:()=>1300},73)).toBeUndefined()
  expect(findUpland({...plain,aridity:()=>.97},73)).toBeUndefined()
})

it('flies a replayable dry departure in both directions without changing the underlying world',()=>{
  const flight=createCylinderWorld(new Scene(),43819,false,false,'upland-v1')
  const {world}=flight
  const keys=new Set<string>()
  try{
    for(const [seed,column,row,yaw] of [
      [43819,25475,-151572,0],
      [2450242805,19464,-153184,Math.PI],
      [2086603403,28221,-226240,0],
      [2020180402,8720,-13956,Math.PI],
      [379243342,13181,161296,Math.PI],
      [359703551,27770,63828,Math.PI],
      [43819,25475,-151572,0]
    ] as const){
      world.restart(seed)
      const base=createCylinderTerrain(seed)
      const p=flight.launch()
      expect(world.startMode).toBe('upland-v1')
      expect(p.x).toBe(column*cylinderStep)
      expect(p.z).toBe(row*cylinderStep)
      expect(p.yaw).toBe(yaw)
      expect(p.y).toBe(world.launchY)
      expect(world.terrain.agl(p.x,p.y,p.z)).toBeCloseTo(cylinderLaunchClearance,5)
      const initial=p.z
      let lowest=Infinity,wet=false,same=true
      for(let i=0;i<150;i++){
        advance(p,keys,.08,world.terrain,flight.flight)
        const surface=world.terrain.surface(p.x,p.z)
        if(surface!==base.terrain.surface(p.x,p.z))same=false
        if(i<50&&world.terrain.isWater(p.x,p.z))wet=true
        lowest=Math.min(lowest,p.y-surface)
      }
      expect(p.state).toBe('flying')
      expect(Math.abs(p.z-initial)).toBeCloseTo(36000,4)
      expect(lowest).toBeGreaterThan(349)
      expect(wet).toBe(false)
      expect(same).toBe(true)
    }
  }finally{flight.dispose()}
})

it('falls back to the exact coast and clears the variant on a failed search, not the next flight',()=>{
  const missing=309615821
  const flight=createCylinderWorld(new Scene(),43819,false,false,'upland-v1')
  const plain=createCylinderWorld(new Scene(),43819,false,false)
  try{
    expect(plain.launch()).toEqual(cylinderPilot(createCylinderTerrain(43819)))
    expect(plain.world.startMode).toBeUndefined()
    flight.world.restart(missing)
    expect(flight.world.startMode).toBeUndefined()
    expect(flight.launch()).toEqual(cylinderPilot(createCylinderTerrain(missing)))
    flight.world.restart(43819)
    expect(flight.world.startMode).toBe('upland-v1')
    expect(flight.launch().z).not.toBe(0)
  }finally{flight.dispose();plain.dispose()}
})
