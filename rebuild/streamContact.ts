import { Vector3 } from 'three'
import { streamBlockAt } from './streamBlock'
import type { StreamSurface } from './streamSurface'

/** Each slab owns whole triangles. A sweep crossing a boundary must choose
 * the earliest contact from all touched slabs, including the initial hull. */
export function streamContact(get: (block: number) => Pick<StreamSurface, 'contacts'> | undefined) {
  function requireBlock(id: number) {
    const slab = get(id)
    if (!slab) throw new Error('Unprepared contact slab ' + id)
    return slab.contacts
  }
  function below(p: Vector3) { return requireBlock(streamBlockAt(p.z)).below(p) }
  function clear(p: Vector3, radius: number) {
    for (let id = streamBlockAt(p.z - radius); id <= streamBlockAt(p.z + radius); id++)
      if (!requireBlock(id).clear(p, radius)) return false
    return true
  }
  function sweep(from: Vector3, to: Vector3, radius: number) {
    let first = null
    for (let block = streamBlockAt(Math.min(from.z, to.z) - radius);
         block <= streamBlockAt(Math.max(from.z, to.z) + radius); block++) {
      const hit = requireBlock(block).sweep(from, to, radius)
      if (hit && (!first || hit.fraction < first.fraction)) first = { ...hit, block }
    }
    return first
  }
  return { below, clear, sweep }
}
