import { circumference, cylinderLaunchYaw, cylinderStartArc, deltaArc, wrapArc } from './cylinderCoordinates'
import { hash, ramp } from './terrainNoise'

// Keep the old cell width in metres so every closed rim fits inside
// its home cell even at the largest rotated lake size.
const cells=8
const acrossSpan=circumference/cells
const axialSpan=34000
const alongX=Math.sin(cylinderLaunchYaw),alongZ=Math.cos(cylinderLaunchYaw)
const {abs,cos,floor,hypot,sin}=Math
export interface Basin {
  arc:number
  axial:number
  across:number
  along:number
  cos:number
  sin:number
  level:number
  shoreStyle:number
}

/** Sparse closed tarns. A band of solid rim surrounds every water mask. */
export function createBasins(seed:number,height:(u:number,z:number)=>number){
  const cacheX=new Int32Array(64).fill(-1),cacheZ=new Float64Array(64)
  const sites:Array<Basin|undefined>=new Array(64)
  // Don't stamp a reservoir into a cliff. On steep parent relief a
  // constant-height lip would raise (or cut) an almost vertical outer
  // wall. Check this only when a candidate enters the bounded cache.
  function onShelf(lake:Basin){
    for(let i=0;i<8;i++){
      const a=1.40*lake.across*cos(i*Math.PI/4)
      const b=1.40*lake.along*sin(i*Math.PI/4)
      const h=height(lake.arc+a*lake.cos-b*lake.sin,lake.axial+a*lake.sin+b*lake.cos)
      if(abs(h-lake.level-550)>.55*hypot(a,b))return false
    }
    return true
  }
  function cell(i:number,j:number){
    const address=hash(i,j,92)&63
    if(cacheX[address]===i&&cacheZ[address]===j)return sites[address]
    cacheX[address]=i
    cacheZ[address]=j
    const e=hash(i,j,seed+521)
    let site:Basin|undefined
    if((e&255)<167){
      const arc=(i+.30+.39*((e>>>8)&255)/255)*acrossSpan
      const axial=(j+.31+.37*((e>>>16)&255)/255)*axialSpan
      // Keep a whole lake rim outside the long departure valley. Lakes
      // at the edge of it should not deposit a ridge across the river.
      const u=deltaArc(arc,cylinderStartArc)
      const front=u*alongX+axial*alongZ,side=u*alongZ-axial*alongX
      const departure=front>-6000&&front<52500&&abs(side)<12700
      if(!departure&&(abs(u)>18000||abs(axial)>18000)){
        const ground=height(arc,axial),s=hash(i,j,seed+875)
        if(ground>760&&ground<8100){
          const angle=((s>>>22)&1023)*Math.PI/510
          site={arc,axial,across:3900+12*(s&255),along:2600+11*((s>>>8)&255),
            cos:cos(angle),sin:sin(angle),level:5*Math.round((ground+85)/5),shoreStyle:(s>>>16)&63}
          if(!onShelf(site))site=undefined
        }
      }
    }
    sites[address]=site
    return site
  }
  function choose(arc:number,z:number){return cell(floor(wrapArc(arc)/acrossSpan)&(cells-1),floor(z/axialSpan))}
  function shape(arc:number,z:number,y:number,out:{water:number}){
    out.water=0
    const site=choose(arc,z)
    if(!site)return y
    const a=deltaArc(arc,site.arc),b=z-site.axial
    const x=(a*site.cos+b*site.sin)/site.across
    const w=(-a*site.sin+b*site.cos)/site.along
    const d=hypot(x,w)
    if(d>=1.50)return y
    let rim=site.level-180
    if(d>.42){
      // Receding coves, longer shelves and high shoulders replace the
      // constant-height rim. The water plane and the closed overflow
      // envelope remain fixed; the central floor is untouched.
      const u=x/d,v=w/d
      const flip=(site.shoreStyle&1)?-1:1
      const lobe=flip*(4*u*u*u-3*u)
      const inset=(.059+.00047*site.shoreStyle)*(.5+.5*(.65*lobe+.35*2*u*v))
      const shoulder=(225+2.4*site.shoreStyle)*ramp(.09,.77,.68*(2*v*v-1)+.32*lobe)
      // Bend the inner shore without moving the outer overflow lip.
      const cove=(.069+.00026*site.shoreStyle)*(.64*lobe+.36*(1-2*v*v))
        *ramp(.42,.58,d)*(1-ramp(.73,.98,d))
      rim+=650*ramp(.42+inset,.97+.33*inset,d+cove)+shoulder*ramp(.66,1.013,d)
    }
    // The visible basin and the water-mask boundary are inside a
    // complete raised rim, even overlooking an abrupt lower valley.
    // Maximum radius 6960 × 1.50 still fits the smallest cell
    // margin (0.31 × 34000), so no lip crosses an ownership boundary.
    const blend=1-ramp(1.05,1.50,d)
    if(d<1.04)out.water=site.level
    return y+(rim-y)*blend
  }
  return {shape,choose}
}
