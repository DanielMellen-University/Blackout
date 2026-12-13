import { type BufferGeometry, type ShaderMaterial, Box3, Mesh, Vector3 } from 'three'
import { Region } from '../rebuild/livery'
import { createRacer } from '../rebuild/racer'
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


it('keeps the racer centered in the original rig and hides every part in cockpit', () => {
  const jet = createRacer()
  const bounds = new Box3().setFromObject(jet.mesh)
  expect(bounds.min.x).toBeCloseTo(-bounds.max.x)
  expect(bounds.max.z).toBeGreaterThan(7)
  expect(bounds.min.z).toBeLessThan(-6)
  jet.position.set(21, 138, 75)
  jet.orientation.setFromAxisAngle(new Vector3(0, 1, 0), 0.6)
  expect(jet.displayPosition).toEqual(jet.position)
  expect(jet.displayOrientation).toEqual(jet.orientation)
  jet.mesh.visible = false
  let visible = 0
  jet.mesh.traverseVisible(node => { if (node instanceof Mesh) visible++ })
  expect(visible).toBe(0)
})

it('animates exhaust without reallocating geometry or changing flight velocity', () => {
  const jet = createRacer()
  const meshes = jet.mesh.children.filter((node): node is Mesh => node instanceof Mesh)
  const trail = meshes.find(node => !Array.isArray(node.material) && node.material.transparent)!
  const geometry = trail.geometry
  for (const mesh of meshes) {
    const attr = mesh.geometry.getAttribute('position')
    expect(attr.array.every(Number.isFinite)).toBe(true)
  }
  jet.velocity.set(0, 0, 198)
  jet.animate(0)
  const idle = trail.scale.z
  jet.velocity.z = 282
  jet.animate(1)
  expect(trail.scale.z).toBeGreaterThan(idle)
  expect(trail.geometry).toBe(geometry)
  expect(jet.speed).toBe(282)
})

it('keeps the paint regions in one shell and independent of the flight rig', () => {
  const jet = createRacer()
  const shell = jet.mesh.getObjectByName('Exterior') as Mesh<BufferGeometry, ShaderMaterial>
  const { geometry, material } = shell
  const part = geometry.getAttribute('part')
  expect(new Set(part.array)).toEqual(new Set(Object.values(Region)))
  expect(geometry.groups).toHaveLength(0)
  for (const name of ['uv', 'normal', 'position']) {
    const attr = geometry.getAttribute(name)
    expect(attr.count).toBe(part.count)
    expect(attr.array.every(Number.isFinite)).toBe(true)
  }
  const indices = geometry.getIndex()!.array
  // No triangle may interpolate between two different finish regions.
  expect(indices.every((index, i) =>
    part.getX(index) === part.getX(indices[i - i % 3]!))).toBe(true)
  const positions = geometry.getAttribute('position').array.slice()
  const other = createRacer().mesh.getObjectByName('Exterior') as typeof shell
  material.uniforms.flare!.value.set(0, 1, 0)
  expect(other.material.uniforms.flare!.value).not.toEqual(material.uniforms.flare!.value)
  jet.animate(1)
  expect(geometry.getAttribute('position').array).toEqual(positions)
})

it('keeps the exterior within the previous model budget and mirrors the sculpted panels', () => {
  const { mesh } = createRacer()
  const pieces = mesh.children.filter((child): child is Mesh => child instanceof Mesh)
  expect(pieces).toHaveLength(3)
  const triangles = pieces.reduce((sum, piece) => sum + piece.geometry.index!.count / 3, 0)
  expect(triangles).toBeLessThanOrEqual(4692)

  const shell = mesh.getObjectByName('Exterior') as Mesh
  const pos = shell.geometry.getAttribute('position')
  const part = shell.geometry.getAttribute('part')
  const keys = new Set<string>()
  const point = (i: number, sign: number) =>
    [part.getX(i), sign * pos.getX(i), pos.getY(i), pos.getZ(i)].join(',')
  for (let i = 0; i < pos.count; i++) keys.add(point(i, 1))
  for (let i = 0; i < pos.count; i++) {
    if (part.getX(i) === Region.Fairing || part.getX(i) === Region.Fin ||
        part.getX(i) === Region.Wing || part.getX(i) === Region.Tail) {
      expect(keys.has(point(i, -1))).toBe(true)
    }
  }
})

it('flares on boost, holds on pause and resets on retry at the same speed', () => {
  const jet = createRacer()
  const plume = jet.mesh.children[2]!
  jet.velocity.z = 198
  jet.animate(0)
  const idle = plume.scale.z
  jet.animate(.2, true)
  const boosted = plume.scale.z
  expect(idle).toBeCloseTo(3.05 * .98)
  expect(boosted).toBeGreaterThan(1.6 * idle)
  expect(boosted).toBeLessThanOrEqual(5.42)
  jet.animate(.2, false)
  expect(plume.scale.z).toBe(boosted)
  jet.animate(.3, false)
  expect(plume.scale.z).toBeLessThan(boosted)
  expect(plume.scale.z).toBeGreaterThan(idle)
  jet.animate(0)
  expect(plume.scale.z).toBe(idle)
  expect(jet.speed).toBe(198)
})
