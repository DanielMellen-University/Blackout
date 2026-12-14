import { expect,it } from 'vitest'
import { Vector3 } from 'three'
import { createCylinderClipmap } from '../rebuild/cylinderClipmap'
import { createCylinderShellAtlas } from '../rebuild/cylinderPaint'
import { circumference } from '../rebuild/cylinderCoordinates'
import { createCylinderTerrain } from '../rebuild/cylinderTerrain'

it('paints an entire periodic shell from actual seeded samples without depending on worker tiles',()=>{
  const map=createCylinderClipmap(),atlas=createCylinderShellAtlas(map.wall)
  const sun=new Vector3(-.48,.62,.57).normalize()
  const pixels=atlas.texture.image.data as Uint8Array
  const width=atlas.size.x,height=atlas.size.y
  const seed=createCylinderTerrain(73),newSeed=createCylinderTerrain(43819)
  expect(pixels.byteLength).toBe(width*height*4)
  expect(atlas.bytes).toBeLessThan(50*1024)
  const check=()=>{
    let wet=0,dry=0
    for(let j=0;j<height;j++){
      const first=j*width*4,last=(j*width+width-1)*4
      expect([...pixels.slice(first,first+4)]).toEqual([...pixels.slice(last,last+4)])
    }
    for(let i=2;i<pixels.length;i+=4){
      if(pixels[i]!<127)dry++
      if(pixels[i]!>129)wet++
    }
    expect(wet).toBeGreaterThan(100)
    expect(dry).toBeGreaterThan(100)
  }
  map.move(seed,circumference-.13,192,true)
  expect(atlas.refresh(sun)).toBe(true)
  check()
  const old=pixels.slice()
  const uploaded=atlas.texture.version
  map.move(seed,circumference-.12,193,false)
  expect(atlas.refresh(sun)).toBe(false)
  expect(atlas.texture.version).toBe(uploaded)
  map.move(seed,.11,193,false)
  expect(atlas.refresh(sun)).toBe(true)
  check()
  map.move(newSeed,19000,43000,true)
  expect(atlas.refresh(sun)).toBe(true)
  expect(pixels).not.toEqual(old)
  check()
  let freed=false
  atlas.texture.addEventListener('dispose',()=>{freed=true})
  atlas.dispose()
  expect(freed).toBe(true)
  map.dispose()
})
