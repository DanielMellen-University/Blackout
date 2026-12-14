import { circumference, cylinderStartArc, wrapArc } from './cylinderCoordinates'
import { hash } from './terrainNoise'

const {abs,floor,sin,PI}=Math
const span=220000
// From cool, wet lowlands to hot, dry ones, then back. Neighbouring
// sectors share a climate or meet the next one rather than painting
// thin rainbow rings wherever dry and wet regions touch.
const climate=[0,1,2,3,4,5,5,4,3,2,1,0]

function influence(d:number,z2:number){
  const t=1-d*d-z2
  if(t<=0)return 0
  return t*t*t*t
}

/** Broad air masses, independent of peaks, rivers and level of detail.
 * Each row has two opposite cores; its orientation and rain gradient
 * vary with the seed. Elevation and exposure modify this lowland
 * climate in the material, not on the shared flight surface. */
export function createCylinderClimate(seed:number){
  const style=hash(seed,18,613)
  const launch=((style>>>16)&255)*6>>8
  const offset=style&1?launch:11-launch
  const pace=1.25+.45*(style&255)/255
  const phase=hash(35,8,seed)*PI/2147483648
  const drift=hash(54,5,seed)*PI/2147483648
  const x0=.23*sin(phase)+.067*sin(drift)
  const z0=.16*sin(drift)+.043*sin(phase)
  function aridity(arc:number,z:number){
    const u=wrapArc(arc-cylinderStartArc)*2/circumference
    // Bend the fronts across and down the tube. Integer harmonics keep
    // their values and tangents continuous through the longitude seam.
    const wind=.23*sin(phase+z/119000)+.067*sin(drift+z/38700)-x0
    const x=u+wind-2*floor((u+wind)*.5)
    const v=z/span+.16*sin(drift+PI*u)+.043*sin(phase+3*PI*u)-z0
    const j=floor(v)
    let sum=0,weight=0
    // Support ends before a third row can contribute. Even halfway
    // between rows a nearest core is <= .5 units away in either axis.
    for(let k=0;k<2;k++){
      const row=j+k,h=hash(72,row,seed)
      const center=row===0?0:(h&65535)/32768
      const step=offset+floor(row*pace+(h>>>16)/65536)
      const at=(step%12+12)%12
      const tilt=((h>>>8&255)/255-.5)*.32
      const a=climate[at]!+tilt,b=climate[(at+1)%12]!-tilt
      const dx=abs(x-center),d=dx>1?2-dx:dx
      const z2=(v-row)*(v-row)
      const p=influence(d,z2),q=influence(1-d,z2)
      sum+=a*p+b*q
      weight+=p+q
    }
    // Cores at (index + .5)/6: tundra, maritime, prairie, steppe,
    // copper badlands, pale desert. Stream one continuous scalar.
    return (sum/weight+.5)/6
  }
  return {aridity}
}
