import { Vector3 } from 'three'
import type { TubeLattice } from './cylinderTubeSurface'
import type { TubeShore } from './cylinderTubeShore'

/** Recover the transported local axis from two perpendicular wall normals.
 * Calculated once per row, independent of render origin or tile resolution.
 * Keep the attribute local to the land material, including cut shore faces. */
export function lightAxes(lattice:TubeLattice,shore?:TubeShore){
  const {rows,span,columns,inward}=lattice
  const axis=new Vector3(),quarter=new Vector3()
  const out=new Int8Array((shore??lattice).inward.length)
  for(let row=0;row<rows;row++){
    const first=row*span
    axis.fromArray(inward,3*first).cross(quarter.fromArray(inward,3*(first+columns/4))).normalize()
    const x=Math.round(axis.x*127),y=Math.round(axis.y*127),z=Math.round(axis.z*127)
    for(let k=3*first;k<3*(first+span);k+=3){
      out[k]=x;out[k+1]=y;out[k+2]=z
    }
  }
  if(shore)for(const [i,{a,b,t}] of shore.joins.entries()){
    for(let j=0;j<3;j++)out[3*(shore.baseCount+i)+j]=Math.round(out[3*a+j]!*(1-t)+out[3*b+j]!*t)
  }
  return out
}

/** Two local horizons for diffuse skylight. Sample the same angular spans
 * on either mesh resolution so a shared rim has identical occlusion.
 * The sea diameter comes from opposite vertices of the existing ring. */
export function ridgeShelter(lattice:TubeLattice,shore?:TubeShore){
  const {rows,span,columns,water,bed}=lattice
  const out=new Uint8Array((shore??lattice).inward.length/3*2)
  const stride=Math.max(1,columns/128)
  for(let row=0;row<rows;row++){
    const first=row*span,a=3*first,b=a+3*columns/2
    const radius=.5*Math.hypot(water[a]!-water[b]!,water[a+1]!-water[b+1]!,water[a+2]!-water[b+2]!)
    const step=Math.max(1,radius*2*Math.PI*stride/columns)
    for(let i=0;i<columns;i++){
      const h=Math.max(0,bed[3*(first+i)]!)
      let left=0,right=0
      for(let j=1;j<=Math.min(8,columns/4);j++){
        const low=(i+columns-j*stride)%columns,high=(i+j*stride)%columns
        left=Math.max(left,(bed[3*(first+low)]!-h)/j)
        right=Math.max(right,(bed[3*(first+high)]!-h)/j)
      }
      out[2*(first+i)]=Math.round(255*Math.min(1,left/(2*step)))
      out[2*(first+i)+1]=Math.round(255*Math.min(1,right/(2*step)))
    }
    out[2*(first+columns)]=out[2*first]!
    out[2*(first+columns)+1]=out[2*first+1]!
  }
  if(shore)for(const [i,{a,b,t}] of shore.joins.entries()){
    for(let j=0;j<2;j++)out[2*(shore.baseCount+i)+j]=Math.round(out[2*a+j]!*(1-t)+out[2*b+j]!*t)
  }
  return out
}
