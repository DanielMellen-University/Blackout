import { cylinderStep } from './cylinderCoordinates'
import { createCylinderTerrain } from './cylinderTerrain'
import { buildCylinderTile, type CylinderTileJob } from './cylinderTiles'

let seed:number|undefined,field:ReturnType<typeof createCylinderTerrain>
self.onmessage=({data:job}:MessageEvent<CylinderTileJob>)=>{
  const start=performance.now()
  if(seed!==job.seed){seed=job.seed;field=createCylinderTerrain(seed)}
  const data=buildCylinderTile(field,job,cylinderStep)
  self.postMessage({...job,data,ms:performance.now()-start},{transfer:[data.buffer]})
}
