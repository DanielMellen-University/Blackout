import { arrivalKey, type Arrival } from './regionalArrivals'

/** Starting at physically verified exits, propagate proof back through legal
 * maneuvers. Merely revisiting an arrival does not establish a continuation. */
export function trappedArrivals(graph: ReadonlyMap<string, readonly Arrival[]>, exits: ReadonlySet<string>) {
  const predecessors = new Map<string, string[]>()
  for (const [arrival, choices] of graph) for (const next of choices) {
    const key = arrivalKey(next)
    if (!graph.has(key)) throw new Error('Transition to unknown arrival '+key)
    const bucket = predecessors.get(key) ?? []
    bucket.push(arrival)
    predecessors.set(key,bucket)
  }
  const queue = [...exits].filter(key => graph.has(key) && graph.get(key)!.length)
  const reached = new Set(queue)
  for (let i=0; i<queue.length; i++) for (const prior of predecessors.get(queue[i]!) ?? []) {
    if (reached.has(prior)) continue
    reached.add(prior)
    queue.push(prior)
  }
  return [...graph.keys()].filter(key => !reached.has(key)).sort()
}
