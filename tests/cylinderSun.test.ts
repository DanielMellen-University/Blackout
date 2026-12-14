import { expect,it } from 'vitest'
import { Vector3 } from 'three'
import { createCylinderClipmap } from '../rebuild/cylinderClipmap'
import { circumference } from '../rebuild/cylinderCoordinates'
import { createCylinderPaint } from '../rebuild/cylinderPaint'
import { createCylinderSun } from '../rebuild/cylinderSun'
import { createCylinderTerrain, cylinderReliefCeiling } from '../rebuild/cylinderTerrain'

it('casts downsun from a ridge, not onto the summit or the sunward slope',()=>{
  const map=createCylinderClipmap(),wall=map.wall,light=createCylinderSun(wall)
  const position=wall.geometry.getAttribute('position'),bed=wall.geometry.getAttribute('bed')
  const width=1-2*position.getX(0),mid=(position.count-1)/2
  const data=light.texture.image.data as Uint8Array,side=light.texture.image.width
  const height=(x:number,z:number)=>data[(data.length-1)/2+x+side*z]!*cylinderReliefCeiling/255
  const peak=4.5*wall.spacing,precision=cylinderReliefCeiling/255
  bed.setX(mid,peak)
  light.update(new Vector3(-1,1,1).normalize())
  expect(height(0,0)).toBe(0)
  expect(height(-1,1)).toBe(0)
  for(let i=1;i<=4;i++){
    expect(Math.abs(height(i,-i)-(peak-i*wall.spacing))).toBeLessThan(precision)
    expect(height(i-1,-i)).toBe(0)
  }
  expect(height(5,-5)).toBe(0)
  // An elevated water surface is a horizon too, not the deeper bed.
  bed.setZ(mid+width,peak)
  light.update(new Vector3(0,1,1).normalize())
  expect(Math.abs(height(0,0)-(peak-wall.spacing))).toBeLessThan(precision)
  light.dispose();map.dispose()
})

it('does not leave a moving shadow band where a long cliff meets the sweep',()=>{
  const map=createCylinderClipmap(),wall=map.wall,light=createCylinderSun(wall)
  const position=wall.geometry.getAttribute('position'),bed=wall.geometry.getAttribute('bed')
  // A straight wall parallel to Z has the same shadow at every row.
  for(let i=0;i<position.count;i++)if(position.getX(i)===-1)bed.setX(i,.77*cylinderReliefCeiling)
  light.update(new Vector3(-.33,.8,1).normalize())
  const data=light.texture.image.data as Uint8Array,side=light.texture.image.width
  const foot=Array.from({length:side},(_,j)=>data[j*side+(side-1)/2]!)
  expect(foot[0]).toBeGreaterThan(0)
  expect(new Set(foot).size).toBe(1)
  light.dispose();map.dispose()
})

it('keeps projected ridge heights attached to the terrain across both chart rebases',()=>{
  const map=createCylinderClipmap(),light=createCylinderSun(map.wall)
  const field=createCylinderTerrain(73),sun=new Vector3(-.48,.62,.57).normalize()
  const pixels=light.texture.image.data as Uint8Array,side=light.texture.image.width
  map.move(field,circumference-.01,-.01,true)
  light.update(sun)
  const old=pixels.slice()
  expect(old.some(x=>x>0)).toBe(true)
  map.move(field,.01,.01,false)
  light.update(sun)
  for(let j=0;j<side-1;j++){
    expect(pixels.slice(j*side,(j+1)*side-1)).toEqual(old.slice((j+1)*side+1,(j+2)*side))
  }
  light.dispose();map.dispose()
})

it('shares the same small shadow field on land and sea, refreshing only on wall updates',()=>{
  const map=createCylinderClipmap(),art=createCylinderPaint(map.wall),field=createCylinderTerrain(616)
  const terrain=art.surface(map.rings[0]!,false,false),water=art.surface(map.rings[0]!,true,false)
  const shadow=terrain.material.uniforms.ridgeMap!.value
  expect(shadow).toBe(water.material.uniforms.ridgeMap!.value)
  expect(art.wallBytes).toBeLessThan(72*1024)
  map.move(field,1,1,true)
  expect(art.refreshWall()).toBe(true)
  const uploaded=shadow.version
  map.move(field,2,2,false)
  expect(art.refreshWall()).toBe(false)
  expect(shadow.version).toBe(uploaded)
  let freed=false
  shadow.addEventListener('dispose',()=>{freed=true})
  terrain.material.dispose();water.material.dispose()
  art.dispose();map.dispose()
  expect(freed).toBe(true)
})
