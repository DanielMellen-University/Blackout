import { crystalFraction } from './biomeProvince'
import { regionLength } from './regionalOpening'

const cycle = 12 * regionLength
const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value))
  return t*t*(3-2*t)
}

/** A side basin rejoins the lower network collar at each end.
 * The inlet and outlet coincide with shared region boundary planes. */
export function chamberStation(seed: number, z: number) {
  const cycleIndex = Math.floor((z+regionLength)/cycle)
  const seedPhase = Math.imul(seed ^ cycleIndex, 0x45d9f3b) >>> 0
  // Keep the authored launch crossing. Later basin collars occur one region
  // earlier or later within the surrounding twelve-region interval.
  const inletShift = cycleIndex === 0 ? 0 : (seedPhase % 3)*regionLength
  const distance = z + regionLength - cycle*cycleIndex - inletShift
  const longBasin = (seedPhase & 7) === 2
  const crossing = (longBasin ? 9 : 4)*regionLength
  const exitOffset = longBasin ? distance-crossing-regionLength/2 : Infinity
  const end = Math.min(distance, crossing-distance)
  const open = smooth(end/1800)
  const wave = Math.sin(distance/1900 + seed*.39)
  const width = 125 + open*(1360 + 160*wave)
  return { end, exitOffset, width, height: 115 + open*(490+90*wave), x: -680-730*open,
    y: -120 + 90*open, distance, crystal: crystalFraction(seed,z) }
}

export function chamberAir(section: ReturnType<typeof chamberStation>, x: number, y: number) {
  const {width,height,end} = section
  const envelope = Math.min(end, height*(1-Math.hypot((x-section.x)/width, (y-section.y)/height)))
  return Math.min(envelope,mountainClearance(x,y,section.distance), archClearance(x,y,section.distance), stackClearance(x,y,section.distance),
    crystalPierClearance(section,x,y), headlandClearance(x,y,section.distance))
}

/** A broad ridge with two subordinate peaks. The fast shore lane on its
 * east side stays open at aircraft height throughout the crossing. */
function mountainClearance(x: number, y: number, distance: number) {
  const ridge = Math.abs(x+1810+125*Math.sin(distance/640))
  const crest = Math.max(0, 1-Math.abs(distance-11200)/2600,
    .73-Math.abs(distance-9400)/1500, .82-Math.abs(distance-13000)/1700)
  const ravine = 58*Math.sin(.009*x+.003*distance) + 35*Math.sin(.014*x-.004*distance)
  const shoulder = Math.max(0, 1040-ridge*1.36+ravine*Math.min(1,Math.max(0,(ridge-140)/220)))
  const outside = y+620-crest*shoulder
  // A transverse mineral gallery pierces both flanks at the main peak.
  const gallery = 150-Math.hypot((distance-11200)*.72, y+38+.075*(x+1810))
  return Math.max(outside,gallery)
}

export function basinWater(y:number, air:number) {
  // Positive outside the basin, even when a neighbouring dry arm runs lower.
  return Math.max(y+340, -air)
}

/** Two sandstone buttresses support a slanted lintel over the basin floor.
 * Subtract a rounded through-bore from the mesa, open at both ends. */
function archClearance(x: number, y: number, distance: number) {
  const across = x + 1740
  const along = distance - 5500 - .24*across
  const buttress = 455 + .16*(80-y) + 21*Math.sin(y/85+along/130)
  const footprint = (Math.hypot(across/Math.max(140,buttress),along/175)-1)*160
  const crown = 202 - .00043*across*across - .09*across +
    26*Math.sin(across/115) + 18*Math.cos(along/82+across/145)
  const outer = Math.max(footprint, y-crown)
  const opening = 1-Math.hypot(across/300, (y+195)/276)
  return Math.max(outer, opening*260)
}

/** A chain of smaller tapering sea stacks leaves alternating slalom gaps.
 * The east shore remains the fast, clear alternative to the island chain. */
function stackClearance(x: number, y: number, distance: number) {
  const index = Math.round((distance-16500)/580)
  if (index < 0 || index > 6) return Infinity
  const center = -1610 + (index%2===0 ? 235 : -235)
  const along = distance-16500-index*580
  const talus = .10*Math.max(0,-y-100)
  const radius = 165 + 25*Math.sin(index*2.7) + talus + 9*Math.cos((y+index*43)/48)
  const radial = Math.hypot(x-center, along*.83)
  // A lower companion to every other stack narrows the inside line. Each
  // pair is offset along the shore so its gap opens visibly on approach.
  const companion = index % 2 === 0
    ? Math.max(Math.hypot(x-center+490, (along-80)*.94)-128-talus,
        y-38+.13*Math.abs(x-center+490))
    : Infinity
  return Math.min(companion, Math.max(radial-radius, y-(110+95*Math.cos(index*1.8)-.10*Math.abs(x-center)+18*Math.sin(along/84))))
}

/** Tilted mineral piers grow from the outer shelf as beds turn crystalline.
 * Their six faces rotate with the seam direction. The eastern shore stays clear. */
function crystalPierClearance(section: ReturnType<typeof chamberStation>, x: number, y: number) {
  const row = Math.round((section.distance-3000)/1850)
  if (section.crystal <= 0 || row < 0 || row > 9) return Infinity
  const dx = x+2260-100*Math.sin(row*2.1)-.27*y
  const dz = section.distance-3000-1850*row+.17*y
  const face = Math.max(Math.abs(dx), Math.abs(.5*dx+.866*dz), Math.abs(.5*dx-.866*dz))
  const top = -590+section.crystal*(1130+65*Math.cos(row))
  return Math.max(face-160-.08*Math.max(0,-y), y-top+.45*face)
}

/** An undercut headland hides the island shore on approach. Low pilots can
 * see under the shelf, while the eastern and outer lines pass either end. */
function headlandClearance(x: number, y: number, distance: number) {
  const dx = x+2070
  const dz = distance-14500-.24*dx
  const shelf = Math.hypot(dx/610,dz/220)
  const pedestal = Math.hypot((dx+210)/340,dz/170)
  const cap = Math.max((shelf-1)*220, y-285+.12*dx, 85-y+.09*dx)
  return Math.min(cap,Math.max((pedestal-1)*170, y-200))
}
/** Both lanes rejoin at the regional hub beyond the long basin. Apply this
 * to their union to keep a single common passage at the exit plane. */
export function commonExit(offset:number,x:number,y:number) {
  if(Math.abs(offset)>=1200)return Infinity
  const bend=120*Math.sin(Math.PI*offset/380)*Math.exp(-((offset/500)**2))
  const radius=82+1800*smooth((Math.abs(offset)-280)/920)
  return radius-Math.hypot(x-bend,y)
}
