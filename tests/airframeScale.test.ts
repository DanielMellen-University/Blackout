import { expect,it } from 'vitest'
import { Vector3 } from 'three'
import { createRacer } from '../rebuild/racer'
import { advance,cruise,start } from '../rebuild/race'
import { createTerrainQuery } from '../rebuild/terrainQuery'
import { apparentAltitude,apparentMetres,airframeWorldLength,flightMetresPerSecond,worldMetres } from '../rebuild/scale'
import { createHabitatProfile } from '../rebuild/cylinderTubeProfile'
import { createTubeFlight } from '../rebuild/cylinderTubeFlight'
import { createHabitatMotion } from '../rebuild/habitatMotion'
import { habitatCruise,habitatNitro } from '../rebuild/habitatDynamics'
import { cylinderPace,cylinderTraversalFlight } from '../rebuild/cylinderCoordinates'

const air={...createTerrainQuery(()=>0),clearsHull:()=>true}
const idle=new Set<string>()

it('calibrates the rigid, transformed exterior nose-to-tail to 16 m, excluding exhaust',()=>{
  const {mesh,shell}=createRacer()
  shell.geometry.computeBoundingBox()
  const box=shell.geometry.boundingBox!
  // Arbitrary pose does not alter the distance along the aircraft axis.
  mesh.position.set(3_200_000,-300_000,90_000)
  mesh.rotation.set(.42,.6,-1.3)
  const tail=shell.localToWorld(new Vector3(0,0,box.min.z))
  const nose=shell.localToWorld(new Vector3(0,0,box.max.z))
  const length=nose.distanceTo(tail)
  expect(length).toBeCloseTo(airframeWorldLength,6)
  expect(worldMetres(length)).toBeCloseTo(16,6)
  shell.geometry.dispose()
  shell.material.dispose()
})

it.each([[1,16],[1.5,24],[2,32]])('reports %s measured aircraft lengths as %s metres', (lengths,metres)=>{
  const worldDistance=lengths*airframeWorldLength
  expect(Math.round(worldMetres(worldDistance))).toBe(metres)
  expect(Math.round(flightMetresPerSecond(worldDistance))).toBe(metres)
  expect(Math.round(flightMetresPerSecond(worldDistance/24,24))).toBe(metres)
})

it.each([[habitatCruise,300],[habitatNitro,500]] as const)('measures calibrated displacement in one second at controller speed %i',(speed,metres)=>{
  const profile=createHabitatProfile(73),space=createTubeFlight(profile,[0,0,0])
  const motion=createHabitatMotion(profile,space),p=start(speed)
  p.z=profile.home;p.x=13_000;p.y=37_000
  const before=space.project(p,new Vector3())
  advance(p,speed===habitatNitro?new Set(['ShiftLeft']):idle,1,air,motion)
  const after=space.project(p,new Vector3())
  expect(p.time).toBeCloseTo(1,9)
  expect(p.speed).toBe(speed)
  expect(apparentMetres(before.distanceTo(after))/p.time).toBeCloseTo(metres,5)
  expect(flightMetresPerSecond(speed,motion.travelScale)).toBeCloseTo(worldMetres(before.distanceTo(after)),5)
})

it('uses the existing travel factor for the constant cylinder and none in the classic inlet',()=>{
  const constant=start(cylinderPace.cruise),classic=start(cruise)
  advance(constant,idle,1,air,cylinderTraversalFlight)
  advance(classic,idle,1,air)
  expect(flightMetresPerSecond(constant.speed,cylinderTraversalFlight.travelScale)).toBeCloseTo(worldMetres(constant.z),7)
  expect(flightMetresPerSecond(classic.speed)).toBeCloseTo(worldMetres(classic.z),7)
})

it('sums a turning path in the terrain frame instead of taking its chord',()=>{
  const profile=createHabitatProfile(1),space=createTubeFlight(profile,[0,0,0])
  const motion=createHabitatMotion(profile,space),p=start(habitatCruise)
  p.z=profile.home;p.y=180000
  const before=space.project(p,new Vector3())
  const path=advance(p,new Set(['KeyA']),1,air,motion)
  expect(apparentMetres(path)).toBeCloseTo(300,4)
  expect(space.project(p,new Vector3()).distanceTo(before)).toBeLessThan(path*.97)
})

it('measures boost travel through the frame, including each contact sweep only once',()=>{
  const profile=createHabitatProfile(1),space=createTubeFlight(profile,[0,0,0])
  const motion=createHabitatMotion(profile,space),p=start(habitatCruise)
  p.z=profile.home;p.y=180000
  const before=space.project(p,new Vector3())
  const path=advance(p,new Set(['ShiftLeft']),.01,{...air,clearsHull:()=>false},motion)
  expect(path).toBeCloseTo(space.project(p,new Vector3()).distanceTo(before),5)
  expect(path/p.time).toBeGreaterThan(habitatCruise*24)
  expect(path/p.time).toBeLessThan(p.speed*24)
  expect(advance(p,idle,0,air,motion)).toBe(0)
})

it('covers 60 calibrated metres in 0.2 s at steady cruise',()=>{
  const profile=createHabitatProfile(1),space=createTubeFlight(profile,[0,0,0])
  const motion=createHabitatMotion(profile,space),p=start(habitatCruise)
  p.z=profile.home;p.y=180000
  const path=advance(p,idle,.2,air,motion)
  expect(apparentMetres(path)).toBeCloseTo(60,5)
})

it('uses the recorded chase-view scale for both habitat instruments',()=>{
  expect(apparentMetres(240000)).toBeCloseTo(16*282.167694/129.40855,5)
  expect(Math.round(apparentMetres(360000))).toBe(52)
  expect(apparentAltitude(244308*airframeWorldLength/16)).toBe(35)
  expect(apparentAltitude(182377*airframeWorldLength/16)).toBe(26)
  expect(apparentAltitude(airframeWorldLength)).toBeGreaterThan(0)
  expect(apparentAltitude(-1)).toBe(0)
})
