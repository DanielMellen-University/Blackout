import {circumference,cylinderRadius,deltaArc,wrapArc} from './cylinderCoordinates'
import type {createHabitatProfile} from './cylinderTubeProfile'
import {hash,ramp} from './terrainNoise'

const {abs,min,max}=Math
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
type Profile=ReturnType<typeof createHabitatProfile>

// Find a straight pilot meridian through a twisting chamber. Pick the
// sector between decks that best matches an unsteered departure. Measure
// the actual offset path, since a turn can shorten an inside crossing.
export function oceanSurvey(profile:Profile,seed:number,launchArc:number,home:number){
  function candidate(id:number){
    if(!id)return null
    const bay=profile.byId(id)
    const a=bay.lo+bay.entry,b=bay.hi-bay.exit,mid=.5*(a+b)
    if(b-a<572000||bay.peak<150000||hash(id,473,seed)/2**32>.20)return null
    const half=min((b-a)/2-22000,243000+32000*hash(id,471,seed)/2**32)
    let lo=Infinity,hi=-Infinity
    for(let i=-12;i<=12;i++){
      const twist=profile.twistAt(mid+i*half/12,bay)
      lo=min(lo,twist);hi=max(hi,twist)
    }
    if(hi-lo>1.24)return null
    const third=circumference/3,twist=(hi+lo)*.5
    const arc=wrapArc(launchArc+third*Math.round((profile.twistAt(home)-twist)*cylinderRadius/third))
    const bearing=arc/cylinderRadius+twist
    let metres=2*half
    for(const {start,length,ex,ey,k} of bay.sweeps){
      const angle=(z:number)=>2*Math.asin(Math.sqrt(k/2)*Math.sin(2*Math.PI*clamp((z-start)/length)))
      const r=(bay.peak-17000)*(ex*Math.sin(bearing)-ey*Math.cos(bearing))
      metres-=r*(angle(mid+half)-angle(mid-half))
    }
    if(metres<432000||metres>576000)return null
    return {id,mid,half,arc,bearing,metres,priority:hash(id,472,seed)}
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

export function coastline(site:Ocean,u:number,z:number,bed:number,mass:number,fold:number,cut:number){
  const d=abs(z-site.mid)-site.half
  if(d>260000)return bed
  const angle=deltaArc(u,site.arc)/cylinderRadius,across=abs(angle)
  const inlet=mass+.42*fold+.19*cut
  const side=across+.11*inlet*ramp(.56,.9,across)
  const delta=angle-.34*Math.sin(z/107000)+.13*mass
  const estuary=1-ramp(.015,.19,abs(delta))
  const end=d-49000*estuary+30000*inlet+13500*Math.sin(14*angle+z/68000)
  const beachFront=mix(d,min(d+9000,end),ramp(-43000,10000,d))
  // Reserve both approaches before blending the foothills back in. Even
  // at boost the pilot sees low ground before encountering a high ridge.
  const mouth=(1-ramp(38000,260000,d))*(1-ramp(.71,1.04,side))
  const cliff=ramp(.12,.66,mass+.32*fold)*ramp(.34,.84,across)
  const beach=1200+2300*ramp(40000,158000,d)+850*fold+370*cut
    +cliff*44000*ramp(34000,110000,end)
  const land=mix(bed,beach,mouth)
  const shelf=(1-ramp(-5000,52000,beachFront))*(1-ramp(.71,.91,side))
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
