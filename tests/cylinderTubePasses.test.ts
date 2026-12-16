import { expect,it } from 'vitest'
import { circumference,cylinderRadius,deltaArc } from '../rebuild/cylinderCoordinates'
import { passRow,shapePass } from '../rebuild/cylinderTubePasses'

it('branches in both travel directions and returns to the main bed without steps',()=>{
  const types=new Set<string>()
  const scale=4
  for(let cell=-12;cell<=12;cell++){
    const base=cell*540000
    const at=(d:number)=>passRow(73,d,scale*cylinderRadius,0,0,1)
    let first=0,last=0,furthest=0
    for(let d=base;d<base+540000;d+=1000){
      const row=at(d)
      if(!row)continue
      if(!first)first=d
      last=d
      const offset=Math.abs(deltaArc(row.arc,0))*scale
      if(offset<=furthest)continue
      furthest=offset
      if(offset<45000)continue
      const height=shapePass(row,row.arc,scale,60000,0,0)
      expect(height).toBeLessThan(25000)
      expect(shapePass(row,row.arc-circumference,scale,60000,0,0)).toBeCloseTo(height,6)
      expect(shapePass(row,0,scale,60000,0,0)).toBe(60000)
      if(height<0)types.add('flooded')
      if(height>19000)types.add('high')
    }
    expect(furthest).toBeGreaterThan(37000)
    for(const d of [first,last]){
      const row=at(d)!
      expect(Math.abs(deltaArc(row.arc,0))*scale).toBeLessThan(20)
      expect(row.weight).toBeLessThan(.005)
    }
  }
  expect(types).toEqual(new Set(['high','flooded']))
})

it('fades passes out in a neck and keeps them wider than a fine mesh cell in a giant chamber',()=>{
  expect(passRow(73,131000,42000,0,0,1)).toBeUndefined()
  const radius=745000
  expect(passRow(73,131000,radius,0,0,1)!.width).toBeGreaterThan(2*Math.PI*radius/256)
})
