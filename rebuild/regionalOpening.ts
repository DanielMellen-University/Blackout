/** The bounded network follows adjacent slabs along the longitudinal axis.
 * Each shared collar is specified in calibrated world metres. */
export const regionLength = 6000
export type RegionLane = 'upper' | 'lower'

export function sharedOpening(seed: number, region: number, neighbor: number, lane: RegionLane) {
  if (![seed, region, neighbor].every(Number.isSafeInteger) || Math.abs(region - neighbor) !== 1) {
    throw new RangeError('Shared openings require an integer seed and adjacent region IDs')
  }

  const boundary = Math.max(region, neighbor)
  const id = ['regional-v1', seed, boundary - 1, boundary, lane].join('/')
  let hash = 2166136261
  for (const char of id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  const lateral = ((hash >>> 0) % 241) - 120
  const height = ((hash >>> 12) % 81) - 40
  const upper = lane === 'upper'
  return {
    id,
    center: [lateral + (upper ? 680 : -680), height + (upper ? 240 : -120), boundary * regionLength] as const,
    tangent: [0, 0, 1] as const,
    radius: upper ? 205 : 255,
    material: upper ? 'ochre' : 'slate',
  }
}
