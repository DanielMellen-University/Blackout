// Pure seeded field. A world only stores a translation to a real launch
// valley. The launch view never carves a channel into the terrain.
import { caldera, divide, dryRelief, highlands, humidRelief, outcrop, plate } from './landforms'
import type { TerrainSample } from './terrainField'
import { airTemperature, anomaly, primaryRegion, regionMix, seaTemperature } from './regions'
import { hash, noise, ramp, ridges, warp } from './terrainNoise'

const {max}=Math

export function createArchipelago(seed:number){
  // Signed continentalness: hundreds of kilometres of connected land,
  // shelves, deep water and outlying islands. Zero is the actual coast.
  function continent(x:number,z:number){
    const u=x+5200*noise(x/21500,z/21500,seed+1)+780*noise(x/4100,z/4100,seed+2)
    const v=z+5200*noise(x/21500,z/21500,seed+3)+780*noise(x/4100,z/4100,seed+4)
    return .222+noise(u/72000,v/72000,seed+5)
      +.43*noise(v/27100,-u/27100,seed+6)+.205*noise(u/9400,v/9400,seed+7)
      +.083*noise(v/3010,u/3010,seed+8)+.025*noise(u/790,v/790,seed+9)
  }
  function uplift(x:number,z:number){
    return ramp(-.32,.48,noise(x/20500,z/20500,seed+11)
      +.38*noise(z/8250,x/8250,seed+12)+.16*noise(x/3330,z/3330,seed+13))
  }
  function dryness(x:number,z:number){
    return ramp(-.48,.52,noise(x/39500,z/39500,seed+28)+.31*noise(z/13100,x/13100,seed+29))
  }
  function relief(x:number,z:number,vertex?:TerrainSample){
    const mass=plate(x,z,seed)
    // The plate meets sea level at .15. Let its submerged skirt fall
    // away quickly; taking max with its rim alone flattens the deep sea.
    const submerged=max(0,.15-mass)
    const c=max(continent(x,z),.6*mass-.09-120*submerged*submerged)
    if(c<=0){
      const y=395*c/(.41-c)
      if(vertex)vertex.zone=regionMix(y,0,0,0,0)
      return y
    }
    const rise=uplift(x,z)
    const {u,v}=warp(x,z,seed+14)
    const rolling=52+26*noise(u/6200,v/6200,seed+18)+18*noise(v/1330,u/1330,seed+19)
      +11*noise(x/391,z/391,seed+20)+4*noise(x/106,z/106,seed+21)
    const plain=ramp(0,.08,c)*max(5,rolling)+18*ramp(.12,.9,c)
    const spine=ridges((.8*u+.6*v)/8100,(.8*v-.6*u)/5250,seed+22)
    const range=rise*(320+rise*3700*spine)
    const inland=ramp(.005,.195,c)
    const base=plain+inland*range
    const dry=dryness(x,z),sea=seaTemperature(x,z,seed),odd=anomaly(x,z,seed)
    // Keep the shoreline open beneath the regional detail.
    const land=ramp(.035,.13,c)*ramp(86,163,base)
    let y=base
    if(land>0){
      const folded=divide(x,z,u,v,seed,base,plain,rise,spine,inland)
      const arid=dryRelief(x,z,u,v,seed,folded,plain,spine,rise,dry,sea)
      const sculpted=humidRelief(x,z,u,v,seed,arid,plain,spine,rise,dry,sea)
      y+=(outcrop(x,z,u,v,seed,sculpted)-y)*land
    }
    const cone=caldera(x,z,seed,y,spine,rise,odd,land)
    if(cone)y=cone.height
    y=highlands(x,z,seed,c,rise,y,plain,mass)
    if(vertex)vertex.zone=regionMix(y,dry,rise,sea,odd,cone?.hot)
    return y
  }
  const [ox,oz]=valleyStart(seed,relief)
  function climate(x:number,z:number){
    return {dry:dryness(x,z),high:uplift(x,z)}
  }
  return {
    height(x:number,z:number){return relief(ox+x,oz+z)},
    climate(x:number,z:number){return climate(ox+x,oz+z)},
    sample(x:number,z:number,out:TerrainSample){
      out.height=relief(ox+x,oz+z,out)
    },
    inspect(x:number,z:number){
      x+=ox
      z+=oz
      const vertex={height:0,zone:0}
      const y=relief(x,z,vertex), {dry,high}=climate(x,z)
      const sea=seaTemperature(x,z,seed),odd=anomaly(x,z,seed)
      const mix=vertex.zone
      return {height:y,dry,high,odd,temperature:airTemperature(sea,y),mix,region:primaryRegion(mix)}
    }
  }
}

// Choose an actual valley rather than carving a runway. Compare the
// relief either side as seen by a player looking ahead, then check the
// floor all the way from the launch point to the end of a 6 km approach.
type Field=(x:number,z:number)=>number
function valleyStart(seed:number,height:Field):[number,number]{
  let ox=0,oz=0,best=-Infinity
  const gorge=hash(2,5,seed)%5===0
  const flank=(m:number)=>ramp(75,420,m)*(1-ramp(gorge?920:490,gorge?1650:950,m))
  // In the unlikely event that this region has no suitable valley,
  // search a wider area and allow a low shore instead. Bound both scans.
  for(let i=0;i<8192&&(i<4096||best===-Infinity);i++){
    const span=i<4096?32000:128000
    const x=(hash(i,1,seed)%span-span/2)*10
    const z=(hash(i,2,seed)%span-span/2)*10
    if(plate(x,z,seed)>.245)continue
    const home=height(x,z)
    if((i<4096&&home<9)||home>86||height(x,z+3000)>94||height(x,z+6000)>94)continue
    const low=height(x,z+1500),high=height(x,z+4500)
    if(low>94||high>94)continue
    const left=height(x+1100,z+1850),right=height(x-1100,z+1850)
    const west=height(x+2210,z+4250),east=height(x-2210,z+4250)
    const peaks=max(height(x+3960,z+9400),height(x-3960,z+9400))
    const sideA=max(flank(left),flank(.44*west))
    const sideB=max(flank(right),flank(.44*east))
    const ahead=height(x,z+8700)
    const light=max(height(x+1250,z+850),height(x-1250,z+850))
    const score=1.55*(sideA+sideB)+flank(max(left,right))
      +1.74*ramp(1350,5700,peaks)+flank(.142*height(x,z+12100))
      +.73*ramp(0,14,low)+.54*ramp(0,14,high)
      -2.25*ramp(720,2800,ahead)-1.38*ramp(460,1150,light)
      -1.4*ramp(gorge?1680:820,gorge?3100:1800,max(left,right))
    if(score<=best)continue
    let clear=true
    for(let s=70;s<=6000;s+=70)if(height(x,z+s)>94){clear=false;break}
    if(!clear)continue
    for(let s=0;s<=6000;s+=10)if(height(x,z+s)>98){clear=false;break}
    if(clear){ox=x;oz=z;best=score}
  }
  return [ox,oz]
}
