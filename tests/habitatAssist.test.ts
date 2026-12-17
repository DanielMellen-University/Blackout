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
  jet.direction.set(.17,-.043,dir).normalize()
  jet.attitude.setFromUnitVectors(forward,jet.direction)
  jet.hullPose.copy(jet.attitude)
  const local=createTubeFlight(profile,profile.section(jet.z).center)
  const flight=createHabitatMotion(profile,local.flight.offset)
  return {profile,knot,jet,end,flight}
}

it.each<[number,number,number]>([[34,1,3000],[34,-1,10000],[616,1,10000],[616,-1,3000]])(
  'guides an angled entry through the rendered mesh on seed %i, direction %i, speed %i',
  (seed,dir,speed)=>{
    const {profile,jet,end,flight,knot}=approach(seed,dir,speed)
    const field=createTubeLandscape(seed,profile)
    const scene=createTubeWindow(profile,field,jet.z,{},3,'follow')
    const keys=new Set<string>()
    if(speed>3000){keys.add('ShiftLeft');jet.reserve=.35}
    let clearance=Infinity,inner=Infinity,engaged=false,largest=0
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
        engaged=true
        expect(jet.tunnel).toBe(dir)
        expect(Math.abs(jet.direction.x)).toBeLessThan(.001)
      }
    }
    expect(engaged).toBe(true)
    expect(jet.state).toBe('flying')
    expect(clearance).toBeGreaterThan(2500)
    expect(inner).toBeGreaterThan(axisReserve+500)
    expect(largest).toBeLessThan(.075)
    expect(jet.z*dir).toBeGreaterThan(end*dir)
    expect(jet.tunnel).toBe(0)
    expect(Math.abs(jet.pitch)).toBeLessThan(.04)
    const heading=jet.attitude.clone()
    advance(jet,new Set(['KeyD']),.28,air,flight)
    expect(jet.attitude.angleTo(heading)).toBeGreaterThan(.06)
  })

it('leaves power live while suppressing steering in the grid and releases held controls gradually',()=>{
  const {profile,flight,jet,knot,end}=approach(34,1,3000)
  jet.z=knot.station
  jet.y=knot.throat-11600
  const keys=new Set(['KeyA','KeyE','KeyW','ShiftLeft'])
  advance(jet,keys,.32,air,flight)
  expect(jet.speed).toBeGreaterThan(3300)
  expect(jet.command.length()).toBe(0)
  keys.delete('ShiftLeft');keys.add('Space')
  advance(jet,keys,.36,air,flight)
  expect(jet.speed).toBeLessThan(2000)
  expect(jet.bank).toBe(0)
  expect(jet.steer).toBe(0)
  jet.z=end
  jet.y=profile.radiusAt(end)-10000
  keys.delete('Space')
  let previous=1
  for(let i=0;i<120&&previous>0;i++){
    advance(jet,keys,.02,air,flight)
    expect(jet.tunnel).toBeLessThanOrEqual(previous)
    expect(previous-jet.tunnel).toBeLessThan(.08)
    previous=jet.tunnel
  }
  expect(previous).toBe(0)
  expect(jet.steer).toBeGreaterThan(.5)
})


it('settles from the inner limit without hunting across the route',()=>{
  const {jet,knot,flight}=approach(616,1,3000)
  jet.z=knot.station-2*knot.leg
  jet.y=knot.throat-axisReserve-100
  jet.direction.copy(forward)
  jet.attitude.identity()
  let previous=axisReserve
  while(jet.z<knot.station-50000){
    advance(jet,new Set(),.04,air,flight)
    const radius=knot.throat-jet.y
    expect(radius).toBeGreaterThanOrEqual(previous-.01)
    expect(radius).toBeLessThan(16301)
    previous=radius
  }
  expect(previous).toBeGreaterThan(16000)
})
