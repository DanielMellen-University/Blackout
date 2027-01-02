import {expect,it} from 'vitest'
import {streamMesh} from '../rebuild/streamMesh'
import {chamberAir,chamberStation} from '../rebuild/biomeChamber'

it('keeps a continuous 54 km line between the two seed-222 chamber collars',()=>{
  expect(chamberStation(222,-6000).end).toBe(0)
  expect(chamberStation(222,48000).end).toBe(0)
  for(let z=-5950;z<=47950;z+=50){
    expect(chamberAir(chamberStation(222,z),-680,-120)).toBeGreaterThan(8)
  }
})

it('has exactly one closed air contour at the shared exit in the rendered collision mesh',()=>{
  const plane=51000.25
  const {geometry}=streamMesh(222,Math.floor(plane/512),false,true)
  try{
    const pos=geometry.getAttribute('position'), indices=geometry.index!
    const graph=new Map<string,Set<string>>()
    let radius=0
    for(let i=0;i<indices.count;i+=3){
      const hits:string[]=[]
      for(let e=0;e<3;e++){
        const a=indices.getX(i+e), b=indices.getX(i+(e+1)%3)
        const za=pos.getZ(a),zb=pos.getZ(b)
        if((za<plane)===(zb<plane))continue
        const t=(plane-za)/(zb-za)
        const x=pos.getX(a)+t*(pos.getX(b)-pos.getX(a)),y=pos.getY(a)+t*(pos.getY(b)-pos.getY(a))
        radius=Math.max(radius,Math.hypot(x,y))
        hits.push([x.toFixed(5),y.toFixed(5)].join('/'))
      }
      if(hits.length===0 || hits[0]===hits[1])continue
      expect(hits).toHaveLength(2)
      const [a,b]=hits as [string,string]
      if(!graph.has(a))graph.set(a,new Set())
      if(!graph.has(b))graph.set(b,new Set())
      graph.get(a)!.add(b);graph.get(b)!.add(a)
    }
    expect(radius).toBeGreaterThan(72)
    expect(radius).toBeLessThan(86)
    expect(graph.size).toBeGreaterThan(16)
    expect([...graph.values()].every(v=>v.size===2)).toBe(true)
    const seen=new Set<string>(),todo=[graph.keys().next().value!]
    while(todo.length){
      const point=todo.pop()!
      if(seen.has(point))continue
      seen.add(point)
      todo.push(...graph.get(point)!)
    }
    expect(seen.size).toBe(graph.size)
  }finally{geometry.dispose()}
})
