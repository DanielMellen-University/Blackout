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
