import {it,expect} from 'vitest'
import {landform,reliefRow} from '../rebuild/chamberRelief'

it('paces flats, foothills and long ranges independently across the three sectors',()=>{
  const counts=[0,0,0]
  for(let seed=1;seed<=40;seed++)for(let z=0;z<45000000;z+=72000){
    for(const row of reliefRow(z,seed)){
      counts[row.flats>.5?0:row.alpine>.5?2:1]!++
    }
  }
  const total=counts.reduce((a,b)=>a+b)
  for(const [i,share] of [.30,.45,.25].entries())expect(counts[i]!/total).toBeCloseTo(share,1)
})

it('gives flat ground little variation and a dominant summit a broad base',()=>{
  const row={alpine:0,flats:1,phase:0,shelf:.5}
  const at=(angle:number,noise:number)=>landform(row,angle,0,200000,noise,noise,noise,.2)
  expect(at(0,.6)-at(0,-.6)).toBeLessThan(1800)
  row.alpine=1;row.flats=0
  expect(at(0,0)).toBeGreaterThan(170000)
  expect(landform(row,0,0,91000,.6,.6,.6,.4)).toBeLessThan(87000)
  expect(at(.30,0)).toBeGreaterThan(45000)
  expect(at(.80,0)).toBeLessThan(16000)
})
