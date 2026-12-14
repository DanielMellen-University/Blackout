import type { BufferGeometry, Frustum } from 'three'
import type { CylinderGrid } from './cylinderClipmap'
import { cylinderRadius } from './cylinderCoordinates'

// Regular rings and the complete wall are already in ascending axial
// order, even after the land and water split. Subdivided triangles can
// start partway through a row; all their minimum Zs remain in their
// parent's integer row. No rebuilt indices for each possible view.
function firstAt(geometry:BufferGeometry,count:number,row:number){
  const values=geometry.getIndex()!.array,positions=geometry.getAttribute('position')
  let lo=0,hi=count/3
  while(lo<hi){
    const mid=(lo+hi)>>>1
    const k=3*mid
    const min=Math.min(positions.getZ(values[k]!),positions.getZ(values[k+1]!),positions.getZ(values[k+2]!))
    if(min<row)lo=mid+1
    else hi=mid
  }
  return lo*3
}

function range(geometry:BufferGeometry){
  let count=0
  return {
    select(first:number,end:number){
      const index=geometry.getIndex()!
      count=geometry.drawRange.count
      const n=Math.min(index.count,count)
      const start=firstAt(geometry,n,first)
      const stop=end<=first?start:firstAt(geometry,n,end)
      geometry.setDrawRange(start,stop-start)
    },
    restore(){geometry.setDrawRange(0,count)}
  }
}

/** Narrow the submitted interval only. Leave sampling, stitching and
 *  the backing atlas unchanged, including on a camera-only turn. */
export function createCylinderWindow(grid:CylinderGrid){
  const position=grid.geometry.getAttribute('position')
  const columns=1-2*position.getX(0),half=-position.getZ(0)
  const land=range(grid.geometry),sea=grid.waterGeometry&&range(grid.waterGeometry)
  function select(view:Frustum,altitude:number){
    const {spacing,offset,relief}=grid
    if(!relief)throw new Error('A row window needs a regular cylinder grid')
    const radius=cylinderRadius-relief.min
    const angle=((columns-1)*.5*spacing+Math.abs(offset.x))/cylinderRadius
    // Every morphed parent chord is a convex combination of samples
    // in this grid, so the same bounds cover both LODs and both shores.
    const whole=angle>=Math.PI/2
    const width=whole?radius:radius*Math.sin(angle)
    const top=whole?0:cylinderRadius-(cylinderRadius-relief.max)*Math.cos(angle)
    let low=offset.y-half*spacing,high=offset.y+half*spacing
    // The two cameras have identical side planes but different near and
    // far planes. Never use the distant lens's 170 m near plane on the jet.
    for(let i=0;i<4;i++){
      const plane=view.planes[i]!,{x,y,z}=plane.normal
      const support=whole
        ?radius*Math.hypot(x,y)+cylinderRadius*y
        :width*Math.abs(x)+(y>0?top:relief.min)*y
      // Leave room for float projection and coverage exact on an edge.
      const gap=support-y*altitude+plane.constant+2
      if(z>0)low=Math.max(low,-gap/z)
      else if(z<0)high=Math.min(high,-gap/z)
      else if(gap<0){high=low;break}
    }
    const first=low<high?Math.max(-half,Math.floor((low-offset.y)/spacing)):0
    const end=low<high?Math.min(half,Math.ceil((high-offset.y)/spacing)):0
    land.select(first,end)
    sea?.select(first,end)
  }
  return {select,restore(){land.restore();sea?.restore()}}
}
