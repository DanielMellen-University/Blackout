import { expect, it } from 'vitest'
import { regionContract, regionSides } from '../rebuild/regionalContract'
import { returnStation } from '../rebuild/regionalReturn'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('closes each end outside the region with matched entry and departure tangents', () => {
  const region = regionContract(-15, -2)
  for (const side of regionSides) {
    const [a,b] = region.ports.filter(p => p.side === side)
    const first = returnStation(region,side,0), last = returnStation(region,side,1)
    expect(first.center.toArray()).toEqual(a!.opening.center)
    expect(last.center.distanceTo(first.center.clone().set(...b!.opening.center))).toBeLessThan(1e-9)
    for (const [t, endpoint] of [[.00001,first],[.99999,last]] as const) {
      const tangent = returnStation(region,side,t).center.sub(endpoint.center).normalize()
      expect(tangent.z*(side === 'front' ? 1 : -1)).toBeGreaterThan(.99999)
    }
  }
})
