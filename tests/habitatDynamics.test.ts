import { expect,it } from 'vitest'
import { Vector3 } from 'three'
import { advance,start } from '../rebuild/race'
import { createTerrainQuery } from '../rebuild/terrainQuery'
import { createHabitatProfile,tubePoint } from '../rebuild/cylinderTubeProfile'
import { cylinderRadius } from '../rebuild/cylinderCoordinates'
import { createHabitatMotion } from '../rebuild/habitatMotion'

const profile=createHabitatProfile(73)
const motion=createHabitatMotion(profile,()=>{})
// This test rig translates in a straight, unbounded air column.
const space={...motion,guide:undefined,move(p:{x:number,y:number,z:number},x:number,y:number,z:number){
  p.x+=x;p.y+=y;p.z+=z
}}
const air={...createTerrainQuery(()=>0),clearsHull:()=>true}
function pilot(y=17500){
  const jet=start(3000)
  jet.y=y;jet.z=688000
  const fly=(seconds:number,...keys:string[])=>advance(jet,new Set(keys),seconds,air,space)
  return {jet,fly}
}

it('travels 72 km in one second, boosts through the former ceiling and coasts while recharging',()=>{
  const {jet,fly}=pilot()
  fly(1)
  expect(jet.z).toBeCloseTo(760000,-1)
  expect(jet.y).toBeLessThan(17400)
  expect(jet.y).toBeGreaterThan(17100)
  fly(2,'ShiftLeft')
  expect(jet.speed).toBeGreaterThan(5500)
  fly(3,'ShiftLeft')
  const peak=jet.speed
  expect(peak).toBeGreaterThan(10000)
  expect(jet.reserve).toBe(0)
  fly(.25,'ShiftLeft')
  expect(jet.burning).toBe(false)
  expect(jet.speed).toBeLessThan(peak)
  expect(jet.speed).toBeGreaterThan(7000)
  fly(19.75)
  expect(jet.reserve).toBeCloseTo(5,6)
  expect(jet.speed).toBeCloseTo(3000,2)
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

it('loses lift when banked, inverted or braking, with less pull near the axis',()=>{
  const bank=pilot(),brake=pilot(),inverted=pilot(),high=pilot(145000)
  bank.fly(1.65,'KeyA')
  brake.fly(.9,'Space')
  expect(bank.jet.y).toBeLessThan(17100)
  expect(brake.jet.y).toBeLessThan(16600)
  for(const p of [inverted,high]){
    p.jet.attitude.setFromAxisAngle(new Vector3(0,0,1),Math.PI)
    p.fly(.9)
  }
  expect(17500-inverted.jet.y).toBeGreaterThan(4*(145000-high.jet.y))
  expect(inverted.jet.direction.y).toBeLessThan(-.1)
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
  const {a}=profile.byId(1)
  const position=(p:{x:number,y:number,z:number})=>new Vector3(...tubePoint(profile.section(p.z),p.x/cylinderRadius,p.y))
  for(const dir of [1,-1])for(const i of [-2,-1,1,2]){
    const z=a.station+i*a.leg-dir*85
    const p={x:168000,y:4000,z}
    const before=position(p)
    motion.move(p,0,0,dir*240)
    expect(position(p).distanceTo(before)).toBeCloseTo(240,2)
    motion.move(p,0,0,-dir*240)
    expect(p.z).toBeCloseTo(z,5)
  }
})

it('coasts briefly on all three axes and settles before hands-off leveling',()=>{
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
    fly(.1)
    expect(rested.angleTo(jet.attitude)).toBeLessThan(.00001)
  }
})

it('fades toward the accessible core on straight sections and both legs of a bend',()=>{
  const {a}=profile.byId(1)
  for(const z of [688000,a.station-a.leg,a.station,a.station+a.leg]){
    const span=profile.radiusAt(z)-8500
    const g=(fraction:number)=>motion.gravity!(span*(1-fraction),z)
    expect(g(0)).toBe(0)
    expect(g(.01)).toBeLessThan(3)
    expect(g(.5)).toBeGreaterThan(3000)
    expect(g(.5)).toBeLessThan(g(.9))
    expect(g(1)).toBeCloseTo(11000)
    expect(motion.gravity!(span+200,z)).toBe(0)
  }
})

it('changes level trajectory without commanding pitch, bank or yaw',()=>{
  const wall=pilot(),core=pilot(profile.radiusAt(688000)-10000)
  for(const {jet,fly} of [wall,core]){
    const attitude=jet.attitude.clone()
    fly(1)
    expect(jet.attitude.angleTo(attitude)).toBe(0)
    expect(jet.hullPose.angleTo(attitude)).toBe(0)
    expect(jet.speed).toBe(3000)
  }
  expect(wall.jet.sink).toBeGreaterThan(250)
  expect(core.jet.sink).toBeLessThan(1)
})
