import { expect,it } from 'vitest'
import { createHabitatProfile,createTubeProfile,tubeStationSpan,tubeMinimumDiameter,tubeMeanDiameter,tubeMaximumDiameter,
  tubeMaximumCurvature,tubePoint,type TubeVector } from '../rebuild/cylinderTubeProfile'
import {baselineZoneWidth,maximumRadiusSlope,zoneSizeBands,zonesPerBlock} from '../rebuild/habitat/zoneLayout'
const diff=(a:TubeVector,b:TubeVector):TubeVector=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const dot=(a:TubeVector,b:TubeVector)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]

it('averages 192 km in every chamber, reaches both limits and rarely exceeds 336 km',()=>{
  for(const seed of [0,616,2450242805,0xffffffff]){
    const p=createTubeProfile(seed),samples=4096
    for(const block of [-10,-1,0,9]){
      const first=p.chamber(block*tubeStationSpan)
      for(const bay of [first,p.chamber(first.start+first.length+.001)]){
        let total=0,wide=0,lo=Infinity,hi=-Infinity
        for(let i=0;i<samples;i++){
          const d=2*p.radiusAt(bay.start+bay.length*(i+.5)/samples)
          total+=d;lo=Math.min(lo,d);hi=Math.max(hi,d)
          if(d>=336000)wide++
        }
        expect(lo).toBeGreaterThanOrEqual(tubeMinimumDiameter)
        expect(hi).toBeLessThanOrEqual(tubeMaximumDiameter)
        expect(total/samples).toBeCloseTo(tubeMeanDiameter,5)
        expect(wide/samples).toBeLessThan(.20)
        expect(2*p.radiusAt(bay.start)).toBeCloseTo(96000,6)
        expect(2*p.radiusAt(bay.start+bay.length*.5)).toBeCloseTo(384000,6)
      }
    }
  }
})
it('is deterministic and flat at joins, including very distant stations',()=>{
  const p=createTubeProfile(616,'twist'),q=createTubeProfile(43819,'twist')
  for(const block of [-1200017,-8,-1,0,7,1200017]){
    const z=block*tubeStationSpan,first=p.chamber(z)
    expect(first).toEqual(createTubeProfile(616).chamber(z))
    expect(first.length).not.toBe(q.chamber(z).length)
    for(const join of [z,z+first.length,z+tubeStationSpan])for(const delta of [-3,0,3]){
      const s=p.section(join+delta)
      expect(s.radius).toBeCloseTo(48000,7)
      expect(Math.abs(s.radiusSlope)).toBeLessThan(1e-9)
      expect(s.center.every(Number.isFinite)).toBe(true)
    }
  }
})
it('uses a unit-length and orthonormal centreline, preserves radial clearance and wraps its angle',()=>{
  for(const mode of ['fixed','radius','bend','twist'] as const){
    const p=createTubeProfile(616,mode)
    for(const z of [-1_518_000,-5,0,335_927,1_618_790,21_918_326]){
      const a=p.section(z),b=p.section(z+1),c=p.section(z-1)
      for(const v of [a.down,a.tangent,a.right])expect(Math.hypot(...v)).toBeCloseTo(1,12)
      for(const u of [a.down,a.right])expect(dot(u,a.tangent)).toBeCloseTo(0,12)
      expect(dot(a.down,a.right)).toBeCloseTo(0,12)
      expect(dot(diff(b.center,c.center),a.tangent)/2).toBeCloseTo(1,6)
      expect((b.radius-c.radius)/2).toBeCloseTo(a.radiusSlope,7)
      expect(Math.abs(a.radiusSlope)).toBeLessThan(.3)
      expect(Math.hypot(...diff(tubePoint(a,.39,7110),tubePoint(a,.39,6300)))).toBeCloseTo(810,6)
      expect(Math.hypot(...diff(tubePoint(a,0,0),tubePoint(a,2*Math.PI,0)))).toBeLessThan(1e-7)
    }
  }
  expect(tubeMaximumCurvature*210000).toBeLessThan(.045)
})
it('rotates the actual terrain chart without modifying its diameter or centreline',()=>{
  const b=createTubeProfile(616,'bend'),t=createTubeProfile(616,'twist')
  let shift=0
  for(const z of [-100000,100000,638062,1672334]){
    const a=b.section(z),s=t.section(z)
    expect(s.center).toEqual(a.center)
    expect(s.radius).toBe(a.radius)
    expect(s.tangent).toEqual(a.tangent)
    shift=Math.max(shift,Math.hypot(...diff(tubePoint(s,.37,942),tubePoint(a,.37,942))))
  }
  expect(shift).toBeGreaterThan(15000)
})

it('builds all six zone widths with gradual one-tier changes across block boundaries',()=>{
  const seen=new Set<number>(),lengths=new Set<number>()
  for(const seed of [0,34,73,616,43819,0xffffffff]){
    const p=createHabitatProfile(seed),q=createHabitatProfile(seed)
    for(let id=-60;id<=60;id++){
      const bay=p.byId(id),next=p.byId(id+1),z=bay.start
      expect(q.chamber(z)).toEqual(bay)
      expect(q.chamber(z-.1).id).toBe(id-1)
      expect(p.chamber(bay.end).id).toBe(id+1)
      expect(bay.b).toEqual(next.a)
      expect(Math.abs(next.tier-bay.tier)).toBeLessThanOrEqual(1)
      expect(bay.length).toBeGreaterThan(6500000)
      expect(bay.entry+bay.exit).toBeLessThan(bay.length-1500000)
      seen.add(bay.tier);lengths.add(Math.round(bay.length/500000))
      const {min,max}=zoneSizeBands[bay.tier]!
      for(let i=0;i<=30;i++){
        const station=z+bay.length*i/30,s=p.section(station)
        expect(Math.abs(s.radiusSlope)).toBeLessThanOrEqual(maximumRadiusSlope+1e-8)
        if(station>=z+bay.entry&&station<=bay.end-bay.exit){
          expect(2*s.radius).toBeGreaterThanOrEqual(min*baselineZoneWidth)
          expect(2*s.radius).toBeLessThanOrEqual(max*baselineZoneWidth)
        }
      }
      const a=p.section(z-1),b=p.section(z+1)
      expect(a.radius).toBeCloseTo(b.radius,5)
      expect(p.radiusAt(z)).toBeCloseTo(bay.a.radius,5)
      expect(p.radiusAt(z)).toBeGreaterThanOrEqual(Math.min(p.byId(id-1).peak,bay.peak))
      expect(dot(a.tangent,b.tangent)).toBeCloseTo(1,10)
      expect(dot(a.right,b.right)).toBeCloseTo(1,10)
    }
    for(const id of [-320001*zonesPerBlock,320001*zonesPerBlock]){
      const far=p.byId(id)
      expect(q.chamber(far.start+800).id).toBe(id)
      expect(p.section(far.start+800).center.every(Number.isFinite)).toBe(true)
    }
  }
  expect(seen.size).toBe(6)
  expect(lengths.size).toBeGreaterThan(18)
})
