import { assembleRegions } from './regionalNetwork'
import type { RegionContract } from './regionalContract'
import { validateRegionalNetwork } from './regionalValidation'

/** Local relief pinches a lane between its fixed endpoints. Successive
 * candidates recess the formation; the final candidate is the clear profile. */
export function generateRegionalNetwork(contracts: readonly RegionContract[]) {
  const base = assembleRegions(contracts)
  for (const [attempt,scale] of [1,.5,0].entries()) {
    const passages = base.passages.map(passage => {
      if (passage.lane === 'return') return passage
      const seed = base.regions[0]!.seed
      let variation = seed | 0
      for (const c of passage.id) variation = Math.imul(variation ^ c.charCodeAt(0),16777619)
      const depth = (15+(variation>>>0)%180)*scale
      return {...passage, station(t: number) {
        const station = passage.station(t)
        station.radius -= depth*(Math.sin(Math.PI*t)**4)
        return station
      }}
    })
    const candidate = {...base, passages}
    if (!validateRegionalNetwork(candidate).length)
      return {...candidate, attempt, fallback: scale===0}
  }
  throw new Error('Regional fallback failed validation')
}
