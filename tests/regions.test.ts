import { expect, it } from 'vitest'
import { createArchipelago } from '../rebuild/archipelago'
import { airTemperature, primaryRegion, region, regionMix, regionNames, regionTints, unpackRegion } from '../rebuild/regions'

it('cools with altitude, not depth, and identifies surface and shallow water independently',()=>{
  expect(airTemperature(25,-210)).toBe(25)
  expect(airTemperature(25,3000)).toBe(5.5)
  const at=(y:number)=>primaryRegion(regionMix(y,.4,.7,15,0))
  expect(at(-200)).toBe(region.ocean)
  expect(at(-10)).toBe(region.shoal)
  expect(at(0)).toBe(region.shoal)
  expect(at(3)).toBe(region.beach)
})

it('represents all 15 regions in each seeded 200 km square with exact packed weights',()=>{
  expect(new Set(regionNames).size).toBe(15)
  expect(new Set(regionTints).size).toBe(15)
  for(const seed of [0,73,987654,43819,3721]){
    const field=createArchipelago(seed)
    const seen=new Set<number>()
    for(let x=-100000;x<=100000;x+=2000)for(let z=-100000;z<=100000;z+=2000){
      const {mix,region:id}=field.inspect(x,z)
      const {ids,weights}=unpackRegion(mix)
      if(mix!==Math.fround(mix)||ids.some(i=>i>=regionNames.length)
        ||weights.some(w=>w<0)||weights[0]!+weights[1]!+weights[2]!==63||ids[0]!==id){
        throw Error('Invalid mix at '+[seed,x,z])
      }
      seen.add(id)
    }
    expect(seen.size).toBe(15)
  }
})

it('sends the map’s climate blend and the flight surface in one vertex sample',()=>{
  const out={height:0,zone:0}
  for(const seed of [0,73,3721,0xffffffff]){
    const field=createArchipelago(seed)
    for(let i=-24;i<=24;i++)for(let j=-24;j<=24;j++){
      const x=i*3621.75,z=j*3830.125
      field.sample(x,z,out)
      const sample=field.inspect(x,z)
      if(out.height!==field.height(x,z)||out.zone!==sample.mix||sample.height!==out.height){
        throw Error('Visible field disagrees with climate or flight at '+[x,z,seed])
      }
    }
  }
})
