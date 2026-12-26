import { expect, it } from 'vitest'
import { Vector3 } from 'three'
import { passageHistory } from '../rebuild/regionalHistory'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('retains overlapping passage identity using only connected gate crossings', () => {
  const center = new Vector3(), a = new Vector3(0,0,-2), b = new Vector3(0,0,2)
  const gates = ['arch','basin'].map(id=>({ id,center,radius:50,below:id+'-back',above:id+'-front' }))
  for (const id of ['arch','basin']) {
    const history = passageHistory(gates,id+'-back')
    history.move(a,b)
    expect(history.snapshot()).toEqual({ passage:id+'-front',crossed:[id] })
    history.move(b,a)
    expect(history.snapshot()).toEqual({ passage:id+'-back',crossed:[id,id] })
  }
})

it('recovers the same selected arm for every through maneuver after arrivals are permuted', async () => {
  const { regionContract } = await import('../rebuild/regionalContract')
  const { generateRegionalNetwork } = await import('../rebuild/regionalGeneration')
  const { regionalGates } = await import('../rebuild/regionalCrossings')
  function visit(regionOrder:number[], reverseVisits:boolean) {
    const network = generateRegionalNetwork(regionOrder.map(id=>regionContract(219,id)))
    const gates = regionalGates(network)
    const records: [string,string[]][] = []
    for (const region of network.regions) {
      const ports = reverseVisits ? [...region.ports].reverse() : region.ports
      for (const first of ports) for (const second of ports) {
        if (first.side===second.side) continue
        const inbound = network.passages.find(p=>p.id===first.passage)!
        const outbound = network.passages.find(p=>p.id===second.passage)!
        const history = passageHistory(gates,inbound.id)
        let before = inbound.station(.9).center
        for(let i=1;i<=30;i++){
          const after = i<=15 ? inbound.station(.9*(1-i/15)).center : outbound.station(.9*(i-15)/15).center
          history.move(before,after)
          before=after
        }
        const record=history.snapshot()
        expect(record.passage).toBe(outbound.id)
        expect(record.crossed).toEqual([inbound.id+'/mouth',outbound.id+'/mouth'])
        records.push([inbound.id+' to '+outbound.id,record.crossed])
      }
    }
    return records.sort(([a],[b])=>a.localeCompare(b))
  }
  const first = visit([-1,0,1],false)
  expect(first).toHaveLength(24)
  expect(visit([1,-1,0],true)).toEqual(first)
})
