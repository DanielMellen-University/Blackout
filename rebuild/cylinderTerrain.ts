import { circumference, cylinderColumns, cylinderRadius, cylinderLaunchYaw, cylinderStartArc, cylinderStep, deltaArc, wrapArc } from './cylinderCoordinates'
import { hash, ramp } from './terrainNoise'
import { createTerrainQuery } from './terrainQuery'

const {abs,cos,floor,max,min,sin}=Math
export const cylinderSea=0
const headingX=sin(cylinderLaunchYaw),headingZ=cos(cylinderLaunchYaw)
const spatialPeriod=2*Math.PI
function gradient(i:number,j:number,seed:number,a:number,b:number){
  const d=hash(i,j,seed)&15
  const x=(d&1)?-a:a, y=(d&2)?-b:b
  return d&4?(x+y)*.7071067811865476:d&8?x:y
}
function eased(t:number){return t*t*t*(t*(6*t-15)+10)}
// A gradient lattice on the unrolled surface: the first and last
// sectors share gradients, not merely colours or matching endpoints.
export function wrappedNoise(arc:number,z:number,period:number,axialSpan:number,seed:number){
  const u=wrapArc(arc)*period/circumference,v=z/axialSpan
  const i=floor(u),j=floor(v),a=u-i,b=v-j
  const x=eased(a),y=eased(b),next=i+1===period?0:i+1
  const m=gradient(i,j,seed,a,b)*(1-x)+gradient(next,j,seed,a-1,b)*x
  const n=gradient(i,j+1,seed,a,b-1)*(1-x)+gradient(next,j+1,seed,a-1,b-1)*x
  return (m+(n-m)*y)*1.4142135623730951
}

export function createCylinderTerrain(seed:number){
  const phase=(hash(seed,7,521)%1048576)*spatialPeriod/1048576
  const n=(u:number,z:number,period:number,span:number,k:number)=>wrappedNoise(u,z,period,span,seed+k)
  function raw(u:number,z:number){
    const bend=n(u,z,17,29500,1),sway=n(u,z,31,27100,2)
    const U=u+4400*bend,V=z+4700*sway
    const coast=.185+n(U,V,11,48100,3)+.39*n(U,V,27,21900,7)
      +.111*n(U,V,83,8500,8)
    const plains=79+165*n(U,V,95,6500,9)+39*n(u,z,269,2300,10)
    const terrace=n(U,V,15,46000,11)+.31*bend
    const land=ramp(.044,.23,coast)
    const fault=n(U,V,37,36800,13)+.3*n(U,V,60,15700,16)
    const cut=abs(n(U,V,22,27400,17)+.165*n(U,V,109,6300,20))
    const spine=ramp(-.49,.02,fault)*(1-ramp(.10,.66,fault))
    const foothill=ramp(.07,.55,abs(sway+.27*bend))
    const folded=spine*(.69+.31*n(U,V,93,10700,22))
    const plateau=4100*ramp(.13,.74,terrace)+3500*ramp(.47,1.04,terrace)
    const gullies=ramp(.022,.40,cut)
    const steep=land*(1100+14500*ramp(.10,.87,terrace+.26*bend))*folded
    let y=coast>0?ramp(0,.065,coast)*max(4,plains)+land*(plateau*(.25+.75*gullies)+
      (steep+1600*foothill)*gullies):211*coast/(.18-coast)

    // A geological province, not a separate scripted flight surface.
    // Open coastal valley at launch; let it fade back into the larger
    // world over several ridges. It wraps through the same seam.
    const s=deltaArc(u,cylinderStartArc)
    if(abs(s)<35500&&abs(z)<35500){
      const ahead=s*headingX+z*headingZ
      const across=s*headingZ-z*headingX
      const t=phase*.91
      const channel=1320+1780*(sin(ahead/7900+t)-sin(t))+760*sin(ahead/2720)
      const shore=abs(across-channel)-650-290*sin(ahead/4950+phase)
      const flood=coast<-.05?26:52
      const apron=shore>0?ramp(0,1600,shore)*(100+plains*.27)+flood*ramp(0,390,shore):
          -85*ramp(0,940,-shore)
      const shoulder=max(0,abs(across-channel)-(2400+850*sin(ahead/13600+t)))
      const asym=across<channel?.78:1.18
      const ridgeline=.55+.45*ramp(-.53,.50,n(U,V,39,23000,32)+.24*sin(ahead/11300))
      const ledge=ramp(2200,10800,shoulder)
      const high=ramp(3800,19800,shoulder)
      const back=1-ramp(14300,34100,shoulder)
      const profile=apron+asym*max(0,back)*ridgeline*(1360*ledge+7350*high)
        +ramp(1050,5100,shoulder)*max(0,plains)*1.2
      const mix=(1-ramp(16600,35500,abs(s)))*(1-ramp(16500,35500,abs(z)))
      y+=(profile-y)*mix
    }
    return y
  }

  // Bounded, allocation-free contact cache. Entries use canonical
  // angular columns and exact axial rows, not truncated world metres.
  const capacity=8192,mask=capacity-1
  const cachedX=new Int32Array(capacity).fill(-1)
  const cachedZ=new Float64Array(capacity),cachedH=new Float64Array(capacity)
  function vertex(i:number,j:number){
    const k=i&(cylinderColumns-1)
    const address=hash(k,j,431)&mask
    if(cachedX[address]!==k||cachedZ[address]!==j){
      cachedX[address]=k
      cachedZ[address]=j
      cachedH[address]=raw(k*cylinderStep,j*cylinderStep)
    }
    return cachedH[address]!
  }

  function height(u:number,z:number){
    const arc=wrapArc(u)/cylinderStep,jz=z/cylinderStep
    const i=floor(arc),j=floor(jz),a=arc-i,b=jz-j
    const ra=cylinderRadius-vertex(i,j),rb=cylinderRadius-vertex(i+1,j)
    const rc=cylinderRadius-vertex(i,j+1),rd=cylinderRadius-vertex(i+1,j+1)
    if(a===0)return cylinderRadius-(ra+(rc-ra)*b)
    // Intersect the actual chord triangles with the radial ray, rather
    // than interpolating relief in a flat chart and moving the result.
    const d=cylinderStep/cylinderRadius
    const left=-sin(d*a),right=sin(d*(1-a))
    const la=left*ra,lb=right*rb,lc=left*rc,ld=right*rd
    const wb=-(la*(1-b)+lc*b)/(lb-la)
    const cl=cos(d*a),cr=cos(d*(1-a))
    if(wb<=1-b)return cylinderRadius-(ra*(1-b-wb)+rc*b)*cl-rb*wb*cr
    const wc=(b*ld+(1-b)*lb)/(ld-lc)
    return cylinderRadius-((1-b)*rb+(b-wc)*rd)*cr-rc*wc*cl
  }
  const terrain=createTerrainQuery(height, height, ()=>cylinderSea)
  function aridity(arc:number,z:number){
    const v=.49+.52*n(arc,z,13,57200,41)+.21*n(arc,z,49,19800,42)
    return min(1,max(0,v))
  }
  const launchArc=wrapArc(cylinderStartArc)
  const launchY=235+max(cylinderSea,height(launchArc,0))
  return {raw,vertex,height,terrain,aridity,launchArc,launchY}
}

export type CylinderTerrain=ReturnType<typeof createCylinderTerrain>
