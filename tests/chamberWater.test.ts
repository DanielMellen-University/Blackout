import {createTubeWindow} from '../rebuild/cylinderTubeTiles'
import {createTubeFlight} from '../rebuild/cylinderTubeFlight'
import {createHabitatMotion} from '../rebuild/habitatMotion'
import {advance,start} from '../rebuild/race'
import {expect,it} from 'vitest'
import {createHabitatProfile} from '../rebuild/cylinderTubeProfile'
import {createTubeLandscape} from '../rebuild/cylinderTubeLandscape'
import {cylinderRadius,wrapArc} from '../rebuild/cylinderCoordinates'

it('reserves rare, separated open-water routes through the twisting shell',()=>{
  let count=0,seconds=0
  for(let seed=1;seed<=100;seed++){
    const p=createHabitatProfile(seed),field=createTubeLandscape(seed,p)
    let last=0
    expect(field.ocean(0)).toBeNull()
    for(let id=1;id<=100;id++){
      const site=field.ocean(id)
      if(!site)continue
      if(last)expect(id-last).toBeGreaterThan(1)
      count++;last=id
      const {mid,half,bearing,metres}=site
      expect(metres).toBeGreaterThanOrEqual(432000)
      expect(metres).toBeLessThanOrEqual(576000)
      seconds+=metres/240000
      const bay=p.byId(id)
      expect(mid-half).toBeGreaterThan(bay.lo+bay.entry)
      expect(mid+half).toBeLessThan(bay.hi-bay.exit)
      for(let i=-12;i<=12;i++){
        const z=mid+i*half/12
        const arc=wrapArc((bearing-p.twistAt(z))*cylinderRadius)
        for(const dx of [-.18,0,.18]){
          const sample=field.habitatAt(arc+dx*cylinderRadius,z)
          if(sample.habitat!=='ocean'||sample.height>=0)throw Error('Blocked crossing '+[seed,id,i,dx,sample.height])
        }
      }
    }
  }
  expect(seconds/count).toBeCloseTo(2.15,1)
  expect(count).toBeGreaterThanOrEqual(666)
  expect(count).toBeLessThanOrEqual(1000)
})

// Fly the same ocean from either coast in the actual contact window.
// Normal Launch, the preceding tunnel and the dive are covered by --ocean.
it.each([-1,1])('keeps the pilot in control across the water toward %i',dir=>{
  const profile=createHabitatProfile(41),field=createTubeLandscape(41,profile)
  const {mid,half,bearing}=Array.from({length:24},(_,i)=>field.ocean(i+1)).find(Boolean)!
  const z=mid-dir*half
  const {terrain,maintain}=createTubeWindow(profile,field,z,{},3,'follow')
  const space=createTubeFlight(profile,profile.section(z).center)
  const flight=createHabitatMotion(profile,space)
  for(const boost of [false,true]){
    maintain(z,0)
    const jet=start(boost?15000:10000)
    jet.x=wrapArc((bearing-profile.twistAt(z))*cylinderRadius)
    jet.z=z;jet.y=19000
    jet.attitude.set(0,dir<0?1:0,0,dir<0?0:1)
    jet.hullPose.copy(jet.attitude);jet.direction.set(0,0,dir)
    const keys=new Set(boost?['ShiftLeft']:[])
    let crossing=0
    for(let i=0;i<145&&dir*(jet.z-mid)<half+70000;i++){
      const last=jet.z
      advance(jet,keys,.08,terrain,flight)
      maintain(jet.z,(jet.z-last)/.08)
      expect(jet.state).toBe('flying')
      expect(jet.inGrid).toBe(false)
      expect(terrain.agl(jet.x,jet.y,jet.z)).toBeGreaterThan(6000)
      if(dir*(jet.z-mid)<half){
        expect(terrain.isWater(jet.x,jet.z)).toBe(true)
        crossing=jet.time
      }
    }
    expect(dir*(jet.z-mid)).toBeGreaterThanOrEqual(half+70000)
    if(boost)expect(crossing).toBeLessThan(1.65)
    else expect(crossing).toBeGreaterThan(1.65)
  }
})
