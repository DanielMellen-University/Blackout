import {expect,it} from 'vitest'
import {createHabitatProfile} from '../rebuild/cylinderTubeProfile'
import {createTubeLandscape} from '../rebuild/cylinderTubeLandscape'
import {cylinderRadius,wrapArc} from '../rebuild/cylinderCoordinates'

it('reserves rare, separated open-water routes between the glass strips',()=>{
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
      seconds+=metres/72000
      const bay=p.byId(id)
      expect(mid-half).toBeGreaterThan(bay.lo+bay.entry)
      expect(mid+half).toBeLessThan(bay.hi-bay.exit)
      for(let i=-12;i<=12;i++){
        const z=mid+i*half/12
        const arc=wrapArc((bearing-p.twistAt(z))*cylinderRadius)
        for(const dx of [-.05,0,.05]){
          const sample=field.habitatAt(arc+dx*cylinderRadius,z)
          if(sample.habitat!=='ocean'||sample.height>=0)throw Error('Blocked crossing '+[seed,id,i,dx,sample.height])
        }
      }
    }
  }
  expect(seconds/count).toBeCloseTo(7,0)
  expect(count).toBeGreaterThanOrEqual(666)
  expect(count).toBeLessThanOrEqual(1000)
})
