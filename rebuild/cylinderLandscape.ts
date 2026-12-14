import { circumference, cylinderLaunchYaw, cylinderStartArc, deltaArc, wrapArc } from './cylinderCoordinates'
import { hash, ramp } from './terrainNoise'

type WrappedField = (arc:number,axial:number,around:number,span:number,channel:number)=>number
const {abs,cos,floor,min,sin,tan}=Math
const watersheds=7, spacing=circumference/watersheds
const headingX=sin(cylinderLaunchYaw),headingZ=cos(cylinderLaunchYaw)
const launchSlope=tan(cylinderLaunchYaw)

/**
 * One periodic regional chart, independent of mesh/detail level.
 *
 * Watersheds own winding longitudinal waterways and upland floors. The
 * divides between them generate connected ranges; tributaries cut the
 * range from each valley upward rather than adding peaks to a noise map.
 * All fields use metres in the unrolled chart. Only the arc wraps.
 */
export function createCylinderLandscape(seed:number,n:WrappedField){
  const style=hash(seed,18,613)
  const side=style&1?1:-1
  const wetness=1-((style>>>16)&255)/255
  const phase=2*Math.PI*(style&65535)/65536
  const centers=new Float64Array(watersheds+1)
  const floors=new Float64Array(watersheds+1)
  const headlands=new Float64Array(watersheds+1)
  const branches=new Float64Array(watersheds)
  for(let i=0;i<watersheds;i++){
    const s=hash(i,21,seed+613)
    centers[i]=i*spacing+(i?spacing*.35*((s&1023)/1023-.5):0)
    floors[i]=((s>>>10)&1023)/1023
    headlands[i]=((s>>>20)&1023)/1023
    branches[i]=18100+11000*headlands[i]!
  }
  centers[watersheds]=circumference
  floors[watersheds]=floors[0]!
  headlands[watersheds]=headlands[0]!

  return function landscape(arc:number,z:number){
    // Fold the whole drainage map with overlapping tectonic wavelengths,
    // not independently offset tile borders or ridge patches.
    const drift=11700*n(arc,z,8,83200,1)+7100*n(arc,z,18,39400,2)+2700*n(arc,z,38,18800,3)
    const route=deltaArc(arc,cylinderStartArc)*headingZ-z*headingX
    const axial=deltaArc(arc,cylinderStartArc)*headingX+z*headingZ
    const departure=(1-ramp(48600,95000,abs(z)))*(1-ramp(20400,55000,abs(route)))
    const bend=(1770*(sin(z/9400+phase)-sin(phase))+800*(sin(z/3070+phase*.5)-sin(phase*.5)))
      *ramp(480,3350,abs(z))
    const localDrift=z*launchSlope+(side*1370+bend)/headingZ
    const coordinate=wrapArc(arc-cylinderStartArc-drift-(localDrift-drift)*departure)
    // Each basin is irregularly sized, including the pair across the
    // chart seam. This finds the two channels bracketing a sample.
    let sector=floor(coordinate/spacing)
    if(coordinate<centers[sector]!)sector--
    if(sector>=0&&coordinate>centers[sector+1]!)sector++
    const left=sector===-1?centers[watersheds-1]!-circumference:centers[sector]!
    const right=centers[sector+1]!
    const i=sector===-1?watersheds-1:sector
    const leftDistance=coordinate-left,rightDistance=right-coordinate
    const width=right-left,between=leftDistance/width
    const climate=n(arc,z,10,92700,4)+.36*n(arc,z,28,41600,5)
    const rock=n(arc,z,26,54900,6)+.39*n(arc,z,58,22700,7)
    const divide=.50+.11*rock
    const cross=between<divide?between/divide:(1-between)/(1-divide)
    const channelDistance=min(leftDistance,rightDistance)
    const lift=ramp(0.07,.66,rock+.38*climate)
    const nearby=(1-ramp(39000,112000,abs(axial)))*(1-ramp(12500,35000,abs(route)))
    const cold=wetness*nearby+(1-nearby)*ramp(-.61,.42,-climate)
    const channelKinds=floors[i]!+(floors[i+1]!-floors[i]!)*ramp(.14,.86,between)
    const channelBreadth=headlands[i]!+(headlands[i+1]!-headlands[i]!)*ramp(.14,.86,between)
    const tectonic=.71*n(arc,z,8,142000,15)+.29*n(arc,z,21,76900,16)

    // Large connected reaches stay wet, while a change of drainage
    // province slowly lifts the floor into a dry braided wash.
    const wetBasin=(1-ramp(.06,.42,climate+.40*channelKinds))
    const localReach=(1-ramp(51700,90000,abs(axial)))*(1-ramp(6900,20300,abs(route)))
    const broadBay=ramp(3300,8500,axial)*(1-ramp(15600,27300,axial))
    const basinBreadth=1850*wetBasin*ramp(.36,.78,channelBreadth)*ramp(-.34,.48,climate-.31*rock)
    const bankWidth=560+710*wetBasin+720*channelBreadth+560*ramp(-.36,.54,rock)+basinBreadth
    const wetReach=ramp(.43,.94,wetness)
    const inlandBay=(ramp(27000,35000,axial)-ramp(40500,53000,axial))*wetReach
    const outgoing=ramp(21000,32900,axial)*(1-ramp(44100,61500,axial))
    const startWidth=610+710*ramp(.40,.88,wetness)+broadBay*(100+2890*wetReach)
      +outgoing*620+inlandBay*(530+1810*ramp(-.36,.52,rock))
    const banks=bankWidth+(startWidth-bankWidth)*localReach
    const shore=channelDistance-banks
    const erodedBed=shore<0?-143*ramp(0,1270,-shore):64*ramp(0,1200,shore)+206*ramp(280,4370,shore)
    // A common near-water slope for the fine and mid mesh triangles.
    // Shore width changes with the reach; water never jumps between cells.
    const shoreSlope=1-ramp(365,810,abs(shore))
    const bed=erodedBed+(shore*.046-erodedBed)*shoreSlope
    // Repeated low muddy fans are landforms, not coast paint. Leave
    // the narrow waterline linear and the centre low enough to fly.
    const fans=.71*n(arc,z,159,8500,13)+.29*n(arc,z,349,3600,14)
    const levees=ramp(100,550,shore)*(1-ramp(2150,7200,shore))
    const fanTone=ramp(-.37,.56,fans+.29*rock)
    // Keep the old launch tangent over the shallow side of the fans
    // after the initial climb room; the banks stay raised to either side.
    const flyway=(1-ramp(1450,4020,abs(route)))*ramp(21700,28900,abs(axial))
      *(1-ramp(44500,55000,abs(axial)))
    const lowFans=levees*(24+252*fanTone*(1-.71*flyway))
    const raised=(1-localReach)*(170+2700*lift)*ramp(.19,.49,climate+.36*channelKinds)
    const bank=bed+raised+lowFans

    // Low start is a genuine floodplain inside the main watershed. It
    // follows the launch tangent at production speed and widens early
    // without inserting a ledge when the valley rejoins the rest.
    const openRoute=(1-ramp(4200,10100,abs(route)))*(1-ramp(48200,65600,abs(axial)))
    const foothold=1-openRoute
    const openFoothills=ramp(980,6550,channelDistance)
    if(openFoothills===0||foothold===0)return bank
    const flank=ramp(.10,.57,cross)
    const ridge=ramp(.26,.96,cross)
    const overburden=ramp(.15,.87,cross)
    const broadSpines=n(arc,z,64,16400,8)+.41*n(arc,z,128,8110,9)
    const grain=n(arc,z,218,4370,10)+.41*n(arc,z,478,2140,11)
    const grit=n(arc,z,1056,1210,12)
    // Distinct orogenic provinces: some broad divides carry alpine
    // ranges, others hold eroded uplands instead of universal snow peaks.
    const rangeStrength=.62+.62*ramp(-.43,.44,tectonic+.43*rock+.12*climate)
    const uplift=rangeStrength*(7240+8960*ramp(-.55,.59,rock+.52*climate)+3150*lift)
      *(.66+.34*ramp(-.63,.54,broadSpines+.30*rock))
    const taper=ramp(.14,.28,cross+.045*rock)*(1-ramp(.45,.64,cross+.045*rock))
    const lowerBenches=taper*(230+1610*ramp(-.36,.50,fans+.46*broadSpines))
    const raisedShoulders=(980+1730*ramp(-.55,.54,rock))*flank+lowerBenches
    const glacial=(.37+.37*cold)*ridge+(1.-(.37+.37*cold))*ramp(.15,.88,cross)
    // Dry escarpments retain wide tables; colder broad valleys open
    // hanging benches below their sharper alpine divides.
    const table=ramp(.22,.55,cross)*(.62+.38*ramp(.50,.97,cross))
    const tableland=(1-cold)*ramp(.03,.56,rock+.29*climate)*.82
    const rangeShape=glacial+(table-glacial)*tableland

    const branchSpan=branches[i]!
    const bankSign=between<divide?1:-1
    const branchCoord=z-(2900+7200*headlands[i]!)*bankSign*cross
      -3100*rock*cross*cross+440*grain*cross
    const reach=floor(branchCoord/branchSpan)
    const reachHash=hash(i,reach,seed+941)
    const outlet=(.36+.29*(reachHash&255)/255+(.065*cold)*cross)*branchSpan
    const reachPosition=branchCoord-reach*branchSpan
    // A tributary belongs to a unique reach. Smoothly end its cut
    // at both boundaries even when the glacial shoulders are wide.
    const reachFade=ramp(0,.108*branchSpan,reachPosition)*(1-ramp(.884*branchSpan,branchSpan,reachPosition))
    const dist=abs(reachPosition-outlet)
    const neck=1000+(reachHash>>>8&255)*5.3+1160*cold
    const canyon=(1-ramp(neck*.31,neck*2.10,dist))*ramp(.08,.32,cross)*(1-ramp(.70,.98,cross))
    const branchDist=abs(reachPosition-outlet-(3890+1230*rock)*cross*cross)
    const fork=(1-ramp(neck*.19,neck*.94,branchDist))*ramp(.24,.45,cross)*(1-ramp(.78,.99,cross))
    const dissect=1-reachFade*((.28+.22*cold)*canyon+(.11+.10*cold)*fork)
    const ribs=overburden*(820*broadSpines+405*grain+69*grit)
    const rises=(raisedShoulders+uplift*rangeShape+ribs)*dissect*openFoothills*foothold
    return bank+rises
  }
}
