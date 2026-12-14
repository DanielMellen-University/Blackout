import { createArchipelago } from './archipelago'
import { fillTile, type TileJob } from './terrainTiles'

let field:ReturnType<typeof createArchipelago>|undefined
let seed:number|undefined

self.onmessage=({data}:MessageEvent<TileJob>)=>{
  const start=performance.now()
  if(!field||seed!==data.seed){
    seed=data.seed
    field=createArchipelago(seed)
  }
  const {heights,zones,water}=fillTile(field,data)
  self.postMessage({...data,heights,zones,water,ms:performance.now()-start},
    {transfer:[heights.buffer,zones.buffer,water.buffer]})
}
