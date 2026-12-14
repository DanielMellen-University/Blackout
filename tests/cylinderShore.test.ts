import { expect, it } from 'vitest'
import { createCylinderTerrain } from '../rebuild/cylinderTerrain'

function crossing(sample:(u:number)=>number,lo:number,hi:number){
  let left=sample(lo)
  expect(left*sample(hi)).toBeLessThan(0)
  for(let i=0;i<29;i++){
    const middle=(lo+hi)*.5,value=sample(middle)
    if(left*value>0){lo=middle;left=value}
    else hi=middle
  }
  return (lo+hi)*.5
}

it('keeps the fine close-inlet mesh on the seeded shore instead of making lattice teeth',()=>{
  const sections=[
    {seed:73,z:2389.25,lo:2380,hi:2520},
    {seed:73,z:2454.25,lo:2660,hi:2800},
    {seed:43819,z:1989.64,lo:4160,hi:4300},
    {seed:43819,z:2570.57,lo:5540,hi:5685}
  ]
  for(const {seed,z,lo,hi} of sections){
    const f=createCylinderTerrain(seed)
    const analytic=crossing(u=>f.raw(u,z),lo,hi)
    const mesh=crossing(u=>f.height(u,z)-f.water(u,z),lo,hi)
    expect(Math.abs(analytic-mesh)).toBeLessThan(.15)
  }
})
