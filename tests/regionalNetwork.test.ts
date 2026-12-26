import { expect, it } from 'vitest'
import { assembleRegions, boundedNetwork } from '../rebuild/regionalNetwork'
import { regionContract } from '../rebuild/regionalContract'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('joins three slabs and both end turns independently of request order', () => {
  const ordered = boundedNetwork(219)
  const shuffled = assembleRegions([1,-1,0].map(id => regionContract(219,id)))
  const signature = (world: typeof ordered) => world.passages.map(p =>
    [p.id,p.ends,p.station(.37).center.toArray()])
  expect(signature(shuffled)).toEqual(signature(ordered))
  expect(ordered.passages.length).toBe(14)
  const incidents = ordered.passages.flatMap(p => p.ends)
  for (const node of new Set(incidents))
    expect(incidents.filter(n=>n===node).length).toBe(node.startsWith('junction/') ? 4 : 2)
  expect(()=>assembleRegions([regionContract(219,0),regionContract(219,2)])).toThrow()
})
