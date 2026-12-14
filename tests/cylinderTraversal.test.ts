import { Quaternion, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { circumference, cylinderFlight, cylinderPace, cylinderRadius, cylinderTraversalFlight, wrapArc } from '../rebuild/cylinderCoordinates'
import { createCylinderTerrain } from '../rebuild/cylinderTerrain'
import { findTraversalStart } from '../rebuild/cylinderTraversalStart'
import { cylinderPilot } from '../rebuild/cylinderWorld'
import { advance, start } from '../rebuild/race'
import { createTerrainQuery } from '../rebuild/terrainQuery'

const idle=new Set<string>(),boost=new Set(['ShiftLeft'])
const air={...createTerrainQuery(()=>-200),clearsHull:()=>true}

it('covers eight times the physical distance but keeps speed, ramp, controller and flight time',()=>{
  const normal=start(3000),fast=start(3000)
  normal.y=fast.y=4700
  for(let n=0;n<88;n++){
    const keys=new Set<string>()
    if(n>=14&&n<47)keys.add('ShiftLeft')
    if(n>=17&&n<24)keys.add('KeyA')
    if(n>=30&&n<35)keys.add('KeyW')
    if(n>=41&&n<46)keys.add('KeyQ')
    advance(normal,keys,.045,air,cylinderFlight)
    advance(fast,keys,.045,air,cylinderTraversalFlight)
    expect(fast.speed).toBe(normal.speed)
    expect(fast.time).toBe(normal.time)
    expect(fast.burning).toBe(normal.burning)
    expect(fast.attitude.toArray()).toEqual(normal.attitude.toArray())
    expect(fast.direction.toArray()).toEqual(normal.direction.toArray())
    expect(fast.hullPose.toArray()).toEqual(normal.hullPose.toArray())
    expect(fast.y-4700).toBeCloseTo(8*(normal.y-4700),6)
    expect(fast.z).toBeCloseTo(8*normal.z,6)
  }
})

it('runs the same nominal 3,000/5,000 m/s within an actual 24,000/40,000 m/s axial path',()=>{
  const p=start(cylinderPace.cruise)
  p.y=34000
  for(let i=0;i<25;i++)advance(p,idle,.04,air,cylinderTraversalFlight)
  expect(p.speed).toBe(3000)
  expect(p.z).toBeCloseTo(24000,6)
  for(let i=0;i<25;i++)advance(p,boost,.04,air,cylinderTraversalFlight)
  expect(p.speed).toBeCloseTo(5000,6)
  const after=p.z
  for(let i=0;i<25;i++)advance(p,boost,.04,air,cylinderTraversalFlight)
  expect(p.z-after).toBeCloseTo(40000,6)
  for(let i=0;i<25;i++)advance(p,idle,.04,air,cylinderTraversalFlight)
  expect(p.speed).toBeCloseTo(3000,6)
})

it('hits a two-metre water or rock obstruction with full 8× swept travel',()=>{
  for(const water of [false,true])for(const around of [false,true]){
    const p=start(5000)
    p.x=around?circumference-3:0;p.y=60
    if(around){
      p.attitude.copy(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.PI/2))
      p.hullPose.copy(p.attitude);p.direction.set(1,0,0)
    }
    const edge=(u:number,z:number)=>{const d=around?u:z;return d>30&&d<32?110:-200}
    const field=createTerrainQuery(water?()=>-200:edge,undefined,water?edge:()=>0)
    advance(p,boost,.08,field,cylinderTraversalFlight)
    expect(p.state).toBe('impact')
    expect(p.impact?.water).toBe(water)
    const point=p.impact!.point
    expect(around?point.x:point.z).toBeGreaterThan(30)
    expect(around?point.x:point.z).toBeLessThan(32)
    expect(p.time).toBeLessThan(.005)
  }
})

it('keeps accelerated hull broadphase equivalent through wrap and shallow descents',()=>{
  const f=createCylinderTerrain(616),reference={...f.terrain,clearsHull:undefined}
  for(const clearance of [18,350,3000,14000]){
    const descent=()=> {
      const p=start(5000);p.x=circumference-38
      p.y=f.terrain.surface(p.x,0)+clearance
      p.attitude.setFromAxisAngle(new Vector3(1,0,0),.12)
      p.direction.applyQuaternion(p.attitude);p.hullPose.copy(p.attitude)
      return p
    }
    const limited=descent(),full=descent()
    for(let i=0;i<22;i++){
      advance(limited,boost,.018,f.terrain,cylinderTraversalFlight)
      advance(full,boost,.018,reference,cylinderTraversalFlight)
      expect(limited).toEqual(full)
      if(limited.impact)break
    }
  }
})

it('selects stable elevated departures with room for real cruise and boost',()=>{
  for(const seed of [616,43819,2450242805,73,3853660196]){
    const f=createCylinderTerrain(seed),site=findTraversalStart(f)
    expect(site).toEqual(findTraversalStart(createCylinderTerrain(seed)))
    expect(site.y).toBeLessThan(cylinderRadius-10000)
    for(const [hot,tap,duration] of [[false,true,10],[true,false,8],[true,true,6]] as const){
      const pilot=cylinderPilot(f,site),keys=new Set(hot?['ShiftLeft']:[])
      let min=f.terrain.agl(pilot.x,pilot.y,pilot.z)
      for(let i=0;pilot.time<duration-1e-6&&!pilot.impact;i++){
        if(tap&&i===11)keys.add('KeyS')
        if(tap&&i===12)keys.delete('KeyS')
        advance(pilot,keys,Math.min(duration-pilot.time,.08),f.terrain,cylinderTraversalFlight)
        min=Math.min(min,f.terrain.agl(pilot.x,pilot.y,pilot.z))
      }
      expect(pilot.state).toBe('flying')
      expect(min).toBeGreaterThan(125)
      expect(Math.abs(pilot.z)).toBeGreaterThan(130000)
      expect(wrapArc(pilot.x)).toBe(pilot.x)
    }
  }
},30000)
