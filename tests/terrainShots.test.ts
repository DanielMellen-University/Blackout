import { Vector3 } from 'three'
import { expect, it } from 'vitest'
import { createArchipelago } from '../rebuild/archipelago'
import { regionNames } from '../rebuild/regions'
import { archipelagoShots, regionShots, shots, terrainShot } from '../rebuild/terrainShots'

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

it('visits 24 clear archipelago views without moving the old cameras',()=>{
  const seeds=new Set(archipelagoShots.map(({seed})=>seed))
  const worlds=new Map([...seeds].map(seed=>[seed,createArchipelago(seed)] as const))
  expect(worlds.size).toBe(4)
  expect(archipelagoShots).toHaveLength(24)
  expect(new Set(archipelagoShots.map(s=>s.name)).size).toBe(24)
  for(const [i,pose] of archipelagoShots.entries()){
    const field=worlds.get(pose.seed)!
    expect(pose.y-Math.max(0,field.height(pose.x,pose.z))).toBeGreaterThan(15)
    expect(terrainShot(String(i+1),true)).toMatchObject(pose)
  }
  // The former low inlet cameras are now inside the raised land.
  for(const id of [1,2,3,7,9,13,14,15,16,17,20,21,22]){
    const {seed,x,y,z}=shots[id-1]!
    expect(worlds.get(seed)!.height(x,z)).toBeGreaterThan(y)
  }
  for(const id of [4,5,6,8,10,11,12,18,23,24]){
    const {x,y,z,seed,yaw,pitch}=shots[id-1]!
    expect(archipelagoShots[id-1]).toMatchObject({x,y,z,seed,yaw,pitch})
  }
})

it('aims the centre of every region view at the stated climate instead of trusting its label',()=>{
  expect(regionShots.map(s=>s.name)).toEqual(regionNames)
  expect(terrainShot('16',true,true)).toBeNull()
  for(const [i,pose] of regionShots.entries()){
    const shot=terrainShot(String(i+1),true,true)!
    expect(shot).toMatchObject(pose)
    const field=createArchipelago(pose.seed)
    const {x,y,z}=pose
    expect(y-Math.max(0,field.height(x,z))).toBeGreaterThan(15)
    const ray=shot.camera(16/9,85000).getWorldDirection(new Vector3())
    let region=-1
    for(let distance=25;distance<=11000;distance+=25){
      const t=distance/Math.hypot(ray.x,ray.z)
      const sample=field.inspect(x+ray.x*t,z+ray.z*t)
      if(y+ray.y*t<=Math.max(0,sample.height)){
        region=sample.region
        break
      }
    }
    expect(regionNames[region],pose.name).toBe(pose.name)
  }
})
