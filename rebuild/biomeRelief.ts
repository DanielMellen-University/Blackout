import { crystalFraction } from './biomeProvince'

/** Erode the validated passage outward. Resistant beds alternate with
 * softer recessed seams, preserving the certified central air corridor. */
export function biomeRelief(seed: number, x: number, y: number, z: number) {
  const bedding = y + .18*x + 32*Math.sin(z/470) + 18*Math.sin(x/230)
  const seam = .5 + .5*Math.cos(bedding/37)
  return (1-crystalFraction(seed,z))*72*seam*seam
}
