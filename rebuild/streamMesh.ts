import { basinWater, chamberAir, chamberStation, commonExit } from './biomeChamber'
import { SweepTopologyError } from './rewriteSweep'
import { biomeRelief } from './biomeRelief'
import { regionalField } from './regionalField'
import { colorRegionalMesh } from './regionalMesh'
import { regionLength } from './regionalOpening'
import { buildRegionalShells } from './rewriteForkMesh'
import { streamBlockLength } from './streamBlock'
import { streamTurns } from './streamTurns'
import { streamArms } from './streamArms'

/** Polygonize only cells owned by this slab. Neighbor arms contribute to the
 * field on either side of a shared plane, so the plane is never capped. */
export function streamMesh(seed: number, block: number, local = false, biomes = false, silhouette = false) {
  const lo = block * streamBlockLength, hi = lo + streamBlockLength
  // The widest station is 365 m. Include its support and the 128 m field margin.
  const first = Math.floor((lo - 512) / regionLength)
  const last = Math.floor((hi + 512) / regionLength)
  const regions = [], passages = []
  for (let id = first; id <= last; id++) {
    const part = streamArms(seed, id)
    regions.push(...part.regions)
    passages.push(...part.passages)
  }
  const turns = streamTurns(seed, lo, hi)
  passages.push(...turns)
  const base = regionalField({ regions, passages })
  const stations = new Map<number, ReturnType<typeof chamberStation>>()
  function section(z: number) {
    let station = stations.get(z)
    if (!station) {
      station = chamberStation(seed,z)
      // Keep only the 17 regular 32 m sampling planes. Interpolated material
      // and boundary probes otherwise retain a station for every distinct z.
      if (z >= lo && z <= hi && z % 32 === 0) stations.set(z, station)
    }
    return station
  }
  // Polygonization asks for rock and water at the same point. Both use
  // chamber clearance, including when testing triangle material and normals.
  let lastX=NaN, lastY=NaN, lastZ=NaN, lastAir=0
  function basinAir(x:number,y:number,z:number) {
    if (x!==lastX || y!==lastY || z!==lastZ) {
      lastAir=chamberAir(section(z),x,y)
      lastX=x
      lastY=y
      lastZ=z
    }
    return lastAir
  }
  const field = !biomes ? base : { ...base,
    water: (x: number, y: number, z: number) => basinWater(y,basinAir(x,y,z)),
    sample: (x: number, y: number, z: number) => Math.min(commonExit(section(z).exitOffset,x,y),
      Math.max(basinAir(x,y,z),base.sample(x,y,z) + biomeRelief(seed,x,y,z))),
  }
  const bins = field.bins.filter(([, , z]) => z >= lo && z < hi)
  const basin = biomes && [lo, (lo+hi)/2, hi].some(z => section(z).end >= 0)
  if (basin) {
    const seen = new Set(bins.map(bin => bin.join('/')))
    for (let z = lo; z < hi; z += field.binSize) {
      for (let x=-3328; x<=256; x+=field.binSize) for (let y=-768; y<=768; y+=field.binSize) {
        const bin: [number,number,number] = [x,y,z]
        if (!seen.has(bin.join('/'))) bins.push(bin)
      }
    }
  }
  const windows: [number, number][] = []
  for (const { region } of regions) {
    const origin = region * regionLength
    for (const offset of [384, regionLength - 1440]) {
      const start = Math.ceil((origin + offset) / 32) * 32
      const end = Math.floor((origin + offset + 1056) / 32) * 32
      for (let z = start; z + 96 <= end; z += 128) {
        // Both source rings need an adjacent volume cell in this slab.
        if (!basin && !passages.some(p => p.lane === 'middle') && !turns.length && z > lo && z + 96 < hi) windows.push([z, z + 96])
      }
    }
  }
  const originZ = local ? lo : 0
  const relativeBins = bins.map(([x,y,z]): [number,number,number] => [x,y,z-originZ])
  const relativeWindows = windows.map(([a,b]): [number,number] => [a-originZ,b-originZ])
  const shifted = { ...field, bins: relativeBins,
    water: (x:number,y:number,z:number) => field.water(x,y,z+originZ),
    sample: (x:number,y:number,z:number) => field.sample(x,y,z+originZ) }
  // Erosion can connect the two rings inside a previously disjoint window.
  // In that slab, extract the complete air volume, including the junction.
  // Adjacent detailed and horizon slabs must have the same boundary contour.
  // Coarsen only along the flight axis so either end can meet a detailed slab.
  let surface
  try { surface = buildRegionalShells(shifted, silhouette ? [] : relativeWindows, false, 32, silhouette ? 128 : 32) }
  catch (error) {
    if (!(error instanceof SweepTopologyError) || !relativeWindows.length) throw error
    surface = buildRegionalShells(shifted, [])
  }
  const seamWater = biomes ? (x:number,y:number,z:number) => z === lo || z === hi
    ? field.water(x,y,z) < field.sample(x,y,z) : undefined : undefined
  const mesh = colorRegionalMesh(surface, originZ, biomes ? seed : undefined, seamWater)
  const positions = mesh.geometry.getAttribute('position'), normals = mesh.geometry.getAttribute('normal')
  for (let i = 0; i < positions.count; i++) {
    const z = positions.getZ(i) + originZ
    if (z !== lo && z !== hi) continue
    const x = positions.getX(i), y = positions.getY(i)
    // The polygonizer clips rock air with the water half-space. Use that
    // identical field for boundary gradients, including wet shore vertices.
    const sample = biomes ? (a:number,b:number,c:number) =>
      Math.min(field.sample(a,b,c),field.water(a,b,c)) : field.sample
    const dx = sample(x + 1, y, z) - sample(x - 1, y, z)
    const dy = sample(x, y + 1, z) - sample(x, y - 1, z)
    const dz = sample(x, y, z + 1) - sample(x, y, z - 1)
    const length = Math.hypot(dx, dy, dz)
    if (length) normals.setXYZ(i, dx / length, dy / length, dz / length)
  }
  return { ...mesh, originZ }
}
