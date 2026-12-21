// A width class describes the clear shell diameter before adding terrain.
import {hash} from '../terrainNoise'

export const baselineZoneWidth=120000
export const zoneSizeBands=[
  {name:'Tiny',min:2,max:3},
  {name:'Small',min:4,max:6},
  {name:'Medium',min:6,max:8},
  {name:'Large',min:8,max:12},
  {name:'Extra large',min:12,max:16},
  {name:'Massive',min:16,max:24},
] as const
export const zoneBlockLength=132000000
export const zonesPerBlock=8
export const maximumRadiusSlope=.18
export const maximumHeading=70*Math.PI/180
// The inner wall must leave a generous margin before the bend centre.
export const maximumCurvatureRadius=.31
const maxSlopeOfBulge=192*.04/Math.sqrt(5)
const maxSecondDerivativeOfBulge=24
const tau=2*Math.PI
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
function ease(t:number){return t*t*t*(10+t*(-15+6*t))}
function slope(t:number){return 30*t*t*(1-t)*(1-t)}

type Curve={start:number;length:number;ex:number;ey:number;amplitude:number;heading:number}
type ZoneCore={id:number;tier:number;start:number;end:number;length:number;peak:number}
export type ZoneBoundary={id:number;station:number;radius:number;half:number;leftTier:number;rightTier:number}
export type HabitatZone=ZoneCore&{
  lo:number;hi:number;entry:number;exit:number;a:ZoneBoundary;b:ZoneBoundary;
  breath:number;twist:number;curves:readonly Curve[]
}

export function createZoneLayout(seed:number){
  const unit=(id:number,salt:number)=>hash(id,salt,seed)/2**32
  // Bound all random lookup work to one block, independent of exploration
  // direction or the number of regions already visited. Both sides use
  // the same endpoint tier; within a block the remaining steps must
  // always be enough to reach the next endpoint.
  const starts=[0,1,1,2,2,3,3,4,5]
  const anchor=(block:number)=>block===0?starts[Math.floor(unit(0,810)*starts.length)]!:Math.floor(unit(block,810)*zoneSizeBands.length)
  const coarseCache=new Map<number,ZoneCore[]>()
  function cores(block:number){
    const known=coarseCache.get(block)
    if(known)return known
    const count=zonesPerBlock,end=anchor(block+1),base=idOf(block)
    const shapes:number[]=[],remaining:number[]=[],weights:number[]=[]
    let tier=anchor(block)
    const proposed=[]
    for(let i=0;i<count;i++){
      const id=base+i
      if(i){
        const options=[tier-1,tier,tier+1].filter(v=>v>=0&&v<zoneSizeBands.length&&Math.abs(v-end)<=count-i)
        tier=options[Math.floor(unit(id,811)*options.length)]!
      }
      const {min,max}=zoneSizeBands[tier]!
      const peak=.5*baselineZoneWidth*(min+(max-min)*(.16+.68*unit(id,812)))
      // Larger regions start with more runway, but the extra block space
      // varies independently so there are long straights even in small zones.
      const minimum=6500000+4.4*peak
      weights.push(.12+unit(id,813)**2*2)
      remaining.push(minimum)
      shapes.push(peak)
      proposed.push({id,tier})
    }
    const spare=zoneBlockLength-remaining.reduce((a,b)=>a+b,0),sum=weights.reduce((a,b)=>a+b,0)
    let start=block*zoneBlockLength
    const points=proposed.map((zone,i)=>{
      const end=i===count-1?(block+1)*zoneBlockLength:start+remaining[i]!+spare*weights[i]!/sum
      const core={...zone,start,end,length:end-start,peak:shapes[i]!}
      start=end
      return core
    })
    if(coarseCache.size>=12)coarseCache.delete(coarseCache.keys().next().value!)
    coarseCache.set(block,points)
    return points
  }
  const idOf=(block:number)=>block*zonesPerBlock
  function core(id:number){
    const block=Math.floor(id/zonesPerBlock)
    return cores(block)[id-idOf(block)]!
  }
  function boundary(id:number):ZoneBoundary{
    const right=core(id),left=core(id-1),radius=(left.peak+right.peak)/2
    // The portal shares a single section on both sides. It is never
    // narrower than both zones, even if the radius changes substantially.
    const half=600000+150000*unit(id,814)
    return {id,station:right.start,radius,half,leftTier:left.tier,rightTier:right.tier}
  }
  const zoneCache=new Map<number,HabitatZone>()
  function byId(id:number):HabitatZone{
    const known=zoneCache.get(id)
    if(known)return known
    const c=core(id),a=boundary(id),b=boundary(id+1)
    const lo=c.start+a.half,hi=c.end-b.half
    // Quintic interpolation has flat first and second derivatives at
    // each end and a peak unit slope of 1.875.
    const entry=Math.max(1500000,1.875*Math.abs(c.peak-a.radius)/maximumRadiusSlope)
    const exit=Math.max(1500000,1.875*Math.abs(c.peak-b.radius)/maximumRadiusSlope)
    const curveStart=id===0?Math.max(lo+1300000,Math.max(c.start+entry,lo)+960000):lo+1400000
    const curveEnd=hi-1400000
    const span=curveEnd-curveStart
    const curves:Curve[]=[]
    const style=unit(id,815)
    function curve(start:number,length:number,salt:number,requested:number){
      // A world-axial graph has locally stretched distance. Bound its
      // whole curvature by the second derivative, not its centreline
      // angle alone, and preserve room for land/water contact.
      const outer=Math.max(c.peak,a.radius,b.radius)*1.08+30000
      const tangentCap=maximumCurvatureRadius*length*maxSlopeOfBulge/(maxSecondDerivativeOfBulge*outer)
      const heading=Math.min(requested,Math.atan(tangentCap),maximumHeading)
      const orientation=tau*unit(id,salt)
      if(heading>.04)curves.push({start,length,heading,ex:Math.cos(orientation),ey:Math.sin(orientation),
        amplitude:Math.tan(heading)*length/maxSlopeOfBulge})
    }
    if(span>2000000&&(id===0||style>.17)){
      const target=id===0?(.64+.51*unit(id,816)):style>.86?maximumHeading:(.24+.78*unit(id,816))
      if(id!==0&&style>.43&&style<.65&&span>12500000){
        const first=.38+.19*unit(id,817)
        curve(curveStart,(span-900000)*first,821,target)
        curve(curveStart+(span-900000)*first+900000,(span-900000)*(1-first),822,target*.91)
      }else{
        const length=id===0?span:span*(.71+.29*unit(id,823))
        curve(curveStart+(span-length)*unit(id,824),length,820,target)
      }
    }
    const band=zoneSizeBands[c.tier]!
    const lower=.5*baselineZoneWidth*band.min,upper=.5*baselineZoneWidth*band.max
    const breath=(2*unit(id,825)-1)*Math.min(.08*c.peak,.5*(c.peak-lower),.5*(upper-c.peak))
    const twist=(2*unit(id,826)-1)*(id===0?(style>.89?1.22:.54):style>.73?1.44:.76)
    const result={...c,lo,hi,entry,exit,a,b,curves,breath,twist}
    if(zoneCache.size>=32)zoneCache.delete(zoneCache.keys().next().value!)
    zoneCache.set(id,result)
    return result
  }
  function chamber(z:number){
    const block=Math.floor(z/zoneBlockLength),zones=cores(block)
    let lo=0,hi=zones.length-1
    while(lo<hi){
      const mid=(lo+hi)>>1
      if(z<zones[mid]!.end)hi=mid
      else lo=mid+1
    }
    return byId(zones[lo]!.id)
  }
  function width(z:number,zone=chamber(z)){
    const into=z-zone.start,until=zone.end-z
    if(into<zone.entry){
      const t=clamp(into/zone.entry),span=zone.peak-zone.a.radius
      return {radius:zone.a.radius+span*ease(t),radiusSlope:span*slope(t)/zone.entry}
    }
    if(until<zone.exit){
      const t=clamp(until/zone.exit),span=zone.peak-zone.b.radius
      return {radius:zone.b.radius+span*ease(t),radiusSlope:-span*slope(t)/zone.exit}
    }
    const span=zone.length-zone.entry-zone.exit
    const t=clamp((into-zone.entry)/span),s=Math.sin(Math.PI*t),c=Math.cos(Math.PI*t)
    return {radius:zone.peak+zone.breath*s**4,radiusSlope:4*Math.PI*zone.breath*s**3*c/span}
  }
  function bend(z:number,zone=chamber(z)){
    for(const {start,length,ex,ey,amplitude} of zone.curves){
      if(z<=start||z>=start+length)continue
      const t=(z-start)/length,q=t*(1-t)
      const offset=64*amplitude*q**3
      const slope=192*amplitude*q*q*(1-2*t)/length
      const curvatureAxis=384*amplitude*q*((1-2*t)**2-q)/(length*length)
      return {ex,ey,offset,slope,curvatureAxis}
    }
    return {ex:0,ey:0,offset:0,slope:0,curvatureAxis:0}
  }
  const phase=tau*unit(0,827)
  function twistAt(z:number,zone=chamber(z)){
    const t=clamp((z-zone.start)/zone.length)
    return .34*Math.sin(z/7200000+phase)+.16*Math.sin(z/4300000+phase*.77)
      +zone.twist*Math.sin(Math.PI*t)**4
  }
  function gridDistance(z:number,zone=chamber(z)){
    return Math.min(z-zone.lo,zone.hi-z)
  }
  const first=byId(0)
  const home=Math.max(first.start+first.entry,first.lo)+480000
  return {byId,chamber,width,bend,twistAt,gridDistance,home}
}
