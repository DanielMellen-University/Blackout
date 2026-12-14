import { expect, it } from 'vitest'
import type { BufferAttribute } from 'three'
import { createCylinderClipmap } from '../rebuild/cylinderClipmap'
import { cylinderGradePitch } from '../rebuild/cylinderGrades'
import { circumference } from '../rebuild/cylinderCoordinates'
import { createCylinderTerrain } from '../rebuild/cylinderTerrain'

function decode(g:number){return g/Math.max(1/127,1-Math.abs(g))}

it('follows both parent slope components on every broad ring through wrap, reversal and restart',()=>{
  const map=createCylinderClipmap(),a=createCylinderTerrain(43819),b=createCylinderTerrain(616)
  let worst=0
  for(const [u,z,f] of [[4081.6149,10325,a],[circumference-.11,-.3,a],[.21,.03,a],
    [-7123,871245.13,a],[-7123,871245.13,b],[343,280000003.3,b]] as const){
    map.move(f,u,z,false)
    for(const [i,child] of map.rings.entries()){
      const grade=child.geometry.getAttribute('parentGrade')
      if(child.spacing<cylinderGradePitch){
        expect(grade).toBe(child.geometry.getAttribute('grade'))
        continue
      }
      if(child.waterGeometry)expect(child.waterGeometry.getAttribute('parentGrade')).toBe(grade)
      const parent=map.rings[i+1]??map.wall,base=parent.geometry.getAttribute('grade')
      const p=child.geometry.getAttribute('position'),q=parent.geometry.getAttribute('position')
      const index=(x:number,z:number)=>(z-q.getZ(0))*(1-2*q.getX(0))+x-q.getX(0)
      for(let k=0;k<p.count;k++){
        const x=Math.round(2*(child.offset.x+p.getX(k)*child.spacing-parent.offset.x)/parent.spacing)/2
        const z=Math.round(2*(child.offset.y+p.getZ(k)*child.spacing-parent.offset.y)/parent.spacing)/2
        const east=index(Math.ceil(x),Math.floor(z)),west=index(Math.floor(x),Math.ceil(z))
        const gx=.5*(base.getX(east)+base.getX(west)),gz=.5*(base.getY(east)+base.getY(west))
        worst=Math.max(worst,Math.abs(Math.atan(decode(grade.getX(k)))-Math.atan(gx)),
          Math.abs(Math.atan(decode(grade.getY(k)))-Math.atan(gz)))
      }
    }
  }
  expect(worst*180/Math.PI).toBeLessThan(.5)
  map.dispose()
})

it('reuses parent grades between cell crossings instead of uploading new normals on camera turns',()=>{
  const map=createCylinderClipmap(),field=createCylinderTerrain(43819)
  map.move(field,310,17,true)
  const attr=map.rings[6]!.geometry.getAttribute('parentGrade') as BufferAttribute
  const version=attr.version
  map.move(field,311,18,false)
  expect(attr.version).toBe(version)
  map.move(field,3411,18,false)
  expect(attr.version).toBe(version+1)
  map.dispose()
})
