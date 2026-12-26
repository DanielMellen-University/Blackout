import type { Vector3 } from 'three'
import type { RegionalNetwork } from './regionalNetwork'

export type SectionEdge = [number,number,number,number]
export type Crossing = { id: string, center: Vector3, radius: number, below: string, above: string, section?: SectionEdge[] }

/** The central confluence has its own identity. Gates sit beyond the
 * overlap, where each upper/lower aperture is visibly separate. */
export function regionalGates(network: RegionalNetwork) {
  const gates: Crossing[] = []
  for (const region of network.regions) for (const port of region.ports) {
    const arm = network.passages.find(p=>p.id===port.passage)!
    const near = arm.station(.65)
    const hub = 'junction/'+region.region
    const front = port.side==='front'
    gates.push({id:port.passage+'/mouth',...near,
      below:front?hub:arm.id, above:front?arm.id:hub})
    if(gates.some(g=>g.id===port.opening.id)) continue
    const mate = network.passages.find(p=>p.id!==arm.id && p.ends.includes(port.opening.id))!
    gates.push({id:port.opening.id,...arm.station(1),
      below:front?arm.id:mate.id, above:front?mate.id:arm.id})
  }
  return gates
}

export function traceCrossings(gates: readonly Crossing[], from: Vector3, to: Vector3) {
  if (from.z === to.z) return []
  const forward = to.z > from.z
  return gates.flatMap(gate => {
    const t = (gate.center.z-from.z)/(to.z-from.z)
    if (forward ? t<=0 || t>1 : t<0 || t>=1) return []
    const x = from.x+(to.x-from.x)*t, y = from.y+(to.y-from.y)*t
    if (gate.section) {
      let inside=false
      for(const [ax,ay,bx,by] of gate.section) {
        if((ay>y)!==(by>y) && x<ax+(bx-ax)*(y-ay)/(by-ay))inside=!inside
      }
      if(!inside)return []
    } else if ((x-gate.center.x)**2+(y-gate.center.y)**2>gate.radius**2) return []
    return [{ id:gate.id, t, from:forward?gate.below:gate.above, to:forward?gate.above:gate.below }]
  }).sort((a,b)=>a.t-b.t || a.id.localeCompare(b.id))
}
