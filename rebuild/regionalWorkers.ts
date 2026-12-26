import { regionContract, type RegionContract } from './regionalContract'

/** The worker reply includes both region and seed. A stale or mismatched
 * packet must never be part of the prelaunch geometry. */
export async function collectRegions(seed: number, order: readonly number[],
  request: (seed:number,id:number)=>Promise<RegionContract>) {
  const packets = await Promise.all(order.map(async id=>{
    const reply = await request(seed,id)
    if(reply.seed!==seed || reply.region!==id) throw new Error('Unexpected regional worker packet')
    return reply
  }))
  return packets.sort((a,b)=>a.region-b.region)
}

export async function requestRegion(seed:number,id:number) {
  const worker=new Worker(new URL('./regionalContract.worker.ts',import.meta.url),{type:'module'})
  try {
    return await new Promise<ReturnType<typeof regionContract>>((resolve,reject)=>{
      worker.onmessage=event=>resolve(event.data)
      worker.onerror=reject
      worker.postMessage({seed,id})
    })
  } finally { worker.terminate() }
}
