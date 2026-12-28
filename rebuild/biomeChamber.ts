import { regionLength } from './regionalOpening'

const cycle = 12 * regionLength
const crossing = 4 * regionLength
const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value))
  return t*t*(3-2*t)
}

/** A 24 km side basin rejoins the lower network collar at each end.
 * The inlet and outlet coincide with shared region boundary planes. */
export function chamberStation(seed: number, z: number) {
  const distance = z + regionLength - cycle*Math.floor((z+regionLength)/cycle)
  const end = Math.min(distance, crossing-distance)
  const open = smooth(end/1800)
  const wave = Math.sin(distance/1900 + seed*.39)
  const width = 125 + open*(1360 + 160*wave)
  return { end, width, height: 115 + open*(490+90*wave), x: -680-730*open,
    y: -120 + 90*open, distance }
}

export function chamberAir(section: ReturnType<typeof chamberStation>, x: number, y: number) {
  const {width,height,end} = section
  return Math.min(end, height*(1-Math.hypot((x-section.x)/width, (y-section.y)/height)))
}
