import { circumference,cylinderRadius,cylinderStep,deltaArc,wrapArc } from './cylinderCoordinates'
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
  {name:'prairie',soil:0xb1b64f,stone:0x857359,snow:58000},
  {name:'basalt',soil:0x67566a,stone:0x39364a,snow:48500},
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
  const home=688000
  const launchArc=wrapArc((origin-profile.twistAt(home))*cylinderRadius)
  const period=260000+90000*hash(0,20,seed)/2**32

  function section(z:number){
    const radius=profile.radiusAt(z),d=z-home
    // Start in the wide mouth. The first blind spur comes after the
    // departure survey, then successive bends reverse every few seconds.
    const mouth=1-ramp(85000,170000,abs(d))
    const narrow=1-ramp(32000,105000,radius)
    const wave=turn*(d-104000)/period
    const meander=handed*(34000*sin(wave)+11000*sin(1.63*wave+.4))
    const sweep=.70*sin(d/303000+drift)+.32*sin(d/158000+wind)
    const bend=mix(meander/radius+sweep*ramp(145000,450000,abs(d)),
      .035*sin(d/27500),mouth)
    const arc=wrapArc((origin-profile.twistAt(z)+bend)*cylinderRadius)
    return {z,arc,mouth,narrow,scale:radius/cylinderRadius,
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
  function renderSample(i:number,j:number,out:Float32Array,k:number){
    const u=wrapArc(i*cylinderStep),s=at(j),z=s.z
    const mass=wrappedNoise(u,z,10,118000,seed+101)
    const fold=wrappedNoise(u+mass*7600,z,26,47800,seed+102)
    const cut=wrappedNoise(u+fold*2600,z,60,21700,seed+103)
    const rain=wrappedNoise(u,z,8,183000,seed+104)
    const climate=clamp(s.climate+.54*rain+.18*mass+.034*cut)
    const zone=climate*(provinces.length-1)
    const ice=1-ramp(.2,1.8,zone),limestone=band(zone,3,1.2)
    const lava=band(zone,5,1),red=band(zone,6,1.1)
    const salt=band(zone,7,1),sand=ramp(7,8,zone)
    const fjord=band(zone,1,1.5),prairie=band(zone,4,.95)
    const shore=fjord+.52*limestone+.45*salt
    // Separate crags, rounded divides, tablelands and eroded dune fields.
    const ridge=1-abs(fold+.38*mass)
    const spires=ramp(.04,.54,fold+.38*cut)
    const bench=ramp(-.19,.13,mass+.38*fold)+.42*ramp(.20,.48,fold)
    const angle=turn*u/circumference
    const windward=angle*14+z/9100+3*mass+2*fold
    const dune=sin(windward)+.31*sin(2*windward)
    // Volcanic crowns surround sunken bowls. Long tidal cuts split
    // the cold coast, while dry salt flats retain broad level beds.
    const crater=cos(9*angle+2*mass+wind)+cos(z/17400+fold+drift)
    const caldera=band(crater,1.15,.65)*.33-.21*ramp(1.18,1.86,crater)
    const tide=1-ramp(.06,.38,abs(sin(angle*8+z/57400+1.9*mass+.52*cut)))
    const plains=.115+.31*mass+.12*fold+.049*cut-.15*shore-.105*salt
    const mountains=(.33*ridge*ridge+.125*cut+.21*mass)*ramp(-.14,.36,mass+.32*fold)
    let country=plains+mountains*(1+.63*ice)
    country=mix(country,plains+.33*spires,limestone)
    country=mix(country,.035+.19*mass+.055*fold+.018*cut,prairie)
    country=mix(country,.04+plains*.55+.32*bench,red)
    country=mix(country,.15+.21*mass+.10*fold+caldera,lava)
    country=mix(country,.012+.007*cut+.20*ramp(.12,.46,mass+.26*fold),salt)
    country=mix(country,.055+.062*dune+.096*ridge+.11*mass,sand)
    country-=fjord*.34*tide

    // Broken paired escarpments: stagger the two walls, interrupt them
    // with transverse passes, and open a second flooded valley beyond.
    const x=deltaArc(u,s.arc)*s.scale,across=abs(x)
    const edge=s.width*(1+.32*fold+.19*cut)
    const toe=ramp(edge,edge+(24500+8500*ice+10500*s.mouth)*(1-.57*s.narrow),across)
    const rim=1-ramp(38000,94000+mass*28000,across)
    const spur=ramp(-.33,.39,fold+.55*mass+.31*cut)
    const pass=ramp(-.42,.06,mass+.48*fold+.24*cut)
    const wall=(.24+.20*spur+.16*ridge+.10*cut+.09*red*bench)
      *mix(.28,1,pass)*(1-.4*sand)
    // The entry opens onto the far wall before the relief closes in.
    // Preserve the full massifs away from the rift, even at departure.
    const apron=1-ramp(43000,142000,across)
    const rise=mix(1,.53-.27*s.mouth+.45*s.narrow,apron)
    const divide=mix(country*.76,max(country*.76,wall),rim)*rise
    const fork=abs(deltaArc(u,s.fork)*s.scale+7300*fold)
    const inlet=1-ramp(4200,28600+24000*shore,fork)
    const channel=3700+3600*s.sea-6400*shore+2000*fold+1250*cut-4100*tide*fjord+1800*dune*sand
    const shelf=channel+(1-s.mouth)*s.saddle*s.saddle*(8100+6300*lava)
    const floorHeight=(shelf+3300*ramp(1800,edge,across)+1400*red*bench)*(1-.62*s.narrow)
    const bed=mix(floorHeight,divide*s.relief,toe)
    const valley=mix(bed,min(bed,channel-3900+fork*.14),inlet)
    // Three long strips of glazing follow the twist of the habitat.
    // Grade the surrounding shoulders down to the solid window deck.
    const window=abs(3*wrapArc(u-launchArc)/circumference%1-.5)
    const height=mix(2100,valley,ramp(.055,.16,window))
    // Smooth compression leaves an open axial core. Water is a continuous
    // radial datum shared by the drawn shoreline and the contact triangles.
    const knee=.77*s.relief
    out[k]=height<knee?max(-13500,height):knee+.23*s.relief*(1-Math.exp((knee-height)/(.23*s.relief)))
    out[k+1]=climate
    out[k+2]=0
  }
  const sample=new Float32Array(3)
  function habitatAt(arc:number,z:number){
    renderSample(Math.round(arc/cylinderStep),Math.round(z/cylinderStep),sample,0)
    const height=sample[0]!,aridity=sample[1]!,waterLevel=sample[2]!
    const province=provinces[Math.round(aridity*(provinces.length-1))]!
    const window=abs(3*wrapArc(arc-launchArc)/circumference%1-.5)
    return {habitat:window<.04?'window':height<waterLevel?'water':province.name,height,aridity,waterLevel}
  }
  return {renderSample,habitatAt,launchArc,home,windowOrigin:launchArc/circumference}
}
