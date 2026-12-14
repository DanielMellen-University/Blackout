import { DynamicDrawUsage, Int8BufferAttribute, type BufferAttribute } from 'three'
import { cylinderStep } from './cylinderCoordinates'
import type { CylinderGrid } from './cylinderClipmap'

// Broad rings can rise kilometres over a single parent cell. Sending
// the fine slope with a fully morphed cliff paints wedges of flat sand.
// Reuse the actual next ring's gradients, including across the wrap.
export const cylinderGradePitch=16*cylinderStep
function encode(g:number){return Math.round(127*g/(1+Math.abs(g)))}

export function createCylinderGrades(rings:CylinderGrid[],wall:CylinderGrid){
  let bytes=0
  const updates:Array<()=>void>=[]
  for(const [i,grid] of rings.entries()){
    const fine=grid.geometry.getAttribute('grade') as BufferAttribute
    // The small rings share a vertex layout without extra uploads.
    if(grid.spacing<cylinderGradePitch){
      grid.geometry.setAttribute('parentGrade',fine)
      grid.waterGeometry?.setAttribute('parentGrade',fine)
      continue
    }
    const parent=rings[i+1]??wall
    const source=parent.geometry.getAttribute('grade').array
    const p=grid.geometry.getAttribute('position'),q=parent.geometry.getAttribute('position')
    const stride=1-2*q.getX(0),row=1-2*p.getX(0),rows=1-2*p.getZ(0)
    const dx=p.getX(0)/2-q.getX(0),dz=p.getZ(0)/2-q.getZ(0)
    // Two signed bytes per broad-ring vertex. The bounded slope encoding
    // limits angular quantization to half a degree per component.
    const attr=new Int8BufferAttribute(new Int8Array(2*p.count),2,true).setUsage(DynamicDrawUsage)
    const output=attr.array
    grid.geometry.setAttribute('parentGrade',attr)
    grid.waterGeometry?.setAttribute('parentGrade',attr)
    bytes+=output.byteLength
    let version=-1
    updates.push(()=>{
      if(version===fine.version)return
      version=fine.version
      const x0=dx+Math.round((grid.offset.x-parent.offset.x)/parent.spacing)
      const z0=dz+Math.round((grid.offset.y-parent.offset.y)/parent.spacing)
      // Same B–C diagonal as the parent chord. For an odd/odd sample
      // the anchors are (east,south) and (west,north).
      for(let j=0,k=0;j<rows;j++){
        const start=x0+(z0+(j>>1))*stride
        for(let x=0;x<row;x++){
          const base=start+(x>>1),a=2*(base+(x&1)),b=2*(base+(j&1)*stride)
          output[k++]=encode(.5*(source[a]!+source[b]!))
          output[k++]=encode(.5*(source[a+1]!+source[b+1]!))
        }
      }
      attr.needsUpdate=true
    })
  }
  return {bytes,refresh(){for(const update of updates)update()}}
}
