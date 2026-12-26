import { expect, it } from 'vitest'
import { Vector3 } from 'three'
import { passageHistory } from '../rebuild/regionalHistory'

it('retains overlapping passage identity using only connected gate crossings', () => {
  const center = new Vector3(), a = new Vector3(0,0,-2), b = new Vector3(0,0,2)
  const gates = ['arch','basin'].map(id=>({ id,center,radius:50,below:id+'-back',above:id+'-front' }))
  for (const id of ['arch','basin']) {
    const history = passageHistory(gates,id+'-back')
    history.move(a,b)
    expect(history.snapshot()).toEqual({ passage:id+'-front',crossed:[id] })
    history.move(b,a)
    expect(history.snapshot()).toEqual({ passage:id+'-back',crossed:[id,id] })
  }
})
