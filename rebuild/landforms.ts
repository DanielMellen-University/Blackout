import { cell, noise, ramp } from './terrainNoise'

// A long windward slope with a shorter slip face. Blend a triangular ramp
// with a rounded profile to keep a crest without stepped height bins.
function dune(phase:number){
  const f=phase-Math.floor(phase)
  const t=f<.69 ? f/.69 : (1-f)/.31
  return t*(.38+.62*t*(3-2*t))
}

// These are continuous weights, not the quantised palette sent to the GPU.
// A changing biome can therefore never introduce a step in the flight surface.
export function dryRelief(x:number,z:number,u:number,v:number,seed:number,
  base:number,plain:number,spine:number,rise:number,dry:number,sea:number){
  const warm=ramp(10,24,sea)
  const arid=warm*ramp(.51,.84,dry)
  const savanna=warm*ramp(.32,.55,dry)*(1-ramp(.6,.83,dry))*(1-ramp(.41,.82,rise))
  if(arid+savanna===0)return base
  let y=base
  if(savanna>0){
    const bench=noise(u/4350,v/3650,seed+43)+.28*noise(v/1650,-u/1650,seed+44)
    const hills=plain+(98+590*rise)*ramp(.035,.25,bench)+68*spine+36*bench
    y+=(hills-y)*savanna
  }
  const table=ramp(.18,.65,rise)
  if(arid>0&&table<1){
    const gust=noise(u/2450,v/1820,seed+45)
    const wind=(x*.914-z*.406)/818+.55*gust+.139*noise(x/1330,z/1185,seed+46)
    const sand=.72*plain+27+(.99+.59*gust)*(122*dune(wind)+25*dune(wind*1.83+.77*gust))
      +rise*190*spine
    y+=(sand-y)*arid*(1-table)
  }
  if(arid>0&&table>0){
    // A broad tableland cut by a winding ravine. Build continuous caps at
    // three different heights rather than quantising the mountain field.
    const bed=noise(u/5350,v/4170,seed+47)+.24*noise(v/1470,u/1270,seed+48)
    const layers=375*ramp(-.29,-.105,bed)+475*ramp(-.015,.15,bed)+705*ramp(.225,.40,bed)
    const channel=Math.abs(noise(u/6180,v/4750,seed+49)+.11*noise(u/1730,v/1930,seed+50))
    const rims=(285+layers)*(.36+.68*rise)*ramp(.03,.235,channel)
    const mesa=.78*plain+45+rims+95*spine+30*bed
    y+=(mesa-y)*arid*table
  }
  return y
}

// A soluble limestone bed is broken by deep, oblique cuts. Long
// escarpments split into smaller outliers where the channels intersect;
// unlike centred domes, adjacent outcrops can share a saddle or a ledge.
export function humidRelief(x:number,z:number,u:number,v:number,seed:number,
  base:number,plain:number,spine:number,rise:number,dry:number,sea:number){
  const jungle=ramp(17,27,sea)*(1-ramp(.21,.52,dry))*(1-ramp(.57,.88,rise))
  const ice=(1-ramp(-1,14,sea))*ramp(.53,.90,rise)*(1-ramp(.52,.90,dry))
  let y=base
  if(jungle>0){
    const a=.77*x+.23*u,b=.77*z+.23*v
    const cluster=ramp(-.27,.36,noise(a/7160,b/6310,seed+51))
    const fracture=noise(a/830,b/520,seed+52)+.27*noise(b/310,a/355,seed+53)
    const fault=noise((a-248*fracture)/3270,(b+150*fracture)/1700,seed+76)
    const crack=Math.abs(noise((a+b)/2560,(b-a)/3790,seed+77)+.16*fracture)
    const plinth=ramp(-.12,.16,fault+.22*fracture)
    const wall=ramp(.11,.32,fault-.14*fracture)
    const neck=ramp(.013,.175,crack)
    const cliffs=(170*plinth+wall*(407+179*crack))*(.23+.77*neck)
    const limestone=.72*plain+.28*base+(.33+.67*cluster)*cliffs+76*spine
    y+=(limestone-y)*jungle
  }
  if(ice>0){
    // Relatively quiet ice floors between sharp, exposed ridges.
    const channel=Math.abs(noise(u/7380,v/6400,seed+54)+.19*noise(v/2840,u/2100,seed+55))
    const carve=1-ramp(.026,.31,channel)
    const floor=.70*plain+365+835*rise+90*noise(u/3900,v/3900,seed+56)+88*spine
    y+=(floor-y)*ice*carve
  }
  return y
}

// A volcanic province can contain a vent, not a whole carpet of cones.
// Radius and summit vary by cell; warped flanks rise to a collapsed rim.
// Support ends before the nearest-cell boundary, even on a noisy rim.
export function caldera(x:number,z:number,seed:number,base:number,spine:number,
  rise:number,odd:number,land:number){
  const strength=land*ramp(.34,.57,odd)*ramp(.17,.52,rise)
  if(strength===0)return
  const centre=cell(x/19200,z/19200,seed+57)
  if(centre.r2>=.24*.24)return
  const r=Math.sqrt(centre.r2)
  const outside=.176+(centre.id&255)*.00025
  const weight=strength*(1-ramp(.71*outside,outside,r))
  if(weight===0)return
  const rim=.026+((centre.id>>>8)&63)*.00018
  const cap=2390+((centre.id>>>14)&1023)
  const fold=noise(x/1970,z/1970,seed+58)+.43*noise(z/720,-x/720,seed+59)
  const dist=r*(1+.139*fold)
  const slope=Math.max(0,Math.min(1,(outside-dist)/(outside-rim)))
  const cone=565+(cap-565)*slope*(.29+.71*slope)
  const bowl=1-ramp(.33*rim,.96*rim,dist)
  const summit=cone-730*bowl+(146*fold+235*(spine-.5))*(1-.9*bowl)
  return {height:base+(summit-base)*weight,hot:weight>.83&&dist<.57*rim}
}

// The high ranges are long folds rather than isotropic mounds. A long
// tilted backslope meets a short broken escarpment along the fault; a
// second drainage field cuts across it, carrying rock into side valleys.
export function divide(x:number,z:number,u:number,v:number,seed:number,base:number,plain:number,
  rise:number,spine:number,inland:number){
  const strength=ramp(84,390,base)*ramp(.05,.52,rise)
  if(strength===0)return base
  const a=.819*u-.574*v,b=.574*u+.819*v
  const bend=noise(x/4500,z/3300,seed+65)
  const fault=noise((a+1370*bend)/6200,b/15300,seed+66)
    +.185*noise(b/4570,a/1870,seed+67)
  const branch=noise((b+1290*fault)/2380,(a+610*bend)/5300,seed+68)
    +.20*noise((b-a)/1360,(b+a)/1750,seed+69)
  const cross=noise(x/720,z/610,seed+70)+.36*noise(z/257,x/237,seed+71)
  const shoulder=fault+.062*branch+.019*cross
  const back=ramp(-.61,-.08,shoulder)
  const face=1-ramp(-.068,.17,shoulder)
  const slab=back*face
  const spur=ramp(.025,.48,Math.abs(branch+.11*cross))
  const fold=.085+.087*bend+.43*spine+.394*slab+.138*spur+.066*cross
  const carve=(1-ramp(.02,.224,Math.abs(shoulder-.335)))*(.46+.32*spur)
  const range=rise*(235+rise*3500*Math.max(.01,fold)*(1-carve))
  return base+strength*(plain+inland*range-base)
}

// Hard beds stand proud of the shoulders. Weather the ledges in long
// strips with short gullies, tapering the wear into the low flats.
export function outcrop(x:number,z:number,u:number,v:number,seed:number,y:number){
  const rock=ramp(125,670,y)
  if(rock===0)return y
  const seam=noise((.81*x+.59*z)/330,(.81*z-.59*x)/870,seed+72)
  const vein=noise(x/160,z/213,seed+73)+.43*noise(z/84,x/72,seed+74)
  const run=noise((u+.83*v)/945,(v-.83*u)/2140,seed+75)+.34*seam+.17*vein
  const gully=(1-ramp(.008,.295,Math.abs(run)))*ramp(-.33,.44,seam+.25*vein)
  const rockbed=(y+.012*u-.068*v+107*seam+31*vein)/194
  const step=rockbed-Math.floor(rockbed)
  const ledge=ramp(.12,.67,step)-step
  return y+rock*(91*ledge+46*seam+12*vein+36*run-74*gully)
}

// Raise wide continental cores, not individual vertices. These are
// separate, much coarser folds than the kilometre-scale escarpments.
export function plate(x:number,z:number,seed:number){
  const a=.616*x-.788*z,b=.788*x+.616*z
  return ramp(.135,.799,noise(a/97200,b/70300,seed+85)
    +.181*noise(b/34600,a/48600,seed+86))
}

export function highlands(x:number,z:number,seed:number,c:number,rise:number,
  y:number,plain:number,mass:number,shelf:number){
  const a=.615*x-.788*z,b=.788*x+.615*z
  // A beach is a few metres high, even beside a major mountain range.
  // Build the support from the continent and its large shelves, never
  // from a sand bank, rock outcrop or the precise outline of the shore.
  const inland=ramp(.025,.345,c)*ramp(.072,.479,Math.max(shelf,mass*.6-.09))
  const fracture=noise(b/26600,a/29100,seed+82)
  const terrace=noise(a/56800,b/50100,seed+81)+.25*fracture
  const low=ramp(-.42,.135,terrace)
  const high=ramp(.08,.656,terrace)
  const platform=(10700*low+23300*high)*(1+.22*fracture+.18*terrace)

  // Separate the long crest, its broad ramp and its broken lee face.
  // The tributary cuts are several kilometres wide, tapering into
  // shallower passes and low, irregular benches rather than sharp slots.
  const cut=noise(z/26100,x/20800,seed+84)
  const river=noise((x+.12*z)/56100,z/69700,seed+83)
  const bank=river+.152*cut
  const rampSide=ramp(-.16,.195,bank)
  const slope=Math.abs(bank)
  const floor=ramp(.021,.585-.147*rampSide,slope)
  const crest=noise((a+5500*cut)/23500,b/54600,seed+90)+.124*fracture
  const shoulder=ramp(-.66,.04,crest)*(1-ramp(.06,.54,crest))
  const spurs=rise*(2200+rise*7150*shoulder)
  const apron=platform+spurs+1550*low*shoulder
  const shelter=ramp(.072,.54,noise(x/70900,z/53800,seed+96)+.148*noise(z/31600,x/19600,seed+97))
  const broad=inland*floor*apron*(1-.68*shelter)
  const detail=1+ramp(.015,.259,c)*(-.69+1.20*floor)
  const surface=plain+(y-plain)*detail+broad
  if(mass<=.15)return surface

  // A much wider spine carries the exceptional peaks up from the
  // surrounding high country. Let its footprint span the whole plate.
  const h=ramp(.15,.98,mass)
  const bend=noise(a/38500,b/48700,seed+87)
  const axis=noise((a+8900*bend)/38700,b/82000,seed+88)
  const crown=1-ramp(.014,.79,Math.abs(axis-.16*bend))
  const fold=noise(a/22200,b/27400,seed+89)
  const ridge=1-ramp(.04,.89,Math.abs(fold+.22*axis))
  const spine=1-Math.abs(noise(a/13800,b/27100,seed+91))
  const cap=69600+43600*crown+19100*ridge*crown+9000*spine*spine
  return surface+h*(22400+h*(cap-22400))
}
