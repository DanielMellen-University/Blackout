import { circumference, cylinderColumns, cylinderRadius, cylinderLaunchYaw, cylinderStartArc, cylinderStep, deltaArc, wrapArc } from './cylinderCoordinates'
import { createBasins } from './cylinderBasins'
import { hash, ramp } from './terrainNoise'
import { createTerrainQuery, type TerrainQuery } from './terrainQuery'

const {abs,cos,floor,max,min,sin}=Math
export const cylinderSea=0
export const cylinderLaunchClearance=810
// Open-world shores need a shared slope through sea level. The seabed
// fell away immediately while the land ramp began near-flat; sampling
// that imbalance bent the visible coast as it moved between cells.
function outerShore(coast:number,bed:number,distance:number){
  const edge=abs(coast)
  if(edge>=.0055||distance<=35500)return bed
  const soften=(1-ramp(.0024,.0055,edge))*ramp(35500,38000,distance)
  return bed+(105*coast-bed)*soften
}

// Keep broad summits a few kilometres below the flight limit, and
// compress only rare extreme tops instead of flattening them at a cap.
export const cylinderReliefCeiling=34000
const peakCompressionStart=29800
const peakHeadroom=cylinderReliefCeiling-peakCompressionStart
function peakEnvelope(height:number){
  return height<=peakCompressionStart?height:
    peakCompressionStart+peakHeadroom*(1-Math.exp((peakCompressionStart-height)/peakHeadroom))
}
const headingX=sin(cylinderLaunchYaw),headingZ=cos(cylinderLaunchYaw)
const spatialPeriod=2*Math.PI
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
  const phase=(hash(seed,7,521)%1048576)*spatialPeriod/1048576
  const valleyStyle=hash(seed,18,613)
  const side=valleyStyle&1?1:-1
  const breadth=.86+.41*((valleyStyle>>>8)&255)/255
  const warmth=((valleyStyle>>>16)&255)/255
  const valleyTone=.24+.50*warmth
  const alpine=1-ramp(.08,.22,warmth)
  const gulf=1-ramp(.25,.72,warmth)
  const dryBasin=ramp(.43,.80,warmth)
  const dividedMesa=ramp(.80,.97,warmth)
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
  function relief(u:number,z:number){
    const bend=n(u,z,17,29500,1),sway=n(u,z,31,27100,2)
    const U=u+4400*bend,V=z+4700*sway
    const coast=.185+n(U,V,11,48100,3)+.39*n(U,V,27,21900,7)
      +.111*n(U,V,83,8500,8)
    const s=deltaArc(u,cylinderStartArc)
    const distance=max(abs(s),abs(z))
    const along=s*headingX+z*headingZ,acrossRoute=s*headingZ-z*headingX
    // Carry the ordinary river valley farther at the higher cruise
    // speed, blending it out along its length instead of walling it off.
    const extension=(1-ramp(3700,10400,abs(acrossRoute)))*ramp(2500,6300,along)*
      (1-ramp(42000,55500,along))
    const nearLaunch=distance<35500||extension>0
    // Offshore cells beyond the launch province use this depth alone.
    // The original seeded basin shaping still happens on the result.
    if(!nearLaunch&&coast<0)return outerShore(coast,211*coast/(.18-coast),distance)
    const plains=79+165*n(U,V,95,6500,9)+39*n(u,z,269,2300,10)
    let profile=0,mix=0
    // A geological province, not a separate scripted flight surface.
    // Open coastal valley at launch; let it fade back into the larger
    // world over several ridges. It wraps through the same seam.
    if(nearLaunch){
      const ahead=along,across=acrossRoute
      const t=phase*.91
      const channel=side*(1370+breadth*(1920*(sin(ahead/9980+t)-sin(t))+490*sin(ahead/2720)))
      const bay=gulf*(ramp(1100,8800,ahead)-ramp(13400,24900,ahead))*
        (2750+1750*ramp(-.12,.48,coast))
      const narrows=dryBasin*(ramp(150,4400,ahead)-ramp(11100,19300,ahead))
      const shelfWidth=breadth*(690+280*sin(ahead/6260+phase))
      const shore=abs(across-channel-side*.56*bay)-shelfWidth-bay+narrows*.39*shelfWidth
      const flood=24+21*ramp(-.10,.06,coast)
      const broadApron=shore>0?ramp(0,1600,shore)*(100+plains*.27+dryBasin*66)+flood*ramp(0,390,shore):
          -85*ramp(0,940,-shore)
      // Use the same shallow slope across the wet line. Starting both
      // banks with different quadratic ramps made a smooth shoreline
      // pick up regular teeth when the contact lattice interpolated it.
      // Keep that slope through the 37 m detail band so the next
      // coarser mesh does not grow teeth as it approaches the jet.
      const wetBank=1-ramp(43,73,abs(shore))
      const apron=broadApron+(shore*.009-broadApron)*wetBank
      const shoulder=max(0,abs(across-channel-side*.4*bay)-(2400+850*sin(ahead/13600+t)+.78*bay))
      const asym=side*(across-channel)<0?.76+warmth*.20:1.15
      const serration=n(U,V,52,16400,32)+.29*n(U,V,109,8350,33)
      const ridgeline=.62+.38*ramp(-.58,.63,serration+.35*sin(ahead/10900))
      const crag=n(U,V,134,7700,18)+.20*n(U,V,289,3650,19)
      const fold=n(u,z,185,8100,47)+.18*n(u,z,420,2900,48)
      const foot=ramp(1350,4490,abs(across-channel))
      const ledges=ramp(-.37,.095,crag)*(.47+.53*ramp(-.14,.26,fold))
      const fissure=ramp(.018,.22,abs(fold-.16*serration))
      const spur=foot*(570+1020*ramp(-.39,.49,serration))*ledges*(.31+.69*fissure)
      const ledge=ramp(1800,11300,shoulder)
      const high=ramp(3800,19800,shoulder)
      const seam=shoulder+870*serration+440*fold
      const bands=1380*ramp(950,2440,seam)+1820*ramp(4140,5810,seam)+2360*ramp(8500,11100,seam)
      const rising=1620*ledge+7550*high
      const bankHeight=rising+(bands+820*high-rising)*dryBasin
      const back=1-ramp(14300,34100,shoulder)
      // Allow the inlet to wander inside its broad coastal plain.
      // Shoulders rise out of both banks, not across the low valley floor.
      const wanderingBank=ramp(520,2100,abs(across+.23*(channel-side*1370)))
      // Keep a broad low floodplain as the river wanders from side to
      // side. Mountain shoulders close in only beyond its banks.
      const lowPlain=ramp(5800,12600,ahead)*(1-ramp(42800,55600,ahead))*
        (1-ramp(2500,7100,abs(across+.45*channel)))
      const bank=wanderingBank*(1-lowPlain)
      profile=apron+bank*(asym*max(0,back)*ridgeline*(bankHeight+spur)
        +ramp(1050,5100,shoulder)*max(0,plains)*1.2)
      // The new ranges rise out of wide foothills. Two staggered
      // ramps create real shoulder country rather than scaled cones.
      // Keep the wet line, apron and center of the flight corridor.
      const massif=.64+.36*ramp(-.44,.60,serration+.29*sin(ahead/11200+t))
      const rounded=ramp(780,7030,shoulder)*(1-ramp(17000,31800,shoulder))
      const crest=ramp(3930,12600,shoulder+420*fold)*(1-ramp(18400,30500,shoulder))
      const terraces=4800+3650*ramp(-.38,.46,crag+.31*serration)
      const summit=15500+10600*ramp(-.34,.57,serration+.42*fold)
      let uplift=bank*asym*massif*(rounded*terraces+crest*summit)
      if(dividedMesa>0){
        // Very dry seeds split one broad shoulder with an oblique
        // side canyon. The other bank keeps a wide, stepped tableland.
        const acrossMesa=side*(across-channel)
        const bendOfCanyon=8350+.43*(acrossMesa-5000)+1550*sin(t)
        const cleft=(1-ramp(1080,4800,abs(ahead-bendOfCanyon)))*
          ramp(2300,5200,acrossMesa)*(1-ramp(11700,17600,acrossMesa))
        const shelfCross=-acrossMesa+590*serration
        const shelf=ramp(3000,5700,shelfCross)*(1-ramp(9500,16900,shelfCross))
        const terraceEnd=ramp(350,4600,ahead)*(1-ramp(15300,23600,ahead))
        profile+=(580*bank*shelf*terraceEnd-.77*cleft*max(0,profile-apron))*dividedMesa
        // New rock wings stop at the old traversable side pass.
        const throat=(1-ramp(1800,6800,abs(ahead-bendOfCanyon)))*
          ramp(1300,3800,acrossMesa)*(1-ramp(13300,18800,acrossMesa))
        uplift*=1-.99*ramp(.16,.70,dividedMesa)*throat
      }
      profile+=uplift*(.57+.43*ramp(3600,16400,abs(ahead)))
      if(alpine>0){
        // The coldest provinces get broad hanging benches, scoured into
        // one side valley. Keep this off the low launch floor and its inlet.
        const snowShelf=1640*ramp(940,3520,seam)+2170*ramp(3280,8130,seam)
        const outer=1-ramp(10900,21400,shoulder)
        const hollowAlong=1-ramp(2700,6700,abs(ahead-7600-1660*sin(t)))
        const hollowAcross=1-ramp(1080,3940,abs(side*(across-channel)-8950))
        const cut=hollowAlong*hollowAcross
        const bedrock=.87+.13*ramp(-.36,.51,fold)
        profile+=alpine*bank*outer*bedrock*snowShelf*(1-.80*cut)
      }
      const province=(1-ramp(16600,35500,abs(s)))*(1-ramp(16500,35500,abs(z)))
      mix=1-(1-province)*(1-extension)
    }
    if(mix===1)return profile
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
    if(distance>32000&&coast>.14&&y<11500){
      // Inland provinces rise as broad shelves. Keep coasts low and
      // leave the tallest peaks alone; passes remain cut below the shelf.
      const inland=ramp(.14,.46,coast)*ramp(32000,62000,distance)
      const province=ramp(.11,.58,n(U,V,15,88300,54)+.21*terrace)
      const lowland=1-ramp(3600,11500,y)
      y+=(900+4050*gullies)*province*inland*lowland
    }
    if(coast>.105){
      // Broad mountain provinces grow in a subset of land cells. Valleys
      // still run through them and the low coast/river remains at its datum.
      const province=n(U,V,11,78600,55)+.26*terrace
      const range=ramp(-.13,.51,province)*ramp(.105,.46,coast)*ramp(26900,55000,distance)
      const buttress=ramp(-.53,.37,fault)
      const tracts=.47+.53*ramp(-.27,.50,terrace+.48*bend)
      const cutBack=.21+.79*ramp(.033,.43,cut)
      y+=range*cutBack*(3900+14300*buttress)*tracts
    }
    if(!nearLaunch)return outerShore(coast,y,distance)
    return y+(profile-y)*mix
  }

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
