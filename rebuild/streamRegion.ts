import { regionContract } from './regionalContract'
import { generateRegionalNetwork } from './regionalGeneration'

/** Repair relief against a fixed three-region neighborhood. An eviction or a
 * change in flight direction must never change which repair a passage uses.
 * The neighborhood centered at zero is the original Step 3 calibration. */
export function streamRegion(seed: number, region: number) {
  const first = Math.floor((region + 1) / 3) * 3 - 1
  const contracts = [first, first + 1, first + 2].map(id => regionContract(seed, id))
  const network = generateRegionalNetwork(contracts)
  const contract = contracts[region - first]!
  const passageIds = new Set(contract.ports.map(port => port.passage))
  return {
    regions: [contract],
    passages: network.passages.filter(passage => passageIds.has(passage.id)),
    attempt: network.attempt,
  }
}
