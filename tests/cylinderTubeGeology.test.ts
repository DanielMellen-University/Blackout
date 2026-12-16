import { expect,it } from 'vitest'
import { circumference } from '../rebuild/cylinderCoordinates'
import { impactHeight,impactRow,provinceHeight,terrace } from '../rebuild/cylinderTubeGeology'

it('joins each province across the longitude seam and blends without height steps',()=>{
  for(let i=0;i<=80;i++){
    const zone=i/10
    for(const z of [-1234567,0,1839424]){
      const at=(x:number,u:number)=>provinceHeight(x,u,z,.24,.16,-.32,.83)
      expect(at(zone,0)).toBeCloseTo(at(zone,circumference),10)
      if(i>0&&i<80)expect(Math.abs(at(zone-1e-6,31000)-at(zone+1e-6,31000))).toBeLessThan(.00001)
    }
  }
})

it('cuts flooded branches, high ridges, basalt bowls and flat mesas into the bed itself',()=>{
  const h=(zone:number,u:number,z=0)=>provinceHeight(zone,u,z,0,0,0,0)
  expect(h(1,0)).toBeLessThan(0)
  expect(h(1,circumference/64)).toBeGreaterThan(.12)
  expect(h(2,0)).toBeGreaterThan(h(4,0)+.16)
  expect(h(3,0)).toBeGreaterThan(h(3,circumference/38)+.35)
  expect(h(5,0)).toBeLessThan(0)
  expect(h(5,circumference/36)).toBeGreaterThan(.32)
  expect(h(6,circumference/24)).toBeGreaterThan(h(6,0)+.22)
  expect(terrace(.03,3)-terrace(0,3)).toBeLessThan(.01)
  expect(terrace(.20,3)-terrace(.14,3)).toBeGreaterThan(.14)
})

it('builds a wrap-safe impact basin with a central peak, raised rim and bounded footprint',()=>{
  const row={arc:0,along:0,radius:67000}
  const at=(r:number)=>impactHeight(row,row.radius*r/4,4,.15,0)
  expect(at(0)).toBeGreaterThan(at(.46)+.15)
  expect(at(.93)).toBeGreaterThan(at(0))
  expect(at(1.46)).toBe(.15)
  expect(at(-.93)).toBeCloseTo(at(.93),10)
  for(let i=-30;i<=30;i++)expect(impactRow(416000*i,73)).toBeNull()
})
