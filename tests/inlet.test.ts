import { Mesh, Raycaster, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { fjord, createGround, level, steps } from '../rebuild/inlet'
import { advance, start } from '../rebuild/race'
import { createTerrainQuery } from '../rebuild/terrainQuery'

const ground=createGround(73)
const terrain=createTerrainQuery(ground)

it('covers at least three legacy radii after a full grid shift',()=>{
  expect(steps[steps.length-1]! * 30).toBeGreaterThanOrEqual(3*20480)
})

it('keeps launch safe and revisits consistent across distant cache collisions',()=>{
  const other=createGround(43819)
  expect(ground(0,0)).toBe(other(0,0))
  const first=ground(42000,-57000)
  expect(first).not.toBe(other(42000,-57000))
  expect(ground(-1600000,320000)).toBe(fjord(-1600000,320000))
  expect(ground(42000,-57000)).toBe(first)
  expect(other(42000,-57000)).toBe(fjord(42000,-57000,43819))
})

it('leaves a level kilometre, a lake, hills and a high range in the reference world',()=>{
  const plain=Array.from({length:101},(_,i)=>ground(5000,11000+i*10))
  expect(Math.max(...plain)-Math.min(...plain)).toBeLessThan(15)
  expect(Math.min(...plain)).toBeGreaterThan(0)
  expect(ground(-12000,3000)).toBeGreaterThan(250)
  for(let z=4000;z<=6000;z+=50)expect(ground(-12000,z)).toBeLessThan(0)
  expect(ground(-12000,7000)).toBeGreaterThan(100)
  expect(ground(7500,-9900)).toBeGreaterThan(5000)
})

it('reads vertical metres at the jet centre on both sides of a sloping mesh cell and over water',()=>{
  const grid=level(10,73)
  const mesh=new Mesh(grid.geo)
  const ray=new Raycaster()
  for(const [x,z] of [[7501,-9892],[7508,-9899],[-12003,3002],[-12003,5007]] as const){
    grid.update(x,z)
    grid.geo.computeBoundingSphere()
    const jet=new Vector3(x,8000,z)
    ray.set(jet,new Vector3(0,-1,0))
    const [hit]=ray.intersectObject(mesh)
    expect(hit).toBeDefined()
    if(z===5007)expect(hit!.point.y).toBeLessThan(0)
    else expect(hit!.point.y).toBeGreaterThan(0)
    // Check against the actual rendered triangles, independently of the terrain sampler.
    expect(terrain.agl(jet.x,jet.y,jet.z)).toBeCloseTo(Math.min(hit!.distance,jet.y),3)
  }
})

it('counts one metre per world unit without borrowing height from slopes ahead or beside the jet',()=>{
  const jet=start()
  const slope=createTerrainQuery((x,z)=>20+2*x+3*z)
  expect(slope.agl(jet.x,jet.y,jet.z)).toBe(118)
  jet.x=5
  jet.z=10
  expect(slope.agl(jet.x,jet.y,jet.z)).toBe(78)
  jet.y+=1
  expect(slope.agl(jet.x,jet.y,jet.z)).toBe(79)
  expect(createTerrainQuery(()=>-65).agl(jet.x,jet.y,jet.z)).toBe(139)
})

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
  expect(position.array.length).toBe(65*65*12)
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

it('flies across several regions, turns back, and uses the surface for contact',()=>{
  const jet=start()
  jet.y=2500
  advance(jet,new Set(),36,terrain)
  expect(jet.z).toBeGreaterThan(6400)
  advance(jet,new Set(['KeyA']),Math.PI/.95+.215,terrain)
  const z=jet.z
  advance(jet,new Set(),1,terrain)
  expect(jet.z).toBeLessThan(z)
  expect(jet.state).toBe('flying')
  jet.y=ground(jet.x,jet.z)+1
  advance(jet,new Set(),.01,terrain)
  expect(jet.state).toBe('impact')
})

const flat = createTerrainQuery(()=>0)
it('steers through mirrored turns without forcing roll, responds to reversals and settles after release', () => {
  for (const direction of [1, -1]) {
    const p = start()
    const first = new Set([direction === 1 ? 'KeyA' : 'KeyD'])
    const reverse = new Set([direction === 1 ? 'KeyD' : 'KeyA'])
    advance(p, first, .08, flat)
    expect(p.yaw * direction).toBeGreaterThan(0)
    expect(p.yaw * direction).toBeLessThan(.95 * .08)
    advance(p, first, .58, flat)
    const heading = p.yaw
    expect(p.bank).toBe(0)
    advance(p, reverse, .08, flat)
    expect(p.bank).toBe(0)
    expect((p.yaw-heading)*direction).toBeGreaterThan(0)
    expect(p.steer * direction).toBeLessThan(0)
    advance(p, reverse, .31, flat)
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
    const p = start()
    p.y = 1600
    advance(p, new Set([sign > 0 ? 'KeyW' : 'KeyS']), .76, flat)
    expect(p.direction.y * sign).toBeLessThan(Math.sin(p.pitch) * sign)
    advance(p, new Set(), .8, flat)
    expect(p.pitch * sign).toBeGreaterThan(.45)
    if (sign > 0) expect(p.speed).toBeLessThan(996)
    else expect(p.speed).toBeLessThanOrEqual(1000)
    expect((p.y - 1600) * sign).toBeGreaterThan(40)
  }
})

it('pulls in the rolled direction and loops through vertical at different frame rates', () => {
  const banked = start()
  advance(banked, new Set(['KeyQ']), 1.11, flat)
  advance(banked, new Set(['KeyW']), .8, flat)
  expect(banked.direction.x).toBeGreaterThan(.35)
  expect(Math.abs(banked.direction.y)).toBeLessThan(.1)
  for (const fps of [30,60,120]) {
    const p = start()
    const pull = new Set(['KeyW'])
    // Include the nose travel during the release taper in the full loop.
    for (let i=0;i<Math.round(7.065*fps);i++) {
      advance(p, pull, 1/fps, flat)
      if (i===Math.round(3.70*fps)) expect(p.direction.z).toBeLessThan(-.97)
    }
    advance(p, new Set(), 1, flat)
    expect(p.state).toBe('flying')
    expect(p.direction.z).toBeGreaterThan(.999)
    expect(p.attitude.length()).toBeCloseTo(1, 8)
  }
})

it('holds unlimited nitro, coasts on release and boosts again immediately',()=>{
  const p=start(), shift=new Set(['ShiftLeft'])
  expect(p.speed).toBe(1000)
  advance(p,shift,.6,flat)
  expect(p.speed).toBeCloseTo(1090,0)
  advance(p,shift,6.9,flat)
  expect(p.speed).toBeCloseTo(2125,0)
  advance(p,shift,12.5,flat)
  expect(p.burning).toBe(true)
  expect(p.speed).toBe(3000)
  advance(p,new Set(),1,flat)
  expect(p.burning).toBe(false)
  const coast=p.speed
  expect(coast).toBeCloseTo(1700,0)
  advance(p,shift,1,flat)
  expect(p.burning).toBe(true)
  expect(p.speed).toBeCloseTo(coast+150,0)
})

it('detects a rolled wing touching water and clears the contact on retry',()=>{
  const p=start()
  p.y=5
  p.attitude.setFromAxisAngle(new Vector3(0,0,1),Math.PI/2)
  advance(p,new Set(),.01,createTerrainQuery(()=>-40))
  expect(p.impact?.water).toBe(true)
  expect(p.impact?.point.x).toBeCloseTo(.1)
  expect(start().impact).toBeNull()
})

it('catches narrow ridges under a wing between frames at nitro speed',()=>{
  const p=start()
  p.speed=2400
  advance(p,new Set(['ShiftLeft']),.08,createTerrainQuery((x,z)=>x>6 && z>21 && z<24 ? 140 : -30))
  expect(p.impact?.water).toBe(false)
  expect(p.z).toBeLessThan(28)
  expect(p.burning).toBe(false)
})

it('holds a shallow turn for three seconds then eases level on the new heading',()=>{
  for (const key of ['KeyA','KeyD']) {
    const p=start()
    p.y=2000
    advance(p,new Set(["KeyE"]),.38,flat)
    advance(p,new Set(),1,flat)
    advance(p,new Set([key]),.11,flat)
    const bank=p.bank
    expect(Math.abs(bank)).toBeGreaterThan(.25)
    advance(p,new Set(),3,flat)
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
  const p=start()
  p.y=4000
  advance(p,new Set(['KeyE']),.38,flat)
  advance(p,new Set(),1,flat)
  advance(p,new Set(['KeyD']),.09,flat)
  advance(p,new Set(),2.9,flat)
  advance(p,new Set(['KeyA']),.04,flat)
  const bank=p.bank
  advance(p,new Set(),2.9,flat)
  expect(p.bank).toBeCloseTo(bank,6)
  advance(p,new Set(['KeyQ']),.04,flat)
  advance(p,new Set(),1,flat)
  const manual=p.bank
  expect(Math.abs(manual)).toBeGreaterThan(.03)
  advance(p,new Set(),1.95,flat)
  expect(p.bank).toBeCloseTo(manual,6)
  advance(p,new Set(),3,flat)
  expect(Math.abs(p.bank)).toBeLessThan(.01)
})

it('steers toward the selected wing upright, sideways, inverted and nose-up',()=>{
  for (const roll of [0,Math.PI/2,-Math.PI/2,Math.PI]) {
    for (const pitch of [0,Math.PI/2]) {
      for (const sign of [1,-1]) {
        const p=start()
        p.y=3000
        p.attitude.setFromAxisAngle(new Vector3(1,0,0),-pitch)
        p.attitude.multiply(p.attitude.clone().setFromAxisAngle(new Vector3(0,0,1),roll))
        p.direction.applyQuaternion(p.attitude)
        const wing=new Vector3(sign,0,0).applyQuaternion(p.attitude)
        const up=new Vector3(0,1,0).applyQuaternion(p.attitude)
        advance(p,new Set([sign>0?'KeyA':'KeyD']),.72,flat)
        expect(p.direction.dot(wing)).toBeGreaterThan(.3)
        expect(new Vector3(0,1,0).applyQuaternion(p.attitude).dot(up)).toBeCloseTo(1,8)
      }
    }
  }
})

it('leans into a turn relative to the pilot without redirecting the nose',()=>{
  for(const roll of [0,Math.PI/2,Math.PI]) for(const sign of [1,-1]){
    const p=start()
    p.y=12000
    p.attitude.setFromAxisAngle(new Vector3(0,0,1),roll)
    advance(p,new Set([sign>0?'KeyA':'KeyD']),.9,flat)
    const local=p.attitude.clone().invert().multiply(p.hullPose)
    const tip=new Vector3(sign,0,0).applyQuaternion(local)
    expect(tip.y).toBeLessThan(-.68)
    expect(tip.y).toBeGreaterThan(-.71)
    if(roll===0)expect(Math.abs(p.yaw-sign*.95*(.9-.25))).toBeLessThan(.002)
    expect(tip.z).toBeCloseTo(0,8)
    advance(p,new Set([sign>0?'KeyD':'KeyA']),.08,flat)
    expect(p.lean*sign).toBeLessThan(0)
    advance(p,new Set(),7.6,flat)
    expect(Math.abs(p.lean)).toBeLessThan(.001)
    expect(p.hullPose.angleTo(p.attitude)).toBeLessThan(.001)
  }
})

it('eases shallow Q/E rolls only after three seconds and leaves steep rolls alone',()=>{
  for(const key of ['KeyQ','KeyE']) for(const hold of [.35,1]){
    const p=start()
    advance(p,new Set([key]),hold,flat)
    advance(p,new Set(),1,flat)
    const bank=p.bank
    advance(p,new Set(),2,flat)
    expect(p.bank).toBeCloseTo(bank,6)
    advance(p,new Set(),3,flat)
    if(hold===.35) expect(Math.abs(p.bank)).toBeLessThan(.01)
    else expect(p.bank).toBeCloseTo(bank,6)
  }
})

it('eases steering lean over 2.5 seconds and levels after three without extra yaw',()=>{
  for(const key of ['KeyA','KeyD']){
    const p=start()
    advance(p,new Set([key]),.65,flat)
    const lean=p.lean
    const coast=(dt:number)=>advance(p,new Set(),dt,flat)
    coast(.5)
    expect(p.lean/lean).toBeGreaterThan(.9)
    const heading=p.yaw
    coast(.75)
    expect(p.lean/lean).toBeCloseTo(.6,4)
    coast(1.25)
    expect(p.lean/lean).toBeCloseTo(.2,4)
    coast(.5)
    expect(p.lean/lean).toBeCloseTo(.2,4)
    coast(1.25)
    expect(p.lean/lean).toBeCloseTo(.1,4)
    coast(1.25)
    expect(p.hullPose.angleTo(p.attitude)).toBeLessThan(.0001)
    expect(p.yaw).toBeCloseTo(heading,5)
  }
})

it('recovers a moderate manual bank and gives fresh roll input priority',()=>{
  const p=start()
  advance(p,new Set(['KeyQ']),.64,flat)
  advance(p,new Set(),3,flat)
  expect(Math.abs(p.bank)).toBeGreaterThan(.65)
  advance(p,new Set(),3.5,flat)
  expect(Math.abs(p.bank)).toBeLessThan(.01)
  advance(p,new Set(['KeyA']),.5,flat)
  const lean=p.lean
  advance(p,new Set(['KeyE']),.01,flat)
  expect(p.lean/lean).toBeGreaterThan(.97)
  advance(p,new Set(),3,flat)
  expect(Math.abs(p.lean)).toBeLessThan(.003)
})

it('ramps each stick axis over half a second at different frame rates',()=>{
  for(const fps of [30,60,120])for(const key of ['KeyA','KeyD','KeyW','KeyS','KeyQ','KeyE']){
    const p=start()
    p.y=4000
    const sign=['KeyA','KeyW','KeyE'].includes(key)?1:-1
    const keys=new Set([key])
    for(let frame=1;frame<=fps;frame++){
      advance(p,keys,1/fps,flat)
      const input=p.steer+p.pitchRate/.91+p.rollRate/1.75
      expect(input).toBeCloseTo(sign*Math.min(1,2*frame/fps),6)
    }
    const angle=p.bank+p.pitch+p.yaw
    const rate=key==='KeyA'||key==='KeyD'?.95:key==='KeyW'||key==='KeyS'?.91:1.75
    expect(angle).toBeCloseTo(sign*rate*.75,2)
    const read=()=>sign*(p.steer+p.pitchRate/.91+p.rollRate/1.75)
    const coast=new Set<string>()
    let previous=read()
    for(let frame=1;frame<=Math.ceil(.3*fps);frame++){
      advance(p,coast,1/fps,flat)
      const t=frame/fps
      expect(read()).toBeCloseTo(Math.max(0,1-t/.27)**2,5)
      expect(read()).toBeLessThanOrEqual(previous)
      previous=read()
    }
    expect(Math.abs(read())).toBe(0)
    const settled=p.attitude.clone()
    advance(p,coast,.5,flat)
    expect(settled.angleTo(p.attitude)).toBeLessThan(.000001)
  }
})

it('keeps fine taps small and gives opposite input priority during a release',()=>{
  for(const [key,reverse] of [['KeyA','KeyD'],['KeyW','KeyS'],['KeyE','KeyQ']] as const){
    for(const direction of [1,-1]){
      const p=start(), hold=new Set([direction>0?key:reverse]), coast=new Set<string>()
      p.y=4000
      advance(p,hold,.08,flat)
      const atRelease=p.attitude.clone()
      advance(p,coast,.12,flat)
      expect(p.attitude.angleTo(atRelease)).toBeGreaterThan(0)
      const angle=direction*(p.yaw+p.pitch+p.bank)*180/Math.PI
      expect(angle).toBeGreaterThan(0)
      expect(angle).toBeLessThan(key==='KeyE'?1.5:.85)
      expect(Math.abs(p.steer)+Math.abs(p.pitchRate)+Math.abs(p.rollRate)).toBe(0)
      advance(p,hold,.55,flat)
      advance(p,coast,.04,flat)
      expect(direction*(p.steer+p.pitchRate+p.rollRate)).toBeGreaterThan(0)
      advance(p,new Set([direction>0?reverse:key]),.08,flat)
      expect(direction*(p.steer+p.pitchRate+p.rollRate)).toBeLessThan(0)
    }
  }
})
