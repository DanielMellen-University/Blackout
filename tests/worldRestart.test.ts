import { InstancedMesh, Scene } from 'three'
import { expect, it } from 'vitest'
import { createGround, level, steps } from '../rebuild/inlet'
import { landmarks, site } from '../rebuild/landmarks'

it('refills every terrain and water level at the same location without replacing its buffers',()=>{
  for(const step of steps){
    const grid=level(step,73), reference=level(step,987654)
    const x=-12000, z=5000
    grid.update(x,z)
    const positions=grid.geo.getAttribute('position')
    const storage=positions.array
    expect(grid.update(x,z)).toBe(0)
    grid.reseed(987654)
    expect(grid.update(x,z)).toBe(65*65)
    reference.update(x,z)
    expect(grid.geo.getAttribute('position')).toBe(positions)
    expect(positions.array).toBe(storage)
    // The interleaved storage also contains the coarse target, slopes and zones.
    const fresh=reference.geo.getAttribute('position').array
    expect(storage.every((v,i)=>v===fresh[i])).toBe(true)
    expect(grid.geo.userData).toEqual(reference.geo.userData)
    expect(grid.update(x,z)).toBe(0)
  }
})

it('drops the previous roof and cached sites while reusing one landmark mesh',()=>{
  const scene=new Scene(), height=createGround(73)
  const sites=landmarks(scene,73,height)
  const mesh=scene.children[0] as InstancedMesh
  const {x,z}=site(-2,-2,73,height)[0]!
  sites.update(x,z)
  const roof=sites.ground(x,z)
  expect(roof).toBeGreaterThan(height(x,z))
  const matrix=mesh.instanceMatrix
  for(const seed of [987654,43819,73]){
    const next=createGround(seed)
    sites.reseed(seed,next)
    expect(mesh.count).toBe(0)
    expect(sites.ground(x,z)).toBe(next(x,z))
    sites.update(x,z)
    const fresh=landmarks(new Scene(),seed,next)
    fresh.update(x,z)
    expect(sites.ground(x,z)).toBe(fresh.ground(x,z))
    expect(scene.children).toHaveLength(1)
    expect(mesh.instanceMatrix).toBe(matrix)
    expect(mesh.count).toBeGreaterThan(0)
  }
  expect(sites.ground(x,z)).toBe(roof)
})
