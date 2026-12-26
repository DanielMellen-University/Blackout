import { regionLength } from './regionalOpening'

// Columns contain both arms, including surfaces visible through the other fork.
// Align the slab faces to the mesher's 256 m lattice bins.
export const streamBlockLength = 512
export const streamVersion = 'regional-stream-v1'
export type StreamDetail = 'surface' | 'silhouette' | 'detail'

export function streamBlockAt(z: number) {
  if (!Number.isFinite(z)) throw new RangeError('Invalid flight coordinate')
  return Math.floor(z / streamBlockLength)
}

export function streamBlockKey(seed: number, block: number, detail: StreamDetail, revision: number) {
  if (![seed, block, revision].every(Number.isSafeInteger) || revision < 0)
    throw new RangeError('Invalid stream identity')
  const region = Math.floor(block * streamBlockLength / regionLength)
  return [streamVersion, seed, region, block, detail, revision].join('/')
}
