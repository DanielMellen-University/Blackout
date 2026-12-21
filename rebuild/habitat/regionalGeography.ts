// Finite landforms on a periodic wall. Only station rows, not vertices,
// generate random parameters. Each range has its own ends and watershed.
import {hash,ramp} from '../terrainNoise'
const tau=2*Math.PI
const unit=(a:number,b:number,s:number)=>hash(a,b,s)/4294967296
const norm=(x:number)=>x-tau*Math.floor(x/tau+.5)
type Spur={bearing:number;width:number;power:number;skew:number;dip:number}
export function geographyRow(seed:number,z:number,r:number,tier:number){
  // Fixed world-space cells guarantee that adjacent zones see the same
  // watershed at their boundary. The radius changes its physical footprint.
  const span=1900000,id=Math.floor(z/span),u=z/span-id
  const bearing=(i:number)=>tau*unit(i,1401,seed)
  const smooth=u*u*(3-2*u)
  const outlet=bearing(id)+norm(bearing(id+1)-bearing(id))*smooth
  const spurs:Spur[]=[]
  for(let i=id-2;i<=id+2;i++){
    const rand=(salt:number)=>unit(i,salt,seed)
    const n=2+Math.floor(3*rand(1402))
    for(let j=0;j<n;j++){
      const k=1410+10*j
      const q=(z/span-i-rand(k))/(.16+1.12*rand(k+1))
      if(Math.abs(q)>=1)continue
      const lens=1-q*q
      const angle=tau*rand(k+2)+(.2+rand(k+3))*q*(rand(k+4)<.5?-1:1)
      spurs.push({bearing:angle,width:(.21+1.20*rand(k+5))*(.42+.58*lens),power:lens*lens*(.43+.57*rand(k+6)),skew:(rand(k+7)-.5)*.94,dip:.22+.56*rand(k+8)})
    }
  }
  // A coarse wrapped continental shelf decides where whole seas and
  // peninsulas belong. Keep fine rock/grain from creating little ponds
  // everywhere the base landscape happens to graze sea level.
  const shore=Array.from({length:5},(_,sector)=>{
    const k=1500+sector
    return unit(id,k,seed)*(1-smooth)+unit(id+1,k,seed)*smooth
  })
  return {spurs,outlet,r,tier,shore}
}
type Row=ReturnType<typeof geographyRow>
export function geographyBed(row:Row,angle:number,c:number,mass:number,fold:number,cut:number,local:number){
  const {r,tier}=row
  let peak=0,shoulder=0
  for(const s of row.spurs){
    const delta=norm(angle-s.bearing)+mass*.095
    const d=Math.abs(delta)/(s.width*(1+(delta<0?-s.skew:s.skew)))
    if(d>=1)continue
    const apron=1-ramp(0,1,d)
    const saddle=.64+.36*ramp(.03,.40,Math.abs(fold+.60*mass-s.dip))
    shoulder=Math.max(shoulder,apron*s.power)
    peak=Math.max(peak,apron*apron*s.power*saddle)
  }
  const wet=1-ramp(1.2,3.5,c),plateau=ramp(3.5,5.4,c)*(1-ramp(6.5,7.9,c))
  const coast=tier<2?Math.max(wet,.54*(1-ramp(3.2,4.1,c))):wet
  const channel=1-ramp(.025,.31+.15*wet,Math.abs(norm(angle-row.outlet)+mass*.13+fold*.043))
  const v=Math.sqrt(r/158000),rolling=(8100+6700*mass+3500*fold+1250*cut)*v
  const terrace=ramp(.17,.35,shoulder)*.47+ramp(.43,.67,shoulder)*.32+peak*.21
  const shape=(1-plateau)*(.29*shoulder+.71*peak)+plateau*terrace
  const coord=((angle/tau)%1+1)%1*5,i=Math.floor(coord)%5,t=coord-Math.floor(coord)
  const blend=t*t*(3-2*t),shelf=row.shore[i]!*(1-blend)+row.shore[(i+1)%5]!*blend
  const continental=(shelf-.45)*r*(.09+.21*coast)
  const floor=rolling*(1-.72*channel)*(.70-.28*coast)+continental+4200*v
    -coast*4600*v-channel*(7100+15500*wet)*v
  // Local material-specific erosion remains a secondary relief texture;
  // it no longer supplies two continuous opposing mountain belts.
  return floor+r*(.31+.047*tier)*shape*(1-.83*channel)+Math.max(-5000,Math.min(.18*r,local))*(.095+.14*shoulder)
}
