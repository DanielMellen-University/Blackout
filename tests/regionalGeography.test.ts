import {expect,it} from 'vitest'
import {geographyBed,geographyRow} from '../rebuild/habitat/regionalGeography'
import {createZoneLayout} from '../rebuild/habitat/zoneLayout'

it('overlaps independently ending ranges on the seamless wall, not repeating axial tiles',()=>{
 const tau=2*Math.PI, sample=(z:number,angle:number,seed:number)=>geographyBed(geographyRow(seed,z,618000,3),angle,2.5,.15,.05,-.21,24000)
 for(const z of [-3800000,-1,0,1899999,1900000,3025000]){
   const a=sample(z,.71,231);expect(sample(z,.71+tau,231)).toBeCloseTo(a,5)
   expect(Math.abs(sample(z+1,.71,231)-a)).toBeLessThan(2)
 }
 const peaks=(z:number)=>Math.max(...Array.from({length:32},(_,i)=>sample(z,i*tau/32,231)))
 expect(new Set(Array.from({length:12},(_,i)=>Math.round(peaks(i*390000)/3000))).size).toBeGreaterThan(6)
 expect(sample(150000,.71,231)).not.toEqual(sample(150000,.71,232))
})
it('brings a physical turn ahead of the ordinary launch, not merely a twisted wall texture',()=>{
 for(const seed of [140659058,218,219,220]){
   const map=createZoneLayout(seed),first=map.byId(0).curves[0]!
   expect(first.start-map.home).toBeLessThanOrEqual(500000)
   const samples=Array.from({length:25},(_,i)=>map.bend(map.home+i*180000).slope)
   expect(Math.max(...samples)-Math.min(...samples)).toBeGreaterThan(.12)
 }
})
