import { Frustum, Matrix4, PerspectiveCamera, Vector3, type BufferGeometry } from 'three'
import { expect, it } from 'vitest'
import { createCylinderClipmap, type CylinderGrid } from '../rebuild/cylinderClipmap'
import { circumference, cylinderRadius } from '../rebuild/cylinderCoordinates'
import { createCylinderTerrain } from '../rebuild/cylinderTerrain'
import { createCylinderWindow } from '../rebuild/cylinderWindow'
import { createCylinderBanks } from '../rebuild/cylinderBanks'

// Independent of the interval calculation: project every vertex at both
// ends of its LOD blend. If all three vertices lie beyond one side plane
// for both states, nothing between them can cover a pixel in this view.
function clipMasks(grid:CylinderGrid,view:Frustum,y:number,water:boolean){
  const mesh=grid.geometry,p=mesh.getAttribute('position'),bed=mesh.getAttribute('bed')
  const parent=mesh.getAttribute('coarseBed'),out=new Uint8Array(p.count)
  const point=new Vector3()
  for(let k=0;k<p.count;k++){
    const angle=(p.getX(k)*grid.spacing+grid.offset.x)/cylinderRadius
    const s=Math.sin(angle),c=Math.cos(angle),z=p.getZ(k)*grid.spacing+grid.offset.y
    function mask(h:number,t:number){
      const r=cylinderRadius-h
      point.set(s*r+c*t,cylinderRadius-y-c*r+s*t,z)
      let flags=0
      for(let j=0;j<4;j++)if(view.planes[j]!.distanceToPoint(point)<0)flags|=1<<j
      return flags
    }
    let flags=mask(water?bed.getZ(k):bed.getX(k),0)
    if(parent)flags&=mask(water?parent.getZ(k):parent.getX(k),water?parent.getW(k):parent.getY(k))
    out[k]=flags
  }
  return out
}

function verify(geometry:BufferGeometry,available:number,masks:Uint8Array){
  const {start,count}=geometry.drawRange,indices=geometry.getIndex()!.array
  let removed=0
  for(let i=0;i<available;i+=3){
    if(i>=start&&i<start+count)continue
    if(!(masks[indices[i]!]!&masks[indices[i+1]!]!&masks[indices[i+2]!]!))
      throw new Error('Dropped a potentially visible triangle at index '+i)
    removed++
  }
  return removed
}

it('clips only off-screen rows on both shores and preserves all buffers on a turn',()=>{
  const map=createCylinderClipmap(),field=createCylinderTerrain(2450242805)
  const banks=createCylinderBanks(map.wall)
  const grids=[...map.rings,map.wall,banks.grid],windows=grids.map(createCylinderWindow)
  for(const [u,z,h] of [[circumference-.02,-.31,810],[.05,48000010,27000]] as const){
    map.move(field,u,z,false)
    banks.update(field,u,z,false)
    const camera=new PerspectiveCamera(56,16/9,170,3140000)
    camera.position.set(3,5,-13)
    for(const [dx,dy,dz,roll] of [[.39,0,1,0],[.2,.1,-1,1],[-.3,1,.3,.4],[1,.25,-.4,2]] as const){
      camera.lookAt(camera.position.x+dx,camera.position.y+dy,camera.position.z+dz)
      camera.rotateZ(roll)
      camera.updateMatrixWorld()
      const view=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      let removed=0
      for(const [i,ring] of grids.entries()){
        const window=windows[i]!,land=ring.geometry,sea=ring.waterGeometry??land
        const saved=[land,sea].map(g=>({...g.drawRange,index:g.getIndex(),version:g.getIndex()!.version}))
        window.select(view,h)
        for(const [j,mesh] of [land,sea].entries()){
          const length=Math.min(saved[j]!.count,mesh.getIndex()!.count)
          removed+=verify(mesh,length,clipMasks(ring,view,h,!!j))
        }
        window.restore()
        for(const [j,mesh] of [land,sea].entries()){
          expect(mesh.drawRange).toEqual({start:0,count:saved[j]!.count})
          expect(mesh.getIndex()).toBe(saved[j]!.index)
          expect(mesh.getIndex()!.version).toBe(saved[j]!.version)
        }
      }
      expect(removed).toBeGreaterThan(8000)
    }
  }
  banks.dispose()
  map.dispose()
})
