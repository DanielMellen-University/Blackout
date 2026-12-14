import { expect, it } from 'vitest'
import { Triangle, Vector3 } from 'three'
import { createCylinderClipmap, cylinderBandRadius, cylinderBlendEnd, cylinderBlendStart, cylinderPrepBand, cylinderRenderBand, splitCylinderWallIndices, type CylinderGrid } from '../rebuild/cylinderClipmap'
import { circumference, cylinderCeiling, cylinderRadius, cylinderStep } from '../rebuild/cylinderCoordinates'
import { createCylinderTerrain } from '../rebuild/cylinderTerrain'

const translated=(m:number)=>Math.round(m*1e8)/1e8
function sample(g:CylinderGrid,u:number,z:number,water:boolean){
  const pos=g.geometry.getAttribute('position'),bed=g.geometry.getAttribute('bed')
  const halfX=-pos.getX(0),halfZ=-pos.getZ(0)
  const i=(z+halfZ)*(2*halfX+1)+u+halfX
  const x=g.offset.x+u*g.spacing,y=g.offset.y+z*g.spacing
  const angle=x/cylinderRadius
  const coarse=g.geometry.getAttribute('coarseBed')
  let radius=cylinderRadius-(water?bed.getZ(i):bed.getX(i)),tangent=0
  if(coarse){
    const distance=Math.max(Math.abs(x),Math.abs(y))/g.spacing
    const t=Math.min(1,Math.max(0,(distance-cylinderBlendStart)/(cylinderBlendEnd-cylinderBlendStart)))
    const weight=Math.max(Number(Math.max(Math.abs(u),Math.abs(z))===cylinderBandRadius),t*t*(3-2*t))
    radius+=(cylinderRadius-(water?coarse.getZ(i):coarse.getX(i))-radius)*weight
    tangent=(water?coarse.getW(i):coarse.getY(i))*weight
  }
  const a=Math.sin(angle),b=Math.cos(angle)
  return new Vector3(radius*a+tangent*b,cylinderRadius-radius*b+tangent*a,y)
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
  expect(verts).toBeLessThan(37000)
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
  // Keep only one raw sliding window alongside the render attributes.
  expect(grid.stats().bytes).toBeLessThan(1950000)
  expect(grid.stats().indices).toBe(608256+100992*2*3+3*(48*48*6)*2*2)
  expect(grid.rings.filter(r=>r.waterGeometry).map(r=>r.spacing/cylinderStep)).toEqual([32,64,128])
  expect(grid.rings[0]!.spacing).toBe(cylinderStep)
  grid.dispose()
})

it('preserves every render attribute while overlapping rows move, wrap and reverse',()=>{
  const a=createCylinderTerrain(73),b=createCylinderTerrain(616)
  const moving=createCylinderClipmap(),fresh=createCylinderClipmap(),d=cylinderStep
  const pairs=(m:typeof moving)=>[...m.rings,m.wall]
  const coordinates=[
    [circumference-3.11*d,-6.7*d], [2.5*d,5.4*d], [circumference-.31*d,-.1*d],
    [circumference-7.9*d,15.3*d], [circumference-25.7*d,8.7*d],
    [circumference-25.7*d,3000.1*d], [32155,-65200], [32155,-65200], [0,280000000]
  ] as const
  for(const [n,[x,z]] of coordinates.entries()){
    const field=n<7?a:b
    moving.move(field,x,z,false)
    fresh.move(field,x,z,true)
    const expected=pairs(fresh)
    for(const [i,g] of pairs(moving).entries()){
      const other=expected[i]!
      expect(g.offset.toArray()).toEqual(other.offset.toArray())
      for(const attribute of ['bed','grade','coarseBed','parentGrade']){
        const values=g.geometry.getAttribute(attribute)?.array,reference=other.geometry.getAttribute(attribute)?.array
        expect(values?.length).toBe(reference?.length)
        if(values&&reference)expect(values.every((value,k)=>Object.is(value,reference[k]))).toBe(true)
      }
      expect(g.geometry.userData).toEqual(other.geometry.userData)
    }
  }
  moving.dispose();fresh.dispose()
})

it('keeps the collision-scale triangles immediately below the jet unmorphed',()=>{
  const ground=createCylinderTerrain(73),grid=createCylinderClipmap()
  for(const [u,z] of [[circumference-2.7,311.8],[3.3,-401.2],[1820.94,99417.5]] as const){
    grid.move(ground,u,z,false)
    const mesh=grid.rings[0]!
    const i=Math.round((u+mesh.offset.x)/cylinderStep)
    const j=Math.round((z+mesh.offset.y)/cylinderStep)
    for(let di=-9;di<=9;di++)for(let dj=-9;dj<=9;dj++){
      for(const water of [true,false]){
        const position=sample(mesh,di,dj,water)
        const relief=Math.fround((water?ground.waterVertex:ground.vertex)(i+di,j+dj))
        expect(Math.abs(cylinderRadius-Math.hypot(position.x,cylinderRadius-position.y)-relief)).toBeLessThan(.000001)
      }
    }
  }
  grid.dispose()
})

it('drops only invisible close detail at high altitude, with hysteresis and a warm descent band',()=>{
  expect(cylinderRenderBand(6199,0)).toBe(0)
  expect(cylinderRenderBand(6200,0)).toBe(1)
  expect(cylinderRenderBand(6010,1)).toBe(1)
  expect(cylinderPrepBand(6010,1)).toBe(0)
  expect(cylinderRenderBand(5299,1)).toBe(0)
  expect(cylinderRenderBand(31800,0)).toBe(3)
  expect(cylinderRenderBand(23900,3)).toBe(3)
  expect(cylinderRenderBand(23699,3)).toBe(2)
  expect(cylinderRenderBand(1100,3)).toBe(0)
})

it('fills the coarser center and refreshes any sleeping grids when they return in a new world',()=>{
  const old=createCylinderTerrain(73),next=createCylinderTerrain(616)
  const map=createCylinderClipmap(),fresh=createCylinderClipmap()
  const x=circumference-278.2,z=831.7
  map.move(old,x,z,true)
  const count=map.stats().vertices,baseIndices=map.stats().indices
  map.move(next,x,z,true,undefined,3)
  expect(map.stats().dropped).toBe(3)
  const dormant=map.rings[0]!.geometry.getAttribute('position').count
  expect(map.stats().sampled).toBe(count-3*dormant)
  expect(map.rings[3]!.geometry.getIndex()!.count).toBe(48*48*6)
  expect(map.stats().indices-baseIndices).toBe(48*48*12)
  map.move(next,x,z,false)
  fresh.move(next,x,z,true)
  expect(map.stats().dropped).toBe(0)
  for(let i=0;i<map.rings.length;i++){
    const a=map.rings[i]!.geometry,b=fresh.rings[i]!.geometry
    if(map.rings[i]!.waterGeometry){
      const expectDraw=(x:typeof a,y:typeof b)=>{
        expect(x.drawRange.count).toBe(y.drawRange.count)
        expect(x.getIndex()!.array.slice(0,x.drawRange.count)).toEqual(y.getIndex()!.array.slice(0,y.drawRange.count))
      }
      expectDraw(a,b)
      expectDraw(map.rings[i]!.waterGeometry!,fresh.rings[i]!.waterGeometry!)
    }else expect(a.getIndex()!.array).toEqual(b.getIndex()!.array)
    expect(a.getAttribute('bed').array).toEqual(b.getAttribute('bed').array)
  }
  map.dispose();fresh.dispose()
})

it('drops only wholly discarded wall triangles, keeping mixed coasts in both surfaces',()=>{
  const faces=Uint16Array.from([0,1,2,3,4,5,6,7,8,9,10,11])
  const levels=[120,128,90,-101,-128,-180,-25,19,66,5,13,2]
  const bed=Float32Array.from(levels.flatMap(h=>[h+500,.5,500]))
  const land=new Uint16Array(faces.length),water=new Uint16Array(faces.length)
  const {landCount,waterCount}=splitCylinderWallIndices(faces,bed,land,water)
  expect([...land.slice(0,landCount)]).toEqual([0,1,2,6,7,8,9,10,11])
  expect([...water.slice(0,waterCount)]).toEqual([3,4,5,6,7,8,9,10,11])
})

it('reuses the same far-land and far-water buffers when the seeded wall advances',()=>{
  const map=createCylinderClipmap()
  map.move(createCylinderTerrain(73),circumference-45,18,true)
  const rock=map.wall.geometry,sea=map.wall.waterGeometry
  if(!sea)throw Error('missing far water pass')
  const landIndex=rock.getIndex(),waterIndex=sea.getIndex(),beds=rock.getAttribute('bed')
  expect(sea.getAttribute('bed')).toBe(beds)
  expect(map.stats().farTriangles).toBeLessThan(100992*2/3)
  map.move(createCylinderTerrain(616),250,43000,true)
  expect(rock.getIndex()).toBe(landIndex)
  expect(sea.getIndex()).toBe(waterIndex)
  expect(rock.getAttribute('bed')).toBe(beds)
  expect(map.stats().farTriangles).toBeGreaterThan(0)
  map.dispose()
})
it('keeps the wall water outside the strong near-ripple range at every flight height',()=>{
  const map=createCylinderClipmap()
  // Even the highest possible raised lake is below this level. Test
  // the entire visible wall surface at this worst-case inward radius.
  const flooded={
    ...createCylinderTerrain(73),vertex:()=>8189,waterVertex:()=>8200,aridity:()=>.5,
    renderSample:(_i:number,_j:number,out:Float32Array,k:number)=>{out[k]=8189;out[k+1]=.5;out[k+2]=8200}
  }
  const eye=new Vector3(),tri=new Triangle(),point=new Vector3()
  const spacing=map.wall.spacing
  let closest=Infinity
  for(const [x,z] of [[.001,.001],[spacing-.001,spacing-.001],[circumference-.001,-370000]] as const){
    map.move(flooded,x,z,true)
    const sea=map.wall.waterGeometry!
    expect(sea.drawRange.count).toBeGreaterThan(20000)
    const lattice=sea.getAttribute('position'),indices=sea.getIndex()!
    const verts=Array.from({length:lattice.count},(_,i)=>sample(map.wall,lattice.getX(i),lattice.getZ(i),true))
    for(let altitude=0;altitude<=cylinderCeiling+5000;altitude+=5000){
      eye.set(0,altitude,0)
      for(let i=0;i<sea.drawRange.count;i+=3){
        tri.set(verts[indices.getX(i)]!,verts[indices.getX(i+1)]!,verts[indices.getX(i+2)]!)
        tri.closestPointToPoint(eye,point)
        closest=Math.min(closest,eye.distanceToSquared(point))
      }
    }
  }
  // Even the closest possible lake is near the end of its ripple
  // fade. Its coarse parent never needs the dense close-air effects.
  expect(Math.sqrt(closest)).toBeGreaterThan(19500)
  map.dispose()
})
it('keeps the two copies of the far overhead seam identically shaded across seeds and rebases',()=>{
  const map=createCylinderClipmap()
  const atlas=map.wall.geometry,point=atlas.getAttribute('position')
  const width=2*-point.getX(0)+1,rows=point.count/width
  for(const [seed,x,z] of [[73,circumference-.13,192.45],[73,.13,192.45],[43819,182033.8,-113877328.229]] as const){
    map.move(createCylinderTerrain(seed),x,z,false)
    const bed=atlas.getAttribute('bed'),grade=atlas.getAttribute('grade')
    for(let j=0;j<rows;j++){
      const first=j*width,last=first+width-1
      expect(bed.getX(first)).toBe(bed.getX(last))
      expect(bed.getZ(first)).toBe(bed.getZ(last))
      expect(grade.getY(first)).toBe(grade.getY(last))
      expect(grade.getX(first)).toBe(grade.getX(last))
      const wrapped=Math.fround((bed.getX(first+1)-bed.getX(last-1))/(2*map.wall.spacing))
      expect(grade.getX(first)).toBe(wrapped)
    }
  }
  map.dispose()
})

it('only trims local broad-ring faces that stay wholly dry or wet throughout the parent morph',()=>{
  const faces=Uint16Array.from([0,1,2,3,4,5,6,7,8,9,10,11])
  const level=[175,180,140,200,200,195,-65,-70,-72,-75,-65,-70]
  const parent=[-120,-128,-157,211,220,180,-110,-120,-85,197,210,180]
  const bed=Float32Array.from(level.flatMap(h=>[h+500,.5,500]))
  const chord=Float32Array.from(parent.flatMap(h=>[h+500,0,500,0]))
  const rock=new Uint16Array(faces.length),water=new Uint16Array(faces.length)
  const counts=splitCylinderWallIndices(faces,bed,rock,water,chord)
  expect([...rock.slice(0,counts.landCount)]).toEqual([0,1,2,3,4,5,9,10,11])
  expect([...water.slice(0,counts.waterCount)]).toEqual([0,1,2,6,7,8,9,10,11])
})
