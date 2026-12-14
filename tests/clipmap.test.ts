import { expect, it } from 'vitest'
import { createArchipelago } from '../rebuild/archipelago'
import { level, steps } from '../rebuild/inlet'

// Mirror the grid's vertex morph. Checking the unmorphed height samples
// alone misses cracks in the transitions between coarse and fine triangles.
function coverage(grid:ReturnType<typeof level>, x:number, z:number){
  const {geo,step}=grid
  const p=geo.getAttribute('position'), target=geo.getAttribute('coarse')
  const X=new Float64Array(p.count), Y=new Float64Array(p.count), Z=new Float64Array(p.count)
  for(let i=0;i<p.count;i++){
    const d=Math.max(Math.abs(p.getX(i)-x),Math.abs(p.getZ(i)-z))/step
    const t=Math.max(0,Math.min(1,(d-20)/9)), mix=t*t*(3-2*t)
    X[i]=p.getX(i)+(target.getX(i)-p.getX(i))*mix
    Y[i]=p.getY(i)+(target.getY(i)-p.getY(i))*mix
    Z[i]=p.getZ(i)+(target.getZ(i)-p.getZ(i))*mix
  }
  const indices=geo.index!.array
  let total=0
  // Count the edges where only one triangle meets a grid vertex. Exterior
  // edges collapse in pairs; the resulting nonzero spans must exactly match
  // the next ring's cut-out, including height and diagonal orientation.
  const edges=new Set<number>()
  function edge(a:number,b:number){
    const key=Math.min(a,b)*p.count+Math.max(a,b)
    if(!edges.delete(key))edges.add(key)
  }
  for(let k=0;k<indices.length;k+=3){
    const a=indices[k]!, b=indices[k+1]!, c=indices[k+2]!
    const area=(Z[b]!-Z[a]!)*(X[c]!-X[a]!)-(X[b]!-X[a]!)*(Z[c]!-Z[a]!)
    if(!(area>=-1e-6))throw Error('Inverted triangle at '+[x,z,step,k])
    total+=area/2
    edge(a,b);edge(b,c);edge(c,a)
  }
  const inside:string[]=[], outside:string[]=[]
  const key=(i:number)=>[X[i],Y[i],Z[i]].join(':')
  for(const e of edges){
    const a=Math.floor(e/p.count), b=e%p.count
    if(X[a]===X[b]&&Z[a]===Z[b]){
      if(Y[a]!==Y[b])throw Error('Collapsed edge at two heights')
      continue
    }
    const side=Math.max(Math.abs(X[a]!-x),Math.abs(Z[a]!-z))<step*20?inside:outside
    side.push([key(a),key(b)].sort().join('/'))
  }
  return {inside:inside.sort(),outside:outside.sort(),total}
}

it('joins all nine clipmap rings without gaps or folded faces after a streamed move',()=>{
  const field=createArchipelago(73)
  const grids=steps.map(step=>level(step,73,field,true))
  const anchors=[
    [0,0], [9.999,-.001], [10,10], [20.001,19.999], [-239.9,-236.2],
    [15999.99,-16000.01], [16000.01,-15999.99], [932523.2,-1104444.7]
  ] as const
  for(const [x,z] of anchors){
    let outer:string[]=[],total=0
    for(const grid of grids){
      grid.update(x,z)
      const ring=coverage(grid,x,z)
      expect(ring.inside).toEqual(outer)
      expect(ring.outside).toHaveLength(128)
      outer=ring.outside
      total+=ring.total
    }
    expect(total).toBeCloseTo((64*steps.at(-1)!)**2,2)
  }
})

it('retains entire vertex records through diagonal moves, direction changes and reseeds',()=>{
  for(const faceted of [false,true]){
    const field={
      height:(x:number,z:number)=>.003*x*x+z-.07*x,
      climate:(x:number,z:number)=>({dry:(x&255)/255,high:(z&255)/255})
    }
    const streamed=level(10,73,field,faceted)
    const fresh=level(10,73,field,faceted)
    const pos=(g:typeof fresh)=>g.geo.getAttribute('position').array
    const vertices=pos(streamed)
    let a=Infinity,b=Infinity
    for(const [x,z] of [[0,0],[2,2],[3,3],[-3,5],[7,-25],[34,-21],[34,20],
      [34,20],[98,-44],[132,8],[55,7],[-91,63],[0,0]] as const){
      const nx=2*Math.floor(x/2), nz=2*Math.floor(z/2)
      const overlap=Math.max(0,65-Math.abs(nx-a))*Math.max(0,65-Math.abs(nz-b))
      expect(streamed.update(10*x,10*z)).toBe(65*65-overlap)
      fresh.reseed(73,field)
      fresh.update(10*x,10*z)
      const ref=pos(fresh)
      expect(vertices).toBe(pos(streamed))
      expect(vertices.every((value,i)=>value===ref[i])).toBe(true)
      expect(streamed.geo.index).toBe(fresh.geo.index)
      expect(streamed.geo.userData).toEqual(fresh.geo.userData)
      a=nx
      b=nz
    }
    streamed.reseed(74,{...field,height:()=>-1})
    expect(streamed.update(0,0)).toBe(65*65)
    expect(streamed.geo.userData).toEqual({wet:true,dry:false})
  }
})
