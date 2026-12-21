import { expect,it } from 'vitest'
import { createTubeLandscape } from '../rebuild/cylinderTubeLandscape'
import { createHabitatProfile } from '../rebuild/cylinderTubeProfile'
import { createTubeWindow } from '../rebuild/cylinderTubeTiles'
import { reliefScale,zoneLandform } from '../rebuild/habitat/zoneLandforms'

const tau=2*Math.PI
const get=(a:number,z:number,r:number,tier:number,phase:number,sculpt=1)=>
  zoneLandform(4,a,z,r,tier,phase,reliefScale(r,tier),.14,-.05,.09,sculpt)

it('adds a climb on one flank without removing the wide quiet grassland',()=>{
  const r=680000,tier=3,phase=3.5
  const lowGround=16000*reliefScale(r,tier).vertical
  let unaffected=0,bigShelves=0,openRows=0
  for(let i=0;i<47;i++){
    const z=2790000+280000*i
    let growth=0,untouched=0,offSide=0
    for(let j=0;j<64;j++){
      const a=tau*j/64,before=get(a,z,r,tier,phase,0),after=get(a,z,r,tier,phase)
      if(after===before)untouched++
      if(after-before>35000)growth++
      if(after<before+1000)offSide++
      if(before<lowGround)expect(after).toBeLessThanOrEqual(before+1e-8)
      expect(after-before).toBeLessThan(r*.149)
      expect(get(a+tau,z,r,tier,phase)).toBeCloseTo(after,6)
    }
    unaffected+=untouched
    if(growth>4)bigShelves++
    if(offSide>=40)openRows++
  }
  expect(bigShelves).toBeGreaterThan(12)
  expect(unaffected).toBeGreaterThan(47*36)
  expect(openRows).toBe(47)
})

it('scales the contours with actual width and leaves narrow sections or held approaches exact',()=>{
  const excursion=(r:number,tier:number,amount:number)=>{
    let rise=0
    for(let i=0;i<23;i++)for(let j=0;j<48;j++){
      const z=(1660000+115000*i)*reliefScale(r,tier).long,angle=j*tau/48
      const base=get(angle,z,r,tier,1.83,0)
      rise=Math.max(rise,get(angle,z,r,tier,1.83,amount)-base)
    }
    return rise
  }
  expect(excursion(260000,1,1)).toBe(0)
  expect(excursion(1350000,5,0)).toBe(0)
  expect(excursion(1350000,5,1)).toBeGreaterThan(excursion(410000,2,1)*2.4)
})

it('returns to the unmodified rolling field at each transition between shelves',()=>{
  for(const phase of [.11,.95,3.31,5.74])for(const tier of [2,4,5]){
    const r=350000+tier*100000,period=2650000+530000*Math.sin(phase)**2
    for(const i of [0,1,4,8]){
      const z=(i+phase/tau)*period*reliefScale(r,tier).long
      for(const a of [.14,.81,1.56,2.46,3.61,5.42]){
        expect(get(a,z-1200,r,tier,phase)).toBe(get(a,z-1200,r,tier,phase,0))
        expect(get(a,z+1200,r,tier,phase)).toBe(get(a,z+1200,r,tier,phase,0))
      }
    }
  }
})

it('keeps the observed seed-4 low gap open before its new grass shelf',()=>{
  // A first sculpt lifted this open floor into the established low
  // route. Anchor the ray where the unassisted jet hit in production.
  const profile=createHabitatProfile(4),field=createTubeLandscape(4,profile)
  const z=11297040.579312475
  const stream=createTubeWindow(profile,field,z,{},9,'follow')
  for(const u of [234600,234750,234920])for(const d of [-14000,0,18000]){
    const drawn=stream.cast(u,z+d)!
    expect(drawn.height).toBeLessThan(30000)
    expect(stream.terrain.agl(u,49056.86282312719,z+d)).toBeGreaterThan(19000)
  }
})
