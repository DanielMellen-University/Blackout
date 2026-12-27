import { regionContract, type RegionContract, type RegionSide } from './regionalContract'
import { armStation, type PathStation } from './regionalPath'
import { returnStation } from './regionalReturn'

export type Passage = {
  id: string
  ends: readonly [string, string]
  station: (t: number) => PathStation
  lane: 'upper' | 'lower' | 'middle' | 'return'
}

export function assembleRegions(contracts: readonly RegionContract[]) {
  const regions = [...contracts].sort((a,b) => a.region-b.region)
  if (!regions.length) throw new Error('Empty regional fixture')
  const passages: Passage[] = []
  for (const [i, region] of regions.entries()) {
    if (region.seed !== regions[0]!.seed || (i && region.region !== regions[i-1]!.region+1))
      throw new Error('Region contracts must form one consecutive seeded run')
    for (const port of region.ports) {
      passages.push({ id: port.passage, ends: ['junction/'+region.region, port.opening.id],
        station: t => armStation(region,port,t), lane: port.lane })
    }
  }
  function close(region: RegionContract, side: RegionSide) {
    const ports = region.ports.filter(port => port.side === side)
    passages.push({ id: 'return/'+side, ends: [ports[0]!.opening.id,ports[1]!.opening.id],
      station: t => returnStation(region,side,t), lane: 'return' })
  }
  close(regions[0]!, 'back')
  close(regions[regions.length-1]!, 'front')
  return { regions, passages }
}

export function boundedNetwork(seed: number) {
  return assembleRegions([-1,0,1].map(region => regionContract(seed,region)))
}
export type RegionalNetwork = ReturnType<typeof assembleRegions>
