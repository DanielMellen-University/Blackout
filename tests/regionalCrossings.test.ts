import { expect, it } from 'vitest'
import { Vector3 } from 'three'
import { boundedNetwork } from '../rebuild/regionalNetwork'
import { regionalGates, traceCrossings } from '../rebuild/regionalCrossings'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('crosses only finite apertures and reports the opposite transition on return', () => {
  const gates = regionalGates(boundedNetwork(219))
  expect(new Set(gates.map(g=>g.id)).size).toBe(gates.length)
  for (const gate of gates) {
    const delta = new Vector3(0,0,4)
    const a = gate.center.clone().sub(delta), b = gate.center.clone().add(delta)
    expect(traceCrossings(gates,a,b)).toEqual([{id:gate.id,t:.5,from:gate.below,to:gate.above}])
    expect(traceCrossings(gates,b,a)[0]?.to).toBe(gate.below)
    a.x+=gate.radius+1
    b.x+=gate.radius+1
    expect(traceCrossings([gate],a,b)).toEqual([])
  }
})
