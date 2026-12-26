import type { RegionalNetwork } from './regionalNetwork'

export type Arrival = { passage: string, node: string }
export const arrivalKey = (a: Arrival) => JSON.stringify([a.passage,a.node])

/** Arriving at a collar permits its matched continuation. At a junction the
 * verified through maneuvers depart on the opposite longitudinal side. */
export function arrivalGraph(network: RegionalNetwork) {
  const arrivals = new Map<string, Arrival[]>()
  for (const incoming of network.passages) for (const node of incoming.ends) {
    const departures: Arrival[] = []
    for (const outgoing of network.passages) {
      if (outgoing === incoming || !outgoing.ends.includes(node)) continue
      if (node.startsWith('junction/') && incoming.id.split('/')[1] === outgoing.id.split('/')[1]) continue
      departures.push({ passage: outgoing.id, node: outgoing.ends[0] === node ? outgoing.ends[1] : outgoing.ends[0] })
    }
    arrivals.set(arrivalKey({passage:incoming.id,node}), departures)
  }
  return arrivals
}
