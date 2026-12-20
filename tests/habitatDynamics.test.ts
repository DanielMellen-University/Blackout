import { expect,it } from 'vitest'
import { Quaternion, Vector3 } from 'three'
import { advance,start } from '../rebuild/race'
import { createTerrainQuery } from '../rebuild/terrainQuery'
import { createHabitatProfile,tubePoint } from '../rebuild/cylinderTubeProfile'
import { cylinderRadius } from '../rebuild/cylinderCoordinates'
import { createTubeFlight } from '../rebuild/cylinderTubeFlight'
import { createHabitatMotion } from '../rebuild/habitatMotion'

const profile=createHabitatProfile(73)
const local=createTubeFlight(profile,[0,0,0])
const motion=createHabitatMotion(profile,local)
// This test rig translates in a straight, unbounded air column.
const space={...motion,frameAt:undefined,move(p:{x:number,y:number,z:number},x:number,y:number,z:number){
  p.x+=x;p.y+=y;p.z+=z
}}
const air={...createTerrainQuery(()=>0),clearsHull:()=>true}
function pilot(y=17500){
  const jet=start(10000)
  jet.y=y;jet.z=688000
  const fly=(seconds:number,...keys:string[])=>advance(jet,new Set(keys),seconds,air,space)
  return {jet,fly}
}

it('travels 240 km in one second, reaches the nitro cap and coasts while recharging',()=>{
  const {jet,fly}=pilot()
  fly(1)
  expect(jet.z).toBeCloseTo(928000,-1)
  expect(jet.y).toBe(17500)
  fly(2,'ShiftLeft')
  expect(jet.speed).toBeGreaterThan(12500)
  fly(3,'ShiftLeft')
  const peak=jet.speed
  expect(peak).toBe(15000)
  expect(jet.reserve).toBe(0)
  fly(.25,'ShiftLeft')
  expect(jet.burning).toBe(false)
  expect(jet.speed).toBeLessThan(peak)
  expect(jet.speed).toBeGreaterThan(7000)
  fly(19.75)
  expect(jet.reserve).toBeCloseTo(5,6)
  expect(jet.speed).toBeCloseTo(10000,2)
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

it('honors climb to the axis reserve and permits immediate descent without steering',()=>{
  const z=688000
  const point={x:0,y:profile.radiusAt(z)-9400,z}
  motion.move(point,0,600,0)
  expect(profile.radiusAt(z)-point.y).toBeCloseTo(8800)
  motion.move(point,0,700,0)
  expect(profile.radiusAt(z)-point.y).toBeCloseTo(8500)
  motion.move(point,0,-600,0)
  expect(profile.radiusAt(z)-point.y).toBeCloseTo(9100)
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
