import { expect, it } from 'vitest'
import { advance, bed, gates, radius, start } from '../rebuild/race'

it('steers and banks left on A, right on D, and recenters', () => {
  for (const [key, sign] of [['KeyA', 1], ['KeyD', -1]] as const) {
    const p = start()
    advance(p, new Set([key]), 0.5)
    expect(p.x * sign).toBeGreaterThan(0)
    expect(p.bank * sign).toBeLessThan(0)
    advance(p, new Set(), 1)
    expect(Math.abs(p.yaw)).toBeLessThan(0.01)
  }
})

it('flies the whole route with ordinary steering and freezes the airborne finish', () => {
  const p = start()
  for (let frame = 0; frame < 800 && p.state === 'racing'; frame++) {
    const g = gates[p.cleared]!
    expect(g.y).toBeGreaterThan(bed(g.x, g.z) + 2)
    const keys = new Set<string>()
    const dx = g.x - p.x - p.yaw * 39
    const dy = g.y - p.y - p.pitch * 33
    if (Math.abs(dx) > 12) keys.add(dx > 0 ? 'KeyA' : 'KeyD')
    if (Math.abs(dy) > 8) keys.add(dy > 0 ? 'KeyW' : 'KeyS')
    advance(p, keys, 0.08)
  }
  expect(p.state).toBe('finish')
  expect(p.cleared).toBe(8)
  const result = { ...p }
  advance(p, new Set(), 1)
  expect(p).toEqual(result)
  expect(start().cleared).toBe(0)
})

it('rejects terrain contact and a crossing just outside the gate', () => {
  const p = start()
  p.y = 1
  advance(p, new Set(), 0.01)
  expect(p.state).toBe('impact')
  const q = start()
  q.z = gates[0]!.z - 1
  q.x = gates[0]!.x + radius + 0.1
  advance(q, new Set(), 0.08)
  expect(q.state).toBe('miss')
  expect(q.cleared).toBe(0)
})
