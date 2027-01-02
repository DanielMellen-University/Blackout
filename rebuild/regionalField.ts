import { Vector3 } from 'three'
import type { RegionalNetwork } from './regionalNetwork'

type Segment = {
  start: Vector3, delta: Vector3, inverseLength2: number, radius: number, change: number
}
const binSize = 256
const key = (x: number,y: number,z: number) => x+64*(y+64*z)

/** Union of the validated swept air volumes. Sampling the union once removes
 * interior walls at confluences and at independently authored collars. */
export function regionalField(world: RegionalNetwork) {
  const buckets = new Map<number, Segment[]>()
  const bins: [number,number,number][] = []
  const margin = 128
  for (const passage of world.passages) {
    let a = passage.station(0)
    for (let i=1; i<=64; i++) {
      const b = passage.station(i/64), delta = b.center.clone().sub(a.center)
      const segment = { start:a.center, delta, inverseLength2:1/delta.lengthSq(),
        radius:a.radius, change:b.radius-a.radius }
      const r = Math.max(a.radius,b.radius)+margin
      const lo = a.center.clone().min(b.center).addScalar(-r).divideScalar(binSize).floor()
      const hi = a.center.clone().max(b.center).addScalar(r).divideScalar(binSize).floor()
      for(let z=lo.z;z<=hi.z;z++) for(let y=lo.y;y<=hi.y;y++) for(let x=lo.x;x<=hi.x;x++) {
        const id=key(x,y,z), list=buckets.get(id)
        if(list) list.push(segment)
        else { buckets.set(id,[segment]); bins.push([x*binSize,y*binSize,z*binSize]) }
      }
      a=b
    }
  }
  function sample(x: number,y: number,z: number) {
    const list = buckets.get(key(Math.floor(x/binSize),Math.floor(y/binSize),Math.floor(z/binSize)))
    let air = -margin
    for (const s of list ?? []) {
      const dx=x-s.start.x, dy=y-s.start.y, dz=z-s.start.z
      const t=Math.max(0,Math.min(1,(dx*s.delta.x+dy*s.delta.y+dz*s.delta.z)*s.inverseLength2))
      const radius=s.radius+s.change*t
      const remaining=radius-air
      const xGap=dx-t*s.delta.x, yGap=dy-t*s.delta.y, zGap=dz-t*s.delta.z
      // An axis projection bounds the distance to this swept segment.
      if (Math.abs(xGap)>remaining || Math.abs(yGap)>remaining || Math.abs(zGap)>remaining) continue
      air=Math.max(air,radius-Math.hypot(xGap,yGap,zGap))
    }
    return air
  }
  return { sample, bins, binSize, water: (_x: number, _y: number, _z: number) => Infinity }
}
