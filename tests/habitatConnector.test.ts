import { expect,it } from 'vitest'
import { Quaternion,Vector3 } from 'three'
import { habitatNitro,habitatScale } from '../rebuild/habitatDynamics'
import { advance,start } from '../rebuild/race'
import { createHabitatProfile,tubePoint } from '../rebuild/cylinderTubeProfile'
import { createHabitatMotion } from '../rebuild/habitatMotion'
import { createTubeFlight } from '../rebuild/cylinderTubeFlight'
import { createTubeLandscape } from '../rebuild/cylinderTubeLandscape'
import { createTubeWindow } from '../rebuild/cylinderTubeTiles'
import { cylinderRadius,wrapArc } from '../rebuild/cylinderCoordinates'
import { createTerrainQuery } from '../rebuild/terrainQuery'

const air={...createTerrainQuery(()=>0),clearsHull:()=>true}
const forward=new Vector3(0,0,1)

it.each<[number,number,number]>([[34,1,10000],[34,-1,15000],[616,1,15000],[616,-1,10000]])(
  'allows explicit manual corrections through the rendered connector on seed %i, direction %i, speed %i',
  (seed,dir,speed)=>{
    const profile=createHabitatProfile(seed),knot=profile.byId(1).a
    const end=knot.station+dir*(knot.half+95000),z=knot.station-dir*(knot.half+95000)
    const space=createTubeFlight(profile,[0,0,0]),flight=createHabitatMotion(profile,space)
    const field=createTubeLandscape(seed,profile),{terrain,maintain}=createTubeWindow(profile,field,z,{},2,'follow')
    const jet=start(speed),q=new Quaternion(),target=new Vector3(),origin=new Vector3()
    const radial=(station:number)=>Math.min(85000,profile.radiusAt(station)*.4)
    const aim=(station:number)=>target.fromArray(tubePoint(profile.section(station),-profile.twistAt(station),
      profile.radiusAt(station)-radial(station)))
    jet.z=z;jet.y=profile.radiusAt(z)-radial(z);jet.x=wrapArc(-profile.twistAt(z)*cylinderRadius)
    jet.direction.copy(aim(z+dir*45000).sub(space.project(jet,origin))
      .applyQuaternion(space.orientation(jet,q).invert())).add(new Vector3(.055,-.11,0)).normalize()
    jet.attitude.setFromUnitVectors(forward,jet.direction);jet.hullPose.copy(jet.attitude)
    let clearance=Infinity,inside=false,corrections=0
    for(let i=0;i<650&&jet.state==='flying'&&dir*(end-jet.z)>0;i++){
      const aimInBody=aim(jet.z+dir*42000).sub(space.project(jet,origin))
        .applyQuaternion(space.orientation(jet,q).invert()).applyQuaternion(q.copy(jet.attitude).invert()).normalize()
      // Test-only pilot. Every correction goes through the public keys in
      // advance(), using the same easing and turn limits as a player's input.
      const keys=new Set<string>()
      for(const [error,positive,negative] of [
        [aimInBody.x-.18*jet.command.y,'KeyA','KeyD'],
        [aimInBody.y-.18*jet.command.x,'KeyW','KeyS']
      ] as const){
        if(error>.028)keys.add(positive)
        else if(error<-.028)keys.add(negative)
      }
      if(i>=20&&i<39)keys.add('KeyE')
      if(keys.size>0)corrections++
      if(speed>10000)keys.add('ShiftLeft')
      const previous=jet.z
      advance(jet,keys,.02,terrain,flight)
      maintain(jet.z,(jet.z-previous)/.02)
      clearance=Math.min(clearance,terrain.agl(jet.x,jet.y,jet.z))
      if(jet.inGrid)inside=true
    }
    expect(inside).toBe(true)
    expect(corrections).toBeGreaterThan(5)
    expect(jet.state).toBe('flying')
    expect(clearance).toBeGreaterThan(8500)
    expect(dir*(end-jet.z)).toBeLessThanOrEqual(0)
    expect(jet.inGrid).toBe(false)
  })

it.each(['axis','forward','reverse'])('keeps world attitude and direction fixed through a hands-off %s pass',mode=>{
  const profile=createHabitatProfile(73)
  const curve=Array.from({length:35},(_,i)=>profile.byId(i)).flatMap(b=>b.curves).sort((a,b)=>b.heading-a.heading)[0]!
  const space=createTubeFlight(profile,[0,0,0]),flight=createHabitatMotion(profile,space)
  const jet=start(habitatNitro),dir=mode==='reverse'?-1:1
  jet.z=mode==='axis'?profile.home:curve.start+curve.length*(dir>0?.21:.71)
  jet.x=2000
  jet.y=profile.radiusAt(jet.z)-(mode==='axis'?9900:profile.radiusAt(jet.z)*.42)
  jet.direction.set(mode==='axis'?.45:.03,0,dir).normalize()
  jet.attitude.setFromUnitVectors(forward,jet.direction).multiply(new Quaternion().setFromAxisAngle(forward,.4))
  jet.hullPose.copy(jet.attitude)
  const initial=space.project(jet,new Vector3())
  const oldFrame=space.orientation(jet,new Quaternion())
  const worldAttitude=oldFrame.clone().multiply(jet.attitude)
  const worldDirection=jet.direction.clone().applyQuaternion(oldFrame)
  const beforeTangent=new Vector3(...profile.section(jet.z).tangent)
  for(let i=0;i<40;i++){
    advance(jet,new Set(['ShiftLeft']),.02,air,flight)
    const frame=space.orientation(jet,new Quaternion())
    expect(frame.clone().multiply(jet.attitude).angleTo(worldAttitude)).toBeLessThan(1e-6)
    expect(jet.direction.clone().applyQuaternion(frame).angleTo(worldDirection)).toBeLessThan(1e-6)
  }
  if(mode!=='axis')expect(beforeTangent.angleTo(new Vector3(...profile.section(jet.z).tangent))).toBeGreaterThan(.001)
  // No centripetal acceleration, so this is a world-space chord, not
  // an orbit around the axis or a heading locked to the connector.
  const end=space.project(jet,new Vector3())
  expect(end.distanceTo(initial.addScaledVector(worldDirection,habitatNitro*habitatScale*.8))).toBeLessThan(.005)
})

it('takes combined pitch, roll, yaw, boost and brake in the connector',()=>{
  const profile=createHabitatProfile(34),knot=profile.byId(1).a
  const flight=createHabitatMotion(profile,createTubeFlight(profile,[0,0,0]))
  const jet=start(10000);jet.z=knot.station-70000;jet.y=profile.radiusAt(jet.z)-46000
  const keys=new Set(['KeyA','KeyE','KeyW','ShiftLeft'])
  advance(jet,keys,.32,air,flight)
  expect(jet.speed).toBeGreaterThan(10300)
  expect(jet.command.length()).toBeGreaterThan(1)
  expect(jet.bank).not.toBe(0)
  expect(jet.steer).toBeGreaterThan(.5)
  const boosted=jet.speed
  keys.delete('ShiftLeft');keys.add('Space')
  advance(jet,keys,.36,air,flight)
  expect(jet.speed).toBeLessThan(boosted)
  expect(jet.speed).toBeGreaterThan(.8*boosted)
  expect(jet.steer).toBe(1)
})
