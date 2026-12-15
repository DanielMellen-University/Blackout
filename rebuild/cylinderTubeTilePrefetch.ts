import type { TubeMode } from './cylinderTubeProfile'
import type { TubeTileSpec,TubeWorkerInput,TubeWorkerOutput } from './cylinderTubeWorkerProtocol'

type Port={postMessage:(message:TubeWorkerInput)=>void;terminate:()=>void;
  onmessage:((event:MessageEvent<TubeWorkerOutput>)=>void)|null;
  onerror:((event:Event)=>void)|null;onmessageerror:((event:MessageEvent)=>void)|null}
type Work={spec:TubeTileSpec;token:number;sent:number;discarded:boolean}
type Packet=Extract<TubeWorkerOutput,{type:'tile'}>&{latencyMs:number}

/** One worker job, one latest lookahead, one completed packet. No unbounded queue. */
export function createTubeTilePrefetch(seed:number,mode:TubeMode,spawn:()=>Port=()=>
  new Worker(new URL('./cylinderTubeTileWorker.ts',import.meta.url),{type:'module'}) as Port,regional=false){
  let port:Port|null=null,active:Work|null=null,queued:TubeTileSpec|null=null,ready:Packet|null=null
  let cause:'unavailable'|'error'|'closed'|null=null,tokens=0,requests=0,received=0,adopted=0,late=0,dropped=0,peakJobs=0
  let awaited:{id:number;finish:(packet:Packet|null)=>void;timer:ReturnType<typeof setTimeout>}|null=null
  function settle(packet:Packet|null){
    const wait=awaited
    if(!wait)return
    awaited=null;clearTimeout(wait.timer);wait.finish(packet)
  }
  function disable(reason:NonNullable<typeof cause>){
    cause=reason
    port?.terminate();port=null;active=null;queued=null;ready=null
    settle(null)
  }
  function pump(){
    if(!port||active||!queued)return
    const spec=queued
    queued=null;active={spec,token:++tokens,sent:performance.now(),discarded:false};requests++
    peakJobs=Math.max(peakJobs,1)
    try{port.postMessage({type:'build',token:active.token,spec})}catch{disable('error')}
  }
  function arrive({data:msg}:MessageEvent<TubeWorkerOutput>){
    if(!active||msg.token!==active.token)return
    const work=active
    active=null
    if(msg.type==='failed'){disable('error');return}
    received++
    if(work.discarded){dropped++;pump();return}
    if(msg.data.id!==work.spec.id||msg.data.detailed!==work.spec.detailed
      ||msg.data.lattice.stitch.some((s,i)=>s!==work.spec.stitch[i])){disable('error');return}
    if(ready)dropped++
    ready={...msg,latencyMs:performance.now()-work.sent}
    if(awaited?.id===ready.data.id)settle(take(ready.data.id))
    pump()
  }
  try{
    port=spawn()
    port.onmessage=arrive
    port.onerror=event=>{event.preventDefault();disable('error')}
    port.onmessageerror=()=>disable('error')
    port.postMessage({type:'seed',seed,mode,regional})
  }catch{disable('unavailable')}
  function request(spec:TubeTileSpec){
    if(!port)return false
    if(active?.spec.id===spec.id&&!active.discarded||queued?.id===spec.id||ready?.data.id===spec.id)return true
    if(queued)dropped++
    queued=spec;peakJobs=Math.max(peakJobs,Number(!!active)+1);pump()
    return port!==null
  }
  function take(id:number){
    if(ready?.data.id!==id)return null
    const packet=ready;ready=null;adopted++
    return packet
  }
  function waitFor(spec:TubeTileSpec,limitMs:number):Promise<Packet|null>{
    if(awaited)throw new Error('Only one staged tube preparation may wait for a packet.')
    const existing=take(spec.id)
    if(existing||!port)return Promise.resolve(existing)
    return new Promise(resolve=>{
      awaited={id:spec.id,finish:resolve,timer:setTimeout(()=>disable('error'),limitMs)}
      if(!request(spec))settle(null)
    })
  }
  function neededNow(id:number){
    if(active?.spec.id===id&&!active.discarded){active.discarded=true;late++}
    if(queued?.id===id){queued=null;late++}
  }
  function retain(min:number,max:number){
    const outside=(id:number)=>id<min||id>max
    if(active&&outside(active.spec.id))active.discarded=true
    if(queued&&outside(queued.id)){queued=null;dropped++}
    if(ready&&outside(ready.data.id)){ready=null;dropped++}
  }
  const stats=()=>({enabled:port!==null,cause,inFlight:active?.spec.id??null,queued:queued?.id??null,
    ready:ready?.data.id??null,requests,received,adopted,late,dropped,peakJobs})
  return {request,take,waitFor,neededNow,retain,stats,close:()=>disable('closed')}
}
export type TubeTilePrefetch=ReturnType<typeof createTubeTilePrefetch>
