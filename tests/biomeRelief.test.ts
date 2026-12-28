import { expect, it } from 'vitest'
import { biomeRelief } from '../rebuild/biomeRelief'

it('erodes folded beds without consuming the certified air corridor', () => {
  const profile = Array.from({length:401}, (_,y) => biomeRelief(0, 0, y, 0))
  expect(Math.min(...profile)).toBeGreaterThanOrEqual(0)
  expect(Math.min(...profile)).toBeLessThan(1)
  expect(Math.max(...profile)).toBe(72)
})
