import { describe, expect, it } from 'vitest'
import { basinDistance, waterLandmarks, type WaterBasin } from '../src/world/Hydrology'
import { setWorldSeed } from '../src/world/noise'

// Both tests used to loop 3 seeds x 25 catchments, and every setWorldSeed
// clears the hydrology caches, so the file built 151 catchments (six cold
// seed builds) and either test could pass vitest's 5 s timeout on a loaded
// CI runner. The contour and island checks read the same landmark arrays,
// so one pass per seed now collects the basins once, each seed in its
// own test (25 builds, well under the timeout), and the assertion tests
// below read the collected basins without building anything. Tests in a file
// run in declaration order, which this file relies on.
const SEEDS = [1, 42, 1337]
const collected: { seed: number; basin: WaterBasin }[] = []

function collectSeed(seed: number): void {
  const started = performance.now()
  setWorldSeed(seed)
  for (let cx = -2; cx <= 2; cx++) for (let cz = -2; cz <= 2; cz++) {
    // No filter here: the island check below covers every basin, including
    // seas and large lakes, while the contour check filters to small basins.
    // Filtering at collection time dropped the large-lake islands and broke
    // the islands-greater-than-zero assertion.
    for (const basin of waterLandmarks(cx, cz)) collected.push({ seed, basin })
  }
  // Keep the build time visible in the CI log; the flake hid behind the 5 s
  // timeout, so a slow seed should show up here before it times out.
  console.log(`smallPonds seed ${seed}: ${Math.round(performance.now() - started)} ms`)
}

describe('small pond contours', () => {
  for (const seed of SEEDS) {
    it(`collects small basins for seed ${seed}`, () => {
      collectSeed(seed)
    })
  }

  it('keeps small basins substantial, varied, rounded, and within existing bounds', () => {
    let count = 0, concave = 0
    const proportions = new Set<number>()
    for (const { seed, basin } of collected) {
      if (basin.sea || basin.radius >= 1800) continue
      const radii = basin.shoreRadii!
      let area = 0, indents = 0
      const points = Array.from(radii, (r, i) => {
        const a = i / radii.length * Math.PI * 2
        return { x: Math.cos(a) * r, z: Math.sin(a) * r }
      })
      for (let i = 0; i < radii.length; i++) {
        const next = (i + 1) % radii.length
        area += radii[i]! * radii[next]! * Math.sin(Math.PI * 2 / radii.length) * .5
        const a = points[i]!, b = points[next]!, c = points[(i + 2) % radii.length]!
        if ((b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x) < 0) indents++
        expect(Math.abs(radii[(i + radii.length - 1) % radii.length]! + radii[next]! - 2 * radii[i]!))
          .toBeLessThan(basin.radius * .1)
      }
      const effectiveRadius = Math.sqrt(area / Math.PI)
      expect(effectiveRadius, `${seed}/${basin.id}`).toBeGreaterThan(775)
      expect(effectiveRadius / basin.radius).toBeGreaterThan(.86)
      expect(Math.max(...radii)).toBeLessThan(basin.boundsRadius!)
      proportions.add(Math.round(Math.max(...radii) / Math.min(...radii) * 5))
      if (indents > 2) concave++
      count++
    }
    // Only actual depressions host optional lakes. Wetland districts retain
    // more neighbouring ponds, but this remains under two small basins per
    // 32 km catchment; regionalWorld separately bounds actual water coverage.
    expect(count).toBeGreaterThan(50)
    expect(count).toBeLessThan(150)
    expect(concave).toBeGreaterThan(count * .7)
    expect(proportions.size).toBeGreaterThan(8)
  })

  it('keeps island holes enclosed instead of bridging dry land across a cove', () => {
    const lake = collected.find(c => c.seed === 42 && c.basin.id === 'lake:17:4')?.basin
    expect(lake).toBeDefined()
    expect(lake!.islands).toBeUndefined() // Its former island crossed this shore by 213 m.
    let islands = 0
    for (const { basin } of collected) for (const island of basin.islands ?? []) {
      const outer = { ...basin, islands: undefined }
      for (let i = 0; i < 32; i++) {
        const angle = i / 32 * Math.PI * 2
        expect(basinDistance(outer, island.x + Math.cos(angle) * island.radius,
          island.z + Math.sin(angle) * island.radius)).toBeLessThan(-island.radius * .05)
      }
      islands++
    }
    expect(islands).toBeGreaterThan(0)
  })
})
