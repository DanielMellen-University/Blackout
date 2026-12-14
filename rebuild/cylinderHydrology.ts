import { ramp } from './terrainNoise'

// The outer rings carry the same 1.18 km channels as the contact grid.
// Hold a common grade across a full diagonal of that pitch. A steep rise
// right at the bank would pull the coarse triangles into wet country and
// gradually close even a wide inlet as it moves away from the aircraft.
const beach=1810
const toe=1920

/** Signed bank distance in metres. Positive is dry; the sea stays at zero. */
export function alluvium(shore:number,sediment:number){
  const distance=Math.abs(shore)
  if(distance<=beach)return shore*.048
  const fan=ramp(-.42,.55,sediment)
  const shelf=ramp(beach,3910,distance)
  if(shore>0)return shore*.048+shelf*(106+178*fan)
  // Past the shelf, silt shoals the inlets. The deeper sound still
  // reads as a trough rather than a flat basin, even at the deepest sites.
  const depth=.048*distance+shelf*(122-80*fan)
  return depth<=235?-depth:-235-95*(depth-235)/(depth-140)
}

/** Place the foothill toe above the shore, not in the intertidal flat. */
export function bankRise(shore:number){
  return ramp(toe,5400,shore)
}
