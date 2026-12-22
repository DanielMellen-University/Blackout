import { expect,it } from 'vitest'
import { Vector3 } from 'three'
import { indexForkSurface } from '../rebuild/rewriteContact'
import { createForkField } from '../rebuild/rewriteFork'
import { buildForkMesh } from '../rebuild/rewriteForkMesh'

it('separates the stacked return, arch crown and local basin from navigable air',()=>{
  const f=createForkField()
  expect(f.sample(0,0,4900,'entry')).toBeGreaterThan(100)
  expect(f.sample(0,590,4900,'brake')).toBeGreaterThan(90)
  expect(f.sample(0,300,4900)).toBeLessThan(0)
  expect(f.sample(0,70,3830)).toBeLessThan(0)
  expect(f.sample(0,115,3830)).toBeGreaterThan(0)
  expect(f.sample(0,-50,3830)).toBeGreaterThan(0)
  expect(f.water(0,-110,3830)).toBeLessThan(0)
  expect(f.water(0,-110,1200)).toBeGreaterThan(0)
})

it.each(['blocks','shells'] as const)('%s forms a closed surface with consistently joined edges',representation=>{
  const {geometry,metrics,water}=buildForkMesh(representation)
  const surface=indexForkSurface(geometry,water)
  const deck=surface.below(new Vector3(0,125,3830))!
  expect(deck.water).toBe(false)
  expect(deck.gap).toBeCloseTo(40,0)
  const basin=surface.below(new Vector3(0,0,3830))!
  expect(basin.water).toBe(true)
  expect(basin.gap).toBeCloseTo(105,1)
  const strike=surface.sweep(new Vector3(0,0,3830),new Vector3(0,95,3830),.001)!
  expect(strike.water).toBe(false)
  expect(strike.point.y).toBeCloseTo(51,0)
  const inside=surface.sweep(new Vector3(0,70,3830),new Vector3(0,80,3830),.001)!
  expect(inside.fraction).toBe(0)
  expect(inside.water).toBe(false)
  expect(surface.clear(new Vector3(0,70,1200),60)).toBe(true)
  const edges=new Map<number,number>(), index=geometry.index!.array
  const count=geometry.attributes.position!.count
  for(let i=0;i<index.length;i+=3){
    for(let j=0;j<3;j++){
      const a=index[i+j]!,b=index[i+(j+1)%3]!
      const id=Math.min(a,b)*count+Math.max(a,b)
      edges.set(id,(edges.get(id)??0)+(a<b?1:65536))
    }
  }
  console.info(metrics)
  expect([...edges.values()].filter(count=>count!==65537)).toHaveLength(0)
  geometry.dispose()
},180000)
