import { cylinderColumns,cylinderRadius,cylinderStep,deltaArc,wrapArc,circumference } from './cylinderCoordinates'
import { createCylinderTerrain,wrappedNoise } from './cylinderTerrain'
import type { TubeProfile } from './cylinderTubeSurface'
import { hash,ramp } from './terrainNoise'

const km=1000,span=580*km,turn=2*Math.PI
const {abs,floor,max,min,sin}=Math
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const clamp=(a:number)=>max(0,min(1,a))
// The jet is still limited to 8.5 km from the axis. Leave at least a
// further 10 km to reach the terrain over a broad crest, including seams.
export const tubeRockAxisReserve=18_500
export const tubeSurfaceHabitat=['water','coastal','wet-valley','meadow','badland','canyon','alpine','summit'] as const
export type TubeSurfaceHabitat=(typeof tubeSurfaceHabitat)[number]

/** Shared landform sampler used by both shoreline geometry and collision. */
export function createTubeLandscape(seed:number,profile:TubeProfile){
  const lowlands=createCylinderTerrain(seed)
  const unit=(cell:number,salt:number)=>hash(cell,salt,seed)/2**32
  const terracePhase=turn*unit(0,0xe51d),terraceDrift=turn*unit(0,0x5e9c)
  const rangeCache=new Map<number,ReturnType<typeof range>>()
  function range(id:number){
    const tilt=unit(id,0x348b),large=unit(id,0xc71b)>.57
    return {
      center:circumference*unit(id,0x9145),
      rift:circumference*unit(id,0x1bdf),
      station:(id+.43+.12*unit(id,0x9471))*span,
      reach:km*(209+23*unit(id,0x3d0a)),
      feet:km*(large?112+24*unit(id,0x114f):79+23*unit(id,0x114f)),
      left:mix(.62,.93,tilt),right:mix(1.21,.96,tilt),
      phase:turn*unit(id,0x1721),
      rise:km*(large?81+24*unit(id,0x1481):42+29*unit(id,0x1481)),
      pass:km*(45+71*unit(id,0x7917)),
      canyon:19*km+9*km*unit(id,0x4a29)
    }
  }
  function getRange(id:number){
    const hit=rangeCache.get(id)
    if(hit)return hit
    if(rangeCache.size===32)rangeCache.delete(rangeCache.keys().next().value!)
    const r=range(id);rangeCache.set(id,r);return r
  }
  function section(row:number){
    const z=row*cylinderStep,id=floor(z/span),r=getRange(id)
    const radius=profile.radiusAt(z),offset=z-r.station,t=offset/r.reach
    const broad=1-ramp(.12,1,abs(t))
    const center=r.center+22*km*sin(t*1.85+r.phase)+10*km*t
    const river=r.rift+24*km*sin(t*2.05+r.phase+.8)+9*km*sin(t*3.4-r.phase)
    // Benches cross a whole region; never reset their height at a range
    // boundary even though the individual ridge envelopes end there.
    return {row,z,r,radius,offset,broad,center,river,
      wide:ramp(71*km,140*km,radius),maximum:radius-tubeRockAxisReserve,
      plateau:.64*sin(z/(117*km)+terracePhase)+.36*sin(z/(241*km)+terraceDrift)}
  }
  const sections:Array<ReturnType<typeof section>|undefined>=new Array(32)
  function at(row:number){
    const k=hash(row,0x1852,seed)&31,last=sections[k]
    if(last?.row===row)return last
    return sections[k]=section(row)
  }
  const diagnose=new Float32Array(3)
  // Suppress old one-cell spurs when a massif crosses a narrow drainage.
  // Filter only the dry foundation; never smooth the wet signed boundary.
  // The same fixed, wrapped support is used in close and distant tiles.
  const banks=64,lateral=cylinderColumns/banks,axial=1792
  const blurredSlots=4096,slotX=new Int32Array(blurredSlots).fill(-1),slotZ=new Float64Array(blurredSlots)
  const slotHeight=new Float32Array(blurredSlots),bankProbe=new Float32Array(3)
  function bank(i:number,j:number){
    const x=i&(banks-1),k=hash(x,j,0x19b9)&(blurredSlots-1)
    if(slotX[k]!==x||slotZ[k]!==j){
      lowlands.renderSample(x*lateral,j*axial,bankProbe,0)
      slotHeight[k]=max(-6500,bankProbe[0]!-bankProbe[2]!)
      slotX[k]=x;slotZ[k]=j
    }
    return slotHeight[k]!
  }
  function valleyContext(i:number,j:number){
    const x=i/lateral-.5,y=j/axial-.5,u=floor(x),v=floor(y),tx=x-u,ty=y-v
    const ax=.5*(1-tx)**2,bx=.75-(tx-.5)**2,cx=.5*tx*tx
    const ay=.5*(1-ty)**2,by=.75-(ty-.5)**2,cy=.5*ty*ty
    return ay*(ax*bank(u,v)+bx*bank(u+1,v)+cx*bank(u+2,v))
      +by*(ax*bank(u,v+1)+bx*bank(u+1,v+1)+cx*bank(u+2,v+1))
      +cy*(ax*bank(u,v+2)+bx*bank(u+1,v+2)+cx*bank(u+2,v+2))
  }
  let lastHabitat:TubeSurfaceHabitat='water'
  function renderSample(i:number,j:number,out:Float32Array,k:number){
    lowlands.renderSample(i,j,out,k)
    const original=out[k]!,weather=out[k+1]!,water=out[k+2]!,above=original-water
    if(above<=95){lastHabitat=above<=0?'water':'coastal';return}
    const u=wrapArc(i*cylinderStep),s=at(j)
    // Two slow correlated fields create regions and shoulder folds;
    // the tallest relief comes from wide fronts, not magnified noise.
    const country=wrappedNoise(u,s.z,9,310*km,seed+4177)
    const hills=wrappedNoise(u,s.z,25,68*km,seed+3119)
    const wet=1-ramp(.29,.70,weather),dry=ramp(.43,.83,weather)
    const floorFade=ramp(95,5900,above)
    const across=deltaArc(u,s.center)*s.radius/cylinderRadius
    const side=across<0?s.r.left:s.r.right
    const width=s.r.feet*side*(.97+.11*s.plateau)
    const flank=1-ramp(.17,1,abs(across)/width)
    const summit=1-ramp(.10,.65,abs(across+(across<0?-1:1)*width*.065)/width)
    const saddle1=1-ramp(14*km,88*km,abs(s.offset+s.r.pass+.19*across))
    const saddle2=1-ramp(12*km,73*km,abs(s.offset-s.r.pass*.53-.13*across))
    const pass=max(saddle1,.86*saddle2)
    const ridge=s.broad*(flank*.76+summit*.24)*(1-.51*pass)
    const lowPass=valleyContext(i,j),dryFoot=ramp(1100,12_000,lowPass)
    const rounded=mix(above,max(780,lowPass),floorFade*mix(.43,.77,ridge))
    const belowWide=mix(.24,1,s.wide),bedGain=rounded*(1.24+.29*ramp(-.16,.51,country))
    const alpine=s.r.rise*belowWide*ridge*mix(.52,1,dryFoot)*(1+.12*s.wide*dryFoot)
    // Upland benches transition into wide rolling grasslands, leaving
    // short shelves and long flats instead of repeating the same roughness.
    const meadow=ramp(.27,.79,(1-ramp(.105,.40,abs(country+.16*wet)))*(1-ramp(.10,.46,ridge))
      *ramp(.12,.46,wet+.25*dry))
    const shelf=ramp(.10,.53,country)*(1-ramp(.17,.55,ridge))
    const roundHills=km*(5.6+2.7*hills+1.7*country)
    let bed=mix(bedGain+km*(8.5+4.1*s.plateau)*shelf,roundHills,meadow*.98)
    // A gently sinuous canyon cuts dry country in an entirely different
    // direction from the spine. It has a broad floor, stepped sides and
    // daylight at either end; it doesn't slice the tallest massifs.
    const acrossRiver=deltaArc(u,s.river)*s.radius/cylinderRadius
    const canyonCore=1-ramp(s.r.canyon*.53,s.r.canyon*1.87,abs(acrossRiver))
    const canyon=canyonCore*s.broad*dry*(1-ramp(.25,.60,ridge))
    const terraces=ramp(s.r.canyon*.38,s.r.canyon*1.22,abs(acrossRiver))
    const riftFloor=km*(2.0+1.42*s.plateau+2.1*terraces+.6*hills)
    bed=mix(bed,max(550,min(bed,riftFloor)),canyon*.96)
    // Do not lift any submerged cells or pull shore edges across banks.
    // A low fan approaches the original shared drainage near water. High
    // relief needs a much longer run-up than a low foothill; using one
    // near-bank mask for both could jump tens of km in one triangle.
    const alpineToe=ramp(95,18*km,above)
    const grade=mix(above,max(680,bed),floorFade)+alpine*alpineToe*(1-canyon*.96)
    const crest=water+grade,soft=s.maximum-5_500
    out[k]=crest<=soft?crest:soft+5_500*(1-Math.exp((soft-crest)/5_500))
    // Rain cooled windward saddles, dry exposed rock on the lee slope.
    // This remains one continuously interpolated material channel.
    const rain=ramp(.22,.66,ridge)*mix(-.11,.07,ramp(-.22*width,.26*width,across))
      -.13*wet*(1-ramp(.2*km,4.5*km,above))
    out[k+1]=clamp(weather+.10*country+rain)
    lastHabitat=out[k]!>35*km?'summit':alpine>11*km?'alpine':canyon>.52?'canyon':
      dry>.46?'badland':meadow>.44?'meadow':wet>.54?'wet-valley':above<900?'coastal':'meadow'
  }
  function habitatAt(arc:number,z:number){
    renderSample(Math.round(arc/cylinderStep),Math.round(z/cylinderStep),diagnose,0)
    return {habitat:lastHabitat,height:diagnose[0]!,aridity:diagnose[1]!,waterLevel:diagnose[2]!}
  }
  return {renderSample,habitatAt,launchArc:lowlands.launchArc}
}
