import { Vector3 } from 'three'
import { expect, it } from 'vitest'
import { fjord, ground, level, steps } from '../rebuild/inlet'
import { advance, start } from '../rebuild/race'

it('reuses the grid and samples only entering strips in either direction',()=>{
  const l=level(10)
  const position=l.geo.getAttribute('position')
  expect(l.update(0,0)).toBe(65*65)
  expect(l.update(10,9)).toBe(0)
  expect(l.update(21,9)).toBe(130)
  expect(l.update(-1,9)).toBe(260)
  l.update(21940,-830)
  l.update(0,0)
  expect(l.geo.getAttribute('position')).toBe(position)
  for(let i=0;i<position.count;i++){
    expect(position.getY(i)).toBeCloseTo(fjord(position.getX(i),position.getZ(i)),3)
  }
})

it('shares one upload for fine and coarse positions and their matching slopes',()=>{
  const l=level(10)
  const {position,coarse,slopes}=l.geo.attributes
  if(!position || !coarse || !slopes || !('data' in position))throw new Error('Missing grid data')
  expect(coarse.array).toBe(position.array)
  expect(slopes.array).toBe(position.array)
  expect(position.array.length).toBe(65*65*10)
  for(const z of [0,20,-41,8000]){
    const version=position.data.version
    l.update(0,z)
    l.update(1,z)
    expect(position.data.version).toBe(version+1)
    for(const i of [0,1,65,66,2113,4223,4224]){
      const gradient=(x:number,z:number)=>[
        Math.fround(fjord(x-8,z)-fjord(x+8,z)),Math.fround(fjord(x,z-8)-fjord(x,z+8))
      ]
      expect([slopes.getX(i),slopes.getY(i)]).toEqual(gradient(position.getX(i),position.getZ(i)))
      expect([slopes.getZ(i),slopes.getW(i)]).toEqual(gradient(coarse.getX(i),coarse.getZ(i)))
    }
  }
})

it('matches collapsed edges to the next grid across positive and negative shifts',()=>{
  for(const step of steps.slice(0,-1)){
    const fine=level(step),parent=level(2*step)
    for(const [x,z] of [[-1,0],[0,-1],[0,0],[2.1,3.8]] as const){
      fine.update(x*step,z*step)
      parent.update(x*step,z*step)
      const outer=fine.geo.getAttribute('coarse'),inner=parent.geo.getAttribute('position')
      const used=new Set(parent.geo.index!.array)
      const at=(i:number)=>[inner.getX(i),inner.getY(i),inner.getZ(i)].join()
      const points=new Set(Array.from(used,at))
      for(let i=0;i<outer.count;i++){
        if(i>=65 && i<65*64 && i%65!==0 && i%65!==64)continue
        if(!points.has([outer.getX(i),outer.getY(i),outer.getZ(i)].join()))
          throw new Error('Missing edge vertex '+i+' at spacing '+step)
      }
      expect(used.size).toBe(65*65-31*31)
    }
  }
})

it('flies past the circuit distance, turns back, and uses the surface for contact',()=>{
  const jet=start(true)
  jet.y=2500
  advance(jet,new Set(),36,ground)
  expect(jet.z).toBeGreaterThan(6400)
  expect(jet.cleared).toBe(0)
  advance(jet,new Set(['KeyA']),Math.PI/1.9,ground)
  const z=jet.z
  advance(jet,new Set(),1,ground)
  expect(jet.z).toBeLessThan(z)
  expect(jet.state).toBe('racing')
  jet.y=ground(jet.x,jet.z)+1
  advance(jet,new Set(),.01,ground)
  expect(jet.state).toBe('impact')
})

const flat = () => 0
it('steers through mirrored turns without forcing roll, responds to reversals and settles after release', () => {
  for (const direction of [1, -1]) {
    const p = start(true)
    const first = new Set([direction === 1 ? 'KeyA' : 'KeyD'])
    const reverse = new Set([direction === 1 ? 'KeyD' : 'KeyA'])
    advance(p, first, .08, flat)
    expect(p.yaw * direction).toBeGreaterThan(0)
    expect(p.yaw * direction).toBeLessThan(1.9 * .08)
    advance(p, first, .58, flat)
    const heading = p.yaw
    expect(p.bank).toBe(0)
    advance(p, reverse, .08, flat)
    expect(p.bank).toBe(0)
    expect((p.yaw-heading)*direction).toBeGreaterThan(0)
    expect(p.steer * direction).toBeLessThan(0)
    advance(p, reverse, .24, flat)
    expect(p.bank).toBe(0)
    expect((p.yaw - heading) * direction).toBeLessThan(0)
    advance(p, reverse, .42, flat)
    const released = p.yaw, bank = p.bank
    advance(p, new Set(), .8, flat)
    expect(Math.abs(p.yaw - released)).toBeLessThan(.09)
    expect(p.bank).toBeCloseTo(bank, 6)
    expect(p.speed).toBeLessThan(1000)
    advance(p, new Set(), 6, flat)
    expect(p.speed).toBeCloseTo(1000, 1)
    expect(p.bank).toBeCloseTo(bank, 6)
  }
})

it('holds pitch, exchanges speed for height and lets momentum catch the nose', () => {
  for (const sign of [1,-1]) {
    const p = start(true)
    p.y = 1600
    advance(p, new Set([sign > 0 ? 'KeyW' : 'KeyS']), .48, flat)
    expect(p.direction.y * sign).toBeLessThan(Math.sin(p.pitch) * sign)
    advance(p, new Set(), .8, flat)
    expect(p.pitch * sign).toBeGreaterThan(.45)
    if (sign > 0) expect(p.speed).toBeLessThan(996)
    else expect(p.speed).toBeLessThanOrEqual(1000)
    expect((p.y - 1600) * sign).toBeGreaterThan(40)
  }
})

it('pulls in the rolled direction and loops through vertical at different frame rates', () => {
  const banked = start(true)
  advance(banked, new Set(['KeyQ']), .48, flat)
  advance(banked, new Set(['KeyW']), .8, flat)
  expect(banked.direction.x).toBeGreaterThan(.35)
  expect(Math.abs(banked.direction.y)).toBeLessThan(.1)
  for (const fps of [30,60,120]) {
    const p = start(true)
    const pull = new Set(['KeyW'])
    for (let i=0;i<Math.round(3.46*fps);i++) {
      advance(p, pull, 1/fps, flat)
      if (i===Math.round(1.74*fps)) expect(p.direction.z).toBeLessThan(-.97)
    }
    advance(p, new Set(), 1, flat)
    expect(p.state).toBe('racing')
    expect(p.direction.z).toBeGreaterThan(.999)
    expect(p.attitude.length()).toBeCloseTo(1, 8)
  }
})

it('accelerates, exhausts once and recharges without pulsing under a held key',()=>{
  const p=start(true), shift=new Set(['ShiftLeft'])
  expect(p.speed).toBe(1000)
  advance(p,shift,.6,flat)
  expect(p.speed).toBeCloseTo(1090,0)
  advance(p,shift,6.9,flat)
  expect(p.speed).toBeCloseTo(2125,0)
  expect(p.charge).toBe(0)
  expect(p.burning).toBe(false)
  advance(p,shift,1,flat)
  expect(p.burning).toBe(false)
  expect(p.speed).toBeCloseTo(1394,0)
  advance(p,new Set(),19,flat)
  expect(p.charge).toBeCloseTo(1)
  advance(p,shift,1,flat)
  expect(p.burning).toBe(true)
  expect(p.charge).toBeCloseTo(1-1/7.5)
})

it('detects a rolled wing touching water and clears the contact on retry',()=>{
  const p=start(true)
  p.y=5
  p.attitude.setFromAxisAngle(new Vector3(0,0,1),Math.PI/2)
  advance(p,new Set(),.01,()=>-40)
  expect(p.impact?.water).toBe(true)
  expect(p.impact?.point.x).toBeCloseTo(.1)
  expect(start(true).impact).toBeNull()
})

it('catches narrow ridges under a wing between frames at nitro speed',()=>{
  const p=start(true)
  p.speed=2400
  advance(p,new Set(['ShiftLeft']),.08,(x,z)=>x>6 && z>21 && z<24 ? 140 : -30)
  expect(p.impact?.water).toBe(false)
  expect(p.z).toBeLessThan(28)
  expect(p.burning).toBe(false)
})

it('holds a shallow turn for five seconds then eases level on the new heading',()=>{
  for (const key of ['KeyA','KeyD']) {
    const p=start(true)
    p.y=2000
    advance(p,new Set(["KeyE"]),.1,flat)
    advance(p,new Set(),1,flat)
    advance(p,new Set([key]),.11,flat)
    const bank=p.bank
    expect(Math.abs(bank)).toBeGreaterThan(.25)
    advance(p,new Set(),5,flat)
    expect(p.bank).toBeCloseTo(bank,6)
    const heading=p.yaw, pitch=p.pitch
    advance(p,new Set(),.5,flat)
    expect(p.bank/bank).toBeGreaterThan(.6)
    expect(p.bank/bank).toBeLessThan(.9)
    advance(p,new Set(),3,flat)
    expect(Math.abs(new Vector3(1,0,0).applyQuaternion(p.attitude).y)).toBeLessThan(.005)
    expect(p.yaw).toBeCloseTo(heading,6)
    expect(p.pitch).toBeCloseTo(pitch,6)
  }
})

it('restarts the leveling delay on both steering and manual roll',()=>{
  const p=start(true)
  p.y=4000
  advance(p,new Set(['KeyE']),.1,flat)
  advance(p,new Set(),1,flat)
  advance(p,new Set(['KeyD']),.09,flat)
  advance(p,new Set(),4.9,flat)
  advance(p,new Set(['KeyA']),.04,flat)
  const bank=p.bank
  advance(p,new Set(),4.9,flat)
  expect(p.bank).toBeCloseTo(bank,6)
  advance(p,new Set(['KeyQ']),.04,flat)
  advance(p,new Set(),1,flat)
  const manual=p.bank
  expect(Math.abs(manual)).toBeGreaterThan(.03)
  advance(p,new Set(),3.95,flat)
  expect(p.bank).toBeCloseTo(manual,6)
  advance(p,new Set(),3,flat)
  expect(Math.abs(p.bank)).toBeLessThan(.01)
})

it('steers toward the selected wing upright, sideways, inverted and nose-up',()=>{
  for (const roll of [0,Math.PI/2,-Math.PI/2,Math.PI]) {
    for (const pitch of [0,Math.PI/2]) {
      for (const sign of [1,-1]) {
        const p=start(true)
        p.y=3000
        p.attitude.setFromAxisAngle(new Vector3(1,0,0),-pitch)
        p.attitude.multiply(p.attitude.clone().setFromAxisAngle(new Vector3(0,0,1),roll))
        p.direction.applyQuaternion(p.attitude)
        const wing=new Vector3(sign,0,0).applyQuaternion(p.attitude)
        const up=new Vector3(0,1,0).applyQuaternion(p.attitude)
        advance(p,new Set([sign>0?'KeyA':'KeyD']),.3,flat)
        expect(p.direction.dot(wing)).toBeGreaterThan(.3)
        expect(new Vector3(0,1,0).applyQuaternion(p.attitude).dot(up)).toBeCloseTo(1,8)
      }
    }
  }
})

it('leans into a turn relative to the pilot without redirecting the nose',()=>{
  for(const roll of [0,Math.PI/2,Math.PI]) for(const sign of [1,-1]){
    const p=start(true)
    p.y=3000
    p.attitude.setFromAxisAngle(new Vector3(0,0,1),roll)
    advance(p,new Set([sign>0?'KeyA':'KeyD']),.65,flat)
    const local=p.attitude.clone().invert().multiply(p.hullPose)
    const tip=new Vector3(sign,0,0).applyQuaternion(local)
    expect(tip.y).toBeLessThan(-.68)
    expect(tip.y).toBeGreaterThan(-.71)
    if(roll===0)expect(p.yaw).toBeCloseTo(sign*1.12325291,6)
    expect(tip.z).toBeCloseTo(0,8)
    advance(p,new Set([sign>0?'KeyD':'KeyA']),.08,flat)
    expect(p.lean*sign).toBeLessThan(0)
    advance(p,new Set(),1.05,flat)
    expect(Math.abs(p.lean)).toBeLessThan(.001)
    expect(p.hullPose.angleTo(p.attitude)).toBeLessThan(.001)
  }
})

it('eases shallow Q/E rolls only after five seconds and leaves steep rolls alone',()=>{
  for(const key of ['KeyQ','KeyE']) for(const hold of [.1,.45]){
    const p=start(true)
    advance(p,new Set([key]),hold,flat)
    advance(p,new Set(),1,flat)
    const bank=p.bank
    advance(p,new Set(),4,flat)
    expect(p.bank).toBeCloseTo(bank,6)
    advance(p,new Set(),3,flat)
    if(hold===.1) expect(Math.abs(p.bank)).toBeLessThan(.01)
    else expect(p.bank).toBeCloseTo(bank,6)
  }
})
