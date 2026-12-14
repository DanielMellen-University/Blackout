import {Quaternion,Vector3} from 'three'
import {expect,it} from 'vitest'
import {circumference,cylinderFlight,cylinderPace} from '../rebuild/cylinderCoordinates'
import {cylinderPilot} from '../rebuild/cylinderWorld'
import {createCylinderTerrain} from '../rebuild/cylinderTerrain'
import {advance,cruise,nitroMax,start} from '../rebuild/race'
import {createTerrainQuery} from '../rebuild/terrainQuery'

const open=createTerrainQuery(()=>-200)
const boost=new Set(['ShiftLeft']),idle=new Set<string>()

it('uses a continuous one-second speed ramp and a hard 5,000 m/s cap in the cylinder',()=>{
  const p=cylinderPilot(createCylinderTerrain(73))
  expect(p.speed).toBe(3000)
  const observed:number[]=[]
  for(let i=0;i<25;i++){
    advance(p,boost,.04,open,cylinderFlight)
    observed.push(p.speed)
  }
  expect(observed[0]).toBeGreaterThan(3000)
  expect(observed[0]).toBeLessThan(3200)
  expect(observed[11]).toBeGreaterThan(4400)
  expect(observed.every((v,i)=>v<=5000&&(i===0||v>=observed[i-1]!))).toBe(true)
  expect(p.speed).toBeCloseTo(cylinderPace.nitroMax,5)
  for(let i=0;i<35;i++)advance(p,boost,.04,open,cylinderFlight)
  expect(p.speed).toBe(5000)
  for(let i=0;i<25;i++){
    const old=p.speed
    advance(p,idle,.04,open,cylinderFlight)
    expect(p.speed).toBeLessThanOrEqual(old)
    expect(p.speed).toBeGreaterThanOrEqual(3000)
  }
  expect(p.speed).toBeCloseTo(cylinderPace.cruise,5)
})

it('retains braking and the original flat-world speed profile',()=>{
  const p=start()
  expect(p.speed).toBe(cruise)
  for(let i=0;i<25;i++)advance(p,boost,.04,open)
  expect(p.speed).toBeCloseTo(1150,5)
  expect(nitroMax).toBe(3000)
  const fast=cylinderPilot(createCylinderTerrain(616))
  advance(fast,new Set(['Space']),.08,open,cylinderFlight)
  expect(fast.speed).toBeLessThan(3000)
  expect(fast.speed).toBeGreaterThan(2200)
})

it('sweeps a two-metre water or rock obstruction at maximum boost across the signed wrap',()=>{
  for(const water of [false,true]){
    const p=start(cylinderPace.nitroMax)
    p.x=circumference-3;p.y=60
    p.attitude.copy(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.PI/2))
    p.hullPose.copy(p.attitude);p.direction.set(1,0,0)
    const edge=(u:number)=>u>30&&u<32?110:-200
    const query=createTerrainQuery(water?()=>-200:edge, undefined,water?edge:()=>0)
    advance(p,boost,.08,query,cylinderFlight)
    expect(p.state).toBe('impact')
    expect(p.impact?.water).toBe(water)
    expect(p.impact?.point.x).toBeGreaterThan(30)
    expect(p.impact?.point.x).toBeLessThan(32)
    expect(p.impact?.point.y).toBe(110)
  }
})

it('hits the same speed cap when climbing, but slightly trims unboosted climb speed',()=>{
  const p=start(3000)
  p.y=2300
  p.attitude.setFromAxisAngle(new Vector3(1,0,0),-.5)
  p.direction.applyQuaternion(p.attitude)
  for(let i=0;i<20;i++)advance(p,idle,.07,open,cylinderFlight)
  expect(p.speed).toBeLessThan(3000)
  expect(p.speed).toBeGreaterThan(2965)
  for(let i=0;i<18;i++)advance(p,boost,.07,open,cylinderFlight)
  expect(p.speed).toBe(5000)
})
