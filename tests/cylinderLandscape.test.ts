import { expect, it } from 'vitest'
import { circumference, cylinderFlight, cylinderLaunchYaw, cylinderPace } from '../rebuild/cylinderCoordinates'
import { createCylinderTerrain } from '../rebuild/cylinderTerrain'
import { cylinderPilot } from '../rebuild/cylinderWorld'
import { advance } from '../rebuild/race'

const seeds=[616,43819,2450242805] as const
const dx=Math.sin(cylinderLaunchYaw),dz=Math.cos(cylinderLaunchYaw)

it('runs a river and broad connected highlands beside the real departure valley',()=>{
  for(const seed of seeds){
    const f=createCylinderTerrain(seed)
    const surface=(x:number,z:number)=>f.terrain.surface(f.launchArc+z*dx+x*dz,z*dz-x*dx)
    let waterSections=0,wideShoulders=0
    for(let z=1000;z<=32000;z+=1000){
      let wet=false
      let widest=0
      for(let x=-6200;x<=6200;x+=225){
        if(f.terrain.isWater(f.launchArc+z*dx+x*dz,z*dz-x*dx))wet=true
      }
      if(wet)waterSections++
      for(const side of [-1,1]){
        let connected=0
        for(let x=6800;x<=18400;x+=290){
          connected=surface(side*x,z)>5400?connected+290:0
          widest=Math.max(connected,widest)
        }
      }
      if(widest>=4900)wideShoulders++
    }
    expect(waterSections).toBeGreaterThanOrEqual(30)
    expect(wideShoulders).toBeGreaterThanOrEqual(20)
  }
})

it('keeps multiple dry uplands and real water bodies on both sides of the wrapped seam',()=>{
  for(const seed of seeds){
    const f=createCylinderTerrain(seed)
    let water=0,midland=0,highland=0,total=0
    for(let u=0;u<circumference;u+=2900)for(let z=-110000;z<175000;z+=5700){
      const surface=f.terrain.surface(u+.31,z+33)
      total++
      if(f.terrain.isWater(u+.31,z+33))water++
      else if(surface>5000)highland++
      else midland++
    }
    expect(water/total).toBeGreaterThan(.02)
    expect(water/total).toBeLessThan(.18)
    expect(midland/total).toBeGreaterThan(.24)
    expect(highland/total).toBeGreaterThan(.17)
  }
})

it('handles ten seconds of cruise and a full-speed eight-second departure on real terrain',()=>{
  for(const seed of [...seeds,62601267,623358522,3853660196,3597840488,2747803865,4038657668]){
    const f=createCylinderTerrain(seed)
    for(const boost of [false,true]){
      const p=cylinderPilot(f),input=new Set(boost?['ShiftLeft']:[])
      let clearance=p.y-f.terrain.surface(p.x,p.z),peak=0
      const duration=boost?8:10
      for(let i=0;p.time<duration-1e-6&&p.state==='flying';i++){
        if(i===11)input.add('KeyS')
        if(i===12)input.delete('KeyS')
        advance(p,input,Math.min(.08,duration-p.time),f.terrain,cylinderFlight)
        peak=Math.max(peak,p.speed)
        clearance=Math.min(clearance,f.terrain.agl(p.x,p.y,p.z))
      }
      expect(p.state).toBe('flying')
      expect(p.time).toBeCloseTo(duration,6)
      expect(peak).toBe(boost?cylinderPace.nitroMax:cylinderPace.cruise)
      expect(clearance).toBeGreaterThan(65)
    }
  }
})
