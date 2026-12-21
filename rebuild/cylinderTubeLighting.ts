import { Vector3 } from 'three'
import type { TubeLattice } from './cylinderTubeSurface'
import type { TubeShore } from './cylinderTubeShore'

/** Recover the transported local axis from two perpendicular wall normals.
 * Calculated once per row, independent of render origin or tile resolution.
 * Share the attribute between land and water, including cut shore faces. */
export function landLighting(lattice:TubeLattice,shore?:TubeShore){
  const {rows,span,columns,inward}=lattice
  const axis=new Vector3(),quarter=new Vector3()
  // Axes always point down positive Z. Store XY and both horizons as
  // one normalized four-byte attribute, with exact zero at byte 128.
  const out=new Uint8Array((shore??lattice).inward.length/3*4)
  for(let row=0;row<rows;row++){
    const first=row*span
    axis.fromArray(inward,3*first).cross(quarter.fromArray(inward,3*(first+columns/4))).normalize()
    // Choose the closest decoded unit vector rather than rounding the
    // projected axes independently (which shifts light across sharp turns).
    const fx=axis.x*127,fy=axis.y*127
    let best=-Infinity,x=128,y=128
    for(let ix=Math.floor(fx);ix<=Math.ceil(fx);ix++)for(let iy=Math.floor(fy);iy<=Math.ceil(fy);iy++){
      const a=ix/127,b=iy/127,z=1-a*a-b*b
      if(z<0)continue
      const score=a*axis.x+b*axis.y+Math.sqrt(z)*axis.z
      if(score>best){best=score;x=128+ix;y=128+iy}
    }
    for(let k=4*first;k<4*(first+span);k+=4){
      out[k]=x;out[k+1]=y
    }
  }
  ridgeShelter(lattice,out)
  if(shore)for(const [i,{a,b,t}] of shore.joins.entries()){
    for(let j=0;j<4;j++)out[4*(shore.baseCount+i)+j]=Math.round(out[4*a+j]!*(1-t)+out[4*b+j]!*t)
  }
  return out
}

/** Two local horizons for diffuse skylight. Sample the same angular spans
 * on either mesh resolution so a shared rim has identical occlusion.
 * The sea diameter comes from opposite vertices of the existing ring. */
function ridgeShelter(lattice:TubeLattice,out:Uint8Array){
  const {rows,span,columns,water,bed}=lattice
  const stride=Math.max(1,columns/128)
  const steps=Math.min(8*stride,columns/4)
  const invSine=Float64Array.from({length:steps},(_,i)=>1/Math.sin(2*Math.PI*(i+1)/columns))
  for(let row=0;row<rows;row++){
    const first=row*span,a=3*first,b=a+3*columns/2
    const radius=.5*Math.hypot(water[a]!-water[b]!,water[a+1]!-water[b+1]!,water[a+2]!-water[b+2]!)
    // The higher the ridge, the smaller its radius. Project its chord
    // onto the local tangent, subtracting the slope of the empty shell.
    // A tall peak near the axis can subtend much more than its wall arc.
    for(let i=0;i<columns;i++){
      const h=Math.max(0,bed[3*(first+i)]!)
      let left=0,right=0
      // Stay on the common 128-column ring even when shading a fine
      // midpoint. Sampling every other neighbor relative to i would
      // alternate between two different silhouettes and stripe the wall.
      for(let j=stride-i%stride;j<=steps;j+=stride){
        const low=(i+columns-j)%columns,high=(i+j)%columns
        const l=bed[3*(first+low)]!,r=bed[3*(first+high)]!
        const inv=invSine[j-1]!
        if(l>h)left=Math.max(left,(l-h)*inv/Math.max(1,radius-l))
        if(r>h)right=Math.max(right,(r-h)*inv/Math.max(1,radius-r))
      }
      out[4*(first+i)+2]=Math.round(255*Math.min(1,left*.5))
      out[4*(first+i)+3]=Math.round(255*Math.min(1,right*.5))
    }
    out[4*(first+columns)+2]=out[4*first+2]!
    out[4*(first+columns)+3]=out[4*first+3]!
  }
}

// Across, inward, forward in the moving wall frame. Both materials use
// this ratio, even while the cylinder is turning under the aircraft.
export const wallKey=[.82,.92,.46] as const
const length=Math.hypot(...wallKey)
export function aircraftLight(clearance:number,radius:number,key:import('three').Vector4){
  if(!Number.isFinite(clearance))return key.set(0,0,0,-1)
  const height=Math.min(1,Math.max(0,clearance/Math.min(38000,.45*radius)))
  const visibility=.52+.48*height*height*(3-2*height)
  return key.set(wallKey[0]/length,wallKey[1]/length,wallKey[2]/length,visibility)
}
