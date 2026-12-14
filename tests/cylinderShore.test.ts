import { expect, it } from 'vitest'
import { cylinderLaunchYaw, cylinderStep } from '../rebuild/cylinderCoordinates'
import { createCylinderTerrain, type CylinderTerrain } from '../rebuild/cylinderTerrain'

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

function coarseBank(f:CylinderTerrain,u:number,z:number,stride:number){
  const spacing=cylinderStep*stride
  const x=u/spacing,y=z/spacing,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
  const bed=(u:number,z:number)=>f.vertex(u*stride,z*stride)-f.waterVertex(u*stride,z*stride)
  const ne=bed(i+1,j),sw=bed(i,j+1)
  if(a+b>1)return ne*(1-b)+sw*(1-a)+bed(i+1,j+1)*(a+b-1)
  const nw=bed(i,j)
  return nw+(ne-nw)*a+(sw-nw)*b
}

it('keeps the fine close-inlet mesh on the seeded shore instead of making lattice teeth',()=>{
  const sections=[
    {seed:73,z:1550,lo:-2692,hi:-2460},
    {seed:73,z:2500,lo:1368,hi:1600},
    {seed:43819,z:1550,lo:932,hi:1164},
    {seed:43819,z:2975,lo:2531,hi:2763},
    {seed:3721,z:1550,lo:-2439,hi:-2207},
    {seed:3721,z:2500,lo:1190,hi:1422},
    {seed:2450242805,z:1550,lo:936,hi:1168}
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
    {seed:73,z:2500,lo:1368,hi:1600},
    {seed:43819,z:1550,lo:932,hi:1164},
    {seed:43819,z:2975,lo:2531,hi:2763},
    {seed:3721,z:1550,lo:-2439,hi:-2207},
    {seed:3721,z:2500,lo:1190,hi:1422},
    {seed:2450242805,z:1550,lo:936,hi:1168}
  ]
  for(const {seed,z,lo,hi} of sections){
    const f=createCylinderTerrain(seed)
    // Slide past several diagonals, not just one favorable cell center.
    for(let dz=-30;dz<=30;dz+=.75){
      const axial=z+dz
      const fine=crossing(u=>f.height(u,axial)-f.water(u,axial),lo,hi)
      const coarse=crossing(u=>coarseBank(f,u,axial,4),lo-70,hi+70)
      expect(Math.abs(fine-coarse)).toBeLessThan(1.5)
    }
  }
})

it('keeps open-world coasts aligned with sea level beyond the launch province',()=>{
  const sections=[
    // Four regional sea banks, beyond 58 km, with unlike headings.
    {seed:616,x:-69466.46354,z:113280,du:-.98720601,dz:.15944995},
    {seed:616,x:-65279.41359,z:113280,du:.90522227,dz:-.42493840},
    {seed:43819,x:-57807.22338,z:113280,du:.96548930,dz:.26044272},
    {seed:1337,x:-87069.61244,z:82830,du:-.81086531,dz:.58523282}
  ]
  for(const {seed,x,z,du,dz} of sections){
    const f=createCylinderTerrain(seed)
    for(let side=-120;side<=120;side+=8){
      const point=(along:number)=>[x+du*along-dz*side,z+dz*along+du*side] as const
      const analytic=crossing(d=>f.raw(...point(d)),-150,150)
      const fine=crossing(d=>f.height(...point(d))-f.water(...point(d)),-150,150)
      const coarse=crossing(d=>coarseBank(f,...point(d),4),-150,150)
      expect(Math.abs(analytic-fine)).toBeLessThan(.12)
      expect(Math.abs(analytic-coarse)).toBeLessThan(.30)
    }
  }
})

it('keeps the mouth open on both banks as the inlet passes to the outer rings',()=>{
  const dx=Math.sin(cylinderLaunchYaw),dz=Math.cos(cylinderLaunchYaw)
  const errors:number[]=[]
  // Search inwards from each bank. The channel may have islands and
  // several arms, so the middle is not necessarily a water sample.
  function outerBank(sample:(x:number)=>number){
    for(let x=18900;x>=-19200;x-=300){
      if(sample(x)<0)return crossing(sample,x,x+300)
    }
    throw Error('The visible channel vanished before reaching the next bank')
  }
  for(const seed of [43819,3721,616,2450242805]){
    const field=createCylinderTerrain(seed)
    for(let front=18000;front<=42000;front+=1200)for(const side of [-1,1]){
      const point=(x:number)=>[field.launchArc+front*dx+side*x*dz,front*dz-side*x*dx] as const
      const analytic=outerBank(x=>field.raw(...point(x)))
      const ring=outerBank(x=>coarseBank(field,...point(x),128))
      errors.push(Math.abs(analytic-ring))
    }
  }
  errors.sort((a,b)=>a-b)
  // A point spanning two elbows may resolve a different branch. Bound
  // the typical bank over many diagonals, not just one fortunate pose.
  expect(errors[Math.floor(.95*errors.length)]).toBeLessThan(100)
})
