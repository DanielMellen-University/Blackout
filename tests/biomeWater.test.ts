import { Vector3 } from 'three'
import { expect, it } from 'vitest'
import { indexForkSurface } from '../rebuild/rewriteContact'
import { streamMesh } from '../rebuild/streamMesh'

it('flies beneath the arch lintel and distinguishes rock from the water below it', () => {
  const mesh = streamMesh(219,-1,false,true)
  try {
    const contact = indexForkSurface(mesh.geometry,mesh.water)
    const eye = new Vector3(-1740,-130,-480)
    const water = contact.below(eye)
    expect(water?.water).toBe(true)
    expect(water?.gap).toBeCloseTo(210,0)
    expect(contact.clear(eye,16)).toBe(true)
    const lintel = contact.sweep(eye,new Vector3(-1740,190,-480),8)
    expect(lintel?.water).toBe(false)
    expect(lintel?.point.y).toBeGreaterThan(0)
    expect(lintel?.point.y).toBeLessThan(150)
  } finally {
    mesh.geometry.dispose()
  }
})
