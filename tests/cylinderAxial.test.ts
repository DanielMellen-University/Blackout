import { Mesh,PerspectiveCamera,Scene,type WebGLRenderer } from 'three'
import { expect,it } from 'vitest'
import { createCylinderWorld } from '../rebuild/cylinderWorld'
import { createCylinderAxial,cylinderAxialLastFade } from '../rebuild/cylinderAxial'
import { createCylinderClipmap,cylinderWallAxialCells,cylinderWallStride } from '../rebuild/cylinderClipmap'
import { circumference,cylinderColumns,cylinderStep,wrapArc } from '../rebuild/cylinderCoordinates'
import { createCylinderTerrain } from '../rebuild/cylinderTerrain'

const columns=cylinderColumns/cylinderWallStride,spacing=cylinderWallStride*cylinderStep

it('joins both axial ends exactly through the wrapped world, including land, lake height and normals',()=>{
  const main=createCylinderClipmap(),axial=createCylinderAxial(main.wall)
  for(const seed of [73,43819]){
    const field=createCylinderTerrain(seed)
    for(const [arc,z] of [[circumference-.2,-71.7],[.03,71.7],[21356,3100132.7],[-21551,-57000023.2]] as const){
      main.move(field,arc,z,true)
      axial.forEach((band,n)=>{
        band.update(field,arc,z,true)
        const wall=main.wall.geometry,close=band.grid.geometry
        const row=n===0?cylinderWallAxialCells*2:0
        const a=wall.getAttribute('bed'),b=close.getAttribute('bed')
        const ga=wall.getAttribute('grade'),gb=close.getAttribute('grade')
        const pos=wall.getAttribute('position'),pos2=close.getAttribute('position')
        for(let i=0;i<=columns;i++){
          const index=row*(columns+1)+i
          const x=wrapArc(arc+main.wall.offset.x+pos.getX(index)*spacing)
          const j=Math.round(x/spacing)%columns
          expect([a.getX(index),a.getY(index),a.getZ(index)]).toEqual([b.getX(j),b.getY(j),b.getZ(j)])
          expect(ga.getX(index)).toBe(gb.getX(j))
          expect(ga.getY(index)).toBe(gb.getY(j))
          expect(main.wall.offset.y+pos.getZ(index)*spacing).toBeCloseTo(band.grid.offset.y+pos2.getZ(j)*spacing,7)
        }
        const stats=band.stats()
        expect(stats.triangles).toBeGreaterThan(2100)
        expect(Math.abs(stats.farReach-z)).toBeGreaterThan(cylinderAxialLastFade)
      })
    }
  }
  main.dispose()
  axial.forEach(band=>band.dispose())
})

it('only resamples newly revealed rows, does not move far geography when the pilot turns, and replaces all data on restart',()=>{
  const main=createCylinderClipmap(),[a,b]=createCylinderAxial(main.wall),field=createCylinderTerrain(73),next=createCylinderTerrain(43819)
  const bands=[a!,b!]
  for(const band of bands){
    main.move(field,circumference-.1,-4.75,true)
    const samples=band.grid.geometry.getAttribute('bed')
    const v0=band.update(field,circumference-.1,-4.75,true)
    const initial=samples.array.slice()
    expect(v0).toBeLessThan(2400)
    expect(v0).toBeGreaterThan(2000)
    main.move(field,.04,-9.5,false)
    expect(band.update(field,.04,-9.5,false)).toBe(0)
    expect(samples.array).toEqual(initial)
    main.move(field,400,11,false)
    expect(band.update(field,400,11,false)).toBeLessThan(435)
    expect(samples.array).not.toEqual(initial)
    main.move(next,400,11,true)
    expect(band.update(next,400,11,true)).toBe(v0)
    main.move(field,circumference-.1,-4.75,true)
    expect(band.update(field,circumference-.1,-4.75,true)).toBe(v0)
    expect(samples.array).toEqual(initial)
    band.dispose()
  }
  main.dispose()
})

it('keeps distant land, lakes and aridity on the shared lattice after travel and reversal',()=>{
  const field=createCylinderTerrain(2450242805),main=createCylinderClipmap(),bands=createCylinderAxial(main.wall)
  const sample=new Float32Array(3)
  for(const z of [-.02, .02, 83*spacing+.112, -31656425, 62831004, -.02]){
    const u=wrapArc(z*.073)
    main.move(field,u,z,false)
    for(const band of bands){
      band.update(field,u,z,false)
      const geometry=band.grid.geometry,position=geometry.getAttribute('position'),bed=geometry.getAttribute('bed')
      const errors:number[]=[]
      for(let i=0;i<position.count;i++){
        const arcColumn=(position.getX(i)*cylinderWallStride)%cylinderColumns
        const row=(Math.floor(z/spacing)+position.getZ(i))*cylinderWallStride
        field.renderSample(arcColumn,row,sample,0)
        if(bed.getX(i)!==sample[0]||bed.getY(i)!==sample[1]||bed.getZ(i)!==sample[2])errors.push(i)
      }
      expect(errors).toEqual([])
      expect(Math.abs(band.stats().farReach-z)).toBeGreaterThan(cylinderAxialLastFade)
    }
  }
  main.dispose()
  bands.forEach(band=>band.dispose())
})

it('omits only out-of-frame extensions when turning around and looking across the tube',()=>{
  const scene=new Scene(),world=createCylinderWorld(scene,2450242805,false)
  world.move(.17,27000,41,0)
  const camera=new PerspectiveCamera(56,16/9,.1,120000)
  const draw=(x:number,z:number)=>{
    const submitted=new Set<number>()
    const renderer={
      autoClear:true,clear(){},clearDepth(){},
      render(target:Scene){
        if(target===scene)return
        for(const child of target.children){
          if(!child.visible||!(child instanceof Mesh))continue
          const p=child.geometry.getAttribute('position')
          if(p.getX(0)===0&&Math.abs(p.getZ(0))===cylinderWallAxialCells)submitted.add(Math.sign(p.getZ(0)))
        }
      }
    } as unknown as WebGLRenderer
    camera.lookAt(x,0,z)
    world.draw(renderer,camera)
    return [...submitted]
  }
  expect(draw(0,1)).toEqual([1])
  expect(draw(0,-1)).toEqual([-1])
  expect(draw(1,0)).toEqual([])
  world.dispose()
})
