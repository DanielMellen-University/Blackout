import type { TerrainField } from './terrainField'

// 128 x 128 independent vertices. Neighbours own the sample on the next
// boundary, so no duplicated border can become stale after replacement.
export const tileSide=128
export const tileCount=tileSide*tileSide
export const tileBytes=tileCount*(Float64Array.BYTES_PER_ELEMENT+2*Float32Array.BYTES_PER_ELEMENT)

export interface TileKey {
  step:number
  x:number
  z:number
}
export interface TileJob extends TileKey {
  seed:number
  epoch:number
}
export interface TileData {
  heights:Float64Array
  zones:Float32Array
  water:Float32Array
}
export type TileResult=TileJob&TileData&{ms:number}

export function fillTile(field:TerrainField,key:TileKey):TileData{
  if(!field.sample)throw Error('A terrain tile needs a fused field sample')
  // Keep contact heights in doubles. Switching from a direct query to a
  // cached one must not alter contact or round the HUD differently.
  const heights=new Float64Array(tileCount)
  const zones=new Float32Array(tileCount)
  const water=new Float32Array(tileCount)
  const point={height:0,zone:0,water:0}
  for(let j=0,n=0;j<tileSide;j++){
    const z=(key.z*tileSide+j)*key.step
    for(let i=0;i<tileSide;i++,n++){
      point.water=0
      field.sample((key.x*tileSide+i)*key.step,z,point)
      heights[n]=point.height
      zones[n]=point.zone
      water[n]=point.water
    }
  }
  return {heights,zones,water}
}

export function address(x:number,z:number,step:number){
  // Powers of two give a positive local index even on negative tiles.
  return ((x/step)&127)+tileSide*((z/step)&127)
}
function slot(x:number,z:number){
  return (x%5+5)%5+5*((z%5+5)%5)
}

export function tileBank(step:number){
  const span=step*tileSide
  const slots=Array<TileResult|undefined>(25)
  let last:TileResult|undefined
  function find(x:number,z:number){
    const tile=slots[slot(x,z)]
    return tile&&tile.x===x&&tile.z===z ? tile : undefined
  }
  function get(x:number,z:number){
    const i=Math.floor(x/span),j=Math.floor(z/span)
    if(!last||last.x!==i||last.z!==j)last=find(i,j)
    return last
  }
  function install(tile:TileResult){
    if(tile.step!==step||tile.heights.length!==tileCount||tile.zones.length!==tileCount||tile.water.length!==tileCount){
      throw Error('Invalid terrain tile')
    }
    slots[slot(tile.x,tile.z)]=tile
    last=undefined
  }
  function clear(){slots.fill(undefined);last=undefined}
  return {span,step,get,find,install,clear,get size(){return slots.filter(Boolean).length}}
}
