import { expect,it } from 'vitest'
import { Quaternion, Vector3 } from 'three'
import { habitatCruise,habitatMinimum,habitatNitro } from '../rebuild/habitatDynamics'
import { apparentMetres } from '../rebuild/scale'
import { advance,start } from '../rebuild/race'
import { createTerrainQuery } from '../rebuild/terrainQuery'
import { createHabitatProfile,createTubeProfile,tubePoint } from '../rebuild/cylinderTubeProfile'
import { cylinderRadius,deltaArc } from '../rebuild/cylinderCoordinates'
import { createTubeLandscape } from '../rebuild/cylinderTubeLandscape'
import { createTubeWindow } from '../rebuild/cylinderTubeTiles'
import { createTubeFlight } from '../rebuild/cylinderTubeFlight'
import { createHabitatMotion } from '../rebuild/habitatMotion'

const profile=createHabitatProfile(73)
const local=createTubeFlight(profile,[0,0,0])
const motion=createHabitatMotion(profile,local)
// This test rig translates in a straight, unbounded air column.
const space={...motion,project:undefined,frameAt:undefined,move(p:{x:number,y:number,z:number},x:number,y:number,z:number){
  p.x+=x;p.y+=y;p.z+=z
}}
const air={...createTerrainQuery(()=>0),clearsHull:()=>true}
function pilot(y=17500){
  const jet=start(10000)
  jet.y=y;jet.z=688000
  const fly=(seconds:number,...keys:string[])=>advance(jet,new Set(keys),seconds,air,space)
  return {jet,fly}
}

it('accelerates to ten lengths per second and sustains twenty with unlimited nitro',()=>{
  const {jet,fly}=pilot()
  fly(1)
  expect(jet.speed).toBeGreaterThan(10000)
  expect(jet.speed).toBeLessThan(habitatCruise)
  fly(15)
  expect(jet.speed).toBe(habitatCruise)
  expect(apparentMetres(fly(1))).toBeCloseTo(160,6)
  fly(1,'ShiftLeft')
  expect(jet.speed).toBeGreaterThan(habitatCruise)
  expect(jet.speed).toBeLessThan(habitatNitro)
  fly(30,'ShiftLeft')
  expect(jet.burning).toBe(true)
  expect(jet.speed).toBe(habitatNitro)
  expect(apparentMetres(fly(1,'ShiftLeft'))).toBeCloseTo(320,6)
  fly(.5)
  expect(jet.burning).toBe(false)
  expect(jet.speed).toBeLessThan(habitatNitro)
  expect(jet.speed).toBeGreaterThan(habitatCruise)
  fly(12)
  expect(jet.speed).toBe(habitatCruise)
})

it('deploys brakes gradually, overrides boost and recovers on release',()=>{
  const {jet,fly}=pilot()
  jet.speed=habitatCruise
  fly(.2,'Space','ShiftLeft')
  expect(jet.burning).toBe(false)
  expect(jet.brake).toBeCloseTo(.5)
  expect(jet.speed).toBeGreaterThan(.98*habitatCruise)
  expect(jet.speed).toBeLessThan(habitatCruise)
  fly(3,'Space')
  expect(jet.speed).toBeGreaterThan(habitatMinimum)
  expect(jet.speed).toBeLessThan(.65*habitatCruise)
  fly(6,'Space')
  expect(jet.speed).toBe(habitatMinimum)
  fly(.4)
  expect(jet.brake).toBe(0)
  expect(jet.speed).toBeGreaterThan(habitatMinimum)
})

it('keeps taps small, crosses neutral promptly, and arrests yaw on release',()=>{
  const {jet,fly}=pilot()
  fly(.1,'KeyA');fly(.2)
  expect(jet.yaw).toBeGreaterThan(.004)
  expect(jet.yaw).toBeLessThan(.025)
  fly(.85,'KeyD')
  expect(jet.yaw).toBeLessThan(-.8)
  fly(.06,'KeyA')
  expect(jet.steer).toBeGreaterThan(0)
  fly(.31)
  const heading=jet.yaw
  fly(.3)
  expect(jet.yaw).toBeCloseTo(heading,7)
})

it('keeps combined controls close at different frame rates and never skips a thin ridge',()=>{
  const run=(n:number)=>{
    const p=pilot()
    for(let i=0;i<n;i++)p.fly(.6/n,'KeyA','KeyW','KeyE','ShiftLeft')
    return p.jet
  }
  const a=run(10),b=run(86)
  expect(a.attitude.angleTo(b.attitude)).toBeLessThan(.003)
  expect(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)).toBeLessThan(90)
  const {jet}=pilot()
  jet.speed=11000
  const ridge=createTerrainQuery((_,z)=>z>=688997&&z<=689000?22000:0)
  advance(jet,new Set(['ShiftLeft']),.08,ridge,{...space,offset(p,v){v.x+=p.x;v.y+=p.y;v.z+=p.z}})
  expect(jet.impact?.point.z).toBeGreaterThanOrEqual(688997)
  expect(jet.time).toBeLessThan(.004)
})

it('conserves path length at both joins of a sharp S bend in either direction',()=>{
  const curve=Array.from({length:12},(_,i)=>profile.byId(i)).flatMap(b=>b.curves).find(c=>c.heading>.3)!
  const position=(p:{x:number,y:number,z:number})=>new Vector3(...tubePoint(profile.section(p.z),p.x/cylinderRadius,p.y))
  for(const dir of [1,-1])for(const i of [0,.3,.7,1]){
    const z=curve.start+i*curve.length-dir*85
    const p={x:168000,y:4000,z}
    const before=position(p)
    motion.move(p,0,0,dir*240)
    expect(position(p).distanceTo(before)).toBeCloseTo(240,2)
    const motionBack=before.clone().sub(position(p)).applyQuaternion(local.orientation(p,new Quaternion()).invert())
    motion.move(p,motionBack.x,motionBack.y,motionBack.z)
    expect(p.z).toBeCloseTo(z,5)
  }
})

it('coasts briefly on all three axes and settles without correcting bank',()=>{
  for(const key of ['KeyA','KeyD','KeyW','KeyS','KeyQ','KeyE']){
    const {fly,jet}=pilot(95000)
    fly(.5,key)
    const release=jet.attitude.clone()
    fly(.08)
    const first=release.angleTo(jet.attitude)
    expect(first).toBeGreaterThan(.04)
    expect(first).toBeLessThan(.13)
    fly(.25)
    const rested=jet.attitude.clone()
    expect(release.angleTo(rested)).toBeGreaterThan(first)
    fly(5)
    expect(rested.angleTo(jet.attitude)).toBeLessThan(.00001)
  }
})

it('retains exact centre points and projects straight onto the opposite half',()=>{
  const straight=createTubeProfile(73,'fixed')
  const space=createTubeFlight(straight,[0,0,0])
  const z=688000,point={x:0,y:cylinderRadius-600,z}
  const startPoint=space.project(point,new Vector3())
  space.flight.move(point,0,600,0)
  expect(point.y).toBe(cylinderRadius)
  expect(point.x).toBe(0)
  space.flight.move(point,0,700,0)
  expect(point.y).toBeCloseTo(cylinderRadius-700)
  expect(Math.abs(deltaArc(point.x,0))).toBeCloseTo(Math.PI*cylinderRadius)
  expect(space.project(point,new Vector3()).distanceTo(startPoint)).toBeCloseTo(1300)
})

it.each([34,616,73])('coasts through the axis in the rendered habitat without clipping or a turn on seed %i',seed=>{
  const p=createHabitatProfile(seed),z=688000,x=26220
  const space=createTubeFlight(p,p.section(z).center),motion=createHabitatMotion(p,space)
  const {terrain}=createTubeWindow(p,createTubeLandscape(seed,p),z,{},2,'follow')
  const jet=start(habitatCruise);jet.x=x;jet.z=z;jet.y=p.radiusAt(z)-3600
  jet.direction.set(0,1,0)
  jet.attitude.setFromUnitVectors(new Vector3(0,0,1),jet.direction)
  jet.hullPose.copy(jet.attitude)
  const initial=space.project(jet,new Vector3())
  const frame=space.orientation(jet,new Quaternion())
  const world=frame.clone().multiply(jet.attitude)
  const velocity=jet.direction.clone().applyQuaternion(frame)
  expect(terrain.clearsHull!(jet.x,jet.y,jet.z,800)).toBe(true)
  // 3600 m to the axis and 3600 m after it. The mesh remains the
  // collision authority, including for a hull exactly on the axis.
  advance(jet,new Set<string>(),3600/(24*habitatCruise),terrain,motion)
  expect(p.radiusAt(jet.z)-jet.y).toBeLessThan(.0003)
  expect(terrain.clearsHull!(jet.x,jet.y,jet.z,800)).toBe(true)
  advance(jet,new Set<string>(),3600/(24*habitatCruise),terrain,motion)
  expect(jet.state).toBe('flying')
  expect(Math.abs(deltaArc(jet.x,x))).toBeCloseTo(Math.PI*cylinderRadius,4)
  const finalFrame=space.orientation(jet,new Quaternion())
  expect(finalFrame.clone().multiply(jet.attitude).angleTo(world)).toBeLessThan(.000001)
  expect(jet.direction.clone().applyQuaternion(finalFrame).angleTo(velocity)).toBeLessThan(.000001)
  expect(space.project(jet,new Vector3()).distanceTo(initial.addScaledVector(velocity,7200))).toBeLessThan(.0003)
  expect(jet.speed).toBe(habitatCruise)
})

it('holds altitude and attitude at any bank and throttle',()=>{
  for(const y of [17500,145000])for(const key of ['','ShiftLeft','Space']){
    const {jet,fly}=pilot(y)
    jet.attitude.setFromAxisAngle(new Vector3(0,0,1),1.8)
    const attitude=jet.attitude.clone()
    fly(5,key)
    expect(jet.y).toBe(y)
    expect(jet.attitude.angleTo(attitude)).toBeLessThan(.000001)
  }
})
