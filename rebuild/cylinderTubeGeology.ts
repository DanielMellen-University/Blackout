import { circumference,deltaArc } from './cylinderCoordinates'
import { hash,ramp } from './terrainNoise'

const {abs,cos,floor,min,sin,sqrt}=Math
const turn=2*Math.PI
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const ridge=(x:number,width:number)=>1-ramp(0,width,abs(x))

// Strata expose broad flat treads separated by steeper risers. Keep a
// slight grade on the treads and a continuous derivative at each step.
export function terrace(x:number,levels:number){
  const h=x*levels,base=floor(h),t=h-base
  return (base+.14*t+.86*ramp(.27,.73,t))/levels
}

// Evaluate only the two adjacent climates. All angular frequencies
// are whole turns, including branches that slant across the chart seam.
export function provinceHeight(zone:number,u:number,z:number,mass:number,fold:number,cut:number,phase:number){
  const a=turn*u/circumference
  const line=fold+.31*mass
  function height(i:number){
    switch(i){
      case 0:{
        const ice=sin(7*a+z/108000+1.3*mass+phase)
        const trough=ramp(.14,.80,abs(ice+.21*fold))
        const fissure=ridge(sin(18*a-z/15900+.8*cut),.35)
        return .047+.055*mass+.016*cut+trough*(.39+.22*fold+.19*mass)-.085*fissure
      }
      case 1:{
        const arm=8*a+z/57400+1.9*mass+phase
        const channel=min(abs(sin(arm+.52*cut)),abs(sin(arm*2-z/51000+.72*fold))+.09)
        return -.056+.055*mass+ramp(.15,.57,channel)*(.24+.19*line+.056*cut)
      }
      case 2:{
        const spine=ridge(line,.78),saddle=ramp(-.48,.35,mass+.33*cut)
        const buttress=ridge(cut+.48*fold,.55)
        return .074+.13*mass+.055*fold+saddle*(.38*spine*spine+.145*buttress)
      }
      case 3:{
        const crest=cos(19*a+1.6*mass+phase)+cos(7*a+z/15800+1.2*fold)
        const needle=ramp(.47,1.98,crest+.56*cut)
        return .022+.125*mass+.046*cut+.49*needle*needle+.12*ramp(.12,.52,line)
      }
      case 4:return .038+.108*mass+.037*fold+.014*cut+.014*sin(5*a-z/35600+phase)
      case 5:{
        const cone=cos(9*a+2*mass+phase)+cos(z/21600+fold-phase)
        const rim=ramp(-.5,1.25,cone)*(1-ramp(1.25,1.83,cone))
        const flow=ridge(sin(a*17-z/38000+mass+fold),.31)
        return .073+.106*mass+.046*cut+rim*(.42+.10*fold)-.16*ramp(1.37,1.89,cone)-.048*flow
      }
      case 6:{
        const slot=abs(sin(6*a+z/48300+1.37*mass+.41*cut))
        const mesa=terrace(.32+.24*mass+.12*fold+.046*cut,7)
        return .025+.037*cut+mesa*ramp(.09,.32,slot)
      }
      case 7:{
        const lip=ramp(.13,.46,mass+.26*fold)
        return .012+.008*cut+.02*fold+.20*lip-.03*ridge(line,.16)
      }
      default:{
        const wind=14*a+z/9400+3*mass+2*fold
        return .086+.085*mass+.049*(sin(wind)+.35*sin(2*wind))+.019*cos(21*a-z/16500+cut)
      }
    }
  }
  const i=floor(zone),t=ramp(.10,.90,zone-i)
  if(t===0)return height(i)
  if(t===1)return height(i+1)
  return mix(height(i),height(i+1),t)
}

// Crater support ends inside its own axial cell. Each row computes the
// centre once, independent of tile resolution, order or worker lifetime.
export function impactRow(z:number,seed:number){
  const span=416000,id=floor(z/span)
  const random=(salt:number)=>hash(id,salt,seed)/2**32
  const radius=49000+random(711)*47000
  const along=(z-(id+.39+.22*random(712))*span)/radius
  if(abs(along)>1.46||random(713)<.34)return null
  return {arc:random(714)*circumference,radius,along}
}

export function impactHeight(row:NonNullable<ReturnType<typeof impactRow>>,u:number,scale:number,
  bed:number,cut:number){
  const across=deltaArc(u,row.arc)*scale/row.radius
  const r=sqrt(row.along*row.along+across*across)
  if(r>=1.46)return bed
  const rim=ridge(r-.93-.045*cut,.30)
  const bowl=.025+.061*r*r+.25*ridge(r,.30)+.31*rim+.027*cut
  return mix(bed,bowl,(1-ramp(1.05,1.46,r))*ramp(1.9,3.7,scale))
}
