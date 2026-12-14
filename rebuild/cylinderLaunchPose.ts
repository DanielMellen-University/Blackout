import { Vector3 } from 'three'
import { cylinderLaunchYaw } from './cylinderCoordinates'
import type { CylinderTerrain } from './cylinderTerrain'
import { start } from './race'

export type LaunchKind='inlet'|'shore'|'inland'
export interface CylinderLaunchSite {kind:LaunchKind,arc:number,z:number,y:number,yaw:number}
const up=new Vector3(0,1,0)

export function inletLaunch(field:CylinderTerrain):CylinderLaunchSite{
  return {kind:'inlet',arc:field.launchArc,z:0,y:field.launchY,yaw:cylinderLaunchYaw}
}

export function cylinderPilot(field:CylinderTerrain,site?:CylinderLaunchSite){
  const p=start()
  p.x=site?.arc??field.launchArc;p.y=site?.y??field.launchY;p.z=site?.z??0
  p.yaw=site?.yaw??cylinderLaunchYaw
  p.attitude.setFromAxisAngle(up,p.yaw)
  p.hullPose.copy(p.attitude)
  p.direction.set(0,0,1).applyQuaternion(p.attitude)
  return p
}
