import { expect,it } from 'vitest'
import { Quaternion,Vector3 } from 'three'
import { createHabitatMotion } from '../rebuild/habitatMotion'
import { createTubeFlight } from '../rebuild/cylinderTubeFlight'
import { chooseTubeDeparture } from '../rebuild/cylinderTubeLaunch'
import { createTubeWindow } from '../rebuild/cylinderTubeTiles'
import { advance,start } from '../rebuild/race'
import { createHabitatProfile } from '../rebuild/cylinderTubeProfile'
import { createTubeLandscape } from '../rebuild/cylinderTubeLandscape'
import { cylinderRadius,cylinderStep,deltaArc,wrapArc } from '../rebuild/cylinderCoordinates'
import { climateFor } from '../rebuild/habitat/zoneClimate'
import { departureChoices,departureLandform,departureRoute,routeRow } from '../rebuild/habitat/departureRoutes'

it('sets up climate-specific route choices well before the first steep turn',()=>{
  const styles=new Set<string>()
  for(let seed=1;seed<=60;seed++){
    const p=createHabitatProfile(seed),zone=p.byId(0)
    const plan=departureRoute(seed,climateFor(seed,0,zone.tier).family,zone.peak)
    styles.add(plan.label)
    expect(routeRow(plan,121000)).toBeNull() // established departure survey
    expect(routeRow(plan,1900000)).toBeNull()
    expect(plan.forkAt).toBeGreaterThan(plan.reveal+178000)
    expect(plan.forkAt).toBeLessThan(670000)
    const relief=routeRow(plan,plan.forkAt+180000)!
    const left=departureLandform(relief,plan.side*relief.lane,18200,0,0,0)
    const right=departureLandform(relief,0,18200,0,0,0)
    const shoulder=departureLandform(relief,plan.side*relief.lane*.58,18200,0,0,0)
    expect(relief.lane).toBeGreaterThan(79000)
    expect(shoulder).toBeGreaterThan(Math.max(left,right)+11000)
    expect(right).toBeLessThan(12000)
  }
  expect(styles).toEqual(new Set(departureChoices))
})

it('gives the actual shared terrain two low lines and a visible relief break in all six widths',()=>{
  const a=new Float32Array(3),b=new Float32Array(3),c=new Float32Array(3)
  for(const seed of [13,1,4,2,6,8]){
    const p=createHabitatProfile(seed),field=createTubeLandscape(seed,p)
    const zone=p.byId(0),plan=departureRoute(seed,climateFor(seed,0,zone.tier).family,zone.peak)
    const z=field.home+plan.forkAt+180000,row=routeRow(plan,z-field.home)!
    const at=Math.round(z/cylinderStep),radius=p.radiusAt(z)
    const bearing=field.launchArc/cylinderRadius+p.twistAt(field.home)-p.twistAt(z)
    const surface=(x:number,out:Float32Array)=>field.renderSample(
      Math.round(wrapArc(bearing*cylinderRadius+x*plan.side*cylinderRadius/radius)/cylinderStep),at,out,0)
    surface(0,a);surface(row.lane,b);surface(row.lane*.58,c)
    const sample=JSON.stringify({seed,height:[a[0],b[0],c[0]],separation:row.lane})
    expect(c[0],sample).toBeGreaterThan(Math.max(a[0]!,b[0]!)+6500)
    expect(a[0],sample).toBeLessThan(14000)
    expect(b[0],sample).toBeLessThan(20000)
  }
})

it.each([13,8,73])('admits a low fork and a high scout line from the real start on seed %i',seed=>{
  const p=createHabitatProfile(seed),field=createTubeLandscape(seed,p),zone=p.byId(0)
  const home=field.home,bearing=field.launchArc/cylinderRadius+p.twistAt(home)
  const route=departureRoute(seed,climateFor(seed,0,zone.tier).family,zone.peak)
  for(const boosted of [false,true])for(const path of ['low','high']){
    const {terrain,maintain}=createTubeWindow(p,field,home,{},3,'follow')
    const f=createTubeFlight(p,p.section(home).center),motion=createHabitatMotion(p,f)
    const startHere=chooseTubeDeparture(p,terrain,home,field.launchArc,motion)
    const q=new Quaternion(),position=new Vector3(),destination=new Vector3(),axis=new Vector3(0,1,0)
    const jet=start(10000)
    jet.x=startHere.arc;jet.y=startHere.height;jet.z=home
    jet.attitude.setFromAxisAngle(axis,startHere.yaw)
    jet.hullPose.copy(jet.attitude);jet.direction.set(0,0,1).applyQuaternion(jet.attitude)
    const base=(z:number)=>wrapArc(cylinderRadius*(bearing-p.twistAt(z)))
    const initialOffset=deltaArc(startHere.arc,base(home))
    function routeArc(z:number){
      const d=z-home,shape=routeRow(route,d)
      const physical=path==='low'?route.side*(shape?.lane??0):0
      return wrapArc(base(z)+physical*cylinderRadius/p.radiusAt(z)+initialOffset*Math.max(0,1-d/340000))
    }
    function target(z:number){
      const d=z-home,x=routeArc(z)
      const visibleGround=Math.max(...[0,72000,145000].map(t=>terrain.surface(routeArc(z+t),z+t)))
      const startMix=Math.min(1,d/275000)
      const preferred=path==='high'?startHere.height+(31000+.41*route.summit)*startMix:Math.max(startHere.height,visibleGround+21000*startMix)
      const y=Math.min(p.radiusAt(z)*.74,Math.max(preferred,visibleGround+5600))
      return f.project({x,y,z},destination)
    }
    let minimum=Infinity,sideAtExit=NaN,highest=jet.y,firstChoice=NaN
    for(let i=0;i<360&&jet.state==='flying'&&jet.z-home<1340000;i++){
      const error=target(jet.z+Math.max(146000,jet.speed*24*.38)).sub(f.project(jet,position))
        .applyQuaternion(f.orientation(jet,q).invert()).applyQuaternion(q.copy(jet.attitude).invert()).normalize()
      const yaw=error.x-.25*jet.command.y,pitch=error.y-.25*jet.command.x
      const keys=new Set<string>()
      if(yaw>.033)keys.add('KeyA')
      if(yaw<-.033)keys.add('KeyD')
      if(pitch>.033)keys.add('KeyW')
      if(pitch<-.033)keys.add('KeyS')
      // Accelerate out of the low fork after committing to its lane.
      if(boosted&&(path==='high'||jet.z-home>route.reveal))keys.add('ShiftLeft')
      const old=jet.z
      advance(jet,keys,.022,terrain,motion)
      maintain(jet.z,(jet.z-old)/.022)
      minimum=Math.min(minimum,terrain.agl(jet.x,jet.y,jet.z))
      highest=Math.max(highest,jet.y)
      if(jet.z-home>=route.reveal&&!Number.isFinite(firstChoice))firstChoice=jet.time
      if(jet.z-home>=route.forkAt+180000&&!Number.isFinite(sideAtExit))
        sideAtExit=deltaArc(jet.x,base(jet.z))*p.radiusAt(jet.z)/cylinderRadius*route.side
    }
    const d=JSON.stringify({seed,boosted,path,clearance:minimum,sideAtExit,highest,firstChoice,reached:jet.z-home})
    expect(jet.state,d).toBe('flying')
    expect(jet.z-home,d).toBeGreaterThanOrEqual(1340000)
    expect(minimum,d).toBeGreaterThan(4300)
    expect(firstChoice,d).toBeLessThan(1.85)
    if(path==='low')expect(sideAtExit,d).toBeGreaterThan(route.spread*.62)
    else expect(highest-startHere.height,d).toBeGreaterThan(28500)
  }
},22000)
