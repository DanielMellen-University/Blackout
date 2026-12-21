import { hash,ramp } from '../terrainNoise'
import type { ZoneClimate } from './zoneClimate'

const {abs,cos,min,sin}=Math
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const ridge=(x:number,radius:number)=>1-ramp(.16*radius,radius,abs(x))
const kilometre=1000

export const departureChoices=['glacial moraine','island fork','river shoulder','basalt saddle','mesa cut'] as const

export function departureRoute(seed:number,family:ZoneClimate['family'],radius:number){
  const draw=(salt:number)=>hash(0,salt,seed)/2**32
  const side=draw(985)<.5?-1:1
  const spread=72*kilometre+.169*radius
  const summit=20*kilometre+.039*radius
  const reveal=340*kilometre+68*kilometre*draw(986)
  const forkAt=reveal+180*kilometre+75*kilometre*draw(987)
  const settle=1450*kilometre+165*kilometre*draw(988)
  return {kind:family,label:departureChoices[family]!,side,spread,summit,reveal,forkAt,settle,texture:draw(989)}
}
type Route=ReturnType<typeof departureRoute>

export function routeRow(plan:Route,d:number){
  if(d<150*kilometre||d>=plan.settle+260*kilometre)return null
  const join=1-ramp(plan.settle-300*kilometre,plan.settle+160*kilometre,d)
  const split=ramp(plan.reveal-98*kilometre,plan.forkAt,d)
  const swell=ramp(plan.reveal-40*kilometre,plan.forkAt+155*kilometre,d)
  const texture=(plan.texture+.14)*sin(d/108000)+.37*cos(d/68000-plan.texture)
  const lane=plan.spread*split*join*(.96+.06*sin(d/311000+.37))
  const weight=ramp(150*kilometre,390*kilometre,d)*(1-ramp(plan.settle,plan.settle+260*kilometre,d))
  return {plan,d,lane,swell:swell*join,weight,texture}
}
type Row=NonNullable<ReturnType<typeof routeRow>>

/** Two optional lines in the first flight. Across is a physical signed
 * distance from the launch bearing, upstream of any decorative twist. */
export function departureLandform(row:Row,across:number,ground:number,mass:number,fold:number,detail:number){
  const {plan,lane,swell,d,weight,texture}=row
  const x=across*plan.side,w=plan.spread
  if(abs(x)>w*2.2)return ground
  const medial=abs(x)
  const free=1-ramp(w*.235+9600,w*.43+18000,medial)
  const fan=(1-ramp(405000,685000,d))*(w*.047+8000)
  const branch=1-ramp(w*.12+8000+fan,w*.28+15500+fan,abs(x-lane))
  const foothill=ridge(x-.58*lane,w*.44)*swell
  const farShoulder=ridge(x-lane-w*.37,w*.48)*swell
  const apron=(1-ramp(w*.98,w*2.0,medial))*weight
  const naturalFloor=10500+840*fold+480*detail+360*texture
  let branchFloor=8000+2150*texture+990*fold,wall=0
  switch(plan.kind){
    case 0:{
      // Split the old broad glacial floor with a moraine. A blue meltwater
      // throat stays one level lower on the inside of the bend.
      wall=plan.summit*(foothill*(.7+.3*cos(d/238000+.7))+farShoulder*.38)
      branchFloor=-3150+740*fold+720*texture
      break
    }
    case 1:{
      // A single rooted finger divides two water routes. A short outlying
      // island marks the outer passage without taking away its exit.
      const point=ridge(x-.54*lane+.10*w*sin(d/196000),w*.30)
      const island=(.52+.48*cos(d/165000+1.1))*farShoulder
      wall=plan.summit*swell*point*.83+plan.summit*island*.32
      branchFloor=-3820+990*texture+1040*fold
      break
    }
    case 2:{
      const knoll=ridge(x-.48*lane+w*.075*texture,w*.46)
      wall=plan.summit*(swell*knoll*(.66+.26*mass)+farShoulder*.24)
      branchFloor=5700+2120*texture+1580*fold
      break
    }
    case 3:{
      const recess=1-.58*ramp(.08,.67,cos(d/167000-1))
      wall=plan.summit*(foothill*recess+farShoulder*.59*ridge((d-plan.forkAt-275000)/610000,1))
      branchFloor=8300+2320*texture+1920*fold
      break
    }
    default:{
      // A stepped mesa has a broad high tread with a second low cut,
      // not a copy of the opposite wall.
      const lips=.63*ramp(.07,.43,foothill)+.37*ramp(.42,.76,foothill)
      wall=plan.summit*(lips*.81+farShoulder*.37)
      branchFloor=11200+2300*texture+1420*fold
    }
  }
  // A shoulder on the *outside* of the side route reads as one landmark
  // from the launch camera. Keep it away from both traversable floors:
  // the early silhouette must never be a compulsory obstacle.
  const herald=ramp(184000,416000,d)*(1-ramp(660000,1030000,d))
    *ridge(x-lane-w*.43,w*.49)
  const bank=Math.max(ground,10000*swell)+wall+plan.summit*.91*herald
  // Carve the mouth before the lane departs. The pilot should see the
  // entry and be able to turn into it at launch altitude rather than
  // suddenly running into hidden native ground on the announced line.
  const transition=ramp(158000,346000,d)
  const slope=mix(naturalFloor,branchFloor,ramp(230000,plan.forkAt,d))
  let bed=mix(bank,min(bank,slope),branch*transition)
  bed=mix(bed,min(bed,naturalFloor),free)
  return mix(ground,bed,apron)
}

const firstGround=[.105,.265,.445,.64,.79] as const
export function departureMaterial(plan:Route,d:number,row:Row|null,across:number,material:number,mass:number){
  const acrossOpening=abs(across)/plan.spread
  // Match the climate from the launch apron onward, not in a single
  // band that arrives as the pilot approaches. Native colors blend back
  // only near the ends of the same climate region.
  const along=ramp(-355000,-52000,d)*(1-ramp(plan.settle-82000,plan.settle+260000,d))
  const weight=along*(1-ramp(.94,1.91,acrossOpening))
  const local=firstGround[plan.kind]!+.051*mass+.031*(row?.texture??0)
    -.044*(1-ramp(.08,.62,abs(across*plan.side-(row?.lane??0))/plan.spread))
  return mix(material,local,weight*.91)
}
