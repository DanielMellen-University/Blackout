import { buildForkMesh,type ForkRepresentation } from './rewriteForkMesh'
import { regionalMesh } from './regionalMesh'
import { generateRegionalNetwork } from './regionalGeneration'
import type { RegionContract } from './regionalContract'
self.onmessage=(event:MessageEvent<ForkRepresentation | RegionContract[]>)=>{
  const {geometry,metrics,water}=Array.isArray(event.data)?regionalMesh(generateRegionalNetwork(event.data)):buildForkMesh(event.data)
  const position=geometry.attributes.position!.array,color=geometry.attributes.color!.array
  const normal=geometry.attributes.normal!.array,index=geometry.index!.array
  self.postMessage({position,color,normal,index,water,metrics},{transfer:[position.buffer,color.buffer,normal.buffer,index.buffer,water.buffer]})
}
