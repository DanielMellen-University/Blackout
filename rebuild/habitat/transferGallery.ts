import { hash,ramp } from '../terrainNoise'
import type { HabitatZone,ZoneBoundary } from './zoneLayout'

const {abs,cos,exp,max,min,sin}=Math
const tau=2*Math.PI
const blend=(a:number,b:number,t:number)=>a+(b-a)*t

export const galleryNames=['ribbed viaduct','banked crescent','twin bays'] as const
export type GalleryPlan=ReturnType<typeof galleryPlan>

// Both adjacent zones refer to the same boundary ID. Decoration and the
// survey therefore agree regardless of the direction of approach or order
// in which the streamed tiles were requested.
export function galleryPlan(seed:number,gate:ZoneBoundary){
  const dice=(salt:number)=>hash(gate.id,salt,seed)/2**32
  const kind=Math.floor(dice(941)*galleryNames.length)
  return {name:galleryNames[kind]!,kind,gate,
    bearing:tau*dice(942),hand:dice(943)<.5?-1:1,spacing:.67+.49*dice(944),arc:.56+.94*dice(945),lean:.16+.53*dice(946)}
}
export function galleryBoundary(bay:HabitatZone,z:number){
  const a=abs(z-bay.a.station),b=abs(z-bay.b.station)
  return a<=b?bay.a:bay.b
}
function ridge(t:number,point:number,rise:number){
  return 1-ramp(.25*rise,rise,abs(t-point))
}
function roundOff(height:number,limit:number){
  const knee=.72*limit,span=limit-knee
  return height<=knee?height:knee+span*(1-exp((knee-height)/span))
}

export function galleryVisibility(gate:ZoneBoundary,z:number){
  const d=abs(z-gate.station)/gate.half
  // Vestiges of the approach terrain carry under the final walls. The
  // first wall cue is present outside the structural part of the route.
  return 1-ramp(.79,1.20,d)
}
export function galleryBed(plan:GalleryPlan,z:number,angle:number,ground:number,relief:number,radius:number){
  const t=(z-plan.gate.station)/plan.gate.half
  if(abs(t)>1.20)return ground
  const band=galleryVisibility(plan.gate,z),bearing=angle+plan.bearing,hand=plan.hand
  const masonry=min(86_000,radius*.097)
  let ribs=0,recess=0,form=0
  if(plan.kind===0){
    // An exposed arc of the old transfer structure, broken open on
    // both sides. The broad seams are bevelled rock, not floating hoops.
    const flank=(.25+.75*ramp(-.83,.67,cos(bearing+plan.hand*.64*t)))*ramp(-.18,.82,cos(bearing*3+plan.lean*sin(t*3.4)))
    const stagger=t+hand*.12*sin(bearing)
    ribs=flank*max(.72*ridge(stagger,-.64*plan.spacing,.15),ridge(stagger,0,.20),
      .76*ridge(stagger,.64*plan.spacing,.15))
    recess=.21*flank*(1-ramp(.10,.53,abs(t)))
    form=.14*ramp(-.55,.66,cos(bearing))*(1-ramp(.42,.89,abs(t)))
  }else if(plan.kind===1){
    // One inclined, broken bank with a second crescent on the far wall.
    // The broad concave surfaces preserve an open, manually flown core.
    const twist=bearing-hand*(plan.arc*t+plan.lean*sin(Math.PI*t))
    const face=ramp(.05,.96,cos(twist)),counter=.55*ramp(.16,.94,-cos(twist-.3))
    ribs=max(face*ridge(t+.16*sin(bearing),.24,.27),counter*ridge(t-.14*sin(bearing),-.36,.30))
    recess=.28*face*(1-ramp(.05,.58,abs(t+.25)))
    form=.31*max(face,counter)*(1-ramp(.36,.98,abs(t)))
  }else{
    // Two offset masonry bays. The gap between them keeps the
    // underlying geology rather than imposing a single flat floor.
    const near=ramp(-.28,.93,cos(2*bearing+.26)),far=ramp(-.28,.93,cos(2*bearing-1.16))
    const skew=hand*plan.lean*.37*sin(bearing)
    ribs=max(near*ridge(t+skew,-.47*plan.spacing,.205),far*ridge(t-skew,.47*plan.spacing,.235))
    recess=.34*near*far*(1-ramp(.09,.39,abs(t)))
    form=.11*(near+far)*(1-ramp(.5,.98,abs(t)))
  }
  // Never obstruct the core with a second mesh. These are wall profiles
  // sampled once, so appearance, coastlines and hull contact cannot drift.
  // The raised supports stand off a rounded transition from the native
  // ground. Unoccupied arcs still show geological elevation changes.
  const softened=roundOff(ground,.42*radius-.4*masonry)
  // Preserve the heavy bank on one side, but break the native ridge
  // with a wider, approach-visible shoulder on the other. This is
  // real terrain, not a guide that alters the path of the jet.
  const opening=ramp(-.30,.88,-cos(bearing+hand*.29*sin(t*2.2)))
    *(1-ramp(.66,1.20,abs(t)))
  const shoulder=roundOff(ground,.29*radius-.27*masonry)
  const bed=blend(softened,shoulder,opening)*(1-.68*ribs)+masonry*(ribs+form-recess)
  return blend(ground,roundOff(bed,.57*relief),band)
}
