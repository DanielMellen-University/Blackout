import { expect, it } from 'vitest'
import { createCylinderClimate } from '../rebuild/cylinderClimate'
import { circumference, cylinderLaunchYaw, cylinderStartArc } from '../rebuild/cylinderCoordinates'

const seeds=[0,73,616,3721,43819,987654,2450242805,0xffffffff]

it('joins fronts and their tangents at both sides of the wall, even far down the axis',()=>{
  for(const seed of seeds){
    const {aridity}=createCylinderClimate(seed)
    for(const u of [0,cylinderStartArc,87230,-134517])for(const z of [0,53000,-91000,433000,-1.3e9,1.2e10]){
      const here=aridity(u,z)
      expect(here).toBeGreaterThan(0)
      expect(here).toBeLessThan(1)
      expect(aridity(u+5*circumference,z)).toBeCloseTo(here,10)
      expect(aridity(u-7*circumference,z)).toBeCloseTo(here,10)
      const left=here-aridity(u-1,z),right=aridity(u+1,z)-here
      expect(Math.abs(left-right)).toBeLessThan(1e-8)
    }
  }
})

it('holds broad, distinct climate cores over axial, oblique and circumferential travel',()=>{
  const histogram=[0,0,0,0,0,0]
  let total=0,cores=0
  for(const angle of [0,cylinderLaunchYaw,Math.PI/4,Math.PI/2]){
    const lengths:number[]=[]
    for(const seed of seeds){
      const {aridity}=createCylinderClimate(seed)
      for(let route=0;route<4;route++){
        let prior=-1,start=0
        for(let km=0;km<3000;km+=2){
          const u=route*circumference/4+km*1000*Math.sin(angle)
          const z=(km-1500)*1000*Math.cos(angle)+route*87253
          const value=6*aridity(u,z),zone=Math.floor(value)
          if(zone!==prior){
            // Exclude the two runs clipped by the endpoints.
            if(start>0)lengths.push(km-start)
            start=km
            prior=zone
          }
          histogram[zone]++
          total++
          if(Math.abs(value-zone-.5)<.3)cores++
        }
      }
    }
    lengths.sort((a,b)=>a-b)
    expect(lengths.length).toBeGreaterThan(160)
    expect(lengths[Math.floor(lengths.length/2)]).toBeGreaterThan(90)
    expect(lengths[Math.floor(lengths.length/10)]).toBeGreaterThan(15)
  }
  expect(cores/total).toBeGreaterThan(.68)
  for(const n of histogram){
    expect(n/total).toBeGreaterThan(.08)
    expect(n/total).toBeLessThan(.25)
  }
})
