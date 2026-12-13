export type GroundHeightSampler = (x: number, z: number) => number | null
let groundHeightSampler: GroundHeightSampler | null = null
let samplerRevision = 0
interface GroundHeightCacheEntry {
  x: number
  z: number
  height: number
}

/**
 * Small caller-owned cache for repeated height probes during one update.
 *
 * The cache deliberately has no world-lifetime state: terrain tiles can be
 * replaced underneath a moving camera, so callers should clear it at the
 * start of each simulation/render solve. The sampler revision is a second
 * guard for tests, reseeds, and world disposal.
 */
export interface GroundHeightCache {
  readonly entries: GroundHeightCacheEntry[]
  cursor: number
  revision: number
  /** Most recent slot, allowing adjacent normal/contact probes to skip a scan. */
  lastIndex: number
}

export function createGroundHeightCache(capacity = 8): GroundHeightCache {
  const safeCapacity = Math.max(1, Math.min(32, Math.floor(Number.isFinite(capacity) ? capacity : 8)))
  const entries: GroundHeightCacheEntry[] = []
  // Empty slots must never match the valid world coordinate (0, 0) before a
  // caller clears or fills the cache for its first solve.
  for (let i = 0; i < safeCapacity; i++) {
    entries.push({ x: Number.NaN, z: Number.NaN, height: 0 })
  }
  return { entries, cursor: 0, revision: samplerRevision, lastIndex: -1 }
}

export function clearGroundHeightCache(cache: GroundHeightCache): void {
  cache.cursor = 0
  cache.revision = samplerRevision
  cache.lastIndex = -1
  for (const entry of cache.entries) {
    entry.x = Number.NaN
    entry.z = Number.NaN
  }
}

export function setGroundHeightSampler(sampler: GroundHeightSampler | null): void {
  groundHeightSampler = sampler
  samplerRevision++
}
function sampleGroundHeight(x: number, z: number): number {
  const y = groundHeightSampler?.(x, z)
  return y != null && Number.isFinite(y) ? y : 0
}

export function cameraMinY(x: number, z: number, clearance = 1.15): number {
  return sampleGroundHeight(x, z) + clearance
}

export function sampleGroundHeightCached(
  x: number,
  z: number,
  cache: GroundHeightCache,
): number {
  if (cache.revision !== samplerRevision) clearGroundHeightCache(cache)
  if (!Number.isFinite(x) || !Number.isFinite(z)) return sampleGroundHeight(x, z)

  const lastIndex = cache.lastIndex
  if (lastIndex >= 0) {
    const last = cache.entries[lastIndex]
    if (last && last.x === x && last.z === z) return last.height
  }
  for (let i = 0; i < cache.entries.length; i++) {
    const entry = cache.entries[i]!
    if (entry.x === x && entry.z === z) {
      cache.lastIndex = i
      return entry.height
    }
  }
  const height = sampleGroundHeight(x, z)
  if (!Number.isFinite(height)) return height
  const entry = cache.entries[cache.cursor]!
  entry.x = x
  entry.z = z
  entry.height = height
  cache.lastIndex = cache.cursor
  cache.cursor = (cache.cursor + 1) % cache.entries.length
  return height
}

/** Camera floor probe using the same frame-scoped height cache. */
export function cameraMinYCached(
  x: number,
  z: number,
  clearance: number,
  cache: GroundHeightCache,
): number {
  return sampleGroundHeightCached(x, z, cache) + clearance
}
