import { hash,ramp } from '../terrainNoise'
import type { HabitatZone } from './zoneLayout'
import type { ZoneClimate } from './zoneClimate'

const {abs,atan2,cos,floor,max,min,sin}=Math
const tau=2*Math.PI
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const bell=(x:number,inner:number,outer:number)=>1-ramp(inner,outer,abs(x))
export const regionalPassKinds=['departure apron','open basin','island weave','ridge pass','shelf crest','bay approach','outside shoulder'] as const
export type RegionalPassKind=typeof regionalPassKinds[number]
export type Catchment='estuary'|'river bend'
export type RegionalPass={start:number;end:number;z0:number;span:number;heading:number;aperture:number;hand:number;kind:RegionalPassKind;cue:number;shape:number;relief:number;catchment?:Catchment}

const choices:readonly (readonly RegionalPassKind[])[]=[
  ['open basin','bay approach','ridge pass','island weave'],
  ['island weave','bay approach','open basin','ridge pass'],
  ['open basin','ridge pass','shelf crest','bay approach'],
  ['ridge pass','shelf crest','open basin','bay approach'],
  ['shelf crest','open basin','ridge pass','shelf crest'],
]

export function planRegionalPasses(seed:number,zone:HabitatZone,family:ZoneClimate['family'],home:number,launchBearing:number){
  const edgeA=zone.lo+490000,edgeB=zone.hi-540000
  const unit=(i:number,salt:number)=>hash(zone.id,salt+103*i,seed)/2**32
  const passes:RegionalPass[]=[]
  function set(start:number,end:number,heading:number,aperture:number,hand:number,kind:RegionalPassKind,cue:number,shape:number,relief:number,catchment?:Catchment){
    const z0=(start+end)/2
    passes.push({start,end,z0,span:z0-start,heading,aperture,hand,kind,cue,shape,relief,...catchment&&{catchment}})
  }
  if(zone.id===0){
    // The low line after the launch fork used to end in an unrelated ridge.
    // Open into the native plain gradually, without an endless floor trench.
    const start=max(edgeA,home+1100000),end=min(edgeB,home+4160000)
    if(end>start+400000)set(start,end,launchBearing,1.05+.13*unit(0,1024),1,'departure apron',home+1680000,.35,.68)
  }
  for(const [i,curve]of zone.curves.entries()){
    const lead=min(curve.length*.095,720000)
    const begin=max(edgeA,curve.start-1230000)
    const end=min(edgeB,curve.start+max(1100000,lead+410000))
    if(end-begin<1320000||curve.start-begin<725000)continue
    if(passes.some(w=>begin<w.end+235000&&end>w.start-235000))continue
    // This is the outside bank of the entrance bend. The inner side
    // remains broad enough to fly either high or low.
    const outside=atan2(curve.ex,-curve.ey)+Math.PI
    set(begin,end,outside,1.1+.19*unit(i,1011),unit(i,1012)<.5?-1:1,'outside shoulder',curve.start,
      unit(i,1023),.64+.31*unit(i,1026))
  }
  const startAt=max(edgeA,zone.id===0?home+4100000:-Infinity)
  const length=edgeB-startAt
  if(length>=1600000){
    // Different zones have different rhythms. A quiet recovery can last
    // several seconds, and a ridge and bay do not fill the same footprint.
    const cells=max(1,floor(length/(3100000+1150000*unit(0,1014)))),cell=length/cells
    const pace=unit(0,1015)
    const clan=choices[family]!,offset=floor(unit(0,1028)*clan.length)
    let previous:RegionalPassKind|null=null
    let hasCatchment=false
    for(let i=0;i<cells;i++){
      const roll=unit(i,1018)
      if(roll<.14+.23*pace)continue
      let kind=clan[(offset+i+floor(unit(i,1029)*2))%clan.length]!
      if(kind===previous)kind=clan.find(k=>k!==kind)??'open basin'
      const fraction=kind==='open basin'?.34:kind==='ridge pass'?.27:kind==='island weave'?.35:.30
      const half=min(cell*fraction,755000+510000*unit(i,1017)+zone.peak*.15)
      const mid=startAt+cell*(i+.4+.20*unit(i,1019))
      const start=mid-half,end=mid+half
      if(end>edgeB||passes.some(w=>start<w.end+305000&&end>w.start-305000))continue
      // Major landmarks drift from wall to wall. Many are on the approach
      // side; the opposite side still retains native terrain. Both the
      // drift and the still stretches survive image composition changes.
      const bias=.61*sin(zone.id*.67+unit(0,1016)*tau)
      const swing=(2*unit(i,1020)-1)*(.62+.63*pace)
      const bearing=launchBearing+bias+(i%3===1?swing*.28:swing)
      // One coherent piece of wet country makes a stronger change of
      // pace than scattered puddles. Leave the next low stretch quiet.
      let catchment:Catchment|undefined
      if(!hasCatchment&&zone.tier>=2&&end-start>1780000){
        if(family===1&&kind==='island weave')catchment='estuary'
        if(family===2&&(kind==='open basin'||kind==='bay approach'))catchment='river bend'
      }
      set(start,end,bearing,.99+.50*unit(i,1021),unit(i,1022)<.5?-1:1,kind,
        mid-half*.35,unit(i,1025),.58+.42*unit(i,1027),catchment)
      hasCatchment||=catchment!==undefined
      previous=kind
    }
  }
  return passes.sort((a,b)=>a.start-b.start)
}

export function regionalPassAt(passes:readonly RegionalPass[],z:number){
  return passes.find(p=>z>=p.start&&z<=p.end)??null
}

/** Shape selected terrain patches, not routes prescribed to the jet.
 * Real shared ground tapers at the edges and retains dry or wet contact. */
export function regionalPassBed(p:RegionalPass,z:number,angle:number,radius:number,
  ground:number,mass:number,fold:number,sculpt=1){
  const t=(z-p.z0)/p.span
  if(abs(t)>=1)return ground
  const diff=angle-p.heading
  const x=atan2(sin(diff),cos(diff))/p.aperture*p.hand
  const envelope=(1-ramp(.50,1,abs(t)))*(1-ramp(.63,1,abs(x)))
  if(envelope<=0)return ground
  const cross=x-(.13+.12*p.shape)*sin(t*2.29)
  const scale=min(365000,radius*.315)*(.70+.30*p.relief)
  const ordinary=5200+min(20000,radius*.052)+2800*fold+4100*mass
  let relief=ground
  switch(p.kind){
    case 'departure apron':{
      // A broad apron leads out of the chosen launch line. Its widening
      // skirt and softer upslope remove the abrupt local-to-native wall.
      const swell=.86+.10*sin(t*1.77-.4)
      const centre=bell(cross+.07,.35,swell)
      const rising=6400+min(15800,radius*.070)*ramp(.05,.86,t)+1900*fold+1700*mass
      relief=mix(ground,min(ground,rising),.99*centre)
      break
    }
    case 'open basin':{
      // A broad quiet vista, with one ridge left on the other flank. A
      // shallow swale is not a permanent trench or a star-shaped obstacle.
      const plain=bell(cross+.38+.10*t,.43,1.17)
      const swale=bell(cross+.44+.27*sin(t*1.85),.05,.21)
      const basin=ordinary*.72+(1-swale)*scale*.065
      relief=mix(ground,mix(min(ground,basin),min(ground,basin-10000*swale),.7),.87*plain)
      break
    }
    case 'island weave':{
      // Uneven staggered shoals, not twin ribbons flanking a shared ridge.
      const shoalA=bell(t+.40,.075,.44)*bell(cross-.35-.115*sin(t*2),.08,.48)
      const shoalB=bell(t-.18,.046,.52)*bell(cross+.35+.12*sin(t*1.8),.08,.43)
      const reef=bell(t-.57,.042,.32)*bell(cross-.57,.02,.32)
      const shelf=max(shoalA*(.67+.19*p.shape),shoalB,reef*.59)
      const hollow=min(ground,-3800-2600*mass+1420*fold)
      relief=mix(ground,hollow,.91*bell(cross,.59,.94))+scale*.54*shelf*shelf
      break
    }
    case 'ridge pass':{
      // An oblique range with one visible natural pass through it, rather
      // than two symmetric tracks. A gradual high scout route is available.
      const crest=bell(t-.58*cross+.08,.10,.76)
      const shoulder=bell(cross+.28,.28,1.09)*(.53+.38*ramp(-.27,.54,mass+.37*fold))
      const pass=bell(cross-.24-.16*t,.074,.30)
      const bed=min(ground,ordinary+scale*.095)
      relief=mix(ground,bed,.95*pass)+scale*.91*crest*shoulder*(1-.94*pass)
      break
    }
    case 'shelf crest':{
      // Open lowland climbs into a single long inclined shelf. Geological
      // folds soften the rise instead of constructing an artificial step.
      const upland=ramp(-.72,.67,cross+.45*t+.07*fold)*bell(t-.05,.43,.97)
      const lip=ramp(.27,.66,cross+.43*t+.04*fold)
      const foothill=bell(cross+.35+.19*t,.22,.79)
      const hollow=min(ground,ordinary*.90)
      relief=mix(ground,hollow,.78*foothill)+scale*upland*(.34+.33*lip+.09*mass)
      break
    }
    case 'bay approach':{
      // One open basin rather than slalom. A curved headland on the far
      // side lets the next shoreline become visible before the point.
      const shore=-.12+.35*cos(t*1.78+.63)+.11*sin(t*4.2)
      const bay=1-ramp(-.34,.26,cross-shore+.10*fold)
      const hook=bell(t-.18,.12,.83)*ramp(-.14,.56,cross-shore+.10*mass)
      const shallow=min(ground,-2600-3100*mass+990*fold)
      relief=mix(ground,shallow,.93*bay)+scale*.65*hook*(1-bay)
      break
    }
    default:{
      const spine=bell(t+.32,.28,.91)
      const slope=ramp(-.64,.33,cross+.28*t)
      const inside=1-ramp(-.39,.28,cross+.18*t)
      relief=mix(ground,min(ground,ordinary+scale*.14),.85*inside)
        +scale*.72*spine*slope*(1-inside)*(.72+.28*mass)
    }
  }
  const original=mix(ground,relief,envelope)
  if(!p.catchment||sculpt<=0)return original
  return wetCatchmentBed(p.catchment,p.shape,t,x,radius,original,mass,fold,sculpt)
}

/** Carve connected wet ground; no decal, fake water, flight corridor,
 * or new obstruction. The seaward flank is wide and the opposite bank
 * still carries the original ridge. */
function wetCatchmentBed(form:Catchment,shape:number,t:number,cross:number,radius:number,
  original:number,mass:number,fold:number,sculpt:number){
  const estuary=form==='estuary'
  const mouth=ramp(-.72,.56,t)
  const channel=estuary?-.23+.33*sin(2.2*t+.49*shape):
    -.13+.36*sin(2.72*t+.57)+.10*sin(5.1*t-1.5*shape)
  const offset=cross-channel
  const longPoint=bell(t-.03,.11,.60)*ramp(.10,.54,offset+.035*mass)
  const backwater=bell(t+.31,.08,.64)*(1-ramp(-.37,-.09,offset))
  // One intact headland projects from the upper shore. The low shore
  // broadens into a bay instead of the same channel profile at every row.
  const inner=(estuary?.27+.30*mouth:.18+.19*bell(t-.16,.10,.88))
    +.12*backwater-.13*longPoint
  const bank=ramp(inner*.64,inner+.24,abs(offset)+.045*fold)
  const floor=-9600+1320*fold+950*mass+(estuary?3300*(1-mouth):1750*bell(t+.41,.04,.53))
  const bluff=9600+min(128000,radius*.154)*(.46+.54*longPoint)+3900*fold
  const target=mix(floor,bluff,bank)
  const fades=(1-ramp(.57,.99,abs(t)))*(1-ramp(.70,.98,abs(cross)))
  return mix(original,min(original,target),fades*sculpt)
}
