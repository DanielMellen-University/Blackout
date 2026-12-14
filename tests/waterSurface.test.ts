import { expect, it } from 'vitest'
import { Scene, Vector2 } from 'three'
import { createFlightWorld } from '../rebuild/flightWorld'
import { createGround } from '../rebuild/inlet'
import { advance, start } from '../rebuild/race'
import { createTerrainAtlas } from '../rebuild/terrainAtlas'
import type { TerrainField } from '../rebuild/terrainField'
import { createTerrainQuery } from '../rebuild/terrainQuery'
import { fillTile, address } from '../rebuild/terrainTiles'
import { cameraMinYCached, createGroundHeightCache, setGroundHeightSampler } from '../src/world/ground'

function hillside(lake:number):TerrainField{
  function height(x:number,z:number){return lake-10+2*x-z/8}
  return {
    height,climate:()=>({dry:0,high:0}),
    sample(x,z,p){
      p.height=height(x,z)
      p.zone=7
      p.water=lake-z/8
    }
  }
}

it('intersects both planes on the same diagonal instead of floating above the shore',()=>{
  const ground=createGround(1,hillside(1800))
  const query=createTerrainQuery(ground)
  const xz=new Float64Array([-25,6, 2,4, 5,4, 7,8])
  const out=new Float64Array(4)
  query.sampleMany(xz,out)
  for(const [i,value] of [1799.25,1799.5,1799.5,1803].entries())expect(out[i]).toBeCloseTo(value,9)
  expect(query.height(2,4)).toBeCloseTo(1793.5,9)
  expect(query.isWater(2,4)).toBe(true)
  expect(query.isWater(7,8)).toBe(false)
  expect(query.agl(2,1900,4)).toBeCloseTo(100.5,9)
  const withRoof=createTerrainQuery(ground,()=>1850)
  expect(withRoof.isWater(2,4)).toBe(false)
  expect(withRoof.surface(2,4)).toBe(1850)
})

it('streams elevated water with its bed and climate on both compact and full-size grids',()=>{
  const source=hillside(1800),atlas=createTerrainAtlas(),focus=new Vector2()
  const grid=atlas.createGrid(10,source)
  const {heightMap,offset,atlasRow}=atlas.layers.get(10)!
  const tile=fillTile(source,{x:-1,z:-1,step:10})
  for(const speed of [1000,3000,1000]){
    atlas.adapt(speed,0,1)
    atlas.move(-350,-350,focus)
    grid.update(-350,-350)
    const {width,data}=heightMap.value.image
    for(let x=-460;x<=-270;x+=10)for(let z=-460;z<=-270;z+=10){
      const i=x/10+36,j=z/10+36
      const col=(offset.value.z+i+width)%width,row=(offset.value.w+j+width)%width+atlasRow.value
      const n=(row*width+col)*3,k=address(x,z,10)
      expect(data[n]).toBe(tile.heights[k])
      expect(data[n+1]).toBe(tile.zones[k])
      expect(data[n+2]).toBe(1800-z/8)
      expect(data[n+2]).toBe(tile.water[k])
    }
    expect(grid.geo.userData.wet).toBe(true)
    expect(grid.geo.userData.dry).toBe(false)
  }
})

it('keeps camera height, altimeter and water impact in sync across a reseed',()=>{
  function reservoir(seed:number):TerrainField{
    return {
      height:()=>seed-100,climate:()=>({dry:0,high:0}),
      sample(_x,_z,p){p.height=seed-100;p.zone=3;p.water=seed}
    }
  }
  const atlas=createTerrainAtlas()
  const world=createFlightWorld(new Scene(),1800,{field:reservoir,createGrid:atlas.createGrid})
  const cache=createGroundHeightCache()
  try{
    for(const level of [1800,2400,121]){
      if(world.seed!==level)world.restart(level)
      expect(world.terrain.height(0,0)).toBe(level-100)
      expect(world.terrain.agl(0,level+15,0)).toBe(15)
      expect(cameraMinYCached(0,0,2,cache)).toBe(level+2)
      const jet=start()
      jet.y=level+.1
      advance(jet,new Set(),.01,world.terrain)
      expect(jet.impact?.water).toBe(true)
      expect(jet.impact?.point.y).toBeCloseTo(level,6)
    }
  }finally{setGroundHeightSampler(null)}
})
