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

it('forces a lateral choice around the tall ridge but keeps both flanks open', () => {
  const station=chamberStation(219,5200)
  expect(chamberAir(station,-1810,240)).toBeLessThan(0)
  expect(chamberAir(station,-2450,100)).toBeGreaterThan(80)
  expect(chamberAir(station,-820,100)).toBeGreaterThan(80)
})

it('leaves the arch bore and crown open with a solid lintel between', () => {
  const station = chamberStation(219,-500)
  expect(chamberAir(station,-1740,-160)).toBeGreaterThan(120)
  expect(chamberAir(station,-1740,130)).toBeLessThan(-30)
  expect(chamberAir(station,-1740,300)).toBeGreaterThan(60)
})

it('connects the two mouths of the mountain gallery below its solid roof', () => {
  const section=chamberStation(219,5200)
  for (let x=-2460;x<=-1030;x+=65)
    expect(chamberAir(section,x,-38-.075*(x+1810))).toBeGreaterThan(70)
  expect(chamberAir(section,-1810,210)).toBeLessThan(-40)
})
