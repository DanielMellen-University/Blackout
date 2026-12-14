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
    const shelf=.222+noise(u/72000,v/72000,seed+5)+.43*noise(v/27100,-u/27100,seed+6)
    const coast=shelf+.205*noise(u/9400,v/9400,seed+7)
      +.083*noise(v/3010,u/3010,seed+8)+.025*noise(u/790,v/790,seed+9)
    return {shelf,coast}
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
    const {shelf,coast}=continent(x,z)
    const c=max(coast,.6*mass-.09-120*submerged*submerged)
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
    y=highlands(x,z,seed,c,rise,y,plain,mass,shelf)
    if(vertex)vertex.zone=regionMix(y,dry,rise,sea,odd,cone?.hot)
    return y
  }
  const [ox,oz,launchY]=launch(seed,relief)
  function climate(x:number,z:number){
    return {dry:dryness(x,z),high:uplift(x,z)}
  }
  return {
    launchY,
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

type Field=(x:number,z:number)=>number

// Menu, player and terrain worker may each request this pure field more
// than once. Cache only the three coordinates, never a heightfield.
const starts=new Map<number,[number,number,number]>()
function launch(seed:number,height:Field){
  const hit=starts.get(seed)
  if(hit)return hit
  const site=pass(seed,height)
  if(starts.size===16)starts.delete(starts.keys().next().value!)
  starts.set(seed,site)
  return site
}

// Rank broad approaches first, then resolve the skyline of a short list.
// The score picks a view, never a collision shortcut: check every point
// of the 10 m centre line before accepting a route. X=0 is a mesh edge.
function pass(seed:number,height:Field):[number,number,number]{
  let ox=0,oz=0,oy=138,best=-Infinity
  const style=hash(seed,101,329)%5
  const high=style>=3,low=style===0
  const choices:{x:number,z:number,y:number,score:number}[]=[]
  const lookout=[1600,3800,6700,9800,14300,21100,31000]
  for(let i=0;i<2100;i++){
    const x=(hash(i,1,seed)%32000-16000)*10
    const z=(hash(i,2,seed)%32000-16000)*10
    const home=height(x,z)
    if(home<14||home>(low?86:high?17100:2850))continue
    if(high&&home<1200)continue
    const y=low?138:Math.round(home+(high?3420:1380))
    const h=height(x,z+3000),far=height(x,z+6000)
    if(h>y-50||far>y-50)continue
    const a=height(x,z+1500),b=height(x,z+4500)
    if(a>y-50||b>y-50)continue
    const ahead=height(x,z+9300)
    if(ahead>y-50)continue
    const lead=height(x,z+11700)
    let side=0,space=0,shoulder=0
    for(const sign of [-1,1]){
      const near=max(height(x+sign*950,z+2900),height(x+sign*1200,z+5700))
      const bank=max(height(x+sign*4500,z+8100),height(x+sign*6200,z+13200))-y
      if(near<y-50)side++
      space+=1-ramp(0,1250,near-y)
      shoulder+=ramp(650,3530,bank)*(1-ramp(6000,12100,bank))
    }
    const sun=1-ramp(160,1300,height(x,z+14900)-y)
    const ground=1-ramp(1250,7200,home-Math.min(h,a,b,far))
    const score=2.3*ground+1.6*side+1.4*space+2.1*shoulder+1.78*sun
      +ramp(0,24,Math.min(h,a,b,far))+1.85*(1-ramp(40,650,lead-y))
    choices.push({x,z,y,score})
  }
  choices.sort((a,b)=>b.score-a.score)
  for(const {x,z,y,score} of choices.slice(0,34)){
    let space=0,edge=0,near=0
    for(let j=-4;j<=4;j++){
      let grade=-1,peak=0
      for(const d of lookout){
        const elevation=height(x+j*d*.158,z+d)-y
        grade=max(grade,elevation/d)
        if(d<14500)peak=max(peak,elevation)
        if(grade>.86)break
      }
      const open=1-ramp(.246,.64,grade)
      space+=open*(j===0?1.9:1)
      edge+=ramp(.066,.213,grade)*open
      near=max(near,peak)
    }
    const rank=score*.75+space*1.25+edge+2.45*ramp(730,3500,near)
    if(rank<=best)continue
    let clear=true
    for(let s=70;s<=9300;s+=70)if(height(x,z+s)>y-43){clear=false;break}
    if(!clear)continue
    for(let s=0;s<=9300;s+=10)if(height(x,z+s)>y-40){clear=false;break}
    if(clear){ox=x;oz=z;oy=y;best=rank}
  }
  // No eligible approach in this province: fly over the highest actual
  // triangle on the centre line. Do not silently start inside a ridge.
  if(!Number.isFinite(best)){
    for(let d=0;d<=9300;d+=10)oy=max(oy,Math.ceil(height(0,d))+280)
  }
  return [ox,oz,oy]
}
