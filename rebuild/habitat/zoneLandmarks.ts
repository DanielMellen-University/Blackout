import { hash,ramp } from '../terrainNoise'
import type { ZoneClimate } from './zoneClimate'
import type { HabitatZone } from './zoneLayout'

const {abs,atan2,cos,hypot,max,min,sin}=Math
const tau=Math.PI*2
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const bell=(x:number,edge:number)=>1-ramp(0,edge,abs(x))

export type LandmarkPlan=NonNullable<ReturnType<typeof landmarkPlan>>
export function landmarkPlan(seed:number,zone:HabitatZone,climate:ZoneClimate){
  const dice=(i:number)=>hash(zone.id,i,seed)/2**32
  const natural=zone.hi-zone.lo,half=min(.16*natural,760000+.48*zone.peak)
  // Leave enough room for both gallery approaches and the departure
  // survey. A feature is optional; quiet stretches get to stay quiet.
  const front=zone.lo+half+540000,back=zone.hi-half-540000
  if(dice(962)<.34||back<=front)return null
  const middle=mix(front,back,.24+.52*dice(963))
  const bearing=tau*dice(964),sweep=(dice(965)-.5)*.44
  const arc=(.61+.42*dice(966))*(zone.tier>3?1.28:1)
  const type=climate.family<=1?'fjord fork':climate.family===2?'split saddle':'mesa bowl'
  return {type,middle,half,bearing,arc,sweep}
}

export function landmarkHeight(plan:LandmarkPlan,z:number,angle:number,radius:number,ground:number,grain:number){
  const along=(z-plan.middle)/plan.half
  if(abs(along)>=1)return ground
  const angleDelta=angle-plan.bearing
  const signed=atan2(sin(angleDelta),cos(angleDelta))
  const across=signed/plan.arc
  const rim=1-ramp(.54,1,hypot(along,across))
  if(rim<=0)return ground
  const axis=across-plan.sweep*sin(along*2.2)
  // All three forms leave two separated lines through them. The visible
  // route choice lasts several seconds rather than a single crest row.
  const wingA=.33+.15*sin(along*2.15+.4),wingB=-.36+.09*sin(along*2.65+.5)
  const width=plan.type==='split saddle'?.27:.21
  const left=bell(axis-wingA,width),right=bell(axis-wingB,width*.94)
  const opening=max(left,right)
  const toe=1-ramp(.40,.94,abs(along))
  if(plan.type==='fjord fork'){
    const peninsula=ramp(.03,.34,1-abs(axis)*2.8)*toe*(1-.72*opening)
    const shallows=min(ground,-5900+2100*grain)
    const bed=mix(ground,shallows,.93*opening)
    return mix(ground,bed+peninsula*min(152000,radius*.21),rim)
  }
  if(plan.type==='split saddle'){
    const spine=bell(along+.12*axis,.78)*ramp(.13,.65,1-abs(axis)*.92)
    const face=min(205000,radius*.22)*(spine*.68+.32*bell(axis+.47,.44)*toe)
    // One branch is a low pass; the other approaches a raised saddle.
    const low=min(ground,6900+radius*.07)
    const high=min(ground,15000+radius*.145)
    const cut=mix(ground,low,.95*left)
    return mix(ground,mix(cut,high,.93*right)+face*(1-.94*opening),rim)
  }
  const ring=bell(hypot(along*.88+.19,axis)-.59,.27)
  const basin=min(ground,11300+radius*.054+1600*grain)
  const table=.68*bell(axis,.46)*bell(along,.78)
  const brows=min(218000,radius*.26)*(table+ring*(.34+.66*ramp(-.21,.64,along+.32*axis)))
  const floor=mix(basin,ground,ramp(.38,.86,abs(axis)))
  return mix(ground,floor+brows*(1-.97*opening),rim)
}
