// Pure seeded field. A world only stores a translation to a real stretch of
// coast. The launch view never carves a channel into the terrain.
const {floor,abs,imul,min,max}=Math
function hash(i:number,j:number,seed:number){
  let h=imul(i,0x1b873593)^imul(j,0x85ebca6b)^seed
  h=imul(h^(h>>>16),0x7feb352d)
  h=imul(h^(h>>>15),0x846ca68b)
  return (h^(h>>>16))>>>0
}
function gradient(i:number,j:number,seed:number,u:number,v:number){
  const h=hash(i,j,seed)
  const x=(h&1)?u:-u, z=(h&2)?v:-v
  return (h&4)?(x+z)*.7071067811865476:(h&8)?x:z
}
function fade(t:number){ return t*t*t*(t*(t*6-15)+10) }
function ramp(lo:number,hi:number,value:number){
  const t=max(0,min(1,(value-lo)/(hi-lo)))
  return t*t*(3-2*t)
}
function noise(x:number,z:number,seed:number){
  const i=floor(x), j=floor(z), u=x-i, v=z-j
  const a=fade(u), b=fade(v)
  return 1.4142135623730951*((1-b)*((1-a)*gradient(i,j,seed,u,v)+a*gradient(i+1,j,seed,u-1,v))
    +b*((1-a)*gradient(i,j+1,seed,u,v-1)+a*gradient(i+1,j+1,seed,u-1,v-1)))
}

// Rotate each octave away from the lattice. Broad folds feed the next
// octave's strength, leaving the valleys quieter than the dorsal ridges.
function ridges(x:number,z:number,seed:number){
  let total=0, weight=1, amplitude=.52
  for(let i=0;i<5;i++){
    const crest=max(0,1-abs(noise(x,z,seed+i)))
    const signal=crest*crest
    total+=amplitude*signal*weight
    weight=.25+.75*signal
    amplitude*=.48
    const u=1.68*x+1.26*z
    z=1.68*z-1.26*x
    x=u
  }
  return total
}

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
  function relief(x:number,z:number){
    const c=continent(x,z)
    if(c<=0)return 395*c/(.41-c)
    const rise=uplift(x,z)
    const u=x+1750*noise(x/7900,z/7900,seed+14)+320*noise(x/1600,z/1600,seed+15)
    const v=z+1750*noise(x/7900,z/7900,seed+16)+320*noise(x/1600,z/1600,seed+17)
    const rolling=120+72*noise(u/6200,v/6200,seed+18)+28*noise(v/1830,u/1830,seed+19)
      +9*noise(x/550,z/550,seed+20)+2.5*noise(x/125,z/125,seed+21)
    const plain=ramp(0,.08,c)*max(5,rolling)+135*ramp(.05,.85,c)
    const spine=ridges((.8*u+.6*v)/8100,(.8*v-.6*u)/5250,seed+22)
    const range=rise*(320+rise*3700*spine)
    return plain+ramp(.005,.195,c)*range
  }
  const [ox,oz]=coastalStart(seed,continent,relief)
  return {
    height(x:number,z:number){return relief(ox+x,oz+z)},
    climate(x:number,z:number){
      x+=ox
      z+=oz
      return {dry:ramp(-.48,.52,noise(x/39500,z/39500,seed+28)+.31*noise(z/13100,x/13100,seed+29)),
        high:uplift(x,z)}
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
