import { cylinderColumns } from './cylinderCoordinates'
import type { CylinderTerrain } from './cylinderTerrain'

export const cylinderTileSide=32
export const cylinderTileBytes=cylinderTileSide*cylinderTileSide*3*Float32Array.BYTES_PER_ELEMENT
export const cylinderTileStrides=[1,2,4,8,16] as const

export interface CylinderTileKey {
  stride:number
  x:number
  z:number
}
export interface CylinderTileJob extends CylinderTileKey {
  seed:number
  epoch:number
}
export interface CylinderTile extends CylinderTileJob {
  data:Float32Array
  ms:number
}
export function tilePeriod(stride:number){return cylinderColumns/(stride*cylinderTileSide)}
export function wrapTileX(x:number,stride:number){return x&(tilePeriod(stride)-1)}

export function buildCylinderTile(field:CylinderTerrain,key:CylinderTileKey,arcStep:number){
  const {stride,x,z}=key,side=cylinderTileSide
  const data=new Float32Array(side*side*3)
  const ox=x*side*stride,oz=z*side*stride
  for(let j=0,i=0;j<side;j++)for(let k=0;k<side;k++,i+=3){
    const u=ox+k*stride,v=oz+j*stride
    data[i]=field.vertex(u,v)
    data[i+1]=field.aridity(u*arcStep,v*arcStep)
    data[i+2]=field.waterVertex(u,v)
  }
  return data
}
