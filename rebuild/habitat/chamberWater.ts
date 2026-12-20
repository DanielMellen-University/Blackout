import {cylinderRadius,deltaArc} from '../cylinderCoordinates'
import type {createHabitatProfile} from '../cylinderTubeProfile'
import {hash,ramp} from '../terrainNoise'

const {abs,min,max}=Math
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
type Profile=ReturnType<typeof createHabitatProfile>

// Reserve a pilot meridian in the moving frame. Measure the actual
// offset path, since a turn can shorten an inside crossing.
export function oceanSurvey(profile:Profile,seed:number,launchArc:number,home:number){
  function candidate(id:number){
    if(!id)return null
    const bay=profile.byId(id)
    const a=bay.lo+bay.entry,b=bay.hi-bay.exit,mid=.5*(a+b)
    if(b-a<572000||bay.peak<150000||hash(id,473,seed)/2**32>.16)return null
    const half=min((b-a)/2-22000,243000+32000*hash(id,471,seed)/2**32)
    const bearing=launchArc/cylinderRadius+profile.twistAt(home)
    const phase=hash(id,478,seed)/2**32*2*Math.PI
    let metres=2*half
    for(const {start,length,ex,ey,k} of bay.sweeps){
      const angle=(z:number)=>2*Math.asin(Math.sqrt(k/2)*Math.sin(2*Math.PI*clamp((z-start)/length)))
      const r=(bay.peak-17000)*(ex*Math.sin(bearing)-ey*Math.cos(bearing))
      metres-=r*(angle(mid+half)-angle(mid-half))
    }
    if(metres<432000||metres>576000)return null
    return {id,mid,half,phase,bearing,metres,priority:hash(id,472,seed)}
  }
  const cache=new Map<number,ReturnType<typeof candidate>>()
  return (id:number)=>{
    if(cache.has(id))return cache.get(id)!
    let site=candidate(id)
    if(site)for(const neighbor of [id-1,id+1]){
      const other=candidate(neighbor)
      if(other&&(other.priority>site.priority||other.priority===site.priority&&neighbor<id)){site=null;break}
    }
    if(cache.size>=8)cache.clear()
    cache.set(id,site)
    return site
  }
}
const clamp=(v:number)=>min(1,max(0,v))
export type Ocean=NonNullable<ReturnType<ReturnType<typeof oceanSurvey>>>

export function coastAngle(site:Ocean,u:number,twist:number){
  return deltaArc(u,(site.bearing-twist)*cylinderRadius)/cylinderRadius
}

export function coastline(site:Ocean,angle:number,z:number,bed:number,mass:number,fold:number,cut:number){
  const d=abs(z-site.mid)-site.half
  if(d>260000)return bed
  const across=abs(angle)
  const inlet=mass+.42*fold+.19*cut
  // Cape and inlet placement is independent of the climate texture.
  // The central run and its level aprons remain unobstructed both ways.
  const cape=Math.sin(angle*7+site.phase+z/115000)
  const point=Math.cos(z/69000+site.phase+angle*3)
  const edge=ramp(.25,.72,across)
  const side=across+(.22*inlet+.13*point+.085*cape)*edge
  const delta=angle-.30*Math.sin(z/107000+site.phase)+.13*mass
  const estuary=1-ramp(.015,.21,abs(delta))
  const end=d-63000*estuary+43000*inlet+32000*cape
  const beachFront=mix(d,min(d+9000,end),ramp(-43000,10000,d))
    +edge*(43000*cape+15000*fold)
  // Reserve both approaches before blending the foothills back in. Even
  // at boost the pilot sees low ground before encountering a high ridge.
  const mouth=(1-ramp(92000,260000,d))*(1-ramp(.79,1.14,side))
  const cliff=ramp(.12,.66,mass+.32*fold)*ramp(.34,.84,across)
  const beach=1200+2300*ramp(40000,158000,d)+850*fold+370*cut
    +cliff*44000*ramp(34000,110000,end)
  const land=mix(bed,beach,mouth)
  const shelf=(1-ramp(-5000,52000,beachFront))*(1-ramp(165000,230000,d))*(1-ramp(.71,.91,side))
  const deep=(1-ramp(-109000,-18000,beachFront))*(1-ramp(.29,.72,across))
  return mix(land,-2600+750*inlet-9850*deep,shelf)
}

// A wandering stream widens into a lake at a basin. Deepen the channel
// continuously toward its outlet. Dry catchments keep their original bed.
export function catchment(bed:number,bank:number,wet:number,lake:number,fjord:number,ice:number,
  mass:number,fold:number,cut:number){
  const broken=mass+.31*fold+(.08+.38*ice)*cut
  const width=(13000+lake*(53000+23000*mass))*(1-.34*fjord)
  const q=bank/width+.26*broken
  const shelf=1-ramp(.30+.37*fjord,1.35,q)
  const depth=1150+lake*(4000+2450*fjord)+650*fold
  const channel=-depth*(1-ramp(.10,1,q))+1800*ramp(.70,1.35,q)
  return mix(bed,min(bed,channel),wet*shelf)
}
