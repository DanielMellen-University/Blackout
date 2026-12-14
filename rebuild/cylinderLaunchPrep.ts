import { circumference, cylinderCeiling } from './cylinderCoordinates'
import type { CylinderLaunchSite } from './cylinderLaunchPose'

const drawSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]!
export interface PreparedCylinderLaunch {
  seed:number
  site:CylinderLaunchSite
  fresh:boolean
  select:typeof import('./cylinderLaunchSites').variedCylinderLaunch
}
interface WorkerResult {seed:number,site:CylinderLaunchSite}

function workerSite(seed:number,signal?:AbortSignal){
  return new Promise<CylinderLaunchSite>((resolve,reject)=>{
    signal?.throwIfAborted()
    const worker=new Worker(new URL('./cylinderLaunchWorker.ts',import.meta.url),{type:'module'})
    let done=false
    const finish=(site?:CylinderLaunchSite)=>{
      if(done)return
      done=true
      clearTimeout(timer)
      signal?.removeEventListener('abort',abort)
      worker.onmessage=null
      worker.onerror=null
      worker.onmessageerror=null
      worker.terminate()
      if(site)resolve(site)
      else reject(Error('The launch selector could not finish in the worker'))
    }
    const abort=()=>finish()
    const timer=setTimeout(abort,1900)
    signal?.addEventListener('abort',abort,{once:true})
    worker.onmessage=({data}:MessageEvent<WorkerResult>)=>{
      const site=data?.site
      if(data?.seed!==seed||!site||!['inlet','shore','inland'].includes(site.kind)||
        ![site.arc,site.z,site.y,site.yaw].every(Number.isFinite)||
        Math.abs(site.arc)>=circumference||Math.abs(site.z)>65536||
        site.y<=0||site.y>cylinderCeiling||Math.abs(site.yaw)>2*Math.PI)finish()
      else finish(site)
    }
    worker.onerror=event=>{event.preventDefault();finish()}
    worker.onmessageerror=abort
    try{worker.postMessage(seed)}catch{finish()}
  })
}

export async function prepareCylinderLaunch(linkedSeed:number|undefined,workers=true,signal?:AbortSignal):Promise<PreparedCylinderLaunch>{
  signal?.throwIfAborted()
  const fresh=linkedSeed===undefined
  // Preserve both historical entropy draws and their collision guard,
  // but let the deck preview the actual upcoming random flight.
  const seed=linkedSeed??(()=>{
    const old=drawSeed(),next=drawSeed()
    return next===old?(next+1)>>>0:next
  })()
  const pendingSite=workers?workerSite(seed,signal).catch(()=>undefined):undefined
  const [{variedCylinderLaunch:select},workerResult]=await Promise.all([
    import('./cylinderLaunchSites'),pendingSite
  ])
  signal?.throwIfAborted()
  if(workerResult)return {seed,site:workerResult,fresh,select}
  const {createCylinderTerrain}=await import('./cylinderTerrain')
  signal?.throwIfAborted()
  return {seed,site:select(seed,createCylinderTerrain(seed)),fresh,select}
}
