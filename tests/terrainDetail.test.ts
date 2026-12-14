import { expect, it } from 'vitest'
import { Vector2 } from 'three'
import { createArchipelago } from '../rebuild/archipelago'
import { steps } from '../rebuild/inlet'
import { createTerrainAtlas } from '../rebuild/terrainAtlas'
import { nextDetail } from '../rebuild/terrainDetail'

it('pulls in detail progressively for high or fast flight, with hysteresis on exit',()=>{
  expect(nextDetail(0,1000,138,1)).toBe(0)
  expect(nextDetail(0,1500,0,1)).toBe(2)
  expect(nextDetail(0,0,1200,1)).toBe(2)
  expect(nextDetail(2,1450,0,.08)).toBe(2)
  expect(nextDetail(2,1000,1150,.08)).toBe(2)
  expect(nextDetail(2,1250,900,.08)).toBeCloseTo(1.76)
  expect(nextDetail(0,3000,3500,.08)).toBeCloseTo(.24)
  expect(nextDetail(2,1000,138,1)).toBe(0)
})

it('keeps two correctly addressed pages and precise 10 m contact during every layout change',()=>{
  const atlas=createTerrainAtlas(),field=createArchipelago(73),focus=new Vector2()
  const grids=steps.map(step=>atlas.createGrid(step,field))
  const layers=[...atlas.layers.values()]
  const textures=new Set()
  for(const [index,speed] of [1000,1325,1400,1500,3000,2000,1450,1000,3000,1000].entries()){
    const x=-16002.9+index*25,z=16000.05-index*11
    atlas.adapt(speed,30,1)
    atlas.move(x,z,focus)
    for(const grid of grids)grid.update(x,z)
    const active=new Set(layers.map(layer=>layer.heightMap.value))
    expect(active.size).toBe(2)
    const small=speed>=1450
    expect(layers[0]!.heightMap.value.image.width).toBe(small?37:69)
    for(const texture of active)textures.add(texture)
    for(const [i,layer] of layers.slice(0,2).entries()){
      const step=steps[i]!, {width,data}=layer.heightMap.value.image
      const r=(width-1)/2
      const off=layer.offset.value,origin=layer.origin.value
      const p={height:0,zone:0}
      for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++){
        const j=layer.atlasRow.value+(off.w+v+width)%width
        const k=3*(width*j+(off.z+u+width)%width)
        field.sample(origin.x+off.x+u*step,origin.y+off.y+v*step,p)
        if(data[k]!==Math.fround(p.height)||data[k+1]!==p.zone)throw Error('Stale sample at '+[x,z,i,u,v])
      }
      expect(layer.morphBand.value.x).toBeGreaterThanOrEqual(10)
    }
    const [fine,medium,outer]=grids
    expect(fine!.geo.index!.count).toBe(small||speed>=1325?6*32*32:6*64*64)
    if(small){
      expect(medium!.geo.index!.count).toBe(6*(32*32-16*16))
      expect(outer!.geo.index!.count).toBe(6*(64*64-16*16))
    }
  }
  expect(textures.size).toBe(3)
})

it('matches the actual morphed edge segments and area, not just their uncollapsed heights',()=>{
  const atlas=createTerrainAtlas(),focus=new Vector2()
  const height=(x:number,z:number)=>x*.001+z*.004+x*z*.000007
  const field={height,climate:()=>({dry:0,high:0}),sample(x:number,z:number,p:{height:number}){
    p.height=height(x,z)
  }}
  const grids=steps.slice(0,3).map(step=>atlas.createGrid(step,field))
  const t0=[1000,1175,1260,1324.99,1325,1325.01,1430,1499.99,1500,3000]
  for(const [x,z] of [[-.01,20.999],[39.999,-15999.999],[80.1,-16000.001]] as const){
    for(const speed of t0){
      atlas.adapt(0,0,1)
      atlas.adapt(speed,0,1)
      atlas.move(x,z,focus)
      let outer:string[]=[],total=0
      for(const grid of grids){
        const {geo,step}=grid
        grid.update(x,z)
        const {offset,morphBand}=atlas.layers.get(step)!
        const positions=geo.getAttribute('position')
        const vertices=[]
        for(let i=0;i<positions.count;i++){
          const u=positions.getX(i),v=positions.getZ(i)
          const dx=offset.value.x+step*u, dz=offset.value.y+step*v
          const distance=Math.max(Math.abs(dx-focus.x),Math.abs(dz-focus.y))/step
          const {x:a,y:b}=morphBand.value
          const t=Math.max(0,Math.min(1,(distance-a)/(b-a))),blend=t*t*(3-2*t)
          vertices.push({x:dx-step*blend*(u&1),z:dz-step*blend*(v&1)})
        }
        const boundary=new Set<number>()
        function edge(a:number,b:number){
          const e=Math.min(a,b)*positions.count+Math.max(a,b)
          if(!boundary.delete(e))boundary.add(e)
        }
        const ids=geo.index!.array
        for(let i=0;i<ids.length;i+=3){
          const a=vertices[ids[i]!]!,b=vertices[ids[i+1]!]!,c=vertices[ids[i+2]!]!
          const area=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)
          if(area<-.000001)throw Error('Inverted face at '+[x,z,speed,step,i,area])
          total+=area/2
          edge(ids[i]!,ids[i+1]!);edge(ids[i+1]!,ids[i+2]!);edge(ids[i+2]!,ids[i]!)
        }
        const inside:string[]=[],outside:string[]=[]
        const band=morphBand.value
        for(const key of boundary){
          const a=vertices[Math.floor(key/positions.count)]!,b=vertices[key%positions.count]!
          if(a.x===b.x&&a.z===b.z)continue
          const list=Math.max(Math.abs(a.x-focus.x),Math.abs(a.z-focus.y))<band.y*step?inside:outside
          list.push([[a.x,a.z].join(':'),[b.x,b.z].join(':')].sort().join('/'))
        }
        expect(inside.sort()).toEqual(outer)
        outer=outside.sort()
      }
      expect(total).toBeCloseTo((64*40)**2,3)
    }
  }
})
