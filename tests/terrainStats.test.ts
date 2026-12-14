import { expect, it } from 'vitest'
import { level } from '../rebuild/inlet'
import { meshBytes } from '../rebuild/terrainStats'

it('counts interleaved mesh attributes and shared index storage once',()=>{
  const a=level(20), b=level(40)
  a.update(0,0)
  b.update(0,0)
  expect(a.geo.index).toBe(b.geo.index)
  const gridBytes=65*65*12*Float32Array.BYTES_PER_ELEMENT
  const expected=gridBytes*2+a.geo.index!.array.byteLength
  expect(meshBytes([a.geo,b.geo,a.geo])).toBe(expected)
  a.update(20,0)
  expect(a.geo.index).not.toBe(b.geo.index)
  expect(meshBytes([a.geo,b.geo])).toBe(expected+a.geo.index!.array.byteLength)
})
