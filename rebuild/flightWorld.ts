import type { Scene } from 'three'
import { setGroundHeightSampler } from '../src/world/ground'
import { createGround, level, steps } from './inlet'
import { landmarks } from './landmarks'
import { createTerrainQuery } from './terrainQuery'

const randomSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]!

export function createFlightWorld(scene:Scene, seed=randomSeed(), options:{landmarks?:boolean}={}){
  let height=createGround(seed)
  // Gate construction, not just visibility: hidden roofs must never reach the query.
  const sites=options.landmarks ? landmarks(scene,seed,height) : null
  const terrain=createTerrainQuery((x,z)=>height(x,z),sites?.ground)
  const grids=steps.map(step=>level(step,seed))
  setGroundHeightSampler(terrain.surface)

  function restart(next=randomSeed()){
    // Even a repeated random draw must not immediately replay the last world.
    seed=next===seed ? (next+1)>>>0 : next
    height=createGround(seed)
    sites?.reseed(seed,height)
    for(const grid of grids)grid.reseed(seed)
    // Bump the camera sampler revision to discard cached probes at the same x,z.
    setGroundHeightSampler(terrain.surface)
  }
  return {terrain,grids,updateSites:sites?.update,restart}
}
