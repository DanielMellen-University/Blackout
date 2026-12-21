import {expect,it} from 'vitest'
import {circumference} from '../rebuild/cylinderCoordinates'
import {createHabitatProfile} from '../rebuild/cylinderTubeProfile'
import {createTubeLandscape} from '../rebuild/cylinderTubeLandscape'
import {buildTubeTile,createTubeWindow,tubeTileSpan} from '../rebuild/cylinderTubeTiles'
import type {TubeSampler} from '../rebuild/cylinderTubeSurface'

const seed=8,seam=35*tubeTileSpan
const fixedArc=152817.38812322845,fixedStation=7916813.460900084

// Keep the exact original five lattice rows at the failure, independent
// of future terrain revisions. Only this angular patch determines the
// literal regression ray; the rest supplies repeatable wet and dry rows.
const rimRock=[
  [176935.703125,185505.921875,191806.046875,195473.875,197014.328125,197803.609375,200092.453125,205620,213685.671875,221604.234375,229185.390625,235281.296875,204041.109375],
  [183746.90625,190912.703125,195855.25,198530.65625,199732.421875,201232.15625,204592.96875,211345.203125,219492.328125,227557.765625,235337.71875,242337.34375,212459.6875],
  [190819.328125,196275.125,199610.296875,201216.359375,202612.25,204804.015625,209042.09375,216304.859375,224212.578125,232129.515625,239881.75,247292.03125,224870.375],
  [196987.921875,200882.609375,202765.484375,203925.421875,205487.015625,208215.53125,213060.953125,220289.203125,227717.015625,235183.8125,242607.5625,249846.359375,236682.359375],
  [201475.890625,204079.296875,205164.859375,206216.265625,207964.390625,211104.53125,216402.59375,223485.8125,230493.765625,237446.1875,244362.390625,251211.953125,244726.6875],
]

const frozenRim:TubeSampler={renderSample(i,j,out,k){
  const row=(j-35*24*1024)/512+2,col=(i-15872)/128
  const sample=Number.isInteger(row)&&Number.isInteger(col)?rimRock[row]?.[col]:undefined
  const a=i/32768*Math.PI*2
  out[k]=sample??29000*Math.sin(3*a+.4)+14000*Math.cos(2*a-j/39800)
  out[k+1]=.55
  out[k+2]=0
}}

it('returns drawn contact on the actual Massive bend where a hull sample used to miss both rims',()=>{
  const p=createHabitatProfile(seed),field=frozenRim
  const stream=createTubeWindow(p,field,seam-11000,{},2,'follow')
  // This literal arc and station came from the ordinary Launch replay,
  // 15.271 seconds into the boost climb. Both detailed tiles are present.
  const point=stream.cast(fixedArc,fixedStation)!
  expect(point).not.toBeNull()
  expect(point.water).toBe(false)
  expect(point.height).toBeGreaterThan(208289)
  expect(point.height).toBeLessThan(208292)
  const batch=new Float64Array(2)
  stream.terrain.sampleMany(new Float64Array([fixedArc,fixedStation,fixedArc+circumference,fixedStation]),batch)
  expect(batch[0]).toBe(point.height)
  expect(batch[1]).toBeCloseTo(point.height,6)
  for(const direction of [1,-1]){
    for(const offset of [-24_000,18_000,-16_000,12_000])stream.maintain(seam+offset,direction*360_000)
    for(const angle of [fixedArc,...Array.from({length:160},(_,i)=>(i+.618)*circumference/160)]){
      for(const dz of [-.0625,-.02615,0,.02615,.0625]){
        expect(stream.cast(angle,seam+dz),JSON.stringify({angle,station:seam+dz,direction})).not.toBeNull()
      }
    }
  }
})

it('keeps the rounded rock, water, and clipped shore bit-identical across both origins and both tile grades',()=>{
  const p=createHabitatProfile(seed),field=frozenRim
  for(const detail of [false,true]){
    // Check the two mixed resolutions as well as the all-detailed
    // ownership pair that first produced the missing ray.
    for(const [leftFine,rightFine] of detail?[[true,true]]:[[false,true],[true,false]]){
      const a=buildTubeTile(p,field,34,leftFine,[leftFine,leftFine]),b=buildTubeTile(p,field,35,rightFine,[rightFine,rightFine])
      expect(a.origin).not.toEqual(b.origin)
      const A=a.lattice,B=b.lattice,begin=(A.rows-1)*A.span
      const columns=Math.min(A.columns,B.columns),strideA=A.columns/columns,strideB=B.columns/columns
      for(const key of ['rock','water'] as const)
        for(let k=0;k<=columns;k++)for(let i=0;i<3;i++){
          const before=A[key][3*(begin+k*strideA)+i]!+a.origin[i]!
          const after=B[key][3*k*strideB+i]!+b.origin[i]!
          expect(before).toBe(after)
        }
      let joints=0
      const previous=a.shore,next=b.shore
      for(const [i,join] of previous.joins.entries()){
        if(join.a<begin)continue
        const mapped=next.joins.findIndex(x=>x.a===(join.a-begin)*strideB/strideA&&x.b===(join.b-begin)*strideB/strideA)
        expect(mapped).toBeGreaterThanOrEqual(0);joints++
        for(let xyz=0;xyz<3;xyz++)
          expect(previous.rock[(previous.baseCount+i)*3+xyz]!+a.origin[xyz]!)
            .toBe(next.water[(next.baseCount+mapped)*3+xyz]!+b.origin[xyz]!)
      }
      expect(joints).toBeGreaterThan(0)
    }
  }
})

it('keeps the current procedural terrain watertight across that same Massive bend',()=>{
  const p=createHabitatProfile(seed),field=createTubeLandscape(seed,p)
  const stream=createTubeWindow(p,field,seam-12000,{},2,'follow')
  const left=stream.tile(34)!,right=stream.tile(35)!
  expect(left.detailed&&right.detailed).toBe(true)
  const start=(left.lattice.rows-1)*left.lattice.span
  for(const key of ['rock','water'] as const)
    for(let index=0;index<left.lattice.span;index+=2)for(let axis=0;axis<3;axis++){
      expect(left.lattice[key][3*(start+index)+axis]!+left.origin[axis]!)
        .toBe(right.lattice[key][3*index+axis]!+right.origin[axis]!)
    }
  expect(stream.cast(fixedArc,fixedStation)).not.toBeNull()
  for(const arc of [fixedArc,...Array.from({length:96},(_,i)=>(i+.447)*circumference/96)]){
    const lower=stream.cast(arc,seam-.057)!,upper=stream.cast(arc,seam+.057)!
    expect(lower).not.toBeNull()
    expect(upper).not.toBeNull()
    expect(Math.abs(lower.height-upper.height)).toBeLessThan(3)
    expect(stream.terrain.surface(arc,seam+.057)).toBe(upper.height)
  }
})
