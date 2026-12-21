import { habitatCruise,habitatScale } from '../rebuild/habitatDynamics'
import { expect,it } from 'vitest'
import { Quaternion,Vector3 } from 'three'
import { createHabitatProfile } from '../rebuild/cylinderTubeProfile'
import { createTubeLandscape } from '../rebuild/cylinderTubeLandscape'
import { createTubeFlight } from '../rebuild/cylinderTubeFlight'
import { createTubeWindow } from '../rebuild/cylinderTubeTiles'
import { cylinderRadius,wrapArc } from '../rebuild/cylinderCoordinates'
import { galleryPlan } from '../rebuild/habitat/transferGallery'
import { createHabitatMotion } from '../rebuild/habitatMotion'
import { advance,start } from '../rebuild/race'

it.each([[-3,'banked crescent'],[2,'ribbed viaduct'],[4,'twin bays']] as const)(
  'opens a real passage both ways through boundary %i (%s)',(id,variant)=>{
    const seed=34,profile=createHabitatProfile(seed),field=createTubeLandscape(seed,profile)
    const gate=profile.byId(id).a
    expect(galleryPlan(seed,gate).name).toBe(variant)
    for(const heading of [-1,1]){
      const z=gate.station-heading*(1.22*gate.half+120000)
      const end=gate.station+heading*(1.22*gate.half+120000)
      const q=new Quaternion(),forward=new Vector3(0,0,1)
      const f=createTubeFlight(profile,[0,0,0]),flight=createHabitatMotion(profile,f)
      const window=createTubeWindow(profile,field,z,{},2,'follow')
      const jet=start(habitatCruise)
      jet.x=wrapArc(-profile.twistAt(z)*cylinderRadius)
      jet.y=profile.radiusAt(z)*.74
      jet.z=z
      jet.direction.set(0,0,heading)
      jet.attitude.setFromUnitVectors(forward,jet.direction)
      jet.hullPose.copy(jet.attitude)
      const origin=f.project(jet,new Vector3()),body=f.orientation(jet,q).clone().multiply(jet.attitude)
      const dir=jet.direction.clone().applyQuaternion(q)
      let min=Infinity,entered=false,cleared=false
      for(let i=0;i<325&&jet.state==='flying';i++){
        const old=jet.z
        advance(jet,new Set<string>(),.028,window.terrain,flight)
        window.maintain(jet.z,(jet.z-old)/.028)
        const terrain=window.terrain,drawn=window.cast(jet.x,jet.z)
        if(!drawn)throw new Error('Gallery pass left its active contact mesh')
        const agl=terrain.agl(jet.x,jet.y,jet.z)
        expect(agl+drawn.height).toBeCloseTo(jet.y,5)
        min=Math.min(min,agl)
        if(jet.inGrid)entered=true
        if(heading*(jet.z-end)>=0){cleared=true;break}
      }
      expect(entered).toBe(true)
      expect(cleared).toBe(true)
      expect(jet.state).toBe('flying')
      expect(jet.speed).toBe(habitatCruise)
      expect(min).toBeGreaterThan(22_000)
      expect(f.orientation(jet,q).multiply(jet.attitude).angleTo(body)).toBeLessThan(.000001)
      const expected=origin.addScaledVector(dir,jet.time*habitatCruise*habitatScale)
      expect(f.project(jet,new Vector3()).distanceTo(expected)).toBeLessThan(.0005)
    }
  },16000)
