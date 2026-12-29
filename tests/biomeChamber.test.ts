import { expect,it } from 'vitest'
import { chamberAir,chamberStation } from '../rebuild/biomeChamber'

it('keeps a continuous 24 km direct crossing inside the side basin', () => {
  for (const seed of [0,219,811]) for (const cycle of [-1,0,1]) {
    const origin=cycle*72000-6000
    const inlet=[0,6000,12000].find(offset=>Math.abs(chamberStation(seed,origin+offset).distance)<1e-6)!
    expect(inlet).toBeDefined()
    const offset=cycle*72000+inlet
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

it('grows tilted crystal piers in the alien province while preserving both flanks', () => {
  const section = chamberStation(57,-3000)
  const crystalline = { ...section, crystal: 1 }
  const sandstone = { ...section, crystal: 0 }
  for (const height of [-150,0,190]) {
    const axis = -2260+.27*height
    expect(chamberAir(crystalline,axis,height)).toBeLessThan(-75)
    expect(chamberAir(sandstone,axis,height)).toBeGreaterThan(30)
    expect(chamberAir(crystalline,axis+340,height)).toBeGreaterThan(30)
  }
})

it('opens a low sightline beneath the headland and a fast line on the east shore', () => {
  const section=chamberStation(219,8500)
  expect(chamberAir(section,-1770,175)).toBeLessThan(-35)
  expect(chamberAir(section,-1770,-75)).toBeGreaterThan(80)
  expect(chamberAir(section,-850,175)).toBeGreaterThan(100)
})

it('leaves a flyable slot between staggered stacks and a wide bypass', () => {
  const section=chamberStation(219,10580)
  expect(chamberAir(section,-1865,-75)).toBeLessThan(-60)
  expect(chamberAir(section,-1375,-75)).toBeLessThan(-60)
  expect(chamberAir(section,-1610,-75)).toBeGreaterThan(60)
  expect(chamberAir(section,-850,-75)).toBeGreaterThan(160)
})

it('varies the inlet region on later circuits while preserving the launch basin', () => {
  const seeds=[0,57,219,811]
  expect(seeds.every(seed=>chamberStation(seed,-6000).distance===0)).toBe(true)
  expect(new Set(seeds.map(seed=>chamberStation(seed,66000).distance)).size).toBeGreaterThan(1)
})
