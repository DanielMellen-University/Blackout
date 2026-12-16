import { expect,it } from 'vitest'
import { createHabitatProfile,habitatSpan,createTubeProfile,tubeStationSpan,tubeMinimumDiameter,tubeMeanDiameter,tubeMaximumDiameter,
  tubeMaximumCurvature,tubePoint,type TubeVector } from '../rebuild/cylinderTubeProfile'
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

it('joins the large habitats through unit-speed reversing bends in the narrow necks',()=>{
  for(const seed of [0,616,43819,0xffffffff]){
    const p=createHabitatProfile(seed)
    for(const id of [-2,-1,0,1,2]){
      const z=id*habitatSpan
      expect(2*p.radiusAt(z)).toBe(56000)
      expect(2*p.radiusAt(z+habitatSpan/2)).toBeGreaterThan(id%2===0?330000:530000)
      const entry=p.section(z-80000),exit=p.section(z+80000)
      expect(dot(entry.tangent,exit.tangent)).toBeLessThan(.25)
      for(const d of [-800000,-625000,-410000,-160000,-80000,0,80000,160000,311000,625000,800000]){
        const s=p.section(z+d),a=p.section(z+d-1),b=p.section(z+d+1)
        expect(dot(diff(b.center,a.center),s.tangent)/2).toBeCloseTo(1,7)
        expect((b.radius-a.radius)/2).toBeCloseTo(s.radiusSlope,4)
        expect(dot(s.down,s.right)).toBeCloseTo(0,12)
        expect(dot(s.tangent,s.right)).toBeCloseTo(0,12)
        expect(dot(s.tangent,s.down)).toBeCloseTo(0,12)
        expect(Math.hypot(...diff(b.right,a.right))).toBeLessThan(.00003)
      }
    }
  }
})
