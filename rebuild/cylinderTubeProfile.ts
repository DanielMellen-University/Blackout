import { chamberSweeps,shortening,sweepFrame } from './habitat/chamberSweeps'
import { cylinderRadius } from './cylinderCoordinates'
import { hash } from './terrainNoise'

/** Legacy cylinder profiles for comparison links and survey pages. */
export type TubeMode='fixed'|'radius'|'bend'|'twist'
export type TubeVector=readonly [number,number,number]
export const tubeStationSpan=7_200_000
export const tubeMinimumDiameter=2*cylinderRadius
export const tubeMeanDiameter=4*cylinderRadius
export const tubeMaximumDiameter=8*cylinderRadius
const bendPeriod=6_400_000,tilt=.19,twistPeriod=4_800_000
const turn=2*Math.PI,omega=turn/bendPeriod,mu=Math.cos(tilt),nu=Math.sin(tilt)
const amplitude=nu/omega
export const tubeMaximumCurvature=nu*omega

export interface TubeSection {
  /** Station is actual centreline distance, even in curved mode. */
  station:number
  radius:number
  radiusSlope:number
  center:TubeVector
  tangent:TubeVector
  down:TubeVector
  right:TubeVector
}

export function createTubeProfile(seed:number,mode:TubeMode='radius'){
  const seeded=(x:number,salt:number)=>hash(x,salt,seed)/2**32
  const bendPhase=turn*seeded(0,0x4611),twistPhase=turn*seeded(0,0x832a)
  const splitOf=(block:number)=>tubeStationSpan*(.42+.16*seeded(block,0x75c3))
  function chamber(station:number){
    const block=Math.floor(station/tubeStationSpan),start=block*tubeStationSpan,z=station-start
    const split=splitOf(block)
    return z<split ? {start,length:split} : {start:start+split,length:tubeStationSpan-split}
  }
  function radiusAt(station:number){
    if(mode==='fixed')return cylinderRadius
    const bay=chamber(station),a=Math.PI*(station-bay.start)/bay.length
    const sine=Math.sin(a),s2=sine*sine
    // The mean of sin^4 is 3/8; the mean of sin^6 is 5/16.
    // Every chamber averages 2R regardless of its seeded length.
    return cylinderRadius*(1+s2*s2*(1+2*s2))
  }
  const twistAt=(station:number)=>mode==='twist'?.73*Math.sin(turn*(station%twistPeriod)/twistPeriod+twistPhase):0
  function section(station:number):TubeSection{
    const radius=radiusAt(station),bay=chamber(station)
    const a=Math.PI*(station-bay.start)/bay.length,s=Math.sin(a)
    const radiusSlope=mode==='fixed'?0:cylinderRadius*Math.PI*s*s*s*(4+12*s*s)*Math.cos(a)/bay.length
    if(mode==='fixed'||mode==='radius')return {station,radius,radiusSlope,
      center:[0,cylinderRadius,station],tangent:[0,0,1],down:[0,-1,0],right:[1,0,0]}
    const phase=omega*(station%bendPeriod)+bendPhase,x=Math.cos(phase),y=Math.sin(phase)
    const twist=twistAt(station)
    // Parallel transport removes the Frenet frame's unintended roll.
    // The optional additional twist rotates terrain, not the camera.
    const spin=(-mu*omega*station)%turn+twist,c=Math.cos(spin),g=Math.sin(spin)
    return {station,radius,radiusSlope,
      center:[amplitude*(y-Math.sin(bendPhase)),cylinderRadius+amplitude*(Math.cos(bendPhase)-x),mu*station],
      tangent:[nu*x,nu*y,mu],
      down:[y*c+mu*x*g,-x*c+mu*y*g,-nu*g],
      right:[-y*g+mu*x*c,x*g+mu*y*c,-nu*c]}
  }
  return {chamber,radiusAt,twistAt,section}
}

export function tubePoint(section:TubeSection,angle:number,elevation:number):TubeVector{
  const r=section.radius-elevation,c=r*Math.cos(angle),s=r*Math.sin(angle)
  const {center,down,right}=section
  return [center[0]+c*down[0]+s*right[0],center[1]+c*down[1]+s*right[1],center[2]+c*down[2]+s*right[2]]
}

// A knot is the centre of a seeded S-bend. Jitter stays below half
// the nominal spacing, so lookup is constant time even on a new continent.
export const habitatSpan=4_640_000
const projectionLoss=26500
const ease=(t:number)=>t*t*(3-2*t)

export function createHabitatProfile(seed:number){
  const phase=turn*hash(0,0x832a,seed)/2**32
  const unit=(id:number,salt:number)=>hash(id,salt,seed)/2**32
  function knot(id:number){
    const station=id===0?0:id*habitatSpan+(unit(id,21)-.5)*2_100_000
    const pinch=unit(id,22)
    const throat=pinch<.62?15000+15000*pinch/.62:30000+30000*(pinch-.62)/.38
    // Vary sharpness inversely with the inner radius. Every bend loses
    // exactly the same axial distance, avoiding any integrated drift.
    // A gentler, longer connector still consumes the same projection.
    const long=id!==0&&unit(id,26)<.28
    const angle=long?.42+.07*unit(id,35):.77-.27*pinch
    const leg=projectionLoss/(4*(1-Math.sin(angle)/angle))
    const turnRadius=leg/angle,bearing=turn*unit(id,24)
    return {id,station,throat,angle,leg,turnRadius,run:turnRadius*Math.sin(angle),
      ex:Math.cos(bearing),ey:Math.sin(bearing),roll:(unit(id,25)-.5)*3.6}
  }
  function region(id:number){
    const a=knot(id),b=knot(id+1),length=b.station-a.station
    const lo=a.station+2*a.leg,hi=b.station-2*b.leg
    const size=unit(id,27)
    // The departure bay has a broad level floor. Farther out the widest
    // chambers occur only where both transitions have room to develop.
    const peak=id===0?166000+unit(0,91)*50000:
      size>.86&&hi-lo>2700000?400000+350000*unit(id,29):
      size>.40?150000+250000*unit(id,29):60000+90000*unit(id,29)
    const span=hi-lo
    const entry=id===0?335000:span*(.22+.14*unit(id,30))
    const exit=span*(.23+.14*unit(id,31))
    const sweeps=chamberSweeps(id,seed,id===0?1120000:lo,hi,peak)
    return {id,a,b,start:a.station,length,lo,hi,entry,exit,peak,sweeps}
  }
  const cache:Array<ReturnType<typeof region>|undefined>=new Array(8)
  function byId(id:number){
    const cached=cache[id&7]
    if(cached?.id===id)return cached
    return cache[id&7]=region(id)
  }
  function chamber(z:number){
    const i=Math.floor(z/habitatSpan),bay=byId(i)
    return z<bay.start?byId(i-1):z>=bay.b.station?byId(i+1):bay
  }
  function radiusAt(z:number,bay=chamber(z)){
    if(z<bay.lo+bay.entry)return bay.a.throat+(bay.peak-bay.a.throat)*ease(Math.max(0,(z-bay.lo)/bay.entry))
    if(z>bay.hi-bay.exit)return bay.b.throat+(bay.peak-bay.b.throat)*ease(Math.max(0,(bay.hi-z)/bay.exit))
    return bay.peak
  }
  function twistAt(z:number,bay=chamber(z)){
    const base=.94*Math.sin(z/480000+phase)+.29*Math.sin(z/157000-phase)
    // An extra seeded rotation rises and falls smoothly in each neck.
    const end=z<bay.lo?bay.a:z>bay.hi?bay.b:null
    return end?base+end.roll*ease(1-Math.abs(z-end.station)/(2*end.leg)):base
  }
  function section(z:number):TubeSection{
    const bay=chamber(z),radius=radiusAt(z,bay)
    const twist=twistAt(z,bay),c=Math.cos(twist),s=Math.sin(twist)
    if(z>=bay.lo&&z<=bay.hi){
      const entering=z<bay.lo+bay.entry,span=entering?bay.entry:bay.exit
      const t=Math.min(1,(entering?z-bay.lo:bay.hi-z)/span)
      const gain=entering?bay.peak-bay.a.throat:bay.b.throat-bay.peak
      const {ex,ey,along,offset,sinA,cosA}=sweepFrame(bay.sweeps,z)
      const base=z-(bay.id+.5)*projectionLoss-shortening(bay.id,seed)
      return frame(gain*6*t*(1-t)/span,ex,ey,offset,base-along,sinA,cosA)
    }

    const {id,station,leg,angle,turnRadius,run,ex,ey}=z<bay.lo?bay.a:bay.b
    const d=z-station,dist=Math.abs(d),base=station-id*projectionLoss-shortening(id,seed)
    const inner=dist<leg,a=(inner?dist:2*leg-dist)/turnRadius
    const sinA=-Math.sign(d)*Math.sin(a),cosA=Math.cos(a)
    const offset=turnRadius*(inner?1-2*Math.cos(angle)+cosA:1-cosA)
    const along=Math.sign(d)*(inner?turnRadius*Math.sin(a):2*run-turnRadius*Math.sin(a))
    return frame(0,ex,ey,offset,base+along,sinA,cosA)

    function frame(radiusSlope:number,ex:number,ey:number,offset:number,axial:number,sinA:number,cosA:number):TubeSection{
      function rotate(x:number,y:number):TubeVector{
        const v=x*ex+y*ey
        return [x+ex*(cosA-1)*v,y+ey*(cosA-1)*v,-sinA*v]
      }
      return {station:z,radius,radiusSlope,center:[ex*offset,cylinderRadius+ey*offset,axial],
        tangent:[ex*sinA,ey*sinA,cosA],down:rotate(s,-c),right:rotate(c,s)}
    }
  }
  return {chamber,radiusAt,twistAt,section,byId}
}
