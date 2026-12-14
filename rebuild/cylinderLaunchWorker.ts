import { createCylinderTerrain } from './cylinderTerrain'
import { variedCylinderLaunch } from './cylinderLaunchSites'

self.onmessage=({data:seed}:MessageEvent<number>)=>{
  self.postMessage({seed,site:variedCylinderLaunch(seed,createCylinderTerrain(seed))})
}
