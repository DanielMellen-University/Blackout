import type { Vector3 } from 'three'
import { traceCrossings, type Crossing } from './regionalCrossings'

export function passageHistory(gates: readonly Crossing[] | ((from: Vector3, to: Vector3) => readonly Crossing[]), start: string) {
  let passage = start
  const recent: string[] = []
  return {
    move(from: Vector3, to: Vector3) {
      for (const event of traceCrossings(typeof gates === 'function' ? gates(from, to) : gates,from,to)) {
        if (event.from !== passage) continue
        passage = event.to
        recent.push(event.id)
        if (recent.length>16) recent.shift()
      }
    },
    snapshot: () => ({ passage, crossed: [...recent] })
  }
}
