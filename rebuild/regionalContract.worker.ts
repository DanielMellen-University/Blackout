import { regionContract } from './regionalContract'
self.onmessage=(event:MessageEvent<{seed:number,id:number}>)=>{
  self.postMessage(regionContract(event.data.seed,event.data.id))
}
