import { Quaternion, Vector3 } from 'three'
import { wrapArc } from './cylinderCoordinates'
import type { TubeProfile } from './cylinderTubeSurface'
import type { TerrainQuery } from './terrainQuery'
import type { FlightSpace } from './race'

type Departure={arc:number;yaw:number;height:number}
const standardYaw=0
const margin=3500,step=5500,samples=22
const offset=[0,-13000,13000,-28000,28000,-53000,53000,-86000,86000,-124000,124000,150000]
const headings=[standardYaw,-.19,.29,-.34,.44]

/** Choose a clear first leg across the same joined terrain the player sees. */
export function chooseTubeDeparture(profile:TubeProfile,terrain:TerrainQuery,home:number,baseArc:number,flight:FlightSpace):Departure{
  const ceiling=profile.radiusAt(home)-9500
  const point={x:0,y:0,z:0},route=new Vector3(),dir=new Vector3(),basis=new Quaternion()
  const make=(arc:number,yaw:number,extra=0):Departure=>({
    arc,yaw,height:Math.min(ceiling,Math.max(17500,terrain.surface(arc,home)+7000)+extra)
  })
  function clearance(p:Departure){
    point.x=p.arc;point.y=p.height;point.z=home
    route.set(Math.sin(p.yaw),0,Math.cos(p.yaw))
    if(flight.frameAt)route.applyQuaternion(flight.frameAt(point,basis))
    let minimum=terrain.agl(point.x,point.y,point.z)
    for(let i=0;i<samples;i++){
      dir.copy(route)
      if(flight.frameAt)dir.applyQuaternion(flight.frameAt(point,basis).invert())
      flight.move(point,dir.x*step,dir.y*step,dir.z*step)
      point.y=Math.min(point.y,profile.radiusAt(point.z)-8500)
      minimum=Math.min(minimum,terrain.agl(point.x,point.y,point.z))
      if(minimum<-800)return minimum
    }
    return minimum
  }
  const usual=make(baseArc,standardYaw)
  let best=usual,min=clearance(usual)
  if(min>=margin)return usual
  // Try another heading and another valley at the same station first.
  // Raising the start is a last resort, limited by the physical ceiling.
  for(const rise of [0,4200,8500]){
    for(const delta of offset){
      const arc=wrapArc(baseArc+delta)
      for(const yaw of headings){
        if(rise===0&&delta===0&&yaw===standardYaw)continue
        const p=make(arc,yaw,rise),value=clearance(p)
        if(value>=margin)return p
        if(value>min){best=p;min=value}
      }
    }
  }
  return best
}
