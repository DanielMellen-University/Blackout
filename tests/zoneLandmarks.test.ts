import { expect,it } from 'vitest'
import { Quaternion,Vector3 } from 'three'
import { createTubeFlight } from '../rebuild/cylinderTubeFlight'
import { createTubeWindow } from '../rebuild/cylinderTubeTiles'
import { createHabitatMotion } from '../rebuild/habitatMotion'
import { advance,start } from '../rebuild/race'
import { createHabitatProfile } from '../rebuild/cylinderTubeProfile'
import { createTubeLandscape } from '../rebuild/cylinderTubeLandscape'
import { cylinderColumns,cylinderRadius,cylinderStep,wrapArc } from '../rebuild/cylinderCoordinates'
import { climateFor } from '../rebuild/habitat/zoneClimate'
import { landmarkHeight,landmarkPlan } from '../rebuild/habitat/zoneLandmarks'

it('reserves broad climate-matched features between the connectors, with quiet zones between',()=>{
  const found=new Set<string>()
  let count=0,cases=0
  for(const seed of [1,8,13,34,41,73]){
    const p=createHabitatProfile(seed)
    for(let i=-24;i<=24;i++){
      cases++
      const zone=p.byId(i),c=climateFor(seed,i,zone.tier),o=landmarkPlan(seed,zone,c)
      if(!o)continue
      count++;found.add(o.type)
      expect(o).toEqual(landmarkPlan(seed,p.byId(i),c))
      expect(o.middle-o.half).toBeGreaterThan(zone.lo+530000)
      expect(o.middle+o.half).toBeLessThan(zone.hi-530000)
      expect(o.half).toBeGreaterThan(720000)
    }
  }
  expect(found).toEqual(new Set(['fjord fork','split saddle','mesa bowl']))
  expect(count/cases).toBeGreaterThan(.50)
  expect(count/cases).toBeLessThan(.80)
})

it('gives the two passages separate foothills and a smooth period around the wall',()=>{
  const sampled=new Set<string>()
  const base=54500,radius=285000
  for(const seed of [1,8,13,34,41,73]){
    const p=createHabitatProfile(seed)
    for(let i=-10;i<=10;i++){
      const zone=p.byId(i),o=landmarkPlan(seed,zone,climateFor(seed,i,zone.tier))
      if(!o||sampled.has(o.type))continue
      sampled.add(o.type)
      // Physical heights in and adjacent to the two deliberately
      // separated passes; neither is a look-up marker or a flight assist.
      const left=landmarkHeight(o,o.middle,o.bearing+.39*o.arc,radius,base,.0)
      const right=landmarkHeight(o,o.middle,o.bearing-.32*o.arc,radius,base,.0)
      const crest=landmarkHeight(o,o.middle,o.bearing,radius,base,.0)
      expect(left).toBeLessThan(crest-8000)
      expect(right).toBeLessThan(crest-8000)
      for(const t of [-1,-.77,-.25,0,.4,.89,1])for(const a of [-.92,-.31,.1,.29,.83]){
        const z=o.middle+t*o.half,u=o.bearing+a*o.arc
        const x=landmarkHeight(o,z,u,radius,base,.11)
        expect(x).toBeCloseTo(landmarkHeight(o,z,u+2*Math.PI,radius,base,.11),7)
        if(Math.abs(t)===1)expect(x).toBe(base)
      }
    }
  }
  expect(sampled.size).toBe(3)
})

it('retains exact wrap and an open core in the combined surface sampler',()=>{
  const a=new Float32Array(3),b=new Float32Array(3)
  let checked=0
  for(const seed of [8,13,34]){
    const p=createHabitatProfile(seed),field=createTubeLandscape(seed,p)
    for(const id of [-4,1,2,5,6,12]){
      const zone=p.byId(id),o=landmarkPlan(seed,zone,climateFor(seed,id,zone.tier))
      if(!o||field.ocean(id))continue
      checked++
      for(const dz of [-.7,-.26,0,.26,.7]){
        const row=Math.round((o.middle+dz*o.half)/cylinderStep),z=row*cylinderStep
        for(let i=0;i<cylinderColumns;i+=741){
          field.renderSample(i,row,a,0);field.renderSample(i-cylinderColumns,row,b,0)
          expect(a).toEqual(b)
          expect(a[0]!).toBeLessThan(.706*p.radiusAt(z))
        }
      }
    }
  }
  expect(checked).toBeGreaterThan(5)
})

it.each([[1,2,'fjord fork'],[8,6,'split saddle'],[13,9,'mesa bowl']] as const)(
  'has two steerable lines across world %i zone %i (%s)',(seed,id,type)=>{
    const profile=createHabitatProfile(seed),zone=profile.byId(id),source=createTubeLandscape(seed,profile)
    const plan=landmarkPlan(seed,zone,climateFor(seed,id,zone.tier))!
    expect(plan.type).toBe(type)
    expect(source.ocean(id)).toBeNull()
    for(const line of [-1,1]){
      const begin=plan.middle-line*(plan.half+75000),end=plan.middle+line*(plan.half+75000)
      const {terrain,maintain}=createTubeWindow(profile,source,begin,{},3,'follow')
      const f=createTubeFlight(profile,[0,0,0]),motion=createHabitatMotion(profile,f),orientation=new Quaternion()
      const nose=new Vector3(0,0,1),point=new Vector3(),destination=new Vector3()
      const arc=(z:number)=>{
        const station=(z-plan.middle)/plan.half
        const path=line>0?.33+.15*Math.sin(station*2.15+.4):-.36+.09*Math.sin(station*2.65+.5)
        const angle=plan.bearing+plan.arc*(path+plan.sweep*Math.sin(station*2.2))-profile.twistAt(z)
        return wrapArc(angle*cylinderRadius)
      }
      const altitude=(z:number)=>{
        const radius=profile.radiusAt(z)
        const terrainAhead=Math.max(...[0,90000,180000,260000].map(look=>terrain.surface(arc(z+line*look),z+line*look)))
        // Carry height through the opening instead of plunging into a
        // dip and trying to recover on the far side at maximum speed.
        return Math.min(radius*.77,Math.max(radius*(line<0?.46:.61),terrainAhead+52000))
      }
      const target=(z:number)=>f.project({x:arc(z),y:altitude(z),z},destination)
      const jet=start(15000)
      jet.x=arc(begin);jet.y=altitude(begin);jet.z=begin
      jet.direction.copy(target(begin+line*171000).sub(f.project(jet,point))
        .applyQuaternion(f.orientation(jet,orientation).invert())).normalize()
      jet.attitude.setFromUnitVectors(nose,jet.direction);jet.hullPose.copy(jet.attitude)
      let clearance=Infinity,taps=0
      for(let i=0;i<570&&jet.state==='flying'&&line*(end-jet.z)>0;i++){
        const error=target(jet.z+line*171000).sub(f.project(jet,point))
          .applyQuaternion(f.orientation(jet,orientation).invert())
          .applyQuaternion(orientation.copy(jet.attitude).invert()).normalize()
        const keys=new Set<string>()
        const yaw=error.x-.25*jet.command.y,pitch=error.y-.25*jet.command.x
        if(yaw>.035)keys.add('KeyA')
        if(yaw<-.035)keys.add('KeyD')
        if(pitch>.035)keys.add('KeyW')
        if(pitch<-.035)keys.add('KeyS')
        if(keys.size)taps++
        const old=jet.z
        advance(jet,keys,.022,terrain,motion)
        maintain(jet.z,(jet.z-old)/.022)
        clearance=Math.min(clearance,terrain.agl(jet.x,jet.y,jet.z))
      }
      const details=JSON.stringify({type,seed,line,z:jet.z,end,clearance,taps})
      expect(jet.state,details).toBe('flying')
      expect(line*(end-jet.z),details).toBeLessThanOrEqual(0)
      expect(taps,details).toBeGreaterThan(5)
      expect(clearance,details).toBeGreaterThan(5000)
    }
  },20000)
