import { expect, it } from 'vitest'
import { cylinderStep } from '../rebuild/cylinderCoordinates'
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

it('keeps the 37 m inlet detail band on the same shoreline as the close mesh',()=>{
  const sections=[
    {seed:73,z:2440.4978999874015,lo:2290,hi:2860},
    {seed:43819,z:1989.64,lo:3990,hi:4500},
    {seed:43819,z:2570.57,lo:5330,hi:5880},
  ]
  for(const {seed,z,lo,hi} of sections){
    const f=createCylinderTerrain(seed)
    const stride=4,spacing=cylinderStep*stride
    function coarseBank(u:number,z:number){
      const x=u/spacing,y=z/spacing,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
      const bed=(u:number,z:number)=>f.vertex(u*stride,z*stride)-f.waterVertex(u*stride,z*stride)
      const ne=bed(i+1,j),sw=bed(i,j+1)
      if(a+b>1)return ne*(1-b)+sw*(1-a)+bed(i+1,j+1)*(a+b-1)
      const nw=bed(i,j)
      return nw+(ne-nw)*a+(sw-nw)*b
    }
    // Slide past several diagonals, not just one favorable cell center.
    for(let dz=-30;dz<=30;dz+=.75){
      const axial=z+dz
      const fine=crossing(u=>f.height(u,axial)-f.water(u,axial),lo,hi)
      const coarse=crossing(u=>coarseBank(u,axial),lo-70,hi+70)
      expect(Math.abs(fine-coarse)).toBeLessThan(1.5)
    }
  }
})
