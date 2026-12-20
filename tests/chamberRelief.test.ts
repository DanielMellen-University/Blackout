import {it,expect} from 'vitest'
import {biome,landform,reliefRow} from '../rebuild/habitat/chamberRelief'

it('paces flats, foothills and long ranges over long stretches',()=>{
  const counts=[0,0,0]
  for(let seed=1;seed<=40;seed++)for(let z=0;z<45000000;z+=72000){
    const row=reliefRow(z,seed)
    counts[row.flats>.5?0:row.alpine>.5?2:1]!++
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

it('biases natural chambers by width while keeping all climates reachable',()=>{
  for(const [width,preferred] of [[92000,[1,3,6]],[201000,[2,3,4,5,6]],[320000,[0,4,7]],[650000,[0,2,4,5,6,7]]] as const){
    const sample=Array.from({length:1600},(_,i)=>biome(73,i,width))
    expect(new Set(sample).size).toBe(9)
    expect(sample.filter(k=>(preferred as readonly number[]).includes(k)).length).toBeGreaterThan(1050)
  }
})

it('cuts gaps in the island chain, a river floor in grassland and a saddle in the crest',()=>{
  const row={alpine:1,flats:0,shelf:.5,phase:0}
  const sample=(zone:number,a:number,z:number)=>landform(row,a,z,200000,.2,0,0,.2,zone,zone===3?96000:200000)
  expect(sample(3,0,0)).toBeLessThan(0)
  expect(sample(3,.36,0)).toBeGreaterThan(10000)
  expect(sample(4,0,0)).toBeLessThan(0)
  expect(sample(4,.65,0)).toBeGreaterThan(5000)
  expect(sample(2,0,-1.4*231000)).toBeLessThan(.5*sample(2,0,0))
})
