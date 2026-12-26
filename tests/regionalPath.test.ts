import { expect, it } from 'vitest'
import { regionContract } from '../rebuild/regionalContract'
import { armStation } from '../rebuild/regionalPath'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('carries every curved arm smoothly between its junction and shared collar', () => {
  const contract = regionContract(219, 0)
  for (const port of contract.ports) {
    expect(armStation(contract, port, 0).center.toArray()).toEqual(contract.junction)
    const collar = armStation(contract, port, 1)
    expect(collar.center.toArray()).toEqual(port.opening.center)
    expect(collar.radius).toEqual(port.opening.radius)
    const before = collar.center.clone().sub(armStation(contract, port, .999).center).normalize()
    expect(Math.abs(before.z)).toBeGreaterThan(.999999)
    expect(armStation(contract, port, .5).center.z).toBe((contract.junction[2]+collar.center.z)/2)
  }
})
