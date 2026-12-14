import type { BufferGeometry } from 'three'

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

export function createTerrainStats(atlasBytes=0){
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
      panel.textContent=[
        'Terrain CPU  '+(total/frames).toFixed(2)+' ms avg  /  '+peak.toFixed(2)+' ms peak',
        'Tiles in flight  n/a (synchronous)',
        'Mesh CPU  '+(meshBytes(grids)/1048576).toFixed(2)+' MiB  /  GPU n/a',
        ...(atlasBytes?['Height maps  '+(atlasBytes/1048576).toFixed(2)+' MiB per copy']:[])
      ].join('\n')
      frames=total=peak=0
      last=now
    }
  }
}
