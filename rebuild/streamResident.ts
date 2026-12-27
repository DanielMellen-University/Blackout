type Resident = { block: number, bytes: number, triangles: number, dispose(): void }

/** Map insertion order records last use. Never evict an exit required by the
 * current contact horizon to admit a lower priority visual surface. */
export function streamResident<T extends Resident>(limit: number) {
  const records = new Map<number, T>()
  let bytes = 0, triangles = 0, evictions = 0, peakBytes = 0, peakTriangles = 0
  function touch(block: number) {
    const record = records.get(block)
    if (record) { records.delete(block); records.set(block, record) }
    return record
  }
  function remove(record: T) {
    records.delete(record.block)
    bytes -= record.bytes; triangles -= record.triangles; evictions++
    record.dispose()
  }
  function admit(record: T, protectedBlocks: ReadonlySet<number>) {
    if (records.has(record.block) || record.bytes > limit) { record.dispose(); return false }
    const candidates: T[] = []
    let needed = bytes + record.bytes - limit
    for (const prior of records.values()) {
      if (needed <= 0) break
      if (!protectedBlocks.has(prior.block)) { candidates.push(prior); needed -= prior.bytes }
    }
    if (needed > 0) { record.dispose(); return false }
    for (const prior of candidates) remove(prior)
    records.set(record.block, record)
    bytes += record.bytes; triangles += record.triangles
    peakBytes = Math.max(peakBytes, bytes); peakTriangles = Math.max(peakTriangles, triangles)
    return true
  }
  function trimOutside(wanted: ReadonlySet<number>, recentLimit: number) {
    const outside = [...records.values()].filter(record => !wanted.has(record.block))
    for (const record of outside.slice(0, Math.max(0, outside.length - recentLimit))) remove(record)
  }
  function clear() { for (const record of records.values()) remove(record) }
  return { records: records as ReadonlyMap<number, T>, touch, admit, trimOutside, clear,
    stats: () => ({ bytes, triangles, evictions, peakBytes, peakTriangles, records: records.size }) }
}
