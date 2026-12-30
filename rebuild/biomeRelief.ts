import { crystalFraction } from './biomeProvince'

/** Erode the validated passage outward. Resistant beds alternate with
 * softer recessed seams, preserving the certified central air corridor. */
export function biomeRelief(seed: number, x: number, y: number, z: number) {
  const bedding = y + .18*x + 32*Math.sin(z/470) + 18*Math.sin(x/230)
  const seam = .5 + .5*Math.cos(bedding/37)
  // Intersect oblique cleavage planes to form faceted vaults.
  const facet = (phase: number) => Math.abs(phase - 2*Math.floor((phase+1)/2))
  const first = facet((x+.48*y+.22*z)/180)
  const second = facet((y-.34*x+.16*z)/130)
  const vault = .4*Math.min(first,second) + .6*Math.max(first,second)
  const crystal = crystalFraction(seed,z)
  return (1-crystal)*72*seam*seam + crystal*90*vault
}
