import { circumference, cylinderLaunchYaw, cylinderStartArc, deltaArc, wrapArc } from './cylinderCoordinates'
import { hash, ramp } from './terrainNoise'

type Field=(arc:number,z:number,around:number,span:number,channel:number)=>number
const {abs,cos,floor,max,min,sin,sqrt}=Math
const alongX=sin(cylinderLaunchYaw),alongZ=cos(cylinderLaunchYaw)
const mix=(a:number,b:number,t:number)=>a+(b-a)*t

// The chart is a cylinder in X and an open line in Z. Basin nodes are
// indexed in this space, not by render tile, camera or detail level.
const columns=5,extent=circumference/columns
const margin=.34,reach=19600 // < margin * extent, including the last wrapped column
const column=(i:number)=>(i%columns+columns)%columns
// Six neighbours on a staggered lattice. Consecutive pairs are reverse
// directions, so an incoming link has direction d ^ 1 in its home row.
const neighbours=[
  [[-1,0],[1,0],[-1,-1],[0,1],[0,-1],[-1,1]],
  [[-1,0],[1,0],[0,-1],[1,1],[1,-1],[0,1]]
] as const
type Node={x:number,z:number,rank:number,mouth:number}
type Channel={
  x:number,z:number,ux:number,uz:number,length:number,
  from:number,to:number,split:number,side:number,fork:number
}

function drainage(seed:number){
  // Lower potential captures the flow. Every node has at most one
  // outlet, all links are strictly downhill, and several rivers can
  // empty into one inlet. Use the same unwrapped coordinates for each
  // end of an edge; only the hash sees the angular column modulo five.
  const potential=(i:number,j:number)=>hash(column(i),j,seed+1009)
  function node(i:number,j:number):Node{
    const h=hash(column(i),j,seed+1013),rank=potential(i,j)
    const offset=(bits:number)=>extent*(margin+(1-2*margin)*bits/65535)
    const q=rank/4294967296
    return {x:(i+.5*(j&1))*extent+offset(h&65535),z:j*extent+offset(h>>>16),
      rank,mouth:3130-7950*q+3840*(1-ramp(0,.28,q))}
  }
  function outlet(i:number,j:number){
    const source=potential(i,j),row=neighbours[j&1]!
    let best=0,direction=-1
    for(let d=0;d<6;d++){
      const [di,dj]=row[d]!,p=potential(i+di,j+dj)
      // Unequal resistance breaks symmetric fans around sinkholes.
      const grade=(source-p)*(1+(hash(source,p,seed+517)&255)/70)
      if(grade>best){direction=d;best=grade}
    }
    return direction
  }
  // Capture the two dominant feeders of a basin. Six-way radial
  // junctions look like the underlying lattice; lower-volume courses
  // instead hang above the trunk. Cache only this field's graph.
  const rows=new Float64Array(512).fill(Infinity),cols=new Int8Array(512)
  const feeders=new Uint8Array(512)
  function accepts(i:number,j:number,inlet:number){
    i=column(i)
    const k=hash(i,j,101)&511
    if(rows[k]!==j||cols[k]!==i){
      rows[k]=j;cols[k]=i
      const row=neighbours[j&1]!,p=potential(i,j)
      let first=0,second=0,a=Infinity,b=Infinity
      for(let d=0;d<6;d++){
        const [x,z]=row[d]!,q=potential(i+x,j+z)
        if(q<=p||q>=b||outlet(i+x,j+z)!==(d^1))continue
        if(q<a){b=a;second=first;a=q;first=1<<d}
        else {b=q;second=1<<d}
      }
      feeders[k]=first|second
    }
    return feeders[k]!&(1<<inlet)
  }
  function catchment(i:number,j:number){
    const home=node(i,j),channels:Channel[]=[],row=neighbours[j&1]!
    // The two outer nodes can send a diagonal across this cell's corners.
    // All remaining links are at least margin cells away. Each shared
    // segment uses the same upstream endpoint, even seen from the far side.
    let isolated=true
    for(let dx=-1;dx<=1;dx++){
      const origin=dx===0?home:node(i+dx,j)
      for(let d=0;d<6;d++){
        const [di,dj]=row[d]!
        if(dx&&(dj===0||dx*(di+.5-(j&1))>0))continue
        const a=i+dx+di,b=j+dj
        if(!accepts(a,b,d^1)&&!accepts(i+dx,j,d))continue
        if(dx===0)isolated=false
        const other=node(a,b),up=origin.rank>other.rank?origin:other,down=up===origin?other:origin
        const vx=down.x-up.x,vz=down.z-up.z,length=sqrt(vx*vx+vz*vz)
        const h=hash(up.rank,down.rank,seed+1019)
        channels.push({x:up.x,z:up.z,ux:vx/length,uz:vz/length,length,from:up.mouth,to:down.mouth,
          split:.25+.5*(h&65535)/65535,side:h&65536?1:-1,fork:.28+.76*(h>>>17)/32767})
      }
    }
    return {i,j,home,channels,isolated}
  }
  const cells:Array<ReturnType<typeof catchment>|undefined>=new Array(256)
  return (x:number,z:number)=>{
    const j=floor(z/extent),i=floor(x/extent-.5*(j&1)),key=hash(i,j,97)&255
    const cell=cells[key]
    if(cell&&cell.i===i&&cell.j===j)return cell
    return cells[key]=catchment(i,j)
  }
}

// Near a shoreline, a single signed grade keeps the camera, contact
// surface and the 9 / 37 m meshes on precisely the same bank.
function alluvium(shore:number,ripple:number){
  const depth=max(-330,shore*.048)
  const shelf=ramp(320,3910,shore)*(106+178*ramp(-.42,.55,ripple))
  return depth+shelf
}

/**
 * A warped drainage graph cuts a continuous tectonic sheet. Wide folds
 * and tilted sediment benches make the skyline; high-frequency signal
 * is confined to low-amplitude talus, not multiplied by mountain height.
 * All values are metres in the unrolled chart, independent of LOD.
 */
export function createCylinderGeology(seed:number,n:Field){
  const basin=drainage(seed)
  const origin=hash(seed,13,70),style=hash(seed,18,613)
  const offsetX=(origin&65535)*4.5,offsetZ=(origin>>>16)*4.8
  const skew=(origin&1?1:-1)*(.11+.22*((style>>>8)&255)/255)
  const side=style&1?1:-1,wet=1-((style>>>16)&255)/255
  const phase=(style&65535)/65536*2*Math.PI
  const mouths=(hash(seed,25,1321)>>>16)/65536
  const dune=ramp(.73,.99,1-wet),strait=ramp(.64,.96,wet)
  const estuary=ramp(.24,.94,wet),ochre=1-ramp(.11,.63,wet)

  return function geology(arc:number,z:number){
    const u=arc+offsetX+z*skew,v=z+offsetZ
    // Deform the whole map once. Tributaries, floodplains and uplift
    // therefore bend together, including across the cylindrical seam.
    const bend=n(u,v,8,71500,1),curl=n(u,v,12,57600,2)
    const fault=n(u,v,26,20800,3),fan=n(u,v,36,15600,4)
    const folds=n(u,v,80,7900,5),grain=n(u,v,216,3210,6)
    const x=wrapArc(u+12100*bend+3700*fault+910*folds+193*grain)
    const y=v+10910*curl+3370*fan+740*folds-151*grain

    // Broad slabs underlie both the low plains and the alpine regions.
    // The soft plateau steps are geological benches, not biome borders.
    const platform=n(x,y,8,134000,7)+.32*n(x,y,22,48000,8)
    const plateau=ramp(-.29,.37,platform)
    const base=970+4740*plateau+2520*ramp(.31,.69,platform)+620*platform
    const pressure=n(x-.55*y,y,6,99400,9)+.38*curl
    const strength=ramp(-.34,.39,pressure)
    const strike=n(x-.26*y,y,10,72700,10)+.16*fault
    const arm=n(x+.42*y,y,26,37400,11)
    const shoulder=1-ramp(.024,.54,abs(strike+.15*arm))
    const backbone=1-ramp(.025,.29,abs(strike-.19*arm+.049*folds))
    const buttress=1-ramp(.03,.42,abs(arm+.21*fault))
    const province=mix(.28,1.19,strength)
    const uplift=province*(shoulder*(6740+4230*buttress)+8460*backbone)
    // Talus flutes taper out on open, low-angle plains and ice shelves.
    const strata=n(x,y,65,10800,12)+.38*folds
    const rough=.29+.43*shoulder+.38*strength
    const debris=rough*(1700*strata+570*folds+315*grain+77*n(u,v,557,1070,13))
    const land=max(290,base+uplift+debris)

    // A channel's projected position controls both its width and floor.
    // Incoming forks widen on the way to the join. Dry headwaters become
    // raised passes instead of terminating at the edge of a sea mask.
    const cell=basin(x,y)
    let floorY=land
    for(const ch of cell.channels){
      const a=x-ch.x,b=y-ch.z
      const forward=a*ch.ux+b*ch.uz,lateral=b*ch.ux-a*ch.uz
      const t=min(ch.length,max(0,forward)),end=forward-t
      const d2=lateral*lateral+end*end
      if(d2>=reach*reach)continue
      const d=sqrt(d2)
      const width=mix(ch.from,ch.to,ramp(0,ch.length,t))+1080*fan+460*folds
      const shore=d-width
      const gravel=alluvium(shore,grain+fan)+2210*ramp(0,7100,-width)
      const flood=max(800,width+1120)
      const flank=ramp(flood,reach,d)
      const foot=mix(gravel,land,flank)
      // A hanging valley joins its parent obliquely and fans into the
      // divide. Both ends return to the parent with zero derivative.
      const offset=lateral*ch.side
      const branch=abs(forward-ch.split*ch.length+ch.fork*offset+610*folds)
      const fork=(1-ramp(460,6180,branch))*ramp(0,9800,offset)*(1-ramp(12400,reach,d))
      // Limit incision in the highest folds: multiplying a 30 km
      // mountain by a narrow notch creates knife faces at the outlet.
      const cut=max(0,foot-gravel)
      floorY=min(floorY,foot-fork*cut*12300/(14600+cut))
    }
    if(cell.isolated&&cell.home.mouth>0){
      // A local minimum with no inflowing links can retain an inland sea.
      const a=x-cell.home.x,b=y-cell.home.z,d=sqrt(a*a+b*b)
      if(d<reach){
        const shore=d-cell.home.mouth-1350*fan
        floorY=min(floorY,mix(alluvium(shore,grain),land,ramp(max(0,cell.home.mouth+1120),reach,d)))
      }
    }

    // The lowest continental plates subside into bays independent of
    // channel direction. Spurs can emerge from the sea as islands.
    const coast=22500+38400*platform+1440*strength+1120*strata+310*grain
    if(coast<17900){
      const shore=alluvium(coast,grain+fan)
      floorY=min(floorY,mix(shore,land,ramp(1580,17900,coast)))
    }

    // One coastal rift opens onto the launch reach. It can be a flooded
    // glacial sound, an island estuary or an incised dry canyon. It has
    // finite extent and fades completely into the drainage network.
    const local=deltaArc(arc,cylinderStartArc)
    const front=local*alongX+z*alongZ,across=local*alongZ-z*alongX
    const dist=abs(across)
    const reachBlend=(1-ramp(19800,41300,dist))*ramp(-37900,-9500,front)*(1-ramp(47500,83100,front))
    const saddle=ramp(10500,37800,z)*(1-ramp(72400,123000,z))
      *(1-ramp(11900,32700,abs(local-4600*bend)))*ramp(0,4300,-across)
    floorY*=1-.77*saddle
    if(!reachBlend)return floorY
    const inland=ramp(0,8100,abs(front))
    const gulf=ramp(4150,13800,front)*(1-ramp(21200,38100,front))
    const sweep=sin(front/6260+phase)+.53*sin(front/2490-phase)
    const channel=side*1420+inland*(1590*sweep+1710*fan+710*folds)
      +gulf*(dune*(3570*sin(front/4030+phase)+1300*folds)-3550*strait)
    const sound=ramp(11100,22500,front)
    const channelWidth=690+574*estuary+inland*(330+estuary*(2330+1510*curl)+460*folds)
      +sound*1150+gulf*(1640*strait+1730*mouths-660*dune)
    let bank=abs(across-channel)-max(570,channelWidth)
    // A second arm of the delta divides then meets the parent. The bar
    // between them widens into a grassy peninsula in dry country.
    const bifurcation=ramp(.50,.85,mouths)+.62*(1-ramp(.14,.42,mouths))
    const delta=ramp(3700,10300,front)*(1-ramp(13100,29700,front))*bifurcation
    const branch=channel-delta*side*(5320+2860*estuary+2380*bend+980*grain)
    const backwater=abs(across-branch)-(660+820*estuary+250*fan)*delta
    bank=min(bank,backwater)
    const tidal=alluvium(bank,grain+.54*folds)
    const tidalFlat=tidal<=0?tidal:tidal*315/(315+tidal)
    const lower=mix(tidalFlat,tidal,ramp(1050,3710,dist))

    // Scarps on one bank face eroded benches on the other. At least
    // one side opens toward the axis; the flight doesn't start inside
    // a pair of matching walls. Lower spurs turn with the waterline.
    const outcrop=sin(front/5890+phase)+.63*strata
    const width=6240+1840*fault+870*folds+1740*outcrop
    const apron=ramp(560,5280,bank)*ramp(1230,4300,dist)
    const riser=ramp(1600,width+4400,dist)
    const toe=ramp(width-2460,width+1530,dist)
    const coldShelf=ramp(width+280,16170+3070*fan,dist)
    const mesa=ramp(width+1430,width+7180,dist)
    const upper=mix(coldShelf,mesa,ochre)
    const massif=10140+3790*strength+3640*buttress+1740*fault+2070*strata
    const tributary=abs(front-7850+.176*dist-1070*fan)
    const pass=(1-ramp(1220,4560,tributary))*ramp(1800,5700,dist)*(1-ramp(14900,24700,dist))
    const ledge=ramp(-.22,.39,fan+.58*folds-.21*grain)
    const flank=max(0,(910+1780*ledge)*riser+toe*(1840+710*outcrop)+upper*(massif-3420)+debris)
    const hanging=1-.79*pass*(across*side<0?1:.25)
    const open=ramp(0,3900,-across)*(1-ochre*(1-ramp(10500,18300,front)))
    const peninsula=(.27+.73*ramp(.20,.72,fault+.62*curl))*(1-ramp(23700,40100,front))
    const bight=mix(.06,.46,peninsula)
    const start=lower+apron*flank*hanging*mix(1,bight,open)
    return mix(floorY,start,reachBlend)
  }
}
