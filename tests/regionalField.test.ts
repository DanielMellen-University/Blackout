import { expect, it } from 'vitest'
import { regionContract } from '../rebuild/regionalContract'
import { generateRegionalNetwork } from '../rebuild/regionalGeneration'
import { regionalField } from '../rebuild/regionalField'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('keeps the connected centerlines clear while retaining stone between distinct openings', () => {
  const world = generateRegionalNetwork([regionContract(219,0)])
  const field = regionalField(world)
  for (const passage of world.passages) for(let i=0;i<=32;i++) {
    const {center,radius} = passage.station(i/32)
    expect(field.sample(center.x,center.y,center.z)).toBeGreaterThanOrEqual(radius-.01)
  }
  expect(field.sample(0,0,6000)).toBeLessThan(0)
})
