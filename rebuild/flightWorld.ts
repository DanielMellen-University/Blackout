import type { Scene } from 'three'
import type { createTerrainAtlas } from './terrainAtlas'
import { setGroundHeightSampler } from '../src/world/ground'
import { createGround, inletField, level, steps } from './inlet'
import { landmarks } from './landmarks'
import { createTerrainQuery } from './terrainQuery'

const randomSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]!

interface WorldOptions {
  landmarks?:boolean
  field?:typeof inletField
  faceted?:boolean
  createGrid?:ReturnType<typeof createTerrainAtlas>['createGrid']
}

export function createFlightWorld(scene:Scene, seed=randomSeed(), options:WorldOptions={}){
  const generate=options.field ?? inletField
  let field=generate(seed)
  let height=createGround(seed,field)
  // Gate construction, not just visibility: hidden roofs must never reach the query.
  const sites=options.landmarks ? landmarks(scene,seed,height) : null
  const terrain=createTerrainQuery((x,z)=>height(x,z),sites?.ground,(x,z)=>height.water(x,z))
  const grids=steps.map(step=>options.createGrid?.(step,field) ?? level(step,seed,field,options.faceted))
  setGroundHeightSampler(terrain.surface)

  function restart(next=randomSeed()){
    // Even a repeated random draw must not immediately replay the last world.
    seed=next===seed ? (next+1)>>>0 : next
    field=generate(seed)
    height=createGround(seed,field)
    sites?.reseed(seed,height)
    for(const grid of grids)grid.reseed(seed,field)
    // Bump the camera sampler revision to discard cached probes at the same x,z.
    setGroundHeightSampler(terrain.surface)
  }
  return {terrain,grids,updateSites:sites?.update,restart,
    get seed(){return seed},
    get launchY(){return field.launchY??138}
  }
}
