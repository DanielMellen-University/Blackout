import { geographyRow,geographyBed } from './habitat/regionalGeography'
import { catchment,coastAngle,coastline,oceanSurvey } from './habitat/chamberWater'
import type { createHabitatProfile } from './cylinderTubeProfile'
import { biome,landform,reliefRow } from './habitat/chamberRelief'
import { climateAt,climateFor,climateProgress } from './habitat/zoneClimate'
import { dryTerrainMaterial,reliefScale,zoneLandform } from './habitat/zoneLandforms'
import { galleryBed,galleryBoundary,galleryPlan,galleryVisibility } from './habitat/transferGallery'
import { landmarkHeight,landmarkPlan } from './habitat/zoneLandmarks'
import { departureLandform,departureMaterial,departureRoute,routeRow } from './habitat/departureRoutes'
import { planRegionalPasses,regionalPassAt,regionalPassBed } from './habitat/regionalRoutes'
import { circumference,cylinderRadius,cylinderStep,deltaArc,wrapArc } from './cylinderCoordinates'
import { impactHeight,impactRow,provinceHeight,terrace } from './cylinderTubeGeology'
import { passRow,shapePass } from './cylinderTubePasses'
import { wrappedNoise } from './cylinderTerrain'
import type { TubeProfile } from './cylinderTubeSurface'
import { hash,ramp } from './terrainNoise'

const {abs,cos,max,min,sin}=Math
const turn=2*Math.PI
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const clamp=(v:number)=>max(0,min(1,v))
const band=(value:number,center:number,width:number)=>1-ramp(0,width,abs(value-center))
export const tubeRockAxisReserve=12000

// Ordered from cold ocean to hot desert. The same continuous coordinate
// drives both the shape of each province and its material in the shader.
export const provinces=[
  {name:'glacier',soil:0x8cbec6,stone:0x355670,snow:9500},
  {name:'fjord',soil:0x387e70,stone:0x324b63,snow:24800},
  {name:'highland',soil:0x819e43,stone:0x535961,snow:38500},
  {name:'karst',soil:0x349964,stone:0x637973,snow:55000},
  // The lower grass treads stay distinct from the crest on wide shelves.
  {name:'prairie',soil:0xb1b64f,stone:0x857359,snow:112000},
  // Wide basalt rims now rise hundreds of kilometres; keep their
  // recognizable dark shoulders below the snow on the highest crowns.
  {name:'basalt',soil:0x67566a,stone:0x39364a,snow:168000},
  {name:'canyon',soil:0xd8733e,stone:0x9d422f,snow:73500},
  {name:'salt-pan',soil:0xe9dcb9,stone:0xb98470,snow:87500},
  {name:'dunes',soil:0xf2ba62,stone:0xb36639,snow:99000}
] as const

/** A longitudinal rift wanders through the shell. Distances across it
 * are in metres on the local wall, even in the narrowest chambers. */
export function createTubeLandscape(seed:number,profile:TubeProfile){
  const phase=(salt:number)=>turn*hash(0,salt,seed)/2**32
  const origin=phase(60),drift=phase(82),weather=phase(70),wind=phase(91)
  const handed=hash(0,13,seed)&1?1:-1
  const home='home' in profile&&typeof profile.home==='number'?profile.home:688000
  const launchArc=wrapArc((origin-profile.twistAt(home))*cylinderRadius)
  const ocean='byId' in profile?oceanSurvey(profile as ReturnType<typeof createHabitatProfile>,seed,launchArc,home):()=>null
  const period=260000+90000*hash(0,20,seed)/2**32

  const habitat='byId' in profile?profile as ReturnType<typeof createHabitatProfile>:null
  const regional=new Map<number,ReturnType<typeof planRegionalPasses>>()
  function gridWeight(z:number){
    return habitat?galleryVisibility(galleryBoundary(habitat.chamber(z),z),z):0
  }
  function section(z:number){
    const radius=profile.radiusAt(z),d=z-home
    // Start in the wide mouth. The first blind spur comes after the
    // departure survey, then successive bends reverse every few seconds.
    const mouth=1-ramp(85000,170000,abs(d))
    const natural=habitat?.chamber(z)??null
    const peak=natural?.peak??radius
    // Only the established departure survey retains its local terrain.
    const styleWidth=natural?[105000,172000,240000,325000,385000,470000][natural.tier]!:peak
    const narrow=natural?1-ramp(0,2,natural.tier):1-ramp(32000,105000,radius)
    const type=biome(seed,natural?.id??0,styleWidth)
    const twist=profile.twistAt(z)
    const wave=turn*(d-104000)/period
    const meander=handed*(34000*sin(wave)+11000*sin(1.63*wave+.4))
    const sweep=.70*sin(d/303000+drift)+.32*sin(d/158000+wind)
    const gorge=mix(meander/radius+sweep*ramp(145000,450000,abs(d)),
      .035*sin(d/27500),mouth)
    // Lead the terrain into the turn over several hundred kilometres.
    // The low valley and the high pass need not bend in the same plane.
    const swing=(.34+.32*sin(weather))*sin(d/367000+drift)+.27*cos(d/189000+wind)
    const bend=mix(gorge,swing,ramp(330000,650000,abs(d)))
    const arc=wrapArc((origin-twist+bend)*cylinderRadius)
    const site=natural?ocean(natural.id):null
    const lake=ramp(-.52,.72,sin(z/103000+wind)+.43*sin(z/45000+weather))
    const climateZone=natural?climateFor(seed,natural.id,natural.tier):null
    const progress=natural?climateProgress(natural,z):0
    const terrainScale=reliefScale(radius,natural?.tier??0)
    const gate=natural?galleryBoundary(natural,z):null
    // Keep over four seconds of proven approach and exit terrain at
    // the travel cap. Higher native landforms arrive after the gallery.
    const hold=gate?max(1_460_000,gate.half*1.40):0
    const sculpt=gate?ramp(hold,hold+850000,abs(z-gate.station)):1
    const plateauSculpt=sculpt*ramp(1_850_000,2_620_000,abs(d))
    let gallery=null
    if(gate&&abs(z-gate.station)<gate.half*1.20){
      const left=habitat!.byId(gate.id-1),right=habitat!.byId(gate.id)
      gallery={plan:galleryPlan(seed,gate),t:ramp(-gate.half,gate.half,z-gate.station),
        l:{climate:climateFor(seed,left.id,left.tier),progress:climateProgress(left,z),tier:left.tier,scale:reliefScale(radius,left.tier)},
        r:{climate:climateFor(seed,right.id,right.tier),progress:climateProgress(right,z),tier:right.tier,scale:reliefScale(radius,right.tier)}}
    }
    const feature=natural&&climateZone&&!gallery&&!site?landmarkPlan(seed,natural,climateZone):null
    const landmark=feature&&abs(z-feature.middle)<feature.half?feature:null
    let pass=null
    if(natural&&climateZone&&!gallery){
      let plans=regional.get(natural.id)
      if(!plans){
        plans=planRegionalPasses(seed,natural,climateZone.family,home,origin)
        if(regional.size>=16)regional.delete(regional.keys().next().value!)
        regional.set(natural.id,plans)
      }
      pass=regionalPassAt(plans,z)
    }
    const passWeight=(feature?ramp(feature.half*.83,feature.half*1.25,abs(z-feature.middle)):1)
      *(site?ramp(site.half+390000,site.half+750000,abs(z-site.mid)):1)
    const departurePlan=natural?.id===0&&climateZone&&d>=-355000&&d<1900000?departureRoute(seed,climateZone.family,peak):null
    const departure=departurePlan?routeRow(departurePlan,d):null
    return {geography:natural?geographyRow(seed,z,radius,natural.tier):null,z,site,lake,type,peak,styleWidth,twist,radius,climateZone,progress,terrainScale,sculpt,plateauSculpt,tier:natural?.tier??0,gallery,landmark,pass,passWeight,departure,departurePlan,departureDistance:d,region:reliefRow(z,seed),launch:wrapArc((origin-twist)*cylinderRadius),arc,branch:passRow(seed,d,radius,arc,bend,handed),mouth,narrow,scale:radius/cylinderRadius,impact:impactRow(z,seed),
      // Keep mountains navigable when the habitat opens hundreds of
      // kilometres wider than the original chamber.
      riseScale:radius<=230000?1:Math.sqrt(230000/radius),
      width:(12300+3250*sin(d/41000+wind)+2300*cos(d/25300+drift)+mouth*11200)*(1-.54*narrow),
      relief:radius-min(18500,tubeRockAxisReserve+.4*(radius-15000)),
      climate:.5+.33*sin(d/121000+weather)+.16*cos(d/245000+wind),
      sea:sin(d/78000+wind)+.45*sin(d/36000+drift),
      saddle:sin(d/62500+drift)*.5+.5,
      fork:wrapArc(arc+circumference*(.39+.19*sin(d/142000+wind)+.12*sin(d/81000+weather)))}
  }
  // Builders visit an entire row at a time. Cache only a few recent stations.
  const cache:Array<ReturnType<typeof section>|undefined>=new Array(16)
  function at(row:number){
    const slot=hash(row,17,seed)&15,found=cache[slot],z=row*cylinderStep
    if(found?.z===z)return found
    return cache[slot]=section(z)
  }
  function departureTerrain(s:ReturnType<typeof section>,u:number,z:number,mass:number,fold:number,cut:number,rain:number){
    // Preserve the flight-tested initial saddle, then use a broad
    // palette with local soil variations within one chamber climate.
    const departure=1-ramp(290000,460000,abs(z-home))
    const old=clamp(s.climate+.54*rain+.18*mass+.034*cut)
    const climate=clamp((s.type+.22*rain+.12*mass+.07*cut)/8)
    const zone=mix(climate,old,departure)*(provinces.length-1)
    const ice=1-ramp(.2,1.8,zone),limestone=band(zone,3,1.2)
    const lava=band(zone,5,1),red=band(zone,6,1.1)
    const salt=band(zone,7,1),sand=ramp(7,8,zone)
    const fjord=band(zone,1,1.5),prairie=band(zone,4,.95)
    const shore=fjord+.52*limestone+.45*salt
    const angle=turn*u/circumference
    const ridge=1-abs(fold+.38*mass)
    const bench=ramp(-.19,.13,mass+.38*fold)+.42*ramp(.20,.48,fold)
    const dune=sin(angle*14+z/9100+3*mass+2*fold)
    const tide=1-ramp(.06,.38,abs(sin(angle*8+z/57400+1.9*mass+.52*cut)))
    let country=provinceHeight(zone,u,z,mass,fold,cut,wind)
    if(s.impact)country=impactHeight(s.impact,u,s.scale,country,cut)

    // Broken paired escarpments: stagger the two walls, interrupt them
    // with transverse passes, and open a second flooded valley beyond.
    const x=deltaArc(u,s.arc)*s.scale,across=abs(x)
    const edge=s.width*(1+.32*fold+.19*cut)
    const toeSpan=(24500+14000*ice+10500*s.mouth+8100*prairie-10800*red)*(1-.57*s.narrow)
    const shoulder=ramp(edge,edge+toeSpan,across)
    const toe=mix(shoulder,terrace(shoulder,3),red)
    const rim=1-ramp(38000,94000+mass*28000,across)
    const spur=ramp(-.33,.39,fold+.55*mass+.31*cut)
    const pass=ramp(-.42,.06,mass+.48*fold+.24*cut)
    const crag=.22+.17*spur+.15*ridge+.09*cut+.10*red*bench
    const wall=mix(crag,.14+.80*max(0,country),.46+.27*limestone)
      *mix(.36,1,pass)*(1-.35*sand-.29*prairie)
    // The entry opens onto the far wall before the relief closes in.
    // Preserve the full massifs away from the rift, even at departure.
    const apron=1-ramp(43000,142000,across)
    const rise=mix(1,.53-.27*s.mouth+.45*s.narrow,apron)
    const divide=mix(country,max(country,wall),rim)*rise*s.riseScale
    const fork=abs(deltaArc(u,s.fork)*s.scale+7300*fold)
    const inlet=1-ramp(4200,28600+24000*shore,fork)
    const channel=3700+3600*s.sea-6400*shore+2000*fold+1250*cut-4100*tide*fjord+1800*dune*sand
    const shelf=channel+(1-s.mouth)*s.saddle*s.saddle*(8100+6300*lava)
    const floorHeight=(shelf+3300*ramp(1800,edge,across)+1400*red*bench)*(1-.62*s.narrow)
    // Keep the departure gorge and its two tested routes local to the
    // launch. Elsewhere let the lower flank fall away into open ground.
    // Open the departure into the native biome instead of imposing the
    // same steep cut on plains, salt pans, glaciers and flooded valleys.
    const gorgeWeight=[.28,.14,.36,1,0,1,.8,0,.08][s.type]!
    const approach=departure*gorgeWeight
      *(1-ramp(40000,94000,abs(deltaArc(u,s.launch)*s.scale)))
    const ground=landform(s.region,angle+s.twist,z,s.relief,mass,fold,cut,country,s.type,s.styleWidth)
    const width=max(edge,[.15,.085,.11,.055,.18,.055,.068,.24,.105][s.type]!*s.peak)
    const passage=ramp(width,width+toeSpan+max(37000,.12*s.peak),across)
    const route=mix(min(ground,floorHeight),ground,passage)
    const bed=mix(route,mix(floorHeight,divide*s.relief,toe),approach)
    const wet=ramp(.12,.66,1-climate+.18*rain-.15*sand)
    const stream=catchment(bed,across,wet,s.lake,fjord,ice,mass,fold,cut)
    const basin=catchment(stream,fork,wet,1-s.lake,fjord,ice,mass,fold,cut)
    const drainage=mix(basin,mix(bed,min(bed,channel-3900+fork*.14),inlet),approach)
    const valley=s.branch?shapePass(s.branch,u,s.scale,drainage,fold,cut):drainage
    // Where the climbing branch rejoins, cut a short natural saddle.
    // Both banks continue into the slope, with no longitudinal deck.
    const rejoin=band(z-home,270000,92000)*band(deltaArc(u,s.launch)*s.scale,0,34000)
    const saddleBed=mix(valley,min(valley,15800+2200*fold),rejoin)
    // At the 360 km/s travel cap a clear 1,080 km gives three seconds.
    // Lower the centre-line departure floor, not the surrounding peaks;
    // the broader shoulder opens the next region before it gets busy.
    const lead=(1-ramp(910000,1210000,abs(z-home)))
      *(1-ramp(28000,107000,abs(deltaArc(u,s.launch)*s.scale)))
    const passBed=mix(saddleBed,min(saddleBed,11000+1600*fold+1100*mass),lead)
    return {bed:passBed,climate}
  }
  function renderSample(i:number,j:number,out:Float32Array,k:number){
    const u=wrapArc(i*cylinderStep),s=at(j),z=s.z
    const mass=wrappedNoise(u,z,10,118000,seed+101)
    const fold=wrappedNoise(u+mass*7600,z,26,47800,seed+102)
    const cut=wrappedNoise(u+fold*2600,z,60,21700,seed+103)
    const rain=wrappedNoise(u,z,8,183000,seed+104)
    const angle=turn*u/circumference+s.twist
    const across=abs(deltaArc(u,s.launch)*s.scale)
    // Preserve an already tested departure path, not a repeating canyon:
    // only the near end of one founding valley uses the earlier bed.
    const keepDeparture=s.climateZone?(1-ramp(920000,1420000,abs(z-home)))
      *(1-ramp(32000,136000,across)):1
    let bed=0,material=0
    if(s.climateZone&&keepDeparture<1){
      const g=s.gallery
      const c1=g&&g.t<1?g.l:null,c2=g&&g.t>0?g.r:null
      const primary=c1??c2,secondary=c1&&c2?c2:null
      const climate=primary?.climate??s.climateZone
      const c=climateAt(climate,primary?.progress??s.progress,angle,mass)
      bed=nativeBed(c,climate.phase,primary?.tier??s.tier,primary?.scale??s.terrainScale)
      material=c/8
      if(secondary){
        const c=climateAt(secondary.climate,secondary.progress,angle,mass)
        bed=mix(bed,nativeBed(c,secondary.climate.phase,secondary.tier,secondary.scale),g!.t)
        material=mix(material,c/8,g!.t)
      }
    }
    function nativeBed(c:number,phase:number,tier:number,scale:ReturnType<typeof reliefScale>){
      const first=Math.floor(c),fraction=c-first
      const a=zoneLandform(first,angle,z,s.radius,tier,phase,scale,mass,fold,cut,first===4||first===5?s.plateauSculpt:s.sculpt)
      const b=fraction>0?zoneLandform(first+1,angle,z,s.radius,tier,phase,scale,mass,fold,cut,first===3||first===4?s.plateauSculpt:s.sculpt):a
      const original=mix(a,b,fraction)
      if(!s.geography||s.sculpt===0)return original
      const regional=geographyBed(s.geography,angle,c,mass,fold,cut,original)
      // Grassland preserves its broad floodplain; it is not replaced by
      // an isolated peak in the middle of an otherwise connected valley.
      const floodplain=(1-ramp(.85,1.55,Math.abs(c-4)))*(1-ramp(32000,75000,original))
      return mix(original,mix(regional,min(regional,original),floodplain),s.sculpt)
    }
    if(keepDeparture>0){
      const local=departureTerrain(s,u,z,mass,fold,cut,rain)
      bed=mix(bed,local.bed,keepDeparture)
      material=mix(material,local.climate,keepDeparture)
    }
    const land=s.landmark?mix(landmarkHeight(s.landmark,z,angle,s.radius,bed,fold),bed,keepDeparture):bed
    const cross=deltaArc(u,s.launch)*s.scale
    const regionalRelief=s.pass&&s.passWeight>0?mix(land,regionalPassBed(s.pass,z,angle,s.radius,land,mass,fold,s.sculpt),s.passWeight):land
    const relief=s.departure?departureLandform(s.departure,cross,regionalRelief,mass,fold,cut):regionalRelief
    if(s.departurePlan)material=departureMaterial(s.departurePlan,s.departureDistance,s.departure,cross,material,mass)
    const native=s.site?coastline(s.site,coastAngle(s.site,u,s.twist),z,relief,mass,fold,cut):relief
    const height=s.gallery?galleryBed(s.gallery.plan,z,angle,native,s.relief,s.radius):native
    // Leave a positive central flight envelope even at the largest
    // summits. The gradual knee also prevents clipped plateau tops.
    const limit=min(s.relief,s.radius*.705)
    const knee=.77*limit
    const rock=height<knee?max(-13500,height):knee+.23*limit*(1-Math.exp((knee-height)/(.23*limit)))
    out[k]=rock
    out[k+1]=s.climateZone?dryTerrainMaterial(material,rock,s.terrainScale.vertical,
      s.sculpt*ramp(1610000,2310000,abs(s.departureDistance))):material
    out[k+2]=0
  }
  const sample=new Float32Array(3)
  function habitatAt(arc:number,z:number){
    renderSample(Math.round(arc/cylinderStep),Math.round(z/cylinderStep),sample,0)
    const height=sample[0]!,aridity=sample[1]!,waterLevel=sample[2]!
    const province=provinces[Math.round(aridity*(provinces.length-1))]!
    const {site,tier,climateZone,twist,gallery}=at(Math.round(z/cylinderStep))
    const islands=tier<=1&&(province.name==='karst'||province.name==='fjord')
    const sea=site&&abs(z-site.mid)<site.half+58000&&abs(coastAngle(site,arc,twist))<1.12
    return {habitat:gallery&&gridWeight(z)>.5?gallery.plan.name:sea&&height<waterLevel?'ocean':islands?'archipelago':height<waterLevel?'water':province.name,climate:climateZone?.name??null,height,aridity,waterLevel}
  }
  return {ocean,renderSample,gridWeight,habitatAt,launchArc,home}
}
