import { type BufferGeometry, type ShaderMaterial, Box3, Mesh, Vector3 } from 'three'
import { Region } from '../rebuild/livery'
import { createRacer } from '../rebuild/racer'
import { expect, it } from 'vitest'
import { advance, cruise, start } from '../rebuild/race'
import { createTerrainQuery } from '../rebuild/terrainQuery'

it('launches directly into unrestricted flight and restarts after contact',()=>{
  const p=start()
  expect(p.speed).toBe(cruise)
  const sea=createTerrainQuery(()=>0)
  advance(p,new Set(),8,sea)
  expect(p.z).toBeGreaterThan(7900)
  expect(p.state).toBe('flying')
  advance(p,new Set(),.08,createTerrainQuery(()=>200))
  expect(p.state).toBe('impact')
  const stopped=p.time
  advance(p,new Set(),1,sea)
  expect(p.time).toBe(stopped)
  expect(start().time).toBe(0)
})

it('keeps the racer centered in the original rig and hides every part in cockpit', () => {
  const jet = createRacer()
  jet.mesh.updateMatrixWorld(true)
  const shell = new Box3().setFromObject(jet.mesh.getObjectByName('Exterior')!,true)
  expect(shell.max.z-shell.min.z).toBeCloseTo(15.7,3)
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
