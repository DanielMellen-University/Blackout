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
  for(let i=0;i<3072;i++){
    const x=(hash(i,1,seed)%32000-16000)*10
    const z=(hash(i,2,seed)%32000-16000)*10
    const home=height(x,z)
    if(home<14||home>(low?86:high?25000:2500))continue
    if(high&&home<1200)continue
    const y=low?138:Math.round(home+(high?3950:1580))
    const h=height(x,z+3000),far=height(x,z+6000)
    if(h>y-50||far>y-50)continue
    const a=height(x,z+1500),b=height(x,z+4500)
    if(a>y-50||b>y-50)continue
    let local=0,open=0,walls=0,visible=0,centre=0,sky=0
    for(let j=-2;j<=2;j++){
      let grade=-1,top=0
      for(const d of [1700,3400,6200,9300,12800,18100,24300,30900]){
        const rise=height(x+j*d*.334,z+d)-y
        grade=max(grade,rise/d)
        if(d<=9300)local=max(local,rise)
        top=max(top,rise)
      }
      if(!j)centre=grade
      if(grade<.36)open++
      if(grade>1)walls++
      visible=max(visible,top)
      sky+=ramp(.072,.268,grade)*(1-ramp(.325,.598,grade))
    }
    const corridor=ramp(.043,.202,centre)*(1-ramp(.285,.46,centre))
    const relief=ramp(4500,11000,visible)*(1-ramp(18100,38000,visible))
    const foothill=ramp(1120,3750,local)*(1-ramp(6300,11300,local))
    const grade=max(height(x+1650,z+1350),height(x-1650,z+1350))-y
    const sun=1-ramp(1090,2450,grade)
    const score=1.5*sky+1.05*open-1.16*walls+2.56*corridor+2.63*relief+2.1*foothill+1.36*sun
      +ramp(0,24,Math.min(h,a,b,far))-.75*ramp(0,1550,y-4500-far)
    choices.push({x,z,y,score})
  }
  choices.sort((a,b)=>b.score-a.score)
  for(const {x,z,y,score} of choices.slice(0,32)){
    let space=0,edge=0
    for(let j=-5;j<=5;j++){
      let grade=-1
      for(let d=580;d<=29100;d+=315+.152*d){
        grade=max(grade,(height(x+j*d*.129,z+d)-y)/d)
        if(grade>.83)break
      }
      const open=1-ramp(.244,.62,grade)
      space+=open*(j===0?1.8:1)
      edge+=ramp(.032,.25,grade)*open
    }
    const rank=score*.46+space*1.75+edge
    if(rank<=best)continue
    let clear=true
    for(let s=70;s<=6000;s+=70)if(height(x,z+s)>y-43){clear=false;break}
    if(!clear)continue
    for(let s=0;s<=6000;s+=10)if(height(x,z+s)>y-40){clear=false;break}
    if(clear){ox=x;oz=z;oy=y;best=rank}
  }
  // No eligible approach in this province: fly over the highest actual
  // triangle on the centre line. Do not silently start inside a ridge.
  if(!Number.isFinite(best)){
    for(let d=0;d<=6000;d+=10)oy=max(oy,Math.ceil(height(0,d))+280)
  }
  return [ox,oz,oy]
}
