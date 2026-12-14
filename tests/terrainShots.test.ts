import { Vector3 } from 'three'
import { expect, it } from 'vitest'
import { shots, terrainShot } from '../rebuild/terrainShots'

it('provides 24 distinct, named, fixed viewpoints across four worlds',()=>{
  expect(shots).toHaveLength(24)
  expect(new Set(shots.map(s=>s.seed)).size).toBe(4)
  expect(new Set(shots.map(s=>s.name)).size).toBe(24)
  expect(new Set(shots.map(s=>[s.x,s.y,s.z,s.yaw,s.pitch].join(','))).size).toBe(24)
  for(let i=0;i<shots.length;i++){
    const shot=terrainShot(String(i+1))!
    const camera=shot.camera(16/9,85000)
    expect(camera.position.toArray()).toEqual([shot.x,shot.y,shot.z])
    expect(camera.getWorldDirection(new Vector3()).y).toBeCloseTo(Math.sin(shot.pitch*Math.PI/180),6)
    expect(camera.far).toBe(85000)
  }
})

it('does not switch to capture mode on a missing or invalid pose',()=>{
  for(const id of [null,'','0','2.5','25','NaN','-1']) expect(terrainShot(id)).toBeNull()
})
