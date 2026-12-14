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

// Humid tropical country breaks into clustered limestone towers. A cell
// centre can move by at most a quarter-cell, so its mound must reach zero
// before the halfway line to any neighbour (radius < .25).
export function humidRelief(x:number,z:number,u:number,v:number,seed:number,
  base:number,plain:number,spine:number,rise:number,dry:number,sea:number){
  const jungle=ramp(17,27,sea)*(1-ramp(.21,.52,dry))*(1-ramp(.57,.88,rise))
  const ice=(1-ramp(-1,14,sea))*ramp(.53,.90,rise)*(1-ramp(.52,.90,dry))
  let y=base
  if(jungle>0){
    const a=.77*x+.23*u,b=.77*z+.23*v
    const cluster=ramp(-.27,.36,noise(a/7160,b/6310,seed+51))
    const karst=cell(a/2320,b/1950,seed+52)
    const towers=(1-ramp(.004,.055,karst.r2))*(320+(karst.id&511))
    const outcrop=cell(b/1240,a/1420,seed+53)
    const spurs=(1-ramp(.002,.051,outcrop.r2))*(125+(outcrop.id&255))
    const limestone=.67*plain+.33*base+(.26+.74*cluster)*Math.max(towers,spurs)+64*spine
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
