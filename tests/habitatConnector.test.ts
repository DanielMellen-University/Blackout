import { expect,it } from 'vitest'
import { Vector3 } from 'three'
import { advance,start } from '../rebuild/race'
import { createHabitatProfile } from '../rebuild/cylinderTubeProfile'
import { createHabitatMotion,axisReserve } from '../rebuild/habitatMotion'
import { createTubeFlight } from '../rebuild/cylinderTubeFlight'
import { createTubeLandscape } from '../rebuild/cylinderTubeLandscape'
import { createTubeWindow } from '../rebuild/cylinderTubeTiles'
import { createTerrainQuery } from '../rebuild/terrainQuery'

const air={...createTerrainQuery(()=>0),clearsHull:()=>true}
const forward=new Vector3(0,0,1)

function approach(seed:number,dir:number,speed:number){
  const profile=createHabitatProfile(seed)
  const knot=profile.byId(1).a
  const end=knot.station+dir*2*knot.leg
  const jet=start(speed)
  jet.z=knot.station-dir*(2*knot.leg+32000)
  jet.y=profile.radiusAt(jet.z)-knot.throat+5300
  jet.direction.set(.024,0,dir).normalize()
  jet.attitude.setFromUnitVectors(forward,jet.direction)
  jet.hullPose.copy(jet.attitude)
  const local=createTubeFlight(profile,profile.section(jet.z).center)
  const flight=createHabitatMotion(profile,local.flight.offset)
  return {profile,knot,jet,end,flight}
}

it.each<[number,number,number]>([[34,1,3000],[34,-1,10000],[616,1,10000],[616,-1,3000]])(
  'keeps manual control on an angled entry through the rendered mesh on seed %i, direction %i, speed %i',
  (seed,dir,speed)=>{
    const {profile,jet,end,flight,knot}=approach(seed,dir,speed)
    const field=createTubeLandscape(seed,profile)
    const scene=createTubeWindow(profile,field,jet.z,{},3,'follow')
    const keys=new Set<string>()
    if(speed>3000){keys.add('ShiftLeft');jet.reserve=.35}
    let clearance=Infinity,inner=Infinity,inside=false,largest=0
    const previous=jet.attitude.clone()
    for(let i=0;i<600&&dir*(jet.z-end)<33000&&jet.state==='flying';i++){
      const before=jet.z
      previous.copy(jet.attitude)
      advance(jet,keys,.04,scene.terrain,flight)
      scene.maintain(jet.z,(jet.z-before)/.04)
      clearance=Math.min(clearance,scene.terrain.agl(jet.x,jet.y,jet.z))
      inner=Math.min(inner,profile.radiusAt(jet.z)-jet.y)
      largest=Math.max(largest,previous.angleTo(jet.attitude))
      if(Math.abs(jet.z-knot.station)<knot.leg){
        inside=true
        expect(jet.inGrid).toBe(true)
        expect(Math.abs(jet.direction.x)).toBeGreaterThan(.023)
      }
    }
    expect(inside).toBe(true)
    expect(jet.state).toBe('flying')
    expect(clearance).toBeGreaterThan(2500)
    expect(inner).toBeGreaterThan(axisReserve+500)
    expect(largest).toBeLessThan(.075)
    expect(jet.z*dir).toBeGreaterThan(end*dir)
    expect(jet.inGrid).toBe(false)
    expect(Math.abs(jet.pitch)).toBeLessThan(.04)
    const heading=jet.attitude.clone()
    advance(jet,new Set(['KeyD']),.28,air,flight)
    expect(jet.attitude.angleTo(heading)).toBeGreaterThan(.06)
  })

it('allows simultaneous roll, pitch, yaw and power across the exit',()=>{
  const {profile,flight,jet,end}=approach(34,1,3000)
  jet.z=end-17000
  jet.y=profile.radiusAt(jet.z)-11600
  const keys=new Set(['KeyA','KeyE','KeyW','ShiftLeft'])
  advance(jet,keys,.32,air,flight)
  expect(jet.speed).toBeGreaterThan(3300)
  expect(jet.command.length()).toBeGreaterThan(1)
  expect(jet.bank).not.toBe(0)
  expect(jet.steer).toBeGreaterThan(.5)
  expect(jet.pitch).toBeGreaterThan(.02)
  keys.delete('ShiftLeft');keys.add('Space')
  advance(jet,keys,.36,air,flight)
  expect(jet.speed).toBeLessThan(2000)
  expect(jet.steer).toBe(1)
  expect(jet.z).toBeGreaterThan(end)
})

it('carries radial drift through a long banked coast without a leveling timer or heading kick',()=>{
  const {jet,knot,flight,end}=approach(616,1,3000)
  jet.z=knot.station-2*knot.leg
  jet.y=knot.throat-axisReserve-600
  jet.direction.copy(forward)
  jet.attitude.setFromAxisAngle(forward,.24)
  jet.levelDelay=.01
  jet.sink=105
  const attitude=jet.attitude.clone()
  while(jet.z<end+32000){
    advance(jet,new Set(),.04,air,flight)
    if(jet.inGrid)expect(jet.sink).toBeCloseTo(105,7)
    else expect(jet.sink).toBeLessThanOrEqual(105)
    expect(jet.attitude.angleTo(attitude)).toBeLessThan(.000001)
  }
  expect(jet.time).toBeGreaterThan(3)
  expect(jet.levelDelay).toBeGreaterThan(2.9)
  expect(jet.direction.y).toBeLessThan(0)
  expect(jet.direction.y).toBeGreaterThan(-.002)
  expect(knot.throat-jet.y).toBeLessThan(axisReserve+3000)
})

it('has no gravity anywhere over the white deck and eases it back on both aprons',()=>{
  const {profile,knot,flight}=approach(34,1,3000)
  for(const dir of [-1,1]){
    const edge=knot.station+dir*(2*knot.leg+32000)
    for(const z of [knot.station,edge-dir*32000,edge-dir*1]){
      for(const h of [1200,3000,profile.radiusAt(z)-axisReserve])expect(flight.gravity!(h,z)).toBe(0)
    }
    const g=(d:number)=>flight.gravity!(0,edge+dir*d)
    expect(g(1)).toBeLessThan(.001)
    expect(g(82500)).toBeCloseTo(5500,4)
    expect(g(165000)).toBeCloseTo(11000)
  }
})
