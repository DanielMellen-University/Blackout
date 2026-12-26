import { describe, expect, it } from 'vitest'
import { regionLength, sharedOpening } from '../rebuild/regionalOpening'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

describe('shared regional collars', () => {
  it('reconstructs identical geometry from either neighboring region', () => {
    for (const seed of [0, 219, 1048577]) {
      for (const boundary of [-3, 0, 4]) {
        for (const lane of ['upper', 'lower'] as const) {
          const opening = sharedOpening(seed, boundary - 1, boundary, lane)
          expect(sharedOpening(seed, boundary, boundary - 1, lane)).toEqual(opening)
          expect(opening.center[2]).toBe(boundary * regionLength)
        }
      }
    }
  })

  it('separates the collars and varies their geometry with the seed', () => {
    const upper = sharedOpening(219, 0, 1, 'upper')
    const lower = sharedOpening(219, 0, 1, 'lower')
    expect(upper.center[0] - lower.center[0]).toBeGreaterThan(upper.radius + lower.radius)
    expect(upper.id).not.toBe(lower.id)
    expect(sharedOpening(220, 0, 1, 'upper').center).not.toEqual(upper.center)
  })

  it('rejects nonadjacent regions', () => {
    expect(() => sharedOpening(219, 1, 1, 'upper')).toThrow(RangeError)
    expect(() => sharedOpening(219, 0, 2, 'upper')).toThrow(RangeError)
  })
})
