import type { TubeMode } from './cylinderTubeProfile'
import type { TubeTileData } from './cylinderTubeTiles'
export type TubeTileSpec={id:number;detailed:boolean;stitch:readonly [boolean,boolean]}
export type TubeWorkerInput={type:'seed';seed:number;mode:TubeMode;regional?:boolean}
  | {type:'build';token:number;spec:TubeTileSpec}
export type TubeWorkerOutput={type:'tile';token:number;data:TubeTileData;buildMs:number}
  | {type:'failed';token:number}

export function tubeTileBuffers(data:TubeTileData):ArrayBuffer[]{
  const {lattice:l,shore:s,landEdges,waterEdges}=data
  const arrays=[l.rock,l.water,l.bed,l.inward,l.chart,l.landFaces,l.waterFaces,
    s.rock,s.water,s.bed,s.inward,s.chart,s.landAt,s.waterAt,s.landFaces,s.waterFaces,
    ...landEdges,...waterEdges]
  const buffers=new Set<ArrayBuffer>()
  for(const array of arrays){
    if(!(array.buffer instanceof ArrayBuffer))throw new TypeError('A tile packet needs owned transferable buffers.')
    buffers.add(array.buffer)
  }
  return [...buffers]
}
