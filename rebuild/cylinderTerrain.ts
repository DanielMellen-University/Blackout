import { circumference, cylinderColumns, cylinderRadius, cylinderStartArc, cylinderStep, deltaArc, wrapArc } from './cylinderCoordinates'
import { createBasins } from './cylinderBasins'
import { createCylinderLandscape } from './cylinderLandscape'
import { hash, ramp } from './terrainNoise'
import { createTerrainQuery, type TerrainQuery } from './terrainQuery'

const {abs,cos,floor,max,min,sin}=Math
export const cylinderSea=0
export const cylinderLaunchClearance=810
// Keep broad summits a few kilometres below the flight limit, and
// compress only rare extreme tops instead of flattening them at a cap.
export const cylinderReliefCeiling=34000
const peakCompressionStart=29800
const peakHeadroom=cylinderReliefCeiling-peakCompressionStart
function peakEnvelope(height:number){
  return height<=peakCompressionStart?height:
    peakCompressionStart+peakHeadroom*(1-Math.exp((peakCompressionStart-height)/peakHeadroom))
}
function gradient(d:number,a:number,b:number){
  const x=(d&1)?-a:a, y=(d&2)?-b:b
  return d&4?(x+y)*.7071067811865476:d&8?x:y
}
// Periods are authored at the original circumference. Preserve widths
// in metres after reducing the shell instead of squeezing every range.
const bandsAround=(period:number)=>Math.max(1,Math.round(period*.5))
function eased(t:number){return t*t*t*(t*(6*t-15)+10)}
function blendGradients(a:number,b:number,p:number,q:number,r:number,s:number){
  const x=eased(a),y=eased(b)
  const m=gradient(p,a,b)*(1-x)+gradient(q,a-1,b)*x
  const n=gradient(r,a,b-1)*(1-x)+gradient(s,a-1,b-1)*x
  return (m+(n-m)*y)*1.4142135623730951
}
// A gradient lattice on the unrolled surface: the first and last
// sectors share gradients, not merely colours or matching endpoints.
export function wrappedNoise(arc:number,z:number,period:number,axialSpan:number,seed:number){
  period=bandsAround(period)
  const u=wrapArc(arc)*period/circumference,v=z/axialSpan
  const i=floor(u),j=floor(v),a=u-i,b=v-j
  const next=i+1===period?0:i+1
  return blendGradients(a,b,hash(i,j,seed)&15,hash(next,j,seed)&15,
    hash(i,j+1,seed)&15,hash(next,j+1,seed)&15)
}

export function createCylinderTerrain(seed:number){
  const valleyStyle=hash(seed,18,613)
  const warmth=((valleyStyle>>>16)&255)/255
  const valleyTone=.24+.50*warmth
  // A field usually samples many adjacent vertices within each octave's
  // cell. Cache only the four integer directions, never the blend.
  const bands=64,cellX=new Int32Array(bands).fill(-1),cellZ=new Float64Array(bands)
  const rightX=new Int32Array(bands),directions=new Uint8Array(4*bands)
  function n(arc:number,z:number,period:number,span:number,k:number){
    if(k<0||k>=bands)return wrappedNoise(arc,z,period,span,seed+k)
    period=bandsAround(period)
    const u=wrapArc(arc)*period/circumference,v=z/span
    const i=floor(u),j=floor(v),next=i+1===period?0:i+1,at=4*k
    if(cellX[k]!==i||cellZ[k]!==j||rightX[k]!==next){
      cellX[k]=i;cellZ[k]=j;rightX[k]=next
      const bandSeed=seed+k
      directions[at]=hash(i,j,bandSeed)&15
      directions[at+1]=hash(next,j,bandSeed)&15
      directions[at+2]=hash(i,j+1,bandSeed)&15
      directions[at+3]=hash(next,j+1,bandSeed)&15
    }
    return blendGradients(u-i,v-j,directions[at]!,directions[at+1]!,directions[at+2]!,directions[at+3]!)
  }
  const relief=createCylinderLandscape(seed,n)
  const basins=createBasins(seed,relief),wet={water:0}
  function raw(u:number,z:number){
    const ground=basins.shape(u,z,relief(u,z),wet)
    wet.water=min(wet.water,cylinderReliefCeiling)
    return peakEnvelope(ground)
  }

  // Bounded, allocation-free contact cache. Entries use canonical
  // angular columns and exact axial rows, not truncated world metres.
  const capacity=8192,mask=capacity-1
  const cachedX=new Int32Array(capacity).fill(-1)
  const cachedZ=new Float64Array(capacity),cachedH=new Float64Array(capacity),cachedW=new Float64Array(capacity)
  function addressOf(i:number,j:number){
    const k=i&(cylinderColumns-1)
    const address=hash(k,j,431)&mask
    if(cachedX[address]!==k||cachedZ[address]!==j){
      cachedX[address]=k
      cachedZ[address]=j
      cachedH[address]=raw(k*cylinderStep,j*cylinderStep)
      cachedW[address]=wet.water
    }
    return address
  }
  const vertex=(i:number,j:number)=>cachedH[addressOf(i,j)]!
  const waterVertex=(i:number,j:number)=>cachedW[addressOf(i,j)]!
  function renderSample(i:number,j:number,data:Float32Array,k:number,step=cylinderStep){
    const address=addressOf(i,j)
    data[k]=cachedH[address]!
    data[k+1]=aridity(i*step,j*step)
    data[k+2]=cachedW[address]!
  }

  let lastU=Infinity,lastV=Infinity,lastH=0,lastW=0
  function query(u:number,z:number){
    if(u===lastU&&z===lastV)return
    lastU=u;lastV=z
    const arc=wrapArc(u)/cylinderStep,jz=z/cylinderStep
    const i=floor(arc),j=floor(jz),a=arc-i,b=jz-j
    const ka=addressOf(i,j),ha=cachedH[ka]!,wa=cachedW[ka]!
    const kb=addressOf(i+1,j),hb=cachedH[kb]!,wb=cachedW[kb]!
    const kc=addressOf(i,j+1),hc=cachedH[kc]!,wc=cachedW[kc]!
    const kd=addressOf(i+1,j+1),hd=cachedH[kd]!,wd=cachedW[kd]!
    lastH=chord(a,b,ha,hb,hc,hd)
    lastW=(wa||wb||wc||wd)?chord(a,b,wa,wb,wc,wd):cylinderSea
  }
  const height=(u:number,z:number)=>{query(u,z);return lastH}
  const water=(u:number,z:number)=>{query(u,z);return lastW}
  function chord(a:number,b:number,ha:number,hb:number,hc:number,hd:number){
    const ra=cylinderRadius-ha,rb=cylinderRadius-hb,rc=cylinderRadius-hc,rd=cylinderRadius-hd
    if(a===0)return ha+(hc-ha)*b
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
  function clearsHull(u:number,y:number,z:number,reach:number){
    if(y-reach<=cylinderSea)return false
    const r=cylinderRadius-y
    if(r<=reach)return false
    // The 10 mm margin also covers local chord sag. Above the shared
    // envelope no part of the swept hull can reach land or water.
    const ceiling=y-reach-.01
    if(ceiling>cylinderReliefCeiling)return true
    // A hull sphere moves at most 'reach' from the aircraft. Project
    // that box conservatively into wall coordinates at its inner edge.
    const span=cylinderRadius*Math.atan2(reach,r-reach)
    const x0=floor((u-span)/cylinderStep),x1=Math.ceil((u+span)/cylinderStep)
    const z0=floor((z-reach)/cylinderStep),z1=Math.ceil((z+reach)/cylinderStep)
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
      const key=addressOf(i,j)
      if(cachedH[key]!>=ceiling||cachedW[key]!>=ceiling)return false
    }
    return true
  }
  const terrain:TerrainQuery={...createTerrainQuery(height,height,water),clearsHull}
  function aridity(arc:number,z:number){
    const dry=.49+.52*n(arc,z,13,57200,41)+.21*n(arc,z,49,19800,42)
    const influence=(1-ramp(14000,39000,abs(deltaArc(arc,cylinderStartArc))))*(1-ramp(14000,39000,abs(z)))
    if(influence===0)return min(1,max(0,dry))
    return min(1,max(0,dry+(valleyTone+.30*n(arc,z,67,11400,43)-dry)*influence))
  }
  const launchArc=wrapArc(cylinderStartArc)
  const launchY=cylinderLaunchClearance+max(cylinderSea,height(launchArc,0))
  return {raw,vertex,waterVertex,renderSample,height,water,basinAt:basins.choose,terrain,aridity,launchArc,launchY}
}

export type CylinderTerrain=ReturnType<typeof createCylinderTerrain>
