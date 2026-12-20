import { createZoneLayout } from './habitat/zoneLayout'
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
  /** Seam coordinate. Regional bends use a world-axial station. */
  station:number
  radius:number
  radiusSlope:number
  /** Optional metric for the regional chart's closest-section solve. */
  stationScale?:number
  tangentSlope?:TubeVector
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

export function createHabitatProfile(seed:number){
  const layout=createZoneLayout(seed)
  const {chamber,byId,twistAt,width,bend,gridDistance,home}=layout
  const radiusAt=(z:number,bay=chamber(z))=>width(z,bay).radius
  function section(z:number):TubeSection{
    const bay=chamber(z),{radius,radiusSlope}=width(z,bay)
    const twist=twistAt(z,bay),c=Math.cos(twist),s=Math.sin(twist)
    const {ex,ey,offset,slope,curvatureAxis}=bend(z,bay)
    const scale=Math.hypot(1,slope),cosA=1/scale,sinA=slope*cosA
    const angleSlope=curvatureAxis*cosA*cosA
    // Rotate around this bend's plane normal, not around +Z. The frame
    // comes back to the common base at both ends, independently of shell twist.
    function rotate(x:number,y:number):TubeVector{
      const v=x*ex+y*ey
      return [x+ex*(cosA-1)*v,y+ey*(cosA-1)*v,-sinA*v]
    }
    return {station:z,radius,radiusSlope,stationScale:scale,
      tangentSlope:[ex*cosA*angleSlope,ey*cosA*angleSlope,-sinA*angleSlope],
      center:[ex*offset,cylinderRadius+ey*offset,z],
      tangent:[ex*sinA,ey*sinA,cosA],down:rotate(s,-c),right:rotate(c,s)}
  }
  return {chamber,radiusAt,twistAt,section,byId,gridDistance,home}
}
