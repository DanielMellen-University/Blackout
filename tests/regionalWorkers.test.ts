import { expect, it } from 'vitest'
import { regionContract, type RegionContract } from '../rebuild/regionalContract'
import { collectRegions } from '../rebuild/regionalWorkers'
import { generateRegionalNetwork } from '../rebuild/regionalGeneration'
import { arrivalGraph } from '../rebuild/regionalArrivals'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('rebuilds identical arrivals and surfaces after shuffled requests and worker completions', async () => {
  async function reload(order:number[],completion:number[]) {
    const replies=new Map<number,(value:RegionContract)=>void>()
    const pending=collectRegions(219,order,(_seed,id)=>new Promise(resolve=>replies.set(id,resolve)))
    for(const id of completion) replies.get(id)!(structuredClone(regionContract(219,id)))
    return generateRegionalNetwork(await pending)
  }
  const first=await reload([-1,0,1],[0,1,-1]), next=await reload([1,-1,0],[-1,1,0])
  expect(next.regions).toEqual(first.regions)
  expect([...arrivalGraph(next)].reverse()).toEqual([...arrivalGraph(first)].reverse())
  expect(next.passages.map(p=>p.station(.643))).toEqual(first.passages.map(p=>p.station(.643)))
  await expect(collectRegions(219,[0],async()=>regionContract(220,0))).rejects.toThrow()
})
