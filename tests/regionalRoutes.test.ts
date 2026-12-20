import { expect,it } from 'vitest'
import { createTubeLandscape } from '../rebuild/cylinderTubeLandscape'
import { createHabitatProfile } from '../rebuild/cylinderTubeProfile'
import { createTubeWindow } from '../rebuild/cylinderTubeTiles'
import { climateFor } from '../rebuild/habitat/zoneClimate'
import { planRegionalPasses,regionalPassAt,regionalPassBed,regionalPassKinds,type RegionalPassKind } from '../rebuild/habitat/regionalRoutes'

it('varies the flight rhythm, telegraphs major curves and keeps every gallery approach open',()=>{
  let turns=0,spans=0,recoveries=0,quietLength=0,narrowest=Infinity,wide=0
  const styles=new Set<string>()
  for(const seed of [1,8,13,34,41,73]){
    const profile=createHabitatProfile(seed)
    for(let i=-25;i<=25;i++){
      const z=profile.byId(i),family=climateFor(seed,i,z.tier).family
      const pass=planRegionalPasses(seed,z,family,profile.home,1.10)
      expect(pass).toEqual(planRegionalPasses(seed,profile.byId(i),family,profile.home,1.10))
      let end=z.lo
      for(const entry of pass){
        styles.add(entry.kind);spans++
        const gap=entry.start-end
        if(gap>2200000){recoveries++;quietLength+=gap}
        narrowest=Math.min(narrowest,entry.end-entry.start);wide=Math.max(wide,entry.end-entry.start)
        expect(gap).toBeGreaterThanOrEqual(0)
        expect(entry.start).toBeGreaterThanOrEqual(z.lo+490000)
        expect(entry.end).toBeLessThanOrEqual(z.hi-540000)
        expect(regionalPassAt(pass,entry.z0)).toBe(entry)
        if(i===0)expect(entry.start).toBeGreaterThanOrEqual(profile.home+1100000)
        if(entry.kind==='outside shoulder'){
          turns++
          // A design lead. Actual pilot sight timing is checked separately.
          expect(entry.cue-entry.start).toBeGreaterThanOrEqual(725000)
          expect(z.curves.some(c=>c.start===entry.cue)).toBe(true)
        }
        end=entry.end
      }
      if(z.hi-end>2200000){recoveries++;quietLength+=z.hi-end}
    }
  }
  expect(spans).toBeGreaterThan(550)
  expect(turns).toBeGreaterThan(95)
  expect(recoveries).toBeGreaterThan(150)
  expect(quietLength).toBeGreaterThan(480000000)
  expect(wide/narrowest).toBeGreaterThan(2)
  expect(styles).toEqual(new Set(regionalPassKinds))
})

const fixture=(kind:RegionalPassKind)=>({start:840000,end:2440000,z0:1640000,span:800000,heading:1.42,aperture:1.1,hand:1,kind,cue:1180000,
  shape:.52,relief:.85})
const height=(kind:RegionalPassKind,d:number,a:number,ground=65100,radius=430000)=>{
  const p=fixture(kind)
  return regionalPassBed(p,p.z0+d*p.span,p.heading+a*p.aperture,radius,ground,.13,-.07)
}

it('gives a quiet basin, a staggered island weave, a single pass and a shelf different flight shapes',()=>{
  // In the basin only one flank flattens, and the weave alternates
  // which side is open. Contrast with a single conspicuous saddle.
  expect(height('open basin',0,-.23)).toBeLessThan(32000)
  expect(height('open basin',0,.88)).toBeGreaterThan(53000)
  expect(height('bay approach',0,-.47)).toBeLessThan(11000)
  expect(height('bay approach',0,.64)).toBeGreaterThan(66000)
  expect(height('island weave',-.41,.14)).toBeGreaterThan(height('island weave',-.41,-.35)+13000)
  expect(height('island weave',.21,-.29)).toBeGreaterThan(height('island weave',.21,.40)+18000)
  expect(height('ridge pass',-.02,-.22)).toBeGreaterThan(height('ridge pass',-.02,.24)+48000)
  expect(height('shelf crest',.29,.69)).toBeGreaterThan(height('shelf crest',.29,-.32)+44000)
  expect(height('outside shoulder',-.40,.64)).toBeGreaterThan(height('outside shoulder',-.40,-.49)+42000)
  expect(height('departure apron',0,.05)).toBeLessThan(28000)
})

it('fades all landforms into the original ground, preserves angular wrap, and grows high features with the zone',()=>{
  for(const kind of regionalPassKinds){
    expect(height(kind,-1.01,.34)).toBe(65100)
    expect(height(kind,1.01,.34)).toBe(65100)
    expect(height(kind,0,1.01)).toBe(65100)
    expect(Math.abs(height(kind,.999,.48)-65100)).toBeLessThan(2.5)
    for(const d of [-.9,-.3,0,.2,.77])for(const a of [-.9,-.4,-.1,.2,.6,.94]){
      const p=fixture(kind)
      const h=regionalPassBed(p,p.z0+d*p.span,p.heading+a*p.aperture+Math.PI*2,430000,65100,.13,-.07)
      expect(h).toBeCloseTo(height(kind,d,a),7)
    }
  }
  for(const kind of ['island weave','ridge pass','shelf crest'] as const){
    const side=kind==='ridge pass'?-.24:kind==='island weave'?.39:.58
    expect(height(kind,-.35,side,26000,1200000)).toBeGreaterThan(height(kind,-.35,side,26000,160000)+21000)
  }
})

it('keeps usable terrain clearance along the lower banked gallery exit',()=>{
  // An ordinary seed-73 boost replay could reach this exit at about
  // 119 km radial chart height, then hit the native lip.
  const profile=createHabitatProfile(73),field=createTubeLandscape(73,profile)
  const exit=19400588.36,stream=createTubeWindow(profile,field,exit,{},3,'follow')
  for(const u of [123500,124598,126000])for(const d of [-96000,-42000,0,42000,96000]){
    const actual=stream.cast(u,exit+d)!
    expect(actual).not.toBeNull()
    expect(actual.height).toBeLessThan(104000)
    expect(stream.terrain.agl(u,119000,exit+d)).toBeGreaterThan(15000)
  }
  // Keep the opposing high bank rather than rebuilding a flat portal.
  expect(stream.terrain.surface(184000,exit+42000)).toBeGreaterThan(108000)
})
