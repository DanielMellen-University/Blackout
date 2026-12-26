import { expect, it } from 'vitest'
import { regionContract } from '../rebuild/regionalContract'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('reserves four distinct arms and matches both boundary ports on reload', () => {
  const middle = regionContract(219, 0)
  expect(new Set(middle.ports.map(port => port.passage)).size).toBe(4)
  for (const port of middle.ports) {
    const neighbor = regionContract(219, port.side === 'front' ? 1 : -1)
    const mate = neighbor.ports.find(other => other.opening.id === port.opening.id)
    expect(mate?.opening).toEqual(port.opening)
    expect(mate?.passage).not.toBe(port.passage)
  }
})
