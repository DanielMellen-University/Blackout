import { expect,it } from 'vitest'
import { Vector3 } from 'three'
import { createRacer } from '../rebuild/racer'
import { advance,cruise,start } from '../rebuild/race'
import { createTerrainQuery } from '../rebuild/terrainQuery'
import { airframeWorldLength,flightMetresPerSecond,worldMetres } from '../rebuild/scale'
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

it.each([habitatCruise,habitatNitro])('matches one actual habitat second at controller speed %i',speed=>{
  const profile=createHabitatProfile(73),space=createTubeFlight(profile,[0,0,0])
  const motion=createHabitatMotion(profile,space),p=start(speed)
  p.z=profile.home;p.x=13_000;p.y=37_000
  const before=space.project(p,new Vector3())
  advance(p,idle,1,air,motion)
  const after=space.project(p,new Vector3())
  expect(p.time).toBeCloseTo(1,9)
  expect(p.speed).toBe(speed)
  expect(flightMetresPerSecond(speed,motion.travelScale)).toBeCloseTo(worldMetres(before.distanceTo(after)),5)
})

it('uses the existing travel factor for the constant cylinder and none in the classic inlet',()=>{
  const constant=start(cylinderPace.cruise),classic=start(cruise)
  advance(constant,idle,1,air,cylinderTraversalFlight)
  advance(classic,idle,1,air)
  expect(flightMetresPerSecond(constant.speed,cylinderTraversalFlight.travelScale)).toBeCloseTo(worldMetres(constant.z),7)
  expect(flightMetresPerSecond(classic.speed)).toBeCloseTo(worldMetres(classic.z),7)
})
