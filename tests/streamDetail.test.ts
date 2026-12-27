import { expect, it } from 'vitest'
import { streamDetail } from '../rebuild/streamDetail'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('introduces nearby fine bands only after visible coverage and recedes gradually under pressure', () => {
  const detail = streamDetail()
  expect(detail.update(false, true)).toBe(0)
  expect(detail.update(false, false)).toBe(0)
  expect(detail.update(true, false)).toBe(250)
  expect(detail.update(false, false)).toBe(250)
  for (let i = 0; i < 20; i++) detail.update(true, false)
  expect(detail.update(true, true)).toBe(2950)
  for (let i = 0; i < 20; i++) detail.update(true, true)
  expect(detail.update(true, true)).toBe(1000)
})
