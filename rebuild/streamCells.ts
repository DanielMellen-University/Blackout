/** Immutable sparse cell index. The resident storage uses three typed arrays
 * so the contact broad phase can be charged exactly to a terrain slab. */
export function packStreamCells(cells: ReadonlyMap<number, readonly number[]>) {
  const keys = Float64Array.from(cells.keys()).sort()
  const offsets = new Uint32Array(keys.length + 1)
  for (let i = 0; i < keys.length; i++) offsets[i + 1] = offsets[i]! + cells.get(keys[i]!)!.length
  const faces = new Uint32Array(offsets[keys.length]!)
  for (let i = 0; i < keys.length; i++) faces.set(cells.get(keys[i]!)!, offsets[i])
  function get(key: number) {
    let lo = 0, hi = keys.length
    while (lo < hi) {
      const mid = lo + Math.floor((hi - lo) / 2)
      if (keys[mid]! < key) lo = mid + 1
      else hi = mid
    }
    if (keys[lo] === key) return faces.subarray(offsets[lo], offsets[lo + 1])
    return undefined
  }
  return { get, bytes: keys.byteLength + offsets.byteLength + faces.byteLength }
}
