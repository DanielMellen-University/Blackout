import { buildForkMesh,type ForkRepresentation } from './rewriteForkMesh'
self.onmessage=(event:MessageEvent<ForkRepresentation>)=>{
  const {geometry,metrics,water}=buildForkMesh(event.data)
  const position=geometry.attributes.position!.array,color=geometry.attributes.color!.array
  const normal=geometry.attributes.normal!.array,index=geometry.index!.array
  self.postMessage({position,color,normal,index,water,metrics},{transfer:[position.buffer,color.buffer,normal.buffer,index.buffer,water.buffer]})
}
