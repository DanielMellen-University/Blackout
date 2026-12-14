type HeightSampler = (x:number, z:number) => number

/** All coordinates and distances are in metres. */
export interface TerrainQuery {
  /** Bare ground on the rendered mesh diagonal, including the seabed. */
  height: HeightSampler
  /** Highest contact surface, including water and any active roofs. */
  surface: HeightSampler
  /** Signed vertical clearance at this exact horizontal position. */
  agl(x:number, y:number, z:number): number
  isWater(x:number, z:number): boolean
  /** True only if an entire hull can be proven above all local surfaces. */
  clearsHull?(x:number,y:number,z:number,reach:number):boolean
  /** Interleaved x,z pairs in; one surface height per pair out. */
  sampleMany(xz:Float64Array, out:Float64Array): void
}

// The current landmark sampler already includes terrain under its roofs.
// Keep it separate from bare height so site placement never samples itself.
export function createTerrainQuery(
  height:HeightSampler & {water?:HeightSampler},
  solid:HeightSampler=height,
  water:HeightSampler=height.water??(()=>0)
): TerrainQuery {
  const surface = (x:number,z:number) => Math.max(solid(x,z),water(x,z))
  return {
    height,
    surface,
    agl: (x,y,z) => y - surface(x,z),
    isWater: (x,z) => solid(x,z) <= water(x,z),
    sampleMany(xz,out) {
      if (xz.length % 2 || out.length < xz.length/2) {
        throw new RangeError('Expected x,z pairs and space for one height per pair')
      }
      for (let i=0; i<xz.length; i+=2) out[i/2] = surface(xz[i]!, xz[i+1]!)
    }
  }
}
