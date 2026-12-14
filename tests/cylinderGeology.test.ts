import { expect,it } from 'vitest'
import { circumference,cylinderLaunchYaw } from '../rebuild/cylinderCoordinates'
import { createCylinderGeology } from '../rebuild/cylinderGeology'
import { createCylinderTerrain } from '../rebuild/cylinderTerrain'

const worlds=[2450242805,616,43819,3721] as const

it('keeps the same channels on both sides of all staggered ownership boundaries',()=>{
  // With the displacement fields at zero the graph boundaries can be
  // probed exactly, including diagonal tributaries near cell corners.
  const extent=circumference/5,epsilon=.001
  for(const seed of worlds){
    let u=0,v=0
    const flatNoise=createCylinderGeology(seed,(x,z,_around,_span,k)=>{
      if(k===1){u=x;v=z}
      return 0
    })
    flatNoise(0,0)
    const originX=u,originZ=v
    flatNoise(0,1)
    const skew=u-originX
    function height(x:number,y:number){
      const z=y-originZ
      return flatNoise(x-originX-z*skew,z)
    }
    let worst=0
    for(const j of [-52,-35,-8,-7,10,19,26,37])for(let i=0;i<5;i++){
      const x=(i+.5*(j&1))*extent,y=j*extent
      for(let k=0;k<25;k++){
        const t=k*extent/25
        worst=Math.max(worst,Math.abs(height(x-epsilon,y+t)-height(x+epsilon,y+t)),
          Math.abs(height(x+t,y-epsilon)-height(x+t,y+epsilon)))
      }
    }
    expect(worst).toBeLessThan(.025)
  }
})

it('keeps vast peaks supported by rock instead of single-sample needles',()=>{
  for(const seed of worlds){
    const field=createCylinderTerrain(seed)
    let peak=0,x=0,z=0
    const grades:number[]=[]
    for(let u=.31;u<circumference;u+=2900)for(let v=-109967;v<175000;v+=5700){
      const h=field.raw(u,v)
      if(h>peak){peak=h;x=u;z=v}
      grades.push(Math.hypot(field.raw(u+11,v)-h,field.raw(u,v+11)-h)/11)
    }
    expect(peak).toBeGreaterThan(24500)
    let shoulders=0
    for(let i=0;i<16;i++){
      const angle=i*Math.PI/8
      if(field.raw(x+3200*Math.cos(angle),z+3200*Math.sin(angle))>peak*.5)shoulders++
    }
    expect(shoulders).toBeGreaterThanOrEqual(12)
    grades.sort((a,b)=>a-b)
    expect(grades[Math.floor(.95*grades.length)]).toBeLessThan(2.4)
    expect(grades.at(-1)).toBeLessThan(8.5)
  }
})

it('gives the fjord, desert bend and island deltas different navigable shorelines',()=>{
  const dx=Math.sin(cylinderLaunchYaw),dz=Math.cos(cylinderLaunchYaw)
  function crossSection(seed:number){
    const f=createCylinderTerrain(seed)
    let wet=false,channels=0,width=0,lastBank=0,island=0
    for(let side=-13000;side<=13000;side+=100){
      const water=f.terrain.isWater(f.launchArc+13000*dx+side*dz,13000*dz-side*dx)
      if(water){
        if(!wet){
          if(channels)island=side-lastBank
          channels++
        }
        width+=100
        lastBank=side+100
      }
      wet=water
    }
    return {channels,width,island}
  }
  const fjord=crossSection(616),desert=crossSection(43819)
  expect(fjord.width).toBeGreaterThan(12000)
  expect(desert.width).toBeGreaterThan(1400)
  expect(desert.width).toBeLessThan(fjord.width/3)
  for(const seed of [2450242805,3721]){
    const section=crossSection(seed)
    expect(section.channels).toBe(2)
    expect(section.island).toBeGreaterThan(1400)
  }
})
