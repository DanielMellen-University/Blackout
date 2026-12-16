import { createCylinderTerrain } from './cylinderTerrain'
import { createTubeLandscape } from './cylinderTubeLandscape'
import { createHabitatProfile,createTubeProfile } from './cylinderTubeProfile'
import type { TubeSampler } from './cylinderTubeSurface'
import { buildTubeTileData } from './cylinderTubeTiles'
import { tubeTileBuffers,type TubeWorkerInput,type TubeWorkerOutput } from './cylinderTubeWorkerProtocol'

const port=self as unknown as {onmessage:(event:MessageEvent<TubeWorkerInput>)=>void;
  postMessage:(reply:TubeWorkerOutput,transfer?:Transferable[])=>void}
let profile:ReturnType<typeof createTubeProfile>|undefined,terrain:TubeSampler|undefined
port.onmessage=({data:msg})=>{
  if(msg.type==='seed'){
    profile=msg.regional?createHabitatProfile(msg.seed):createTubeProfile(msg.seed,msg.mode)
    terrain=msg.regional?createTubeLandscape(msg.seed,profile):createCylinderTerrain(msg.seed)
    return
  }
  try{
    if(!profile||!terrain)throw new Error('Worker tile seed was not initialized.')
    const {id,detailed,stitch}=msg.spec,started=performance.now()
    const data=buildTubeTileData(profile,terrain,id,detailed,stitch)
    port.postMessage({type:'tile',token:msg.token,data,buildMs:performance.now()-started},tubeTileBuffers(data))
  }catch{port.postMessage({type:'failed',token:msg.token})}
}
