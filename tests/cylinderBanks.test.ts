import { expect,it } from 'vitest'
import { createCylinderBanks } from '../rebuild/cylinderBanks'
import { createCylinderClipmap,cylinderBandRadius,cylinderWallStride } from '../rebuild/cylinderClipmap'
import { circumference,wrapArc } from '../rebuild/cylinderCoordinates'
import { createCylinderTerrain } from '../rebuild/cylinderTerrain'

function fixture(){
  const clip=createCylinderClipmap('samples'),wall=clip.wall,banks=createCylinderBanks(wall)
  const field=createCylinderTerrain(2450242805)
  function move(u:number,z:number,f=field){
    wall.update(f,u,z,false)
    return banks.update(f,u,z,false)
  }
  return {wall,banks,field,move,dispose(){banks.dispose();clip.dispose()}}
}

it('shares the regular wall with sky and sunlight without building a second pair of shoreline indices',()=>{
  const {wall,field,move,dispose}=fixture(),control=createCylinderClipmap()
  const rendered=control.wall
  expect(wall.waterGeometry).toBeUndefined()
  expect(wall.indexBytes).toBe(wall.topology!.byteLength)
  expect(rendered.indexBytes-wall.indexBytes).toBe(2*wall.topology!.byteLength)
  for(const [x,z] of [[circumference-.1,520000.1],[.01,522358.2],[8276,-1050000]] as const){
    rendered.update(field,x,z,false)
    move(x,z)
    expect(wall.offset).toEqual(rendered.offset)
    expect(wall.relief).toEqual(rendered.relief)
    expect(wall.geometry.drawRange.count).toBe(0)
    for(const attribute of ['position','bed','grade']){
      const a=wall.geometry.getAttribute(attribute).array,b=rendered.geometry.getAttribute(attribute).array
      expect(a.length).toBe(b.length)
      expect(a.every((value,i)=>value===b[i])).toBe(true)
    }
  }
  control.dispose()
  dispose()
})

it('samples real bank midpoints at the wrap and distant negative origins, retaining only current terrain',()=>{
  const {banks,wall,field,move,dispose}=fixture()
  const first=wall.geometry.getAttribute('position').count
  const surface=banks.grid.geometry,bed=surface.getAttribute('bed'),position=surface.getAttribute('position')
  const spacing=wall.spacing,expected=new Float32Array(3)
  function check(u:number,z:number,f=field){
    const changed=move(u,z,f),end=banks.stats().vertices
    expect(end).toBeGreaterThan(first+150)
    for(let i=first;i<end;i++){
      const x=(Math.floor(wrapArc(u)/spacing)+position.getX(i))*cylinderWallStride
      const y=(Math.floor(z/spacing)+position.getZ(i))*cylinderWallStride
      f.renderSample(x,y,expected,0)
      if(bed.getX(i)!==expected[0]||bed.getY(i)!==expected[1]||bed.getZ(i)!==expected[2])
        throw new Error('Off-lattice bank '+i)
    }
    return changed
  }
  const start=check(circumference-.03,-54123412)
  expect(start).toBeGreaterThan(150)
  expect(check(circumference-.01,-54123412)).toBe(0)
  expect(check(.01,-54123412)).toBeLessThan(start/4)
  expect(check(20,-54123412+spacing)).toBeLessThan(start/4)
  expect(check(20,-54123412,createCylinderTerrain(73))).toBeGreaterThan(start/4)
  expect(banks.grid.geometry.getAttribute('bed')).toBe(bed)
  dispose()
})

it('fills the exact wall annulus without duplicate faces, cracks or T-junctions',()=>{
  const {banks,move,dispose}=fixture()
  move(.1,48002321)
  const {geometry,waterGeometry}=banks.grid,p=geometry.getAttribute('position')
  const w=-2*p.getX(0),l=-2*p.getZ(0),hole=cylinderBandRadius
  const seen=new Set<number>(),edges=new Map<number,number>()
  const key=(v:number)=>((2*p.getX(v)+w)%(2*w))+(2*p.getZ(v)+l)*2*w
  function edge(i:number,j:number){
    const a=key(i),b=key(j)
    if(!edges.delete(b*100000+a)){
      if(edges.has(a*100000+b))throw new Error('Duplicate oriented edge')
      edges.set(a*100000+b,i)
    }
  }
  let area=0
  for(const mesh of [geometry,waterGeometry!]){
    const values=mesh.getIndex()!.array
    let row=-Infinity
    for(let i=0;i<mesh.drawRange.count;i+=3){
      const a=values[i]!,b=values[i+1]!,c=values[i+2]!
      const z=Math.floor(Math.min(p.getZ(a),p.getZ(b),p.getZ(c)))
      if(z<row)throw new Error('Out of order draw window')
      row=z
      const triangle=a*2**32+b*2**16+c
      if(seen.has(triangle))continue
      seen.add(triangle)
      const twice=(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))-(p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))
      if(twice<=0)throw new Error('Inverted bank triangle')
      area+=twice/2
      edge(a,b);edge(b,c);edge(c,a)
    }
  }
  expect(area).toBe(w*l-hole*hole)
  expect(edges.size).toBe(2*w+4*hole)
  for(const i of edges.values()){
    const u=Math.abs(p.getX(i)),z=Math.abs(p.getZ(i))
    if(z!==l/2&&Math.max(u,z)!==hole/2)throw new Error('Unexpected open wall edge')
    if(!Number.isInteger(u)||!Number.isInteger(z))throw new Error('Midpoint on an unrefined boundary')
  }
  dispose()
})

it('falls back to a whole watertight grid when all samples are coastal',()=>{
  const {banks,move,wall,field,dispose}=fixture()
  move(0,0,{...field,renderSample(_x,_z,data,k){data[k]=.5;data[k+1]=.2;data[k+2]=0}})
  expect(banks.stats().vertices).toBe(wall.geometry.getAttribute('position').count)
  for(const mesh of [banks.grid.geometry,banks.grid.waterGeometry!]){
    const actual=mesh.getIndex()!.array.subarray(0,mesh.drawRange.count)
    expect(actual.length).toBe(wall.topology!.length)
    expect(actual.every((value,k)=>value===wall.topology![k])).toBe(true)
  }
  dispose()
})
