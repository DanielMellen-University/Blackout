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
  const envelope = Math.min(end, height*(1-Math.hypot((x-section.x)/width, (y-section.y)/height)))
  return Math.min(envelope,mountainClearance(x,y,section.distance))
}

/** A broad ridge with two subordinate peaks. The fast shore lane on its
 * east side stays open at aircraft height throughout the crossing. */
function mountainClearance(x: number, y: number, distance: number) {
  const ridge = Math.abs(x+1810+125*Math.sin(distance/640))
  const crest = Math.max(0, 1-Math.abs(distance-11200)/2600,
    .73-Math.abs(distance-9400)/1500, .82-Math.abs(distance-13000)/1700)
  const ravine = 58*Math.sin(.009*x+.003*distance) + 35*Math.sin(.014*x-.004*distance)
  const shoulder = Math.max(0, 1040-ridge*1.36+ravine*Math.min(1,Math.max(0,(ridge-140)/220)))
  return y+620-crest*shoulder
}

export function basinWater(section: ReturnType<typeof chamberStation>, x: number, y: number) {
  // Positive outside the basin, even when a neighbouring dry arm runs lower.
  return Math.max(y+340, -chamberAir(section,x,y))
}
