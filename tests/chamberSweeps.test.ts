import {expect,it} from 'vitest'
import {Quaternion,Vector3} from 'three'
import {createHabitatProfile,tubePoint} from '../rebuild/cylinderTubeProfile'
import {createTubeFlight} from '../rebuild/cylinderTubeFlight'
import {createHabitatMotion} from '../rebuild/habitatMotion'
import {cylinderRadius,deltaArc,wrapArc} from '../rebuild/cylinderCoordinates'
import {maximumCurvatureRadius,maximumHeading} from '../rebuild/habitat/zoneLayout'

it('plans rare sharp headings, long quiet stretches and curvature-safe shell segments',()=>{
  const kinds=new Set<number>(),sectors=new Set<number>()
  let sharp=0,cases=0,largest=0
  for(let seed=1;seed<=35;seed++){
    const profile=createHabitatProfile(seed)
    for(let i=-45;i<=45;i++){
      const bay=profile.byId(i);kinds.add(bay.curves.length)
      for(const curve of bay.curves){
        const {start,length,ex,ey,heading}=curve
        expect(start).toBeGreaterThanOrEqual(bay.lo+1300000)
        expect(start+length).toBeLessThanOrEqual(bay.hi-1300000+.001)
        expect(heading).toBeLessThanOrEqual(maximumHeading)
        largest=Math.max(largest,heading);cases++
        if(heading>Math.PI/3)sharp++
        sectors.add((ex>0?1:0)+(ey>0?2:0))
        for(let n=0;n<=16;n++){
          const z=start+length*n/16,s=profile.section(z)
          const f=s.stationScale!,slope=s.tangentSlope!
          const tangent=new Vector3(...s.tangent)
          expect(tangent.length()).toBeCloseTo(1,10)
          expect(tangent.dot(new Vector3(...s.right))).toBeCloseTo(0,10)
          const centred=new Vector3(...profile.section(z+1).center).sub(new Vector3(...profile.section(z-1).center)).multiplyScalar(.5)
          expect(centred.distanceTo(tangent.multiplyScalar(f))).toBeLessThan(.00001)
          expect(Math.hypot(...slope)*(s.radius+30000)/f).toBeLessThanOrEqual(maximumCurvatureRadius+.00001)
        }
      }
    }
  }
  expect(kinds).toEqual(new Set([0,1,2]))
  expect(sectors.size).toBe(4)
  expect(largest).toBeGreaterThan(Math.PI*65/180)
  expect(sharp/cases).toBeLessThan(.11)
},20000)

it('conserves true metres and locates the same shell through steep bends in either direction',()=>{
  const p=createHabitatProfile(34),local=createTubeFlight(p,[0,0,0]),motion=createHabitatMotion(p,local)
  const position=(q:{x:number;y:number;z:number})=>new Vector3(...tubePoint(p.section(q.z),q.x/cylinderRadius,q.y))
  const zones=Array.from({length:70},(_,i)=>p.byId(i-35))
  let checked=0
  for(const bay of zones)for(const {start,length,ex,ey} of bay.curves){
    checked++
    for(const t of [0,.19,.5,.81,1])for(const side of [-1,1])for(const dir of [1,-1]){
      const z=start+t*length-100,x=wrapArc(cylinderRadius*(Math.atan2(ex*side,-ey*side)-p.twistAt(z)))
      const q={x,y:4000,z},point=position(q)
      motion.move(q,0,0,dir*750)
      expect(position(q).distanceTo(point)).toBeCloseTo(750,3)
      const back=point.clone().sub(position(q)).applyQuaternion(local.orientation(q,new Quaternion()).invert())
      motion.move(q,back.x,back.y,back.z)
      expect(q.z).toBeCloseTo(z,4)
      expect(deltaArc(q.x,x)).toBeCloseTo(0,4)
    }
  }
  expect(checked).toBeGreaterThan(30)
})

it.each([-1,1])('allows a near-70° open-air turn with keyboard input in direction %i',async dir=>{
  const {advance,start}=await import('../rebuild/race')
  const {createTubeLandscape}=await import('../rebuild/cylinderTubeLandscape')
  const {createTubeWindow}=await import('../rebuild/cylinderTubeTiles')
  let picked: {seed:number;profile:ReturnType<typeof createHabitatProfile>;
    curve:ReturnType<ReturnType<typeof createHabitatProfile>['byId']>['curves'][number]}|null=null
  for(let seed=1;seed<60&&!picked;seed++){
    const profile=createHabitatProfile(seed)
    const curve=Array.from({length:48},(_,i)=>profile.byId(i)).flatMap(b=>b.curves).find(c=>c.heading>=Math.PI*69/180)
    if(curve)picked={seed,profile,curve}
  }
  if(!picked)throw new Error('No 69° fixture.')
  const {seed,profile,curve}=picked
  const extra=380000,begin=dir>0?curve.start-extra:curve.start+curve.length+extra
  const end=dir>0?curve.start+curve.length+extra:curve.start-extra
  const f=createTubeFlight(profile,[0,0,0]),motion=createHabitatMotion(profile,f),q=new Quaternion()
  const world=createTubeWindow(profile,createTubeLandscape(seed,profile),begin,{},3,'follow')
  const position=new Vector3(),goal=new Vector3(),nose=new Vector3(0,0,1)
  const targetDepth=(station:number)=>profile.radiusAt(station)*.74
  const target=(station:number)=>goal.fromArray(tubePoint(profile.section(station),-profile.twistAt(station),targetDepth(station)))
  const jet=start(15000)
  jet.z=begin;jet.x=wrapArc(-profile.twistAt(begin)*cylinderRadius);jet.y=targetDepth(begin)
  jet.direction.copy(target(begin+dir*120000).sub(f.project(jet,position))
    .applyQuaternion(f.orientation(jet,q).invert())).normalize()
  jet.attitude.setFromUnitVectors(nose,jet.direction);jet.hullPose.copy(jet.attitude)
  let minimum=Infinity,activeInputs=0
  // Keep the speed at the cap for the entire synthetic stress replay.
  // Actual nitro duration is tested independently via the public Launch.
  for(let i=0;i<7000&&dir*(end-jet.z)>0&&jet.state==='flying';i++){
    const error=target(jet.z+dir*170000).sub(f.project(jet,position))
      .applyQuaternion(f.orientation(jet,q).invert()).applyQuaternion(q.copy(jet.attitude).invert()).normalize()
    const keys=new Set(['ShiftLeft'])
    const yaw=error.x-.25*jet.command.y,pitch=error.y-.25*jet.command.x
    if(yaw>.026)keys.add('KeyA')
    if(yaw<-.026)keys.add('KeyD')
    if(pitch>.026)keys.add('KeyW')
    if(pitch<-.026)keys.add('KeyS')
    if(keys.size>1)activeInputs++
    const before=jet.z
    jet.reserve=5
    advance(jet,keys,.024,world.terrain,motion)
    world.maintain(jet.z,(jet.z-before)/.024)
    minimum=Math.min(minimum,world.terrain.agl(jet.x,jet.y,jet.z))
  }
  if(jet.state!=='flying'||dir*(end-jet.z)>0)
    throw new Error('Turn clearance '+JSON.stringify({seed,heading:curve.heading,dir,jet:jet.z,end,minimum}))
  expect(activeInputs).toBeGreaterThan(20)
  expect(minimum).toBeGreaterThan(8500)
},30000)
