import { expect,it } from 'vitest'
import { cylinderRadius,wrapArc } from '../rebuild/cylinderCoordinates'
import { createTubeLandscape } from '../rebuild/cylinderTubeLandscape'
import { createHabitatProfile } from '../rebuild/cylinderTubeProfile'
import { createTubeWindow } from '../rebuild/cylinderTubeTiles'
import { planRegionalPasses,regionalPassBed,type Catchment,type RegionalPass } from '../rebuild/habitat/regionalRoutes'
import { climateFor } from '../rebuild/habitat/zoneClimate'

const fixture=(catchment:Catchment):RegionalPass=>({start:840000,end:3240000,z0:2040000,span:1200000,
  heading:1.42,aperture:1.1,hand:1,kind:catchment==='estuary'?'island weave':'open basin',
  cue:1180000,shape:.52,relief:.85,catchment})
const height=(p:RegionalPass,t:number,x:number,sculpt=1)=>regionalPassBed(p,p.z0+t*p.span,
  p.heading+p.aperture*x,650000,155000,.13,-.07,sculpt)

it('makes one connected natural wet reach, with room on the opposite high shore',()=>{
  for(const style of ['estuary','river bend'] as const){
    const p=fixture(style)
    let previous:number[]=[]
    for(let row=0;row<=24;row++){
      const t=-.5+row/24
      const wet=Array.from({length:61},(_,i)=>-.75+.025*i).filter(x=>height(p,t,x)<0)
      expect(wet.length).toBeGreaterThan(8)
      previous=row?wet.filter(x=>previous.some(a=>Math.abs(x-a)<.09)):wet
      expect(previous.length).toBeGreaterThan(4)
      expect(Math.max(height(p,t,-.91),height(p,t,.91))).toBeGreaterThan(95000)
    }
  }
  const wetWidth=(p:RegionalPass,t:number)=>Array.from({length:61},(_,i)=>-.75+.025*i)
    .filter(x=>height(p,t,x)<0).length
  expect(wetWidth(fixture('estuary'),.5)).toBeGreaterThan(wetWidth(fixture('estuary'),-.5)+9)
  expect(wetWidth(fixture('river bend'),.5)).toBeLessThan(wetWidth(fixture('estuary'),.5)-7)
})

it('only carves the pre-existing terrain and leaves the protected gallery and region edges exact',()=>{
  for(const style of ['estuary','river bend'] as const){
    const p=fixture(style),old={...p,catchment:undefined}
    let volumes=0
    for(let i=-18;i<=18;i++)for(let j=-16;j<=16;j++){
      const t=i/18,x=j/16,next=height(p,t,x),before=height(old,t,x)
      expect(next).toBeLessThanOrEqual(before+1e-9)
      expect(height(p,t,x,0)).toBe(before)
      if(Math.abs(t)===1||Math.abs(x)===1)expect(next).toBe(before)
      volumes+=before-next
      const wrapped=regionalPassBed(p,p.z0+t*p.span,p.heading+p.aperture*x+2*Math.PI,650000,155000,.13,-.07)
      expect(wrapped).toBeCloseTo(next,6)
    }
    expect(volumes).toBeGreaterThan(8000000)
  }
})

it('puts watersheds in eligible wide rainy or river-country zones without filling the quiet gaps',()=>{
  const kinds=new Set<Catchment>()
  let reachCount=0,dryCount=0
  for(const seed of [1,4,8,13,17,29,34,41,73,111]){
    const p=createHabitatProfile(seed)
    for(let i=-9;i<=12;i++){
      const zone=p.byId(i),climate=climateFor(seed,i,zone.tier)
      const plans=planRegionalPasses(seed,zone,climate.family,p.home,1.1)
      const wet=plans.filter(x=>x.catchment)
      expect(wet.length).toBeLessThanOrEqual(1)
      if(climate.family===4)dryCount++
      for(const pass of wet){
        reachCount++
        kinds.add(pass.catchment!)
        expect(climate.family).toBe(pass.catchment==='estuary'?1:2)
        expect(zone.tier).toBeGreaterThanOrEqual(2)
        expect(pass.end-pass.start).toBeGreaterThan(1780000)
        expect(pass.start).toBeGreaterThanOrEqual(zone.lo+490000)
        expect(pass.end).toBeLessThanOrEqual(zone.hi-540000)
        expect(plans.filter(other=>other.end>pass.start&&other.start<pass.end)).toEqual([pass])
      }
    }
  }
  expect(dryCount).toBeGreaterThan(12)
  expect(reachCount).toBeGreaterThan(20)
  expect(kinds).toEqual(new Set(['estuary','river bend']))
})

it.each([34,47])('keeps rendered water and low-flight clearance on the same surface in world %i',seed=>{
  const p=createHabitatProfile(seed),field=createTubeLandscape(seed,p)
  const zone=p.byId(0),bearing=field.launchArc/cylinderRadius+p.twistAt(field.home)
  const reach=planRegionalPasses(seed,zone,climateFor(seed,0,zone.tier).family,p.home,bearing)
    .find(x=>x.catchment)!
  expect(reach.catchment).toBe(seed===34?'estuary':'river bend')
  const stream=createTubeWindow(p,field,reach.z0,{},3,'follow')
  const z=reach.z0
  const arc=(x:number)=>wrapArc((reach.heading+x*reach.aperture*reach.hand-p.twistAt(z))*cylinderRadius)
  const samples=Array.from({length:61},(_,i)=>arc((i-30)/32)).map(u=>[u,field.habitatAt(u,z).height] as const)
  const pool=samples.filter(([,height])=>height<-4000)
  const bank=samples.filter(([,height])=>height>28000)
  expect(pool.length).toBeGreaterThan(8)
  expect(bank.length).toBeGreaterThan(2)
  for(const [u] of pool.filter((_,i)=>i%3===0)){
    const drawn=stream.cast(u,z)!
    expect(drawn.water).toBe(true)
    // The curved water mesh is a chord between vertices; check its
    // actual rendered surface, not the analytic zero-water radius.
    expect(Math.abs(drawn.height)).toBeLessThan(1000)
    expect(stream.terrain.agl(u,9500,z)).toBeCloseTo(9500-drawn.height,5)
  }
  for(const [u] of bank.filter((_,i)=>i%3===0)){
    const drawn=stream.cast(u,z)!
    expect(drawn.height).toBeGreaterThan(23000)
    expect(stream.terrain.agl(u,drawn.height+9500,z)).toBeCloseTo(9500,5)
  }
})
