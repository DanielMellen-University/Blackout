/** One vertex in metres, with a packed surface code for its field’s shader. */
export interface TerrainSample {
  height:number
  zone:number
  /** Water plane above sea level, in metres. Omitted means open sea at 0. */
  water?:number
}

export interface TerrainField {
  /** Absolute launch height of a clear approach, in metres. */
  readonly launchY?:number
  height(x:number,z:number):number
  climate(x:number,z:number):{dry:number,high:number}
  /** Optional fused path. It must use the same height as the flight query. */
  sample?(x:number,z:number,out:TerrainSample,step?:number):void
}
