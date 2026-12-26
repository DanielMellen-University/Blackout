import { expect, it } from 'vitest'
import { boundedNetwork } from '../rebuild/regionalNetwork'
import { arrivalGraph, arrivalKey } from '../rebuild/regionalArrivals'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('permits both forward choices and only the matched passage across each collar', () => {
  const network = boundedNetwork(219), graph = arrivalGraph(network)
  expect(graph.size).toBe(28)
  for (const passage of network.passages) for (const node of passage.ends) {
    const choices = graph.get(arrivalKey({passage:passage.id,node}))!
    expect(choices.length).toBe(node.startsWith('junction/') ? 2 : 1)
    for (const next of choices) {
      expect(next.passage).not.toBe(passage.id)
      if(node.startsWith('junction/')) expect(next.passage.split('/')[1]).not.toBe(passage.id.split('/')[1])
    }
  }
})
