import { streamMesh } from '../rebuild/streamMesh'
import { expect, it } from 'vitest'
import { biomeRelief } from '../rebuild/biomeRelief'

it('erodes folded beds without consuming the certified air corridor', () => {
  const profile = Array.from({length:401}, (_,y) => biomeRelief(0, 0, y, 0))
  expect(Math.min(...profile)).toBeGreaterThanOrEqual(0)
  expect(Math.min(...profile)).toBeLessThan(1)
  expect(Math.max(...profile)).toBe(72)
})

it('opens angular vaults within the meshing support margin', () => {
  const vault = Array.from({length:401}, (_,y) => biomeRelief(0,0,y,24000))
  expect(Math.max(...vault)).toBeGreaterThan(55)
  expect(Math.max(...vault)).toBeLessThanOrEqual(90)
  expect(Math.min(...vault)).toBeGreaterThanOrEqual(0)
})

it('extracts the joined opening in initial Launch slab minus three', () => {
  const mesh = streamMesh(219,-3,true,true)
  expect(mesh.geometry.boundingBox!.min.z).toBe(0)
  expect(mesh.geometry.boundingBox!.max.z).toBe(512)
  mesh.geometry.dispose()
})
