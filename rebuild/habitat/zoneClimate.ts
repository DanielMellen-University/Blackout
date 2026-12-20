import { hash, ramp } from '../terrainNoise'
import type { HabitatZone } from './zoneLayout'

const tau=2*Math.PI
const families=[
  { name:'glacial coast', first:0 },
  { name:'rain coast', first:1 },
  { name:'river country', first:2 },
  { name:'continental plateau', first:4 },
  { name:'deep desert', first:6 },
] as const

// Size biases the draw; even huge zones can open onto cool water and
// coastal fields. Three neighboring provinces always share one climate.
const choices=[
  [0,1,1,1,1,1,2,3],
  [0,1,1,1,2,2,3,3,4],
  [0,1,1,2,2,2,3,3,4],
  [0,0,1,2,2,3,3,4,4],
  [0,0,1,2,2,3,3,4,4],
  [0,0,0,1,2,2,3,3,4],
] as const

export function climateFor(seed:number,id:number,tier:number){
  const draw=hash(id,922,seed),picks=choices[tier]!
  const family=draw%9===0?(draw>>>8)%families.length:picks[(draw>>>8)%picks.length]!
  const phase=(salt:number)=>hash(id,salt,seed)/2**32
  // The quadrature of the boundaries varies without chopping the world
  // into rings. Each zone retains three large, related pieces somewhere
  // around the wrap, even on its short side.
  return {...families[family]!,family,
    flip:phase(924)<.5,phase:tau*phase(925),
    firstBorder:.27+.13*phase(926),secondBorder:.62+.13*phase(927)}
}
export type ZoneClimate=ReturnType<typeof climateFor>
export function climateProgress(zone:HabitatZone,z:number){
  return (z-zone.lo)/(zone.hi-zone.lo)
}

export function climateAt(climate:ZoneClimate,progress:number,angle:number,mass:number){
  const f=climate.phase,warp=.135*Math.cos(angle+f)+.047*Math.sin(2*angle-f)+.044*mass
  const p=(climate.flip?1-progress:progress)+warp
  return climate.first+ramp(climate.firstBorder-.075,climate.firstBorder+.075,p)
    +ramp(climate.secondBorder-.086,climate.secondBorder+.086,p)
}
