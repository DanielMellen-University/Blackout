import { expect,it } from 'vitest'
import { chamberAir,chamberStation } from '../rebuild/biomeChamber'

it('keeps a continuous 24 km direct crossing inside the side basin', () => {
  for (const seed of [0,219,811]) for (const offset of [-72000,0,72000]) {
    for (let z=-5900;z<=17900;z+=50) {
      const station=chamberStation(seed,z+offset)
      expect(chamberAir(station,-680,-120)).toBeGreaterThan(45)
    }
  }
})
