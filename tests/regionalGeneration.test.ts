import { expect, it } from 'vitest'
import { regionContract } from '../rebuild/regionalContract'
import { generateRegionalNetwork } from '../rebuild/regionalGeneration'
import { validateRegionalNetwork } from '../rebuild/regionalValidation'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('bounds relief repairs and rebuilds identical validated passages after eviction', () => {
  const attempts = new Set<number>()
  for (const seed of [0,1,2,19,219,31099]) {
    const build = (ids: number[]) => generateRegionalNetwork(ids.map(id=>regionContract(seed,id)))
    const one = build([-1,0,1]), two = build([1,-1,0])
    attempts.add(one.attempt)
    expect(validateRegionalNetwork(one)).toEqual([])
    expect(two.attempt).toBe(one.attempt)
    expect(two.passages.map(p=>p.station(.5))).toEqual(one.passages.map(p=>p.station(.5)))
    expect(one.attempt).toBeLessThanOrEqual(2)
  }
  expect([...attempts].some(a=>a>0)).toBe(true)
})
