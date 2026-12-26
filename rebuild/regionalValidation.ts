import { arrivalGraph, arrivalKey } from './regionalArrivals'
import { trappedArrivals } from './regionalReachability'
import type { RegionalNetwork } from './regionalNetwork'

export function validateRegionalNetwork(network: RegionalNetwork) {
  const graph = arrivalGraph(network)
  const problems: string[] = []
  const sealed = new Set<string>()
  const nodes = new Map<string, ReturnType<RegionalNetwork['passages'][number]['station']>>()
  for (const passage of network.passages) {
    for (const t of [0,1] as const) {
      const node = passage.ends[t], station = passage.station(t), mate = nodes.get(node)
      if (mate && (station.center.distanceTo(mate.center)>1e-5 || Math.abs(station.radius-mate.radius)>1e-5))
        problems.push('Mismatched collar '+node)
      nodes.set(node,station)
    }
    for (let i=0; i<=64; i++) {
      const s = passage.station(i/64)
      if (!(s.radius >= 160) || !s.center.toArray().every(Number.isFinite)) {
        sealed.add(passage.id)
        problems.push('Insufficient flight clearance '+passage.id)
        break
      }
    }
  }
  const byId = new Map(network.passages.map(p=>[p.id,p]))
  for (const incoming of network.passages) for(const node of incoming.ends) {
    const atEnd = incoming.ends[1]===node
    const approach = incoming.station(atEnd?1:0).center.sub(incoming.station(atEnd ? .999 : .001).center).normalize()
    const key = arrivalKey({passage:incoming.id,node})
    const choices = graph.get(key) ?? []
    graph.set(key,choices.filter(next => {
      const outgoing = byId.get(next.passage)!
      const startsHere = outgoing.ends[0]===node
      const arrivalT = startsHere ? .001 : .999
      const departure = outgoing.station(arrivalT).center.sub(outgoing.station(startsHere ? 0 : 1).center).normalize()
      if(approach.dot(departure)<Math.cos(Math.PI/12)){
        problems.push('Unflyable opening turn '+incoming.id+' to '+outgoing.id)
        return false
      }
      return !sealed.has(incoming.id) && !sealed.has(outgoing.id)
    }))
  }
  for (const side of ['back','front']) {
    const turn = network.passages.find(p => p.id === 'return/'+side)
    const exits = new Set(turn?.ends.map(node=>arrivalKey({passage:turn.id,node})))
    for (const trapped of trappedArrivals(graph,exits)) problems.push('No onward route to '+side+' from '+trapped)
  }
  return problems
}
