import type { Vector3 } from 'three'
import type { RegionalNetwork } from './regionalNetwork'

export type SectionEdge = [number,number,number,number]
export type Crossing = { id: string, axis?: 'x' | 'z', center: Vector3, radius: number, below: string, above: string, sharedPlane?: readonly Crossing[], section?: SectionEdge[], packedSection?: Float64Array }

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
  return gates.flatMap(gate => {
    const axis = gate.axis ?? 'z'
    if (from[axis] === to[axis]) return []
    const forward = to[axis] > from[axis]
    const t = (gate.center[axis]-from[axis])/(to[axis]-from[axis])
    if (forward ? t<=0 || t>1 : t<0 || t>=1) return []
    const across = axis === 'z' ? 'x' : 'z'
    const x = from[across]+(to[across]-from[across])*t, y = from.y+(to.y-from.y)*t
    if (gate.sharedPlane) {
      const squared = (g:Crossing) => (x-g.center[across])**2 + (y-g.center.y)**2
      const nearest = gate.sharedPlane.reduce((a,b) => squared(a)<=squared(b) ? a : b)
      if (nearest !== gate) return []
    }
    if (gate.packedSection) {
      let inside=false
      const edges=gate.packedSection
      for(let i=0;i<edges.length;i+=4){
        const ax=edges[i]!, ay=edges[i+1]!, bx=edges[i+2]!, by=edges[i+3]!
        if((ay>y)!==(by>y) && x<ax+(bx-ax)*(y-ay)/(by-ay))inside=!inside
      }
      if(!inside)return []
    } else if (gate.section) {
      let inside=false
      for(const [ax,ay,bx,by] of gate.section) {
        if((ay>y)!==(by>y) && x<ax+(bx-ax)*(y-ay)/(by-ay))inside=!inside
      }
      if(!inside)return []
    } else if ((x-gate.center[across])**2+(y-gate.center.y)**2>gate.radius**2) return []
    return [{ id:gate.id, t, from:forward?gate.below:gate.above, to:forward?gate.above:gate.below }]
  }).sort((a,b)=>a.t-b.t || a.id.localeCompare(b.id))
}
