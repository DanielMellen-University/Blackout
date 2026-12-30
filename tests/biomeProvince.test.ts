import { expect, it } from 'vitest'
import { crystalFraction } from '../rebuild/biomeProvince'

it('holds each province for 18 km before blending continuously over 6 km', () => {
  for (const start of [-48000, 0, 48000]) {
    expect(crystalFraction(0, start)).toBe(0)
    expect(crystalFraction(0, start + 18000)).toBe(0)
    expect(crystalFraction(0, start + 21000)).toBeCloseTo(.5)
    expect(crystalFraction(0, start + 24000)).toBe(1)
    expect(crystalFraction(0, start + 42000)).toBe(1)
  }
})
