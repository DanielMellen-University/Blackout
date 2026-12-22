import { expect,it } from 'vitest'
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
  const {geometry,metrics}=buildForkMesh(representation)
  const edges=new Map<number,number>(), index=geometry.index!.array
  const count=geometry.attributes.position!.count
  for(let i=0;i<index.length;i+=3){
    for(let j=0;j<3;j++){
      const a=index[i+j]!,b=index[i+(j+1)%3]!
      const id=Math.min(a,b)*count+Math.max(a,b)
      edges.set(id,(edges.get(id)??0)+(a<b?1:-1))
    }
  }
  console.info(metrics)
  expect([...edges.values()].filter(balance=>balance!==0)).toHaveLength(0)
  geometry.dispose()
},180000)
