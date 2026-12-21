import {BufferAttribute,BufferGeometry,DoubleSide,Mesh,MeshBasicMaterial,PerspectiveCamera,Raycaster,Vector2,Vector3} from 'three'
import {expect,it} from 'vitest'
import {cylinderColumns,cylinderStep} from '../rebuild/cylinderCoordinates'
import {buildFarTile,createTubeFarScenery,farColumns,farRows,farTileAt,farTileSpan,farWindowRadius,habitatFarHorizon} from '../rebuild/cylinderTubeFarScenery'
import {habitatHorizon,habitatFarBlendStart,habitatFarBlendEnd} from '../rebuild/cylinderTubePaint'
import {createHabitatProfile,tubePoint} from '../rebuild/cylinderTubeProfile'
import type {TubeProfile,TubeSampler} from '../rebuild/cylinderTubeSurface'
import {tubeTileSpan} from '../rebuild/cylinderTubeTiles'

const sampler:TubeSampler={renderSample(i,j,out,k){
  out.set([7100*Math.cos(i*2*Math.PI/cylinderColumns)+6800*Math.sin(j/27000),
    (1+Math.sin(i*2*Math.PI/cylinderColumns))/2,6000],k)
}}
const level:TubeSampler={renderSample(_i,_j,out,k){out.set([-3000,.5,0],k)}}
const radius=420000
const straight:TubeProfile={
  section:station=>({station,radius,radiusSlope:0,center:[0,0,station],tangent:[0,0,1],down:[0,-1,0],right:[1,0,0]}),
  chamber:()=>({start:0,length:1e8}),radiusAt:()=>radius,twistAt:()=>0
}

it('shares position and color exactly across coarse seams even through a twisted region',()=>{
  const profile=createHabitatProfile(8)
  for(const id of [-71,-1,0,9,57]){
    const left=buildFarTile(profile,sampler,id),right=buildFarTile(profile,sampler,id+1)
    for(let sample=0;sample<farColumns;sample++)for(let axis=0;axis<3;axis++){
      const a=(farRows*farColumns+sample)*3+axis,b=sample*3+axis
      expect(left.origin[axis]!+left.positions[a]!).toBe(right.origin[axis]!+right.positions[b]!)
      expect(left.colors[a]).toBe(right.colors[b])
    }
    expect(left.indices.length).toBe(farRows*farColumns*6)
    expect(Math.max(...left.indices)).toBe((farRows+1)*farColumns-1)
    expect(left.indices.includes(farColumns-1)&&left.indices.includes(0)).toBe(true)
  }
  expect(farTileAt(-.001)).toBe(-1)
  expect(farTileAt(0)).toBe(0)
  expect(farTileAt(farTileSpan)).toBe(1)
  expect(farTileSpan/tubeTileSpan).toBe(4)
  expect(Number.isInteger(farTileSpan/cylinderStep)).toBe(true)
})

it('represents the higher of land and water without a second surface or contact samples',()=>{
  const profile=createHabitatProfile(8),tile=buildFarTile(profile,sampler,0)
  for(const i of [0,farColumns/2]){
    const bed=new Float32Array(3)
    sampler.renderSample(i*cylinderColumns/farColumns,0,bed,0)
    const point=tubePoint(profile.section(0),i/farColumns*2*Math.PI,Math.max(bed[0]!,bed[2]!))
    for(const axis of [0,1,2] as const)
      expect(Math.abs(tile.origin[axis]+tile.positions[i*3+axis]!-point[axis])).toBeLessThan(.08)
  }
})

it('covers the tripled detailed range, with finite render-only residency',async()=>{
  expect(habitatHorizon).toBe(4_680_000)
  expect(habitatFarBlendStart).toBe(3_270_000)
  expect(habitatFarBlendEnd).toBe(4_620_000)
  expect(habitatFarHorizon).toBe(habitatHorizon)
  const far=createTubeFarScenery(straight,level)
  await far.prepare(0,()=>false)
  const camera=new PerspectiveCamera(60,16/9,100000,habitatFarHorizon+2000)
  camera.lookAt(0,0,1)
  const select=(station:number,origin:number)=>{
    far.select(camera,station,[0,0,origin]);far.scene.updateMatrixWorld(true)
  }
  select(0,0)
  const cap=2*farWindowRadius+1
  expect(far.stats().resident).toBe(cap)
  expect(far.stats().created).toBe(cap)
  const renderables=far.scene.children.filter(mesh=>mesh.visible)
  expect(renderables).toHaveLength(1)
  expect(far.stats().visible).toBeGreaterThan(1)
  expect(far.stats().visible).toBeLessThan(cap)
  const orders=far.stats().batchUpdates
  select(0,0)
  expect(far.stats().batchUpdates).toBe(orders)
  for(const distance of [3_270_000,4_000_000,4_675_000]){
    // This is a slanted cross-wall ray, not the axial delta. An exactly
    // axial ray down the unobstructed centre correctly never hits a wall.
    const axial=Math.sqrt(distance*distance-radius*radius)
    const ray=new Raycaster(new Vector3(),new Vector3(0,-radius,axial).normalize(),0,habitatFarHorizon)
    expect(ray.intersectObjects(renderables)[0]?.distance).toBeCloseTo(distance,2)
  }
  expect(new Raycaster(new Vector3(),new Vector3(0,0,1),0,habitatFarHorizon).intersectObjects(renderables)).toHaveLength(0)
  const across=new PerspectiveCamera(60,1,100000,habitatFarHorizon+2000)
  across.lookAt(0,-1,0)
  far.select(across,0,[0,0,0])
  const wall=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,habitatFarHorizon)
  // The detailed pass owns this entire cross-section.
  expect(wall.intersectObjects(far.scene.children.filter(mesh=>mesh.visible))).toHaveLength(0)
  select(0,0)
  const beyond=habitatFarHorizon+10000
  const cutoff=new Raycaster(new Vector3(),new Vector3(0,-radius,Math.sqrt(beyond*beyond-radius*radius)).normalize(),0,habitatFarHorizon)
  expect(cutoff.intersectObjects(renderables)).toHaveLength(0)
  select(farTileSpan,farTileSpan)
  expect(far.stats().resident).toBe(cap)
  expect(far.stats().created).toBe(cap+1)
  select(farTileSpan-1,farTileSpan)
  expect(far.stats().resident).toBe(cap)
  expect(far.stats().created).toBe(cap+2)
  far.dispose()
  expect(far.scene.children).toHaveLength(0)
})

it('does not install additional tiles after a pending warmup is aborted',async()=>{
  const far=createTubeFarScenery(straight,level)
  await far.prepare(0,()=>true)
  expect(far.stats().created).toBe(0)
  far.dispose()
})

it('keeps the same cross-wall hits with view-dependent packet ordering',async()=>{
  const wide:TubeProfile={...straight,radiusAt:()=>2_000_000,
    section:station=>({...straight.section(station),radius:2_000_000})}
  const far=createTubeFarScenery(wide,level)
  const solid=new MeshBasicMaterial({side:DoubleSide}),unculled:Mesh[]=[]
  for(let id=-farWindowRadius;id<=farWindowRadius;id++){
    const raw=buildFarTile(wide,level,id),geometry=new BufferGeometry()
    geometry.setAttribute('position',new BufferAttribute(raw.positions,3))
    geometry.setIndex(new BufferAttribute(raw.indices,1))
    const mesh=new Mesh(geometry,solid)
    mesh.position.fromArray(raw.origin);mesh.updateMatrixWorld(true);unculled.push(mesh)
  }
  await far.prepare(0,()=>false)
  const camera=new PerspectiveCamera(20,16/9,100000,habitatFarHorizon+2000)
  camera.position.set(0,-1800000,0);camera.up.set(0,0,1);camera.lookAt(10000,1_250_000,300000)
  far.select(camera,0,[0,0,0]);far.scene.updateMatrixWorld(true)
  const ray=new Raycaster(new Vector3(),new Vector3(),habitatFarBlendStart,habitatFarHorizon)
  for(const x of [-.95,-.4,0,.4,.95])for(const y of [-.95,0,.95]){
    ray.setFromCamera(new Vector2(x,y),camera)
    const original=ray.intersectObjects(unculled)[0],selected=ray.intersectObjects(far.scene.children)[0]
    expect(original).toBeDefined()
    expect(selected).toBeDefined()
    expect(Math.abs(original!.distance-selected!.distance)).toBeLessThan(.1)
  }
  expect(far.stats().drawnSectors).toBeLessThanOrEqual(8*far.stats().visible)
  expect(far.stats().packing).toBe('depth order')
  expect(far.scene.children.find(mesh=>mesh.visible)).toBeDefined()
  unculled.forEach(mesh=>mesh.geometry.dispose());solid.dispose();far.dispose()
})

it('retains a bounded real wall beyond the mid-distance horizon when a chamber turns',async()=>{
  const {createChamberHorizon,horizonStep,horizonRings,horizonColumns,outlookHorizon}=await import('../rebuild/habitat/chamberHorizon')
  const profile=createHabitatProfile(8),layer=createChamberHorizon(profile,level)
  const eye=new Vector3(...profile.section(0).center)
  const origin:[number,number,number]=[0,0,0]
  layer.update(0,origin);layer.mesh.updateMatrixWorld()
  const sector=9,station=15*horizonStep,angle=sector/horizonColumns*2*Math.PI
  const point=new Vector3(...tubePoint(profile.section(station),angle,0))
  const line=point.clone().sub(eye),distance=line.length()
  expect(distance).toBeGreaterThan(habitatFarHorizon)
  expect(distance).toBeLessThan(outlookHorizon)
  const vertex=(horizonRings+15)*horizonColumns+sector
  const v=new Vector3().fromBufferAttribute(layer.mesh.geometry.getAttribute('position'),vertex)
  expect(v.add(layer.mesh.position).distanceTo(point)).toBeLessThan(1)
  expect(layer.mesh.geometry.index!.count/3).toBeLessThan(7500)
  const hits=()=>new Raycaster(eye,line.clone().normalize(),habitatFarHorizon,outlookHorizon).intersectObject(layer.mesh)
  expect(hits().some(hit=>Math.abs(hit.distance-distance)<50)).toBe(true)
  layer.update(horizonStep,origin);layer.mesh.updateMatrixWorld()
  expect(hits().some(hit=>Math.abs(hit.distance-distance)<50)).toBe(true)
  layer.dispose()
})
