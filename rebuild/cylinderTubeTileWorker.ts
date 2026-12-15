import { createCylinderTerrain } from './cylinderTerrain'
import { createTubeProfile } from './cylinderTubeProfile'
import { buildTubeTileData } from './cylinderTubeTiles'
import { tubeTileBuffers,type TubeWorkerInput,type TubeWorkerOutput } from './cylinderTubeWorkerProtocol'

const port=self as unknown as {onmessage:(event:MessageEvent<TubeWorkerInput>)=>void;
  postMessage:(reply:TubeWorkerOutput,transfer?:Transferable[])=>void}
let profile:ReturnType<typeof createTubeProfile>|undefined,terrain:ReturnType<typeof createCylinderTerrain>|undefined
port.onmessage=({data:msg})=>{
  if(msg.type==='seed'){
    profile=createTubeProfile(msg.seed,msg.mode);terrain=createCylinderTerrain(msg.seed);return
  }
  try{
    if(!profile||!terrain)throw new Error('Worker tile seed was not initialized.')
    const {id,detailed,stitch}=msg.spec,started=performance.now()
    const data=buildTubeTileData(profile,terrain,id,detailed,stitch)
    port.postMessage({type:'tile',token:msg.token,data,buildMs:performance.now()-started},tubeTileBuffers(data))
  }catch{port.postMessage({type:'failed',token:msg.token})}
}
