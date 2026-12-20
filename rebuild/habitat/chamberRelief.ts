import {hash,ramp} from '../terrainNoise'

const {abs,sin,cos,max,min}=Math
const mix=(a:number,b:number,t:number)=>a+t*(b-a)
const span=1_792_000
const narrow=[3,3,3,1,1,6,6,0]
const middle=[2,2,3,4,5,5,6,6]
const broad=[0,0,1,4,4,7,7,8]
const massive=[0,2,2,2,5,6,4,7]

// Pick once for the entire natural chamber. The grid hides the transition
// between climates. Width biases the draw, with a shared pool at every size.
export function biome(seed:number,id:number,peak:number){
  const choices=peak<150000?narrow:peak<275000?middle:peak<420000?broad:massive
  const choice=hash(id,733,seed)
  return choice%5===0?hash(id,735,seed)%9:choices[(choice>>>8)%choices.length]!
}

export function reliefRow(z:number,seed:number){
  const d=z/span,id=Math.floor(d)
  const unit=(i:number,salt:number)=>hash(i,salt,seed)/2**32
  const blend=ramp(.36,.92,d-id)
  const type=(i:number)=>{
    const n=unit(i,307)
    return n<.30?0:n<.75?1:2
  }
  const a=type(id),b=type(id+1)
  const flats=mix(+(a===0),+(b===0),blend)
  const alpine=mix(+(a===2),+(b===2),blend)
  const shelf=mix(unit(id,308),unit(id+1,308),blend)
  const phase=unit(0,309)*2*Math.PI+z/693000+.39*sin(z/249000+unit(0,310)*6)
  return {flats,alpine,shelf,phase}
}

// Work in the transported frame. Long features stay continuous around the
// wrap and do not inherit the shell's fast decorative twist.
export function landform(row:ReturnType<typeof reliefRow>,angle:number,z:number,relief:number,
  mass:number,fold:number,cut:number,country:number,zone=2,peak=200000){
  const {flats,alpine,shelf,phase}=row
  const plain=1100+6800*shelf+860*mass+350*fold+180*cut
  const terrace=ramp(.57,.82,shelf)*ramp(-.38,.26,mass+.2*fold)
  const rolling=9600+9100*mass+4900*fold+1100*cut+5700*country+14600*terrace
  const low=mix(rolling,plain,flats)
  const bank=cos(angle+phase+.34*mass)
  const shelfEdge=ramp(-.42,.53,bank+.52*mass)
  const scale=min(1,relief/135000)
  const detail=fold*1850+cut*760
  const naturalNarrow=peak<150000
  if(zone===7){
    // Salt pans and a single broken elevated rim.
    return 1100+2200*shelf+460*mass+170*fold+110*cut+
      ramp(.37,.87,bank+.43*mass)*(22000+11000*mass+detail)*scale
  }
  if(zone===4){
    // Meander inside a much broader alluvial floor. The outer bank
    // rises first, leaving space to cut across the inside of each bend.
    const river=sin(2*angle+phase+.52*sin(z/129000)+.19*mass)
    const distance=abs(river)
    const bankHeight=ramp(.17,.82,distance)*(.34+.56*shelfEdge)
    return mix(plain,rolling,bankHeight)-9600*(1-ramp(.04,.19,distance))
      +bankHeight*11000*(1+.48*river)
  }
  if(zone===8){
    const wind=angle*7+z/61000+.63*mass+.28*fold
    const dune=sin(wind)+.32*sin(2*wind+.27)
    return 10600+3700*mass+1300*fold+400*cut+13500*country+8100*dune
  }
  if(zone===3&&naturalNarrow){
    // A submerged saddle separates the islands even when the tide is low.
    const chain=sin(5*angle+phase+.69*mass)*.34+mass+.36*fold
    // Stagger the breaks in adjacent island chains. Submerged channels
    // carry all the way through the shoulder of an island.
    const strait=abs(sin(3*angle-phase+z/96000+.25*fold))
    const island=ramp(-.28,.45,chain)*ramp(.08,.43,strait)
    return -6900+island*(8600+min(52000,.50*relief)*island+detail)
  }
  const branch=abs(sin(2*angle+phase+.56*mass+.12*fold))
  const spur=abs(sin(4*angle-phase+z/260000+.35*fold))
  if(zone===1||zone===6&&naturalNarrow){
    // A tributary joins the long flooded trough and tapers inland.
    const distance=min(branch,spur*.68+ramp(-.36,.40,bank)*.44)
    const side=ramp(.08,.53,distance)
    return -5900+side*(14200+min(128000,relief*.56)*(.62+.36*mass+.16*country)+detail)
  }
  if(zone===5||zone===6){
    const mesa=ramp(-.26,.23,bank+.55*mass+.14*fold)
    const pass=ramp(.12,.4,min(branch,spur+.18*shelf))
    return low*.63+pass*scale*(10000+mesa*(43500+14800*country+detail)+19000*terrace)
  }
  if(zone===3)return low+scale*ramp(.20,.62,mass+.49*fold)*(29000+42500*country)
  // Glacial bowls, hills and widely spaced mountain chains. Broad
  // shoulders announce the higher relief before the crest comes into view.
  const giant=ramp(365000,540000,peak)
  const ridge=cos((peak>420000?2:3)*angle+phase+.32*mass+.06*fold)
  const shoulder=ramp(-.56,1,ridge)
  const crown=ramp(.57,1,ridge)
  const prominence=ramp(-.86,.93,cos(2*angle-z/207000+.5*mass+phase*.3))
  const height=(.32*shoulder+.63*crown+.12*mass+.095*fold+.032*cut+.18*country)
    *(.46+.74*prominence)
  const basin=zone===0?mix(-2300+700*mass,low+detail,shelfEdge):low
  const ranges=max(giant*.92,alpine,zone===0?.54:.25*(1-flats))
  // Cut transverse saddles through the crest, with a long sloping
  // approach on each side. Keep the foothills continuous below them.
  const notch=abs(sin(z/231000+phase*.53+angle+1.4))
  const saddle=.23+.77*ramp(.04,.40,notch)
  return basin+saddle*ranges*(.40+.60*ramp(91000,142000,relief))*min(relief,395000)*shoulder*max(0,height)
}
