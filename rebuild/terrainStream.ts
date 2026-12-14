import { createArchipelago } from './archipelago'
import { steps } from './inlet'
import { address, tileBank, tileBytes } from './terrainTiles'
import type { TileJob, TileResult } from './terrainTiles'
import type { TerrainField, TerrainSample } from './terrainField'

interface Slot {
  worker:Worker
  job?:TileJob
}
type Request=TileJob&{score:number}

function spawnWorker(){
  return new Worker(new URL('./terrainWorker.ts',import.meta.url),{type:'module'})
}
function matches(job:TileJob,tile:TileJob){
  return job.epoch===tile.epoch && job.seed===tile.seed && job.step===tile.step
    && job.x===tile.x && job.z===tile.z
}

// The cache never chooses the ground. Workers compute the same lattice
// vertices the synchronous field would have supplied on a miss.
export function createTerrainStream(spawn=spawnWorker){
  const banks=steps.map(tileBank)
  const near=banks[0]!
  const byStep=new Map(banks.map(b=>[b.step,b]))
  const pool:Slot[]=[]
  const queue:Request[]=[]
  const recent:number[]=[]
  let disabled=false,seed=0,epoch=0
  let lastX=Infinity,lastZ=Infinity,lastVX=0,lastVZ=0
  let hits=0,misses=0,finished=0

  function pause(){
    queue.length=0
    lastX=Infinity
  }
  function disable(){
    disabled=true
    pause()
    for(const {worker} of pool)worker.terminate()
    pool.length=0
  }
  function send(slot:Slot){
    if(slot.job||disabled)return
    const next=queue.pop()
    if(!next)return
    slot.job=next
    try {slot.worker.postMessage(next)} catch {disable()}
  }
  function receive(slot:Slot,tile:TileResult){
    if(!slot.job||!matches(slot.job,tile)||disabled)return
    slot.job=undefined
    if(tile.epoch===epoch){
      const bank=byStep.get(tile.step)!
      // A sharp reversal can retire a request before its reply. Don't
      // evict a closer tile sharing its slot after a big change in focus.
      if(lastX!==Infinity && Math.abs(tile.x-Math.floor(lastX/bank.span))<=2
          && Math.abs(tile.z-Math.floor(lastZ/bank.span))<=2){
        bank.install(tile)
        recent[finished++%128]=tile.ms
      }
    }
    send(slot)
  }
  function start(){
    try {
      for(let i=0;i<3;i++){
        const worker=spawn()
        const slot:Slot={worker}
        pool.push(slot)
        worker.onmessage=({data}:MessageEvent<TileResult>)=>receive(slot,data)
        worker.onerror=event=>{event.preventDefault();disable()}
        worker.onmessageerror=disable
      }
    }catch{disable()}
  }
  // Re-rank after travelling about one sixth of a fine tile, or a
  // material turn. In-flight requests finish rather than being cancelled.
  function tick(x:number,z:number,vx:number,vz:number){
    if(disabled||!epoch)return
    if((x-lastX)**2+(z-lastZ)**2<200**2 && (vx-lastVX)**2+(vz-lastVZ)**2<220**2)return
    if(!pool.length)start()
    if(disabled)return
    lastX=x; lastZ=z; lastVX=vx; lastVZ=vz
    queue.length=0
    const speed2=Math.max(1,vx*vx+vz*vz)
    for(let i=0;i<banks.length;i++){
      const {span,step,find}=banks[i]!
      const cx=Math.floor(x/span),cz=Math.floor(z/span)
      for(let j=cz-2;j<=cz+2;j++)for(let k=cx-2;k<=cx+2;k++){
        if(find(k,j))continue
        const dx=(k+.5)*span-x,dz=(j+.5)*span-z
        const t=Math.max(0,Math.min(20,(vx*dx+vz*dz)/speed2))
        const lateral=Math.max(Math.abs(dx-vx*t),Math.abs(dz-vz*t))/span
        // A tile can start feeding an advancing ring up to .77 spans
        // before we reach its centre. Preserve neighbours along its rim.
        const reach=.77*span/Math.sqrt(speed2)
        const score=Math.max(0,t-reach)+8*Math.max(0,lateral-.77)+i*.065
        const request={epoch,seed,step,x:k,z:j,score}
        if(!pool.some(slot=>slot.job&&matches(slot.job,request)))queue.push(request)
      }
    }
    queue.sort((a,b)=>b.score-a.score)
    for(const slot of pool)send(slot)
  }

  function createWorld(next:number):TerrainField{
    pause()
    const revision=++epoch
    seed=next
    for(const bank of banks)bank.clear()
    recent.length=0
    hits=misses=finished=0
    const field=createArchipelago(seed)
    function height(x:number,z:number){
      if(revision!==epoch||x%near.step!==0||z%near.step!==0)return field.height(x,z)
      const tile=near.get(x,z)
      if(tile){
        hits++
        return tile.heights[address(x,z,near.step)]!
      }
      misses++
      return field.height(x,z)
    }
    function sample(x:number,z:number,out:TerrainSample,step=near.step){
      const bank=byStep.get(step)
      if(revision===epoch&&bank&&x%step===0&&z%step===0){
        const tile=bank.get(x,z)
        if(tile){
          const i=address(x,z,step)
          out.height=tile.heights[i]!
          out.zone=tile.zones[i]!
          out.water=tile.water[i]!
          hits++
          return
        }
        misses++
      }
      out.water=0
      field.sample(x,z,out)
    }
    return {height,sample,climate:field.climate,launchY:field.launchY}
  }
  function stats(){
    const sorted=recent.slice().sort((a,b)=>a-b)
    const resident=banks.reduce((n,b)=>n+b.size,0)
    const inFlight=pool.filter(slot=>slot.job).length
    return {disabled,workers:pool.length,queued:queue.length,inFlight,resident,hits,misses,finished,
      p95:sorted[Math.ceil(sorted.length*.95)-1],bytes:(resident+inFlight)*tileBytes}
  }
  return {createWorld,tick,pause,stats}
}
