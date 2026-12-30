import type { BufferGeometry } from 'three'
import type { Crossing, SectionEdge } from './regionalCrossings'

/** Slice the same faces used for drawing and contact. A sloping tube can
 * intersect a longitudinal boundary in a wider contour than its normal disc. */
export function fitRegionalApertures(gates: Crossing[], geometry: BufferGeometry, joined = false) {
  const planes = new Map<number,Crossing[]>()
  for (const gate of gates) {
    gate.section=[]
    const group=planes.get(gate.center.z)??[]
    group.push(gate)
    planes.set(gate.center.z,group)
  }
  // The side basin can unite several lanes into one air contour. Closed
  // contours must stay intact for the point-in-polygon crossing test.
  if (joined) for (const group of planes.values()) for (const gate of group) {
    gate.section = group[0]!.section!
    gate.sharedPlane = group
  }
  const position=geometry.attributes.position!, index=geometry.index!.array
  for (const [plane,group] of planes) for (let i=0;i<index.length;i+=3) {
    const a=index[i]!, b=index[i+1]!, c=index[i+2]!
    const az=position.getZ(a), bz=position.getZ(b), cz=position.getZ(c)
    if(plane<Math.min(az,bz,cz)||plane>=Math.max(az,bz,cz))continue
    const cuts:number[]=[]
    function intersect(u:number,v:number,uz:number,vz:number){
      if((uz<=plane)===(vz<=plane))return
      const t=(plane-uz)/(vz-uz)
      cuts.push(position.getX(u)+(position.getX(v)-position.getX(u))*t,
        position.getY(u)+(position.getY(v)-position.getY(u))*t)
    }
    intersect(a,b,az,bz);intersect(b,c,bz,cz);intersect(c,a,cz,az)
    const edge=cuts as SectionEdge
    if(cuts.length!==4 || (edge[0]===edge[2]&&edge[1]===edge[3]))continue
    if (joined) { group[0]!.section!.push(edge); continue }
    const x=(edge[0]+edge[2])/2, y=(edge[1]+edge[3])/2
    const distance=(gate:Crossing)=>(gate.center.x-x)**2+(gate.center.y-y)**2
    const nearest=group.reduce((prior,gate)=>distance(prior)<distance(gate)?prior:gate)
    nearest.section!.push(edge)
  }
  for(const gate of gates)if(!gate.section!.length)throw new Error('Missing rendered opening '+gate.id)
}
