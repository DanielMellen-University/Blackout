import {expect,it} from 'vitest'
import {circumference} from '../rebuild/cylinderCoordinates'
import {createHabitatProfile} from '../rebuild/cylinderTubeProfile'
import {createTubeLandscape} from '../rebuild/cylinderTubeLandscape'
import {buildTubeTile,createTubeWindow,tubeTileSpan} from '../rebuild/cylinderTubeTiles'

const seed=8,seam=35*tubeTileSpan
const fixedArc=152817.38812322845,fixedStation=7916813.460900084

it('returns drawn contact on the actual Massive bend where a hull sample used to miss both rims',()=>{
  const p=createHabitatProfile(seed),field=createTubeLandscape(seed,p)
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
  const p=createHabitatProfile(seed),field=createTubeLandscape(seed,p)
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
