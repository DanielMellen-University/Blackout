import { ramp } from '../terrainNoise'
import { terrace } from '../cylinderTubeGeology'

const {abs,atan2,cos,floor,max,min,sin,sqrt}=Math
const turn=2*Math.PI
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const wave=(angle:number,phase:number,amplitude:number)=>sin(angle+amplitude*sin(phase))
const cleft=(field:number,low:number,high:number)=>1-ramp(low,high,abs(field))
function nativeSculpt(foundation:number,weathered:number,radius:number,amount:number){
  // Do not turn an existing low, open line into a cliff. Sculpting
  // can carve anywhere, but new mass grows from established high ground.
  const allow=weathered<=foundation?1:ramp(radius*.205,radius*.303,foundation)
  return mix(foundation,weathered,amount*allow)
}

/** Keep a dry basin recognizable from above without a painted route.
 * Pale salt follows the cut floor, and high shoulders show the rock. */
export function dryTerrainMaterial(material:number,height:number,vertical:number,sculpt:number){
  if(sculpt===0||material<=.745)return material
  const type=material*8,elevation=height/vertical
  const edge=ramp(5.96,6.32,type)*sculpt
  const flats=1-ramp(4700,15700,elevation)
  const salt=1-ramp(.22,.82,abs(type-7))
  const dunes=ramp(7.36,7.99,type)
  const ridge=ramp(23000,55000,elevation)
  const reddishRock=mix(type,6.16,.68*salt*ridge+.37*dunes*ridge)
  const chalk=mix(reddishRock,7.13,.73*salt*flats+.37*dunes*flats)
  return mix(type,chalk,edge)/8
}

export function reliefScale(radius:number,tier:number){
  // Start with the actual local width, not a multiplier chosen by biome.
  // Bound alpine relief so even a massive range has high passages.
  return {vertical:sqrt(radius/158000),long:1+tier*.24}
}

export function zoneLandform(type:number,angle:number,station:number,radius:number,tier:number,
  phase:number,scale:ReturnType<typeof reliefScale>,mass:number,fold:number,cut:number,sculpt=1){
  const v=scale.vertical,z=station/scale.long
  const winds=phase+.32*sin(z/913000)+.17*sin(z/472000)
  const side=cos(angle+winds+.22*mass)
  const roll=.48+mass*.52+fold*.25
  const goodSide=ramp(-.5,.65,side+.45*mass)
  const detail=(4200*fold+1550*cut)*v
  const stream=wave(2*angle+winds+z/1180000,z/618000+phase,.57)
  const tributary=wave(3*angle-winds-z/708000,z/473000-angle,.37)
  const gully=cleft(stream+.12*fold,.025,.32)
  const fork=cleft(tributary+.08*cut,.016,.19)
  const bank=ramp(-.2,.6,mass+.24*fold+.26*side)
  const small=tier<=1
  switch(type){
    case 0:{
      // The close walls need shallow side relief in the narrower ring.
      const gouge=max(gully,.63*fork)
      const moraine=ramp(.14,.78,cos(angle*3-winds+z/613000+.47*mass))
      const uplift=ramp(.28,.91,side+.18*fold)
      const foundation=(-4400+11000*bank*(1-gouge))*v+
        (1-.88*gouge)*moraine*(26000*v+min(205000,radius*.25)*uplift+detail)
      if(small||sculpt===0)return foundation
      // A long carved trough, a broad glacial fan on one side, and an
      // offset headwall on the other. Avoid evenly spaced white ribs.
      const flow=angle+winds+.48*sin(z/1390000+phase)
      const trough=cleft(sin(flow+.19*cos(2*flow-.61)),.13,.64)
      const outwash=ramp(-.48,.73,-cos(flow+.73+.22*sin(z/730000)))
      const collar=ramp(-.17,.86,cos(flow-.44)+.21*cos(flow*2+z/1710000)+.17*mass)
      const wall=ramp(.08,.88,collar+.19*fold)*(1-.91*trough)
      const broken=(1-.57*fork)*(1-.93*trough)
      const weathered=(-6200+8800*outwash+6900*bank*(1-trough))*v+
        (1-.59*outwash)*wall*min(224000,radius*.29)+broken*detail+outwash*(1-.78*trough)*16000*v
      return nativeSculpt(foundation,weathered,radius,sculpt)
    }
    case 1:{
      // In a tight zone the dry ground is split by multiple entrances and
      // submerged saddles. A wider section exposes deep mainland fjords.
      const channel=max(gully,fork*(.52+.35*goodSide))
      const link=cos(3*angle+z/730000-.7*winds)*.49+.34*side+.42*mass+.17*fold
      const island=ramp(-.30,.44,link)*(1-.92*channel)
      const mainland=ramp(-.10,.64,side+.37*mass)*(1-.83*channel)
      const massifs=small?island:mix(island,mainland,.54)
      return -5950-2800*channel+massifs*(15200*v+min(318000,.31*radius)*massifs+detail)
    }
    case 2:{
      const formerSpine=cos(angle+winds+.37*mass+z/2520000)
      const neighbors=.54*cos(3*angle-winds+.45*cos(z/960000))+.35*mass
      const formerSkirt=ramp(-.68,.63,formerSpine+.19*fold)
      const formerCrown=ramp(.36,.96,formerSpine+.18*mass+.07*fold)
      const formerBroken=ramp(-.5,.58,neighbors+.29*fold)*(.23+.74*goodSide)
      const formerPass=(1-.75*gully)*(.54+.46*ramp(-.42,.67,sin(z/591000-angle+.31*mass)))
      const mountain=min(680000,radius*(.35+.055*tier))
      const foundation=(4300+14400*roll+14000*bank*(1-gully))*v+
        (formerSkirt*.22+formerCrown*.72*sin(1.13+.56*mass)**2+formerBroken*.16)*formerPass*mountain
        +detail*(.38+.62*formerSkirt)
      if(small||sculpt===0)return foundation
      // One continuous range with a wide leeward skirt and displaced
      // foothills. The cliff and valley move independently along it.
      const grain=angle+winds+z/3640000+.39*sin(z/1240000+phase)
      const spine=cos(grain+.26*mass)+.24*sin(2*grain-.37)
      const lee=ramp(-.53,.79,sin(grain+.43))
      const skirt=ramp(-.72,.62,spine+.13*fold)
      const crown=ramp(.34,1.05,spine+.13*mass+.065*fold)
      const sideSpur=.46*cos(grain*2-1.49+.63*sin(z/1740000))+.22*cos(3*grain-.5)+.22*mass
      const broken=ramp(-.48,.67,sideSpur+.22*fold)*(.28+.64*lee)
      const valley=cleft(sin(grain+.50*sin(z/690000+.54*phase)),.026,.37)
      const pass=(1-.71*valley)*(.68+.32*ramp(-.42,.65,sin(z/1010000-grain+.18*mass)))
      const weathered=(3800+13000*roll+17200*bank*(1-valley)*(.47+.53*lee))*v+
        (skirt*(.14+.20*lee)+crown*(.65+.14*lee)+broken*.19)*pass*mountain
        +detail*(.38+.62*skirt)
      return nativeSculpt(foundation,weathered,radius,sculpt)
    }
    case 3:{
      if(small){
        // A wetter strand through the islands: easier passages, steeper
        // headlands, and a shallow apron around each separated island.
        const gaps=max(fork,.93*gully)
        const chain=ramp(-.15,.63,cos(4*angle+winds-z/831000)*.47+.52*mass+.21*fold)
        const shoals=chain*(1-.97*gaps)
        return -7100+shoals*(14700*v+min(145000,radius*.34)*shoals+detail)
      }
      const formerDomes=ramp(-.26,.68,.41*cos(6*angle-winds+z/870000)+.52*mass+.12*fold)
      const formerTowers=ramp(.30,.87,formerDomes+.19*fold)
      const foundation=(1900+13600*roll+6500*bank-6800*gully)*v+
        (formerDomes*.27+formerTowers*.67)*(1-.89*max(gully,.66*fork))*min(360000,radius*.38)
      if(sculpt===0)return foundation
      // Shelves and tower country alternate, and a wet basin can
      // occupy the whole opposite flank. No six-fold row of pillars.
      const seam=angle+winds+z/3550000+.51*sin(z/1450000+phase)
      const shoulder=ramp(-.51,.67,cos(seam-.71)+.25*mass+.16*cos(2*seam+z/782000))
      const broken=.44*cos(2*seam-1.41)+.26*cos(3*seam+z/692000)+.42*mass+.14*fold
      const domes=ramp(-.27,.73,broken)
      const towers=ramp(.41,.94,domes+.15*fold)*ramp(.20,.79,shoulder)
      const platform=ramp(-.44,.71,domes+.32*shoulder)*(1-.75*max(gully,.64*fork))
      const basin=(1-shoulder)*ramp(-.35,.81,cos(seam+.91)+.17*mass)
      const floor=max(1800,2300+14600*roll+6100*bank-17800*basin-6700*gully)*v
      const weathered=floor+(platform*.38*(1-.66*basin)+towers*.73*(1-.77*max(gully,fork)))
        *min(372000,radius*.39)
      return nativeSculpt(foundation,weathered,radius,sculpt)
    }
    case 4:{
      const hills=ramp(-.24,.6,.59*mass+.3*fold+.35*side)
      const plain=(4100+9200*roll+(24000+15500*goodSide)*hills)*(1-.77*gully)*v
        -8700*max(gully,.79*fork)+detail*.32
      if(small||sculpt===0)return plain
      // Leave calm broad prairies between the uplands. An inclined
      // shelf can climb on one flank while the lower field stays open.
      const cycle=z/(2650000+530000*sin(phase)**2)-phase/turn
      const stage=floor(cycle),t=2*(cycle-stage)-1
      const choice=.5+.5*sin(stage*2.40+phase*1.67)
      if(choice<.27)return plain
      const axis=angle+winds+.51*sin(stage*1.87+phase)+.31*t
      const slope=cos(axis)+.25*cos(2*axis-.76)+.10*mass
      const apron=ramp(-.10,.64,slope)
      const high=ramp(.32,.97,slope+.19*t+.09*fold)
      const ford=cleft(sin(axis+.36+.25*sin(2.53*t+phase))+.14*fold,.08,.40)
      const relief=min(146000,radius*(.102+.046*choice))
      const breadth=(1-ramp(.47,.97,abs(t)))*ramp(.09,.78,slope)
      const rise=(.20*apron+.80*mix(high,terrace(high,3),.64))*(1-.92*ford)
      const edgeCut=min(plain,(3600+2800*roll+1700*fold)*v)
      // Build on an established shoulder, not on the open floor a
      // pilot can already see and commit to. Leave that low line usable.
      const support=ramp(16000*v,37000*v,plain)
      return mix(plain,edgeCut,.79*ford*breadth*sculpt)+relief*rise*breadth*support*sculpt
    }
    case 5:{
      const bowl=cos(2*angle+winds)+.81*cos(z/714000-winds)+.34*mass
      const ring=ramp(.16,.68,bowl)*(1-ramp(.91,1.44,bowl))
      const cone=ramp(.54,1.68,bowl)*(1-.64*ring)
      const lava=1-.80*max(gully,.76*fork)
      const foundation=(7500+8300*roll+6100*bank)*v+
        (ring*.84+cone*.37)*lava*min(420000,radius*.39)+detail
      if(small||sculpt===0)return foundation
      // The longitudinal stage tapers before its neighbour begins.
      // A giant rim has a high side, a broad lower apron and one
      // eroded break, not pairs of identical fangs around the shell.
      const cycle=z/(2490000+660000*sin(phase)**2)+phase/turn
      const stage=floor(cycle),t=2*(cycle-stage)-1
      const variant=.5+.5*sin(stage*2.399963+phase*1.7)
      const bias=angle+winds+.74*sin(stage*1.579+phase)+.43*t
      const flank=atan2(sin(bias),cos(bias))/(.76+.42*variant)
      const x=flank+.12*sin(5*t+phase)+.065*mass
      const axial=t*(1.11+.19*variant)+.20*x
      const d=sqrt(x*x+axial*axial)
      const spread=(1-ramp(.55,.97,abs(t)))*(1-ramp(.68,1.51,abs(flank)))
      if(spread===0)return foundation
      const seam=.16+.20*sin(stage*2.14+phase)
      const opening=cleft(x-seam-.28*axial,.055,.40)*(1-ramp(-.15,.21,axial))
      const lowerApron=ramp(-.83,.56,-x-.16*axial+.13*fold)
      const toe=(6200+9100*roll+5300*bank+4200*lowerApron)*v+detail*.45
      const mountain=min(565000,radius*(.37+.13*variant))
      let volcanic:number
      if(variant>.34){
        const edge=d+.14*x+.07*fold+.10*sin(5*axial-1.3*x)
        const rim=ramp(.29,.57,edge)*(1-ramp(.71,1.23,edge))
        const inner=1-ramp(.25,.49,edge)
        const raisedWall=rim*(.62+.38*ramp(-.59,.71,x+.22*fold))*(1-.91*opening)
        const rubble=ramp(-.44,.58,fold+.17*mass)*(1-inner)*.10
        volcanic=toe+mountain*(raisedWall*(1-.35*lowerApron)+rubble)*(1-.52*opening)
      }else{
        // An old broad shield and its cooling skirts give a different
        // silhouette after the caldera rather than a second rim.
        const dome=(1-ramp(.20,1.36,d+.16*x))**1.38
        const steps=terrace(.42+.55*dome+.06*fold,4)
        const gash=cleft(x+.25*sin(3.7*axial+.53),.025,.26)*(1-ramp(.36,.83,abs(axial)))
        volcanic=toe+mountain*(.67*dome*steps+.14*lowerApron*dome)*(1-.74*gash)*(1-.71*opening)
      }
      return nativeSculpt(foundation,volcanic,radius,sculpt*spread)
    }
    case 6:{
      // A wide tilted tableland breaks off into a wandering dry wash.
      // One lip stays high and the opposite apron opens to the basin.
      const mesa=ramp(-.24,.56,side+.56*mass+.17*fold)
      const cutThrough=max(gully,.78*fork)
      const upland=terrace(.55+.38*mesa+.10*fold,5)
      const stone=(2800+8700*roll+5200*bank)*v+
        mesa*upland*(1-.91*cutThrough)*min(465000,radius*.41)+detail*.53
      if(sculpt===0)return stone
      const drainage=angle+winds+z/3460000+.58*sin(z/1180000+phase)
      const wash=cleft(sin(drainage+.17*cos(2*drainage+.4)+.065*fold),.07,.48)
      const bankOnOneSide=ramp(-.52,.65,sin(drainage+.58))
      const apron=ramp(-.37,.88,cos(drainage-1.15)+.27*mass)*(1-.73*bankOnOneSide)
      const erosion=max(.92*wash,.64*apron)
      const mouth=(7300+7200*roll+1900*fold)*v
      const ledge=mouth+min(46000,radius*.09)*bankOnOneSide*ramp(.14,.91,apron)
      return mix(stone,min(stone,mix(ledge,mouth,wash)),erosion*sculpt)
    }
    case 7:{
      const escarpment=ramp(.23,.84,side+.36*mass)
      const dryWash=cleft(tributary,.09,.29)
      const old=(1400+3400*roll+960*cut+escarpment*(26000+14000*fold))*v
        +escarpment*bank*(1-.65*dryWash)*min(98000,radius*.10)
      if(sculpt===0)return old
      // An irregular dry playa, with quiet flats on only one broad
      // side. Two gentle toes and a broken rim are visible from above.
      const inlet=angle+winds+.39*sin(z/1090000+phase)+.20*cos(z/577000)
      const ellipse=cos(inlet-.9)+.48*cos(z/1220000+phase)+.10*cos(inlet*2+.6)+.20*mass
      const pan=ramp(-.04,1.04,ellipse)
      const salt=(1750+680*fold+530*cut)*v
      const toe=salt+(1-pan)*min(16000,radius*.045)
      return mix(old,min(old,toe),.96*pan*sculpt)
    }
    default:{
      const angleOfWind=5*angle+z/438000+1.47*mass+winds
      const drift=(sin(angleOfWind)+.28*sin(2*angleOfWind+.31))
      const old=(13300+11400*roll+8400*goodSide+(.53+.64*bank)*11800*drift)*v+detail*.41
      if(sculpt===0)return old
      // A changing wind direction makes crescent fields instead of
      // a full ring of evenly spaced ribs. Only some ridges stand high;
      // their low end opens back into a broad, readable interdune flat.
      const gust=angle+winds+z/2490000
      const head=3*gust+.73*sin(gust+.92)+.49*cos(z/968000+phase)
      const flank=cos(gust-.6)+.41*cos(z/1060000+phase)
      const field=ramp(-.56,.75,flank+.29*mass)
      const crest=ramp(-.22,.92,cos(head+.55*sin(z/473000)+.37*mass))
      const lee=ramp(-.44,.63,sin(head+.27))
      const flat=1-ramp(.10,.82,field*crest+.19*lee)
      const floor=(5900+6400*roll+2900*bank+1130*fold)*v
      const broad=mix(old,min(old,floor),.85*flat)
      const duneHeight=min(45000,radius*.105)*(.44+.56*field)
      return nativeSculpt(old,broad+duneHeight*field*crest*crest*(.18+.48*lee),radius,sculpt)
    }
  }
}
