import { noise, ramp } from './terrainNoise'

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
