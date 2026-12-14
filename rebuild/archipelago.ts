// Pure seeded field. A world only stores a translation to a real stretch of
// coast. The launch view never carves a channel into the terrain.
import { caldera, divide, dryRelief, humidRelief, outcrop } from './landforms'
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
    return .045+noise(u/72000,v/72000,seed+5)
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
  function relief(x:number,z:number,vertex?:TerrainSample,foundation=false){
    const c=continent(x,z)
    if(c<=0){
      const y=395*c/(.41-c)
      if(vertex)vertex.zone=regionMix(y,0,0,0,0)
      return y
    }
    const rise=uplift(x,z)
    const {u,v}=warp(x,z,seed+14)
    const rolling=120+72*noise(u/6200,v/6200,seed+18)+28*noise(v/1830,u/1830,seed+19)
      +9*noise(x/550,z/550,seed+20)+2.5*noise(x/125,z/125,seed+21)
    const plain=ramp(0,.08,c)*max(5,rolling)+135*ramp(.05,.85,c)
    const spine=ridges((.8*u+.6*v)/8100,(.8*v-.6*u)/5250,seed+22)
    const range=rise*(320+rise*3700*spine)
    const inland=ramp(.005,.195,c)
    const base=plain+inland*range
    if(foundation)return base
    const dry=dryness(x,z),sea=seaTemperature(x,z,seed),odd=anomaly(x,z,seed)
    // Retain open beaches and the approach corridor on every coast.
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
    if(vertex)vertex.zone=regionMix(y,dry,rise,sea,odd,cone?.hot)
    return y
  }
  // Find the origin on the large-scale field so adding regional detail
  // never moves an existing seed's starting coastline.
  const [ox,oz]=coastalStart(seed,continent,(x,z)=>relief(x,z,undefined,true))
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

// Prefer a long, clear water approach, a close shore and higher silhouettes
// beyond it. Search only at world creation, never on the sampling hot path.
type Field=(x:number,z:number)=>number
function coastalStart(seed:number,continent:Field,height:Field):[number,number]{
  let ox=0,oz=0,best=-Infinity
  for(let i=0;i<8192;i++){
    const x=(hash(i,1,seed)%32000-16000)*10
    const z=(hash(i,2,seed)%32000-16000)*10
    const coast=continent(x,z)
    if(coast>-.015)continue
    if(best===-Infinity){ox=x;oz=z;best=-1}
    if(coast<-.085)continue
    if(height(x,z+1400)>50||height(x,z+3200)>60||height(x,z+5000)>80)continue
    const left=height(x+850,z+950), right=height(x-850,z+950)
    const west=height(x+2350,z+3100), east=height(x-2350,z+3100)
    const peaks=max(height(x+3900,z+6800),height(x-3900,z+6800))
    const score=2.4*ramp(-1,60,max(left,right))+ramp(0,520,west)+ramp(0,520,east)
      +1.7*ramp(150,2200,peaks)+ramp(0,1150,height(x,z+9400))
    if(score<=best)continue
    let clear=true
    for(let s=80;s<=6000;s+=80)if(height(x,z+s)>86){clear=false;break}
    if(clear){ox=x;oz=z;best=score}
  }
  return [ox,oz]
}
