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

// The narrow connectors have four equal circular arcs. Their transverse
// offsets sum to zero, so any station can be evaluated independently.
export const habitatSpan=1_600_000
const throat=28000,leg=80000,angle=.68,turnRadius=leg/angle
const run=turnRadius*Math.sin(angle),loss=4*(leg-run)
const taper=465000

export function createHabitatProfile(seed:number){
  const phase=turn*hash(0,0x832a,seed)/2**32
  const twistAt=(z:number)=>.94*Math.sin(z/480000+phase)+.29*Math.sin(z/157000-phase)
  const chamber=(z:number)=>({start:Math.floor(z/habitatSpan)*habitatSpan,length:habitatSpan})
  const peak=(id:number)=>(id%2===0?166000:270000)+hash(id,91,seed)/2**32*50000
  function radiusAt(z:number){
    const id=Math.floor(z/habitatSpan),at=z-id*habitatSpan
    const distance=Math.min(at,habitatSpan-at)
    if(distance<=2*leg)return throat
    const t=Math.min(1,(distance-2*leg)/taper)
    return throat+(peak(id)-throat)*t*t*(3-2*t)
  }
  function section(z:number):TubeSection{
    const id=Math.floor(z/habitatSpan+.5),d=z-id*habitatSpan,dist=Math.abs(d)
    const bay=d<0?id-1:id,t=Math.min(1,Math.max(0,(dist-2*leg)/taper))
    const radius=radiusAt(z),radiusSlope=Math.sign(d)*(peak(bay)-throat)*6*t*(1-t)/taper
    const twist=twistAt(z),c=Math.cos(twist),s=Math.sin(twist)
    const base=id*(habitatSpan-loss)
    if(dist>=2*leg)return {station:z,radius,radiusSlope,
      center:[0,cylinderRadius,base+d-Math.sign(d)*loss/2],tangent:[0,0,1],
      down:[s,-c,0],right:[c,s,0]}

    const bearing=turn*hash(id,0xbad1,seed)/2**32,ex=Math.cos(bearing),ey=Math.sin(bearing)
    const inner=dist<leg,a=(inner?dist:2*leg-dist)/turnRadius
    const sinA=-Math.sign(d)*Math.sin(a),cosA=Math.cos(a)
    const offset=turnRadius*(inner?1-2*Math.cos(angle)+cosA:1-cosA)
    const along=Math.sign(d)*(inner?turnRadius*Math.sin(a):2*run-turnRadius*Math.sin(a))
    // Rotate the frame in the bend plane. The transverse perpendicular
    // stays fixed, so a turn never adds an unintended roll.
    function rotate(x:number,y:number):TubeVector{
      const v=x*ex+y*ey
      return [x+ex*(cosA-1)*v,y+ey*(cosA-1)*v,-sinA*v]
    }
    return {station:z,radius,radiusSlope,
      center:[ex*offset,cylinderRadius+ey*offset,base+along],
      tangent:[ex*sinA,ey*sinA,cosA],down:rotate(s,-c),right:rotate(c,s)}
  }
  return {chamber,radiusAt,twistAt,section}
}
