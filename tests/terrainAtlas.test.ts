import { Scene, Vector2, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { createArchipelago } from '../rebuild/archipelago'
import { createFlightWorld } from '../rebuild/flightWorld'
import { level, radius, steps } from '../rebuild/inlet'
import { createTerrainAtlas, side } from '../rebuild/terrainAtlas'
import { setGroundHeightSampler } from '../src/world/ground'

type Layer=ReturnType<typeof createTerrainAtlas>['layers'] extends Map<number,infer L> ? L : never
// Mirror the shader's texelFetch in the test. Read through uniforms, not
// the population code, to catch a changed row pitch or negative remainder.
function read(layer:Layer,u:number,v:number){
  const {z,w}=layer.offset.value
  const col=(z+u+side)%side,row=(w+v+side)%side+layer.atlasRow.value
  const data=layer.heightMap.value.image.data as Float32Array
  const i=(row*side+col)*3
  return {height:data[i],zone:data[i+1]}
}

it('wraps every ring without resampling retained texels or changing mesh data',()=>{
  const field=createArchipelago(73), atlas=createTerrainAtlas(), focus=new Vector2()
  const grids=steps.map(step=>atlas.createGrid(step,field))
  // The deterministic oracle does not need to regenerate the same
  // world-space sample at every ring, scroll position, or rebased origin.
  // Still compare every resident texel after each move, so a stale page
  // fails even when most of its expected world coordinates overlap.
  const oracle=createArchipelago(73),rows=new Map<number,Map<number,{height:number;zone:number}>>()
  function expected(x:number,z:number){
    let row=rows.get(z)
    if(!row)rows.set(z,row=new Map())
    let value=row.get(x)
    if(!value){
      oracle.sample(x,z,value={height:0,zone:0})
      value.height=Math.fround(value.height)
      row.set(x,value)
    }
    return value
  }
  const pages=new Set([...atlas.layers.values()].map(l=>l.heightMap.value))
  expect(pages.size).toBe(2)
  const focusBytes=2*37*37*3*Float32Array.BYTES_PER_ELEMENT
  expect([...pages].reduce((n,t)=>n+t.image.data.byteLength,0)+focusBytes).toBe(atlas.bytes)
  const pos=grids[0]!.geo.getAttribute('position')
  const margin=(side-1)/2
  expect(margin).toBeGreaterThanOrEqual(radius+2)
  let lastX=Infinity,lastZ=Infinity
  for(const [x,z] of [[0,0],[19.9,-.1],[20,-20],[-260,210],[-430,345],[-250,-160],
    [1300,800],[-430,-1100],[15999.8,16000.9],[16000.1,15999.9],[16000.1,15999.9]] as const){
    atlas.move(x,z,focus)
    for(const grid of grids){
      const {step,geo}=grid, layer=atlas.layers.get(step)!
      const cell=(p:number)=>2*Math.floor(p/(step*2))
      const kept=(a:number,b:number)=>Math.max(0,side-Math.abs(cell(a)-cell(b)))
      expect(grid.update(x,z)).toBe(side*side-kept(x,lastX)*kept(z,lastZ))
      expect(geo.getAttribute('position')).toBe(pos)
      expect(pos).toHaveProperty('version',0)
      const corner=layer.offset.value
      const origin=layer.origin.value
      expect(corner.x+origin.x).toBe(cell(x)*step)
      expect(corner.y+origin.y).toBe(cell(z)*step)
      const centerX=cell(x),centerZ=cell(z)
      for(let j=-margin;j<=margin;j++)for(let i=-margin;i<=margin;i++){
        const sample=expected((centerX+i)*step,(centerZ+j)*step)
        const p=read(layer,i,j)
        if(p.height!==sample.height||p.zone!==sample.zone){
          throw Error('Stale atlas texel at '+[step,x,z,i,j])
        }
      }
    }
    lastX=x;lastZ=z
  }
},12000) // Almost 500,000 comparisons; shared hosted runners have taken over 5 s.

it('preserves every parent target and the exact old cut-out topology',()=>{
  const atlas=createTerrainAtlas(), focus=new Vector2(), field=createArchipelago(987654)
  const x=-15134,z=33307 // includes the hot vent's signed climate codes
  atlas.move(x,z,focus)
  for(const step of steps){
    const grid=atlas.createGrid(step,field),cpu=level(step,987654,field,true)
    grid.update(x,z);cpu.update(x,z)
    expect(grid.geo.index).toBe(cpu.geo.index)
    const layer=atlas.layers.get(step)!
    const p=grid.geo.getAttribute('position')
    const q=cpu.geo.getAttribute('coarse'), codes=cpu.geo.getAttribute('zones')
    const {origin,offset}=layer
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)&~1,v=p.getZ(i)&~1
      const target=read(layer,u,v)
      if(target.height!==q.getY(i)||target.zone!==codes.getY(i)
        ||u*step+offset.value.x+origin.value.x!==q.getX(i)
        ||v*step+offset.value.y+origin.value.y!==q.getZ(i)){
        throw Error('Wrong parent sample on step '+step+' at '+i)
      }
    }
  }
})

it('rebases coarse rings even without uploads and retains sub-metre camera detail',()=>{
  const atlas=createTerrainAtlas(),focus=new Vector2()
  const grid=atlas.createGrid(2560,createArchipelago(0)),layer=atlas.layers.get(2560)!
  for(const [i,x] of [15999.98,16000.02,48016000.03125,-48016000.03125].entries()){
    atlas.move(x,-x,focus)
    atlas.camera(new Vector3(x+.375,68,-x-.125))
    const count=grid.update(x,-x)
    if(i===1)expect(count).toBe(0)
    const {offset,eye}=layer
    // Both uniforms are single-precision on the GPU. They must subtract
    // locally, not after adding the large world-space origin back in.
    const rx=Math.fround(offset.value.x)-Math.fround(eye.value.x)
    const rz=Math.fround(offset.value.y)-Math.fround(eye.value.z)
    expect(rx).toBeCloseTo(5120*Math.floor(x/5120)-(x+.375),2)
    expect(rz).toBeCloseTo(5120*Math.floor(-x/5120)+x+.125,2)
  }
})

it('restarts into a new valley in place, with no stale heights, masks or map allocations',()=>{
  const atlas=createTerrainAtlas()
  const world=createFlightWorld(new Scene(),73,{field:createArchipelago,createGrid:atlas.createGrid})
  const layers=[...atlas.layers.values()]
  const pages=layers.map(l=>l.heightMap.value)
  try{
    for(const seed of [987654,43819,73]){
      world.restart(seed)
      const source=createArchipelago(seed)
      for(const [index,grid] of world.grids.entries()){
        expect(grid.update(0,0)).toBe(side*side)
        const layer=layers[index]!
        expect(layer.heightMap.value).toBe(pages[index])
        expect(read(layer,0,0).height).toBe(Math.fround(source.height(0,0)))
        let wet=false,dry=false
        for(let i=-(side-1)/2;i<=(side-1)/2;i++)for(let j=-(side-1)/2;j<=(side-1)/2;j++){
          if(read(layer,i,j).height!<=0)wet=true
          else dry=true
        }
        expect(grid.geo.userData.wet).toBe(wet)
        expect(grid.geo.userData.dry).toBe(dry)
        if(index===0)expect(wet).toBe(false)
        if(index===layers.length-1)expect(wet).toBe(true)
      }
      expect(world.terrain.height(0,0)).toBe(source.height(0,0))
    }
  }finally{setGroundHeightSampler(null)}
})

it('uses the same centred gradient on both sides of every clipmap seam',()=>{
  const atlas=createTerrainAtlas(),focus=new Vector2(),field=createArchipelago(43819)
  const grids=steps.map(step=>atlas.createGrid(step,field))
  function normal(layer:Layer,i:number,j:number,width:number){
    const h=(u:number,v:number)=>read(layer,u,v).height!
    return [h(i-width,j)-h(i+width,j),h(i,j-width)-h(i,j+width)]
  }
  for(const [x,z] of [[149.9,-2],[-16001.3,15999.5],[56088,-105281]] as const){
    atlas.move(x,z,focus)
    for(const grid of grids)grid.update(x,z)
    for(let n=0;n<grids.length-1;n++){
      const step=steps[n]!
      const fine=atlas.layers.get(step)!,coarse=atlas.layers.get(2*step)!
      const dx=(fine.offset.value.x-coarse.offset.value.x)/step
      const dz=(fine.offset.value.y-coarse.offset.value.y)/step
      for(let k=-radius;k<=radius;k+=2){
        for(const [i,j] of [[k,-radius],[k,radius],[radius,k],[-radius,k]] as const){
          const a=normal(fine,i,j,2),b=normal(coarse,(i+dx)/2,(j+dz)/2,1)
          if(a[0]!==b[0]||a[1]!==b[1])throw Error('Slope seam at '+[x,z,step,i,j])
        }
      }
    }
  }
})

it('samples each sun horizon from the same resident page across negative and long-flight rebases',()=>{
  const atlas=createTerrainAtlas(),focus=new Vector2(),field=createArchipelago(73)
  const grids=steps.map(step=>atlas.createGrid(step,field))
  const outer=atlas.layers.get(steps[2]!)!.heightMap.value
  const data=outer.image.data as Float32Array
  const mod=(n:number)=>((n%side)+side)%side
  for(const [x,z] of [[-15999.7,16000.4],[0,-.01],[48016000.5,-32000001]] as const){
    atlas.move(x,z,focus)
    for(const grid of grids)grid.update(x,z)
    for(const layer of atlas.layers.values())expect(layer.horizonMap.value).toBe(outer)
    const offset=atlas.layers.get(10)!.horizonOrigin.value
    for(const [level,step] of steps.slice(2).entries()){
      // Include the last visible strip: the bilinear taps must stay
      // resident even after crossing the texture's wrapping point.
      for(const delta of [-28.99,-.1,0,.73,28.99]){
        const fx=Math.floor((focus.x+offset.x)/step+delta)
        const fz=Math.floor((focus.y+offset.y)/step-delta)
        const tx=Math.floor(x/step+delta)
        const tz=Math.floor(z/step-delta)
        for(let j=0;j<=1;j++)for(let i=0;i<=1;i++){
          const slot=3*((level*side+mod(fz+j))*side+mod(fx+i))
          expect(data[slot]).toBe(Math.fround(field.height((tx+i)*step,(tz+j)*step)))
        }
      }
    }
  }
})
