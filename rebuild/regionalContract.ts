import { regionLength, sharedOpening } from './regionalOpening'

export type RegionSide = 'back' | 'front'
export const regionLanes = ['upper', 'lower'] as const
export const regionSides = ['back', 'front'] as const

/** Both arms meet at the junction midway between the shared boundary planes. */
export function regionContract(seed: number, region: number) {
  const junction = [0, 0, (region + 0.5) * regionLength] as const
  const ports = regionSides.flatMap(side => regionLanes.map(lane => {
    const neighbor = region + (side === 'front' ? 1 : -1)
    return { side, lane, opening: sharedOpening(seed, region, neighbor, lane),
      passage: [region, side, lane].join('/') }
  }))
  return { seed, region, junction, ports }
}

export type RegionContract = ReturnType<typeof regionContract>
export type RegionPort = RegionContract['ports'][number]
