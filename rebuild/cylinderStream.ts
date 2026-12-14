import { cylinderStep, deltaArc } from './cylinderCoordinates'
import {
  cylinderTileBytes, cylinderTileSide, cylinderTileStrides, wrapTileX
} from './cylinderTiles'
import type { CylinderTile, CylinderTileJob } from './cylinderTiles'

const {floor,max,min}=Math
const residentPerStride=24
const maxQueue=40
type Request=CylinderTileJob&{cost:number}
interface WorkerSlot { worker:Worker; job?:CylinderTileJob }
const slotKey=(x:number,z:number)=>x+'/'+z
const startWorker=()=>new Worker(new URL('./cylinderWorker.ts',import.meta.url),{type:'module'})
function same(a:CylinderTileJob,b:CylinderTileJob){
  return a.epoch===b.epoch&&a.seed===b.seed&&a.stride===b.stride&&a.x===b.x&&a.z===b.z
}

/** Optional prediction for the nearest visual grids, never for collision. */
export function createCylinderStream(spawn=startWorker){
  const banks=new Map(cylinderTileStrides.map(n=>[n as number,new Map<string,CylinderTile>()]))
  const slots:WorkerSlot[]=[],queue:Request[]=[]
  let seed=0,epoch=0,fx=Infinity,fz=Infinity,dx=0,dz=0,disabled=false
  let hits=0,misses=0,finished=0,lastSample=0
  let lastStride=0,lastX=Infinity,lastZ=Infinity,lastTile:CylinderTile|undefined
  function invalidateLookup(){
    lastStride=0
    lastTile=undefined
  }
  function pause(){queue.length=0;fx=Infinity}
  function disable(){
    pause()
    disabled=true
    for(const {worker} of slots)worker.terminate()
    slots.length=0
  }
  function send(slot:WorkerSlot){
    if(slot.job||disabled)return
    const job=queue.pop()
    if(!job)return
    slot.job=job
    try{slot.worker.postMessage(job)}catch{disable()}
  }
  function receive(slot:WorkerSlot,tile:CylinderTile){
    if(!slot.job||!same(slot.job,tile)||disabled)return
    slot.job=undefined
    if(tile.epoch===epoch){
      const bank=banks.get(tile.stride)!
      const key=slotKey(tile.x,tile.z)
      if(bank.size>=residentPerStride&&!bank.has(key))bank.delete(bank.keys().next().value!)
      bank.set(key,tile)
      invalidateLookup()
      finished++
      lastSample=tile.ms
    }
    send(slot)
  }
  function begin(){
    try{
      for(let i=0;i<2;i++){
        const worker=spawn(),slot={worker}
        slots.push(slot)
        worker.onmessage=({data}:MessageEvent<CylinderTile>)=>receive(slot,data)
        worker.onerror=event=>{event.preventDefault();disable()}
        worker.onmessageerror=disable
      }
    }catch{disable()}
  }
  function restart(next:number){
    seed=next
    epoch++
    pause()
    invalidateLookup()
    hits=misses=finished=lastSample=0
    for(const bank of banks.values())bank.clear()
  }
  function tick(x:number,z:number,vx:number,vz:number){
    if(disabled||!epoch)return
    if(fx!==Infinity&&deltaArc(x,fx)**2+(z-fz)**2<79**2&&(vx-dx)**2+(vz-dz)**2<180**2)return
    if(!slots.length)begin()
    if(disabled)return
    fx=x;fz=z;dx=vx;dz=vz
    queue.length=0
    const speed2=max(1,vx*vx+vz*vz),speed=Math.sqrt(speed2)
    for(const [stride,bank] of banks){
      const span=stride*cylinderStep*cylinderTileSide
      // Look ahead using flight velocity in chart metres. Keep the
      // current apron resident and let a coarse tile lead at boost.
      const cx=floor(x/span),cz=floor(z/span)
      const forward=min(.9,1.65*span/speed)
      const px=floor((x+vx*forward)/span),pz=floor((z+vz*forward)/span)
      for(let j=min(cz,pz)-1;j<=max(cz,pz)+1;j++)for(let i=min(cx,px)-1;i<=max(cx,px)+1;i++){
        const u=wrapTileX(i,stride)
        if(bank.has(slotKey(u,j)))continue
        const a=(i+.5)*span-x,b=(j+.5)*span-z
        const t=max(0,min(2,(a*vx+b*vz)/speed2))
        const lateral=Math.hypot(a-vx*t,b-vz*t)/span
        const cost=max(0,t-.72*span/speed)+.38*max(0,lateral-.7)+.041*Math.log2(stride)
        const job={seed,epoch,stride,x:u,z:j,cost}
        if(!slots.some(s=>s.job&&same(s.job,job)))queue.push(job)
      }
    }
    queue.sort((a,b)=>b.cost-a.cost)
    if(queue.length>maxQueue)queue.splice(0,queue.length-maxQueue)
    for(const slot of slots)send(slot)
  }
  function sample(u:number,z:number,stride:number,out:Float32Array,index:number){
    const bank=banks.get(stride)
    if(!bank)return false
    if(!bank.size){misses++;return false}
    const dim=stride*cylinderTileSide
    const ux=floor(u/dim),wz=floor(z/dim),x=wrapTileX(ux,stride)
    if(stride!==lastStride||x!==lastX||wz!==lastZ){
      lastTile=bank.get(slotKey(x,wz))
      lastStride=stride;lastX=x;lastZ=wz
    }
    if(!lastTile){misses++;return false}
    const p=3*(((z-wz*dim)/stride)*cylinderTileSide+(u-ux*dim)/stride)
    out[index]=lastTile.data[p]!
    out[index+1]=lastTile.data[p+1]!
    out[index+2]=lastTile.data[p+2]!
    hits++
    return true
  }
  function stats(){
    const resident=[...banks.values()].reduce((n,b)=>n+b.size,0)
    return {hits,misses,finished,resident,lastSample,disabled,queued:queue.length,
      jobs:slots.filter(s=>s.job).length,workers:slots.length,bytes:resident*cylinderTileBytes}
  }
  function dispose(){disable();for(const bank of banks.values())bank.clear();invalidateLookup()}
  return {restart,tick,pause,sample,stats,dispose}
}

export type CylinderStream=ReturnType<typeof createCylinderStream>
