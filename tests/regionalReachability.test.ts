import { expect, it } from 'vitest'
import { arrivalGraph, arrivalKey } from '../rebuild/regionalArrivals'
import { boundedNetwork } from '../rebuild/regionalNetwork'
import { trappedArrivals } from '../rebuild/regionalReachability'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('requires an escape from a cycle, including its approach states', () => {
  const [a,b,c,exit] = ['a','b','c','exit'].map(passage=>({passage,node:'node'}))
  const graph = new Map([[arrivalKey(a!),[b!]],[arrivalKey(b!),[c!]],[arrivalKey(c!),[a!,exit!]],[arrivalKey(exit!),[a!]]])
  const exits = new Set([arrivalKey(exit!)])
  expect(trappedArrivals(graph,exits)).toEqual([])
  graph.set(arrivalKey(c!),[a!])
  expect(trappedArrivals(graph,exits)).toEqual([a,b,c].map(s=>arrivalKey(s!)).sort())
})

it('reaches both distant returning loops from every real arrival', () => {
  const network = boundedNetwork(219), graph = arrivalGraph(network)
  for (const side of ['front','back']) {
    const turn = network.passages.find(p=>p.id==='return/'+side)!
    const exits = new Set(turn.ends.map(node=>arrivalKey({passage:turn.id,node})))
    expect(trappedArrivals(graph,exits)).toEqual([])
  }
})
