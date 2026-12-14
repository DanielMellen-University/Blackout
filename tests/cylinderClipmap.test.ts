import { expect, it } from 'vitest'
import { Vector3 } from 'three'
import { createCylinderClipmap, type CylinderGrid } from '../rebuild/cylinderClipmap'
import { circumference, cylinderRadius, cylinderStep } from '../rebuild/cylinderCoordinates'
import { createCylinderTerrain } from '../rebuild/cylinderTerrain'

const translated=(m:number)=>Math.round(m*1e8)/1e8
function sample(g:CylinderGrid,u:number,z:number,water:boolean){
  const pos=g.geometry.getAttribute('position'),bed=g.geometry.getAttribute('bed')
  const halfX=-pos.getX(0),halfZ=-pos.getZ(0)
  const i=(z+halfZ)*(2*halfX+1)+u+halfX
  const angle=(g.offset.x+u*g.spacing+(water?g.geometry.getAttribute('waterShift').getX(i):bed.getZ(i)))/cylinderRadius
  const radius=cylinderRadius-(water?bed.getW(i):bed.getX(i))
  return new Vector3(radius*Math.sin(angle),cylinderRadius-radius*Math.cos(angle),g.offset.y+z*g.spacing)
}

it('joins every fine rock and water edge to its parent chord, even at the wrap and a distant axial origin',()=>{
  const ground=createCylinderTerrain(73),grid=createCylinderClipmap()
  for(const [u,z] of [[circumference-.127,192.45],[.127,192.45],[22876.11,-47001.53],[-773.325,-113877328.229]] as const){
    grid.move(ground,u,z,false)
    for(const [i,child] of grid.rings.entries()){
      const parent=grid.rings[i+1]??grid.wall
      for(const [end,axis] of [[-24,0],[24,0],[-24,1],[24,1]] as const){
        for(let along=-24;along<=24;along++){
          const [a,b]=axis===0?[end,along]:[along,end]
          const x=translated((child.offset.x+a*child.spacing-parent.offset.x)/parent.spacing)
          const y=translated((child.offset.y+b*child.spacing-parent.offset.y)/parent.spacing)
          for(const water of [true,false]){
            const projected=sample(child,a,b,water)
            const p0=sample(parent,Math.floor(x),Math.floor(y),water)
            const p1=sample(parent,Math.ceil(x),Math.ceil(y),water)
            expect(projected.distanceTo(p0.lerp(p1,.5))).toBeLessThan(.003)
          }
        }
      }
    }
  }
  grid.dispose()
})

it('reuses the same fixed geometry buffers and clears every seed sample on a real restart',()=>{
  const grid=createCylinderClipmap()
  const a=createCylinderTerrain(73),b=createCylinderTerrain(3721)
  grid.move(a,circumference-.03,16019,true)
  const verts=grid.stats().vertices
  expect(verts).toBeLessThan(36000)
  expect(grid.stats().sampled).toBe(verts)
  const bed=grid.rings[0]!.geometry.getAttribute('bed')
  const original=bed.array.slice()
  grid.move(a,circumference-.02,16019.03,false)
  expect(grid.stats().sampled).toBe(0)
  grid.move(a,.02,16019.03,false)
  // The wrap slides the window just like any other forward edge.
  expect(grid.stats().sampled).toBeLessThan(2200)
  grid.move(b,circumference-.03,16019,true)
  expect(grid.stats().sampled).toBe(verts)
  expect(grid.rings[0]!.geometry.getAttribute('bed')).toBe(bed)
  expect(bed.array).not.toEqual(original)
  grid.move(a,circumference-.03,16019,true)
  expect(bed.array).toEqual(original)
  expect(grid.stats().bytes).toBeLessThan(2200000)
  expect(grid.stats().indices).toBe(825600)
  expect(grid.rings[0]!.spacing).toBe(cylinderStep)
  grid.dispose()
})
