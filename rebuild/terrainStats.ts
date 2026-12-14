import type { BufferGeometry } from 'three'
import type { createTerrainStream } from './terrainStream'

// Count bytes in the actual, currently bound CPU mesh buffers. Multiple
// interleaved attributes, LOD index buffers and water grids share storage.
export function meshBytes(grids:BufferGeometry[]){
  const buffers=new Set<ArrayBufferLike>()
  for(const geometry of grids){
    for(const attribute of Object.values(geometry.attributes)) buffers.add(attribute.array.buffer)
    if(geometry.index) buffers.add(geometry.index.array.buffer)
  }
  let bytes=0
  for(const buffer of buffers) bytes+=buffer.byteLength
  return bytes
}

export function createTerrainStats(atlasBytes=0,readStream?:ReturnType<typeof createTerrainStream>['stats']){
  const panel=document.createElement('pre')
  panel.id='terrain-stats'
  panel.style.cssText='position:fixed;z-index:10;left:12px;top:12px;padding:10px 14px;margin:0;background:#061022e8;color:#ebf8ff;font:12px/1.55 monospace;border-left:3px solid #46dbf4;pointer-events:none'
  document.body.append(panel)
  const grids:BufferGeometry[]=[]
  let last=-Infinity, total=0, peak=0, frames=0
  return {
    watch(grid:BufferGeometry){grids.push(grid)},
    record(start:number){
      const now=performance.now(), ms=now-start
      total+=ms
      peak=Math.max(peak,ms)
      frames++
      if(now-last<250)return
      const cache=readStream?.()
      const tiles=!cache ? ['Tiles in flight  n/a (synchronous)']
        : cache.disabled ? ['Workers unavailable / direct sampling'] : [
          'Tiles in flight  '+cache.inFlight+' / '+cache.workers+' workers  /  '+cache.queued+' queued',
          'Tile data  '+cache.resident+' resident  /  '+(cache.bytes/1048576).toFixed(2)+' MiB incl. active',
          'Worker p95  '+(cache.p95==null?'n/a':cache.p95.toFixed(1)+' ms')+'  /  '+cache.finished+' tiles',
          'Vertex reads  '+cache.hits+' cached  /  '+cache.misses+' direct',
        ]
      panel.textContent=[
        'Terrain CPU  '+(total/frames).toFixed(2)+' ms avg  /  '+peak.toFixed(2)+' ms peak',
        ...tiles,
        'Mesh CPU  '+(meshBytes(grids)/1048576).toFixed(2)+' MiB  /  GPU n/a',
        ...(atlasBytes?['Height maps  '+(atlasBytes/1048576).toFixed(2)+' MiB per copy']:[])
      ].join('\n')
      frames=total=peak=0
      last=now
    }
  }
}
