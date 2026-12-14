import {Scene, InstancedMesh} from 'three'
import {expect,it} from 'vitest'
import {createGround} from '../rebuild/inlet'
import {landmarks,site} from '../rebuild/landmarks'
import {advance,start} from '../rebuild/race'
import {createTerrainQuery} from '../rebuild/terrainQuery'

it('keeps structures on land and outside the launch basin',()=>{
  const terrain=createGround(73)
  const types=new Set<number>()
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
    const blocks=site(i,j,73,terrain)
    const pad=blocks[0]
    if(!pad)continue
    types.add(blocks[1]!.width)
    expect(terrain(pad.x,pad.z)).toBeGreaterThan(0)
    expect(Math.hypot(pad.x,pad.z)).toBeGreaterThanOrEqual(5000)
    expect(blocks.length).toBeLessThanOrEqual(54)
    for(const part of blocks){
      expect(Math.abs(part.x-pad.x)+part.width/2).toBeLessThanOrEqual(pad.width/2)
      expect(Math.abs(part.z-pad.z)+part.depth/2).toBeLessThanOrEqual(pad.depth/2)
    }
  }
  expect(types.size).toBe(3)
})

it('restores the same rooftops after travel and catches high speed contact',()=>{
  const terrain=createGround(73), scene=new Scene()
  const {ground,update}=landmarks(scene,73,terrain)
  const {x,z,top}=site(-2,-2,73,terrain)[0]!
  update(x,z)
  const roof=ground(x,z)
  expect(roof).toBeGreaterThan(top+80)
  expect(ground(x+150,z)).toBe(terrain(x+150,z))
  update(230000,-380000)
  update(x,z)
  expect(ground(x,z)).toBe(roof)
  expect(scene.children).toHaveLength(1)
  expect(scene.children[0]).toBeInstanceOf(InstancedMesh)
  const jet=start()
  Object.assign(jet,{x,y:roof-1,z:z-120,speed:3000})
  advance(jet,new Set(['ShiftLeft']),.08,createTerrainQuery(terrain,ground))
  expect(jet.impact?.water).toBe(false)
  expect(jet.impact?.point.y).toBe(roof)
})
