import { expect, it } from 'vitest'
import { createArchipelago } from '../rebuild/archipelago'
import { primaryRegion, region, unpackRegion } from '../rebuild/regions'
import { dryRelief, humidRelief } from '../rebuild/landforms'

it('changes the land itself across dry climates without snapping at weight boundaries',()=>{
  const height=(dry:number,rise:number,sea:number)=>dryRelief(1325,8210,1864,8562,73,825,165,.37,rise,dry,sea)
  expect(height(.85,.8,0)).toBe(825)
  expect(height(.16,.1,31)).toBe(825)
  expect(height(.91,.8,28)).not.toBe(height(.91,.05,28))
  for(const dry of [.32,.51,.55,.60,.83,.84,.99]){
    for(const rise of [.18,.41,.65,.82]){
      for(const temp of [10,16,24]){
        const left=height(dry-.000001,rise-.000001,temp-.000001)
        const right=height(dry+.000001,rise+.000001,temp+.000001)
        expect(Math.abs(right-left)).toBeLessThan(.1)
      }
    }
  }
})

it('raises wind-blown ridges on flat sand and deeper ravines in high, dry country',()=>{
  const profile=(rise:number)=>Array.from({length:1501},(_,i)=>{
    const x=i*20-15000
    return dryRelief(x,10560,x,10560,987654,690,154,.3,rise,.97,30)
  })
  const span=(values:number[])=>Math.max(...values)-Math.min(...values)
  const sand=profile(.07), canyon=profile(.94)
  expect(span(sand)).toBeGreaterThan(95)
  expect(span(sand)).toBeLessThan(240)
  expect(span(canyon)).toBeGreaterThan(1000)
  expect(Math.min(...canyon)).toBeGreaterThan(0)
})

it('tapers tropical outcrops to their surroundings between neighbouring cells',()=>{
  const route=(x:number)=>humidRelief(x,11600,x,11600,3721,280,141,.38,.41,.18,30)
  const samples=Array.from({length:20001},(_,i)=>route(i-10000))
  let maxSlope=0
  for(let i=1;i<samples.length;i++)maxSlope=Math.max(maxSlope,Math.abs(samples[i]!-samples[i-1]!))
  expect(maxSlope).toBeLessThan(7)
  expect(Math.max(...samples)-Math.min(...samples)).toBeGreaterThan(180)
  expect(humidRelief(100,100,100,100,3721,280,141,.38,.41,.78,30)).toBe(280)
})

it('a cold drainage centre leaves a quieter ice floor between high ridges',()=>{
  const ice=(y:number,sea:number)=>humidRelief(0,0,0,0,0,y,120,.5,1,.45,sea)
  expect(ice(2400,-8)).toBe(ice(1900,-8))
  expect(ice(2400,-8)).toBeGreaterThan(1100)
  expect(ice(2400,-8)).toBeLessThan(1500)
  expect(ice(2400,19)).toBe(2400)
})

it('forms a collapsed summit with a hot basalt floor below the rim, not a water pool',()=>{
  const field=createArchipelago(987654)
  const x=-87700,z=79154
  const floor=field.inspect(x,z)
  expect(floor.height).toBeGreaterThan(1500)
  expect(primaryRegion(floor.mix)).toBe(region.volcanic)
  expect(floor.mix).toBeLessThan(0)
  expect(unpackRegion(floor.mix)).toEqual(unpackRegion(-floor.mix))
  const sample={height:0,zone:0}
  field.sample(x,z,sample)
  expect(sample).toEqual({height:floor.height,zone:floor.mix})
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]] as const){
    const rim=field.inspect(x+dx*560,z+dz*560)
    expect(rim.height).toBeGreaterThan(floor.height+400)
    expect(rim.mix).toBeGreaterThan(0)
    expect(field.height(x+dx*3300,z+dz*3300)).toBeLessThan(rim.height)
  }
})
