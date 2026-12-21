import { expect,it } from 'vitest'
import { reliefScale,zoneLandform } from '../rebuild/habitat/zoneLandforms'

const tau=2*Math.PI
const get=(angle:number,z:number,radius:number,tier:number,phase:number,sculpt=1)=>
  zoneLandform(5,angle,z,radius,tier,phase,reliefScale(radius,tier),.13,-.055,.12,sculpt)

it('keeps the old relief in narrow chambers and where sculpting is held for galleries',()=>{
  for(const z of [2400000,4100000,6300000,8600000])for(const phase of [.24,1.17,3.80]){
    for(const a of [-.56,.16,.84,1.42,2.87,3.97,4.82]){
      expect(get(a,z,250000,1,phase)).toBe(get(a,z,250000,1,phase,0))
      const before=get(a,z,610000,3,phase,0)
      expect(get(a,z,610000,3,phase,.004)).toBeCloseTo(before+
        (get(a,z,610000,3,phase)-before)*.004,5)
    }
  }
})

it('gives the volcanic landscape more relief to work with in massive zones',()=>{
  const local=(radius:number,tier:number)=>{
    let removal=0,maximum=0
    const longitudinal=reliefScale(radius,tier).long
    for(let i=0;i<24;i++)for(let j=0;j<48;j++){
      const z=(1450000+i*94000)*longitudinal,a=j*tau/48
      const height=get(a,z,radius,tier,2.15)
      removal=Math.max(removal,get(a,z,radius,tier,2.15,0)-height)
      maximum=Math.max(maximum,height)
    }
    return {removal,maximum}
  }
  const medium=local(405000,2),massive=local(1270000,5)
  expect(massive.maximum).toBeGreaterThan(medium.maximum*1.65)
  expect(massive.removal).toBeGreaterThan(medium.removal*1.55)
})

it('breaks repeated rim geometry with sizable gaps without raising established low ground',()=>{
  let carved=0,preservedQuiet=0,raised=0,wideNewRelief=0
  for(let i=0;i<32;i++){
    const z=2350000+i*330000
    let crown=0,low=Infinity
    for(let j=0;j<62;j++){
      const a=tau*j/62
      const before=get(a,z,850000,4,3.12,0),after=get(a,z,850000,4,3.12)
      expect(get(a+tau,z,850000,4,3.12)).toBeCloseTo(after,5)
      if(before<850000*.205)expect(after).toBeLessThanOrEqual(before+1e-8)
      if(after<before-42000)carved++
      if(after>before+22000)raised++
      if(after===before)preservedQuiet++
      low=Math.min(low,after);crown=Math.max(crown,after)
    }
    if(crown-low>125000)wideNewRelief++
  }
  expect(carved).toBeGreaterThan(80)
  expect(preservedQuiet).toBeGreaterThan(680)
  expect(raised).toBeGreaterThan(3)
  expect(wideNewRelief).toBeGreaterThan(20)
})

it('fades between volcanic complexes without a new hard longitudinal seam',()=>{
  for(const tier of [2,4,5])for(const phase of [.25,1.40,3.23,5.17]){
    const r=220000+tier*180000,scale=reliefScale(r,tier).long
    const period=2490000+660000*Math.sin(phase)**2
    for(const i of [0,1,2,6]){
      const z=(i-phase/tau)*period*scale
      for(const angle of [.1,.64,1.36,2.13,3.42,5.12]){
        expect(get(angle,z-1600,r,tier,phase)).toBe(get(angle,z-1600,r,tier,phase,0))
        expect(get(angle,z+1600,r,tier,phase)).toBe(get(angle,z+1600,r,tier,phase,0))
      }
    }
  }
})
