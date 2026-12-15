import { describe,expect,it } from 'vitest'
import { Vector3 } from 'three'
import { circumference,cylinderColumns,deltaArc,wrapArc } from '../rebuild/cylinderCoordinates'
import { createCylinderTerrain } from '../rebuild/cylinderTerrain'
import { createTubeFlight } from '../rebuild/cylinderTubeFlight'
import { createTubeProfile } from '../rebuild/cylinderTubeProfile'
import { buildTubeTile,createTubeWindow,tubeTileAt,tubeTileSpan,tubeWindowRadius } from '../rebuild/cylinderTubeTiles'
import { createTubeSurface,type TubeSampler } from '../rebuild/cylinderTubeSurface'

const profile=createTubeProfile(616,'twist')
const field:TubeSampler={
  renderSample(i,j,a,k){
    const angle=i/cylinderColumns*2*Math.PI,bend=j/32000
    a[k]=2200*Math.sin(angle*3+bend)+1200*Math.cos(angle*5-bend*.7)
    a[k+1]=.5+.3*Math.sin(angle*4+bend)
    a[k+2]=1100+600*Math.sin(angle+bend*.2)
  }
}
const absolute=(local:Float32Array,i:number,origin:readonly number[])=>origin.map((o,k)=>o+local[i*3+k]!)

describe('streamed variable cylinder survey',()=>{
  it('shares exact rock, water, climate and normal samples in both dimensions',()=>{
    for(const id of [-2,4,8]){
      const a=buildTubeTile(profile,field,id),b=buildTubeTile(profile,field,id+1)
      const A=a.lattice,B=b.lattice,first=(A.rows-1)*A.span
      expect(A.stations.at(-1)).toBe(B.stations[0])
      expect(A.bed.slice(first*3)).toEqual(B.bed.slice(0,B.span*3))
      expect(a.landEdges[1]).toEqual(b.landEdges[0])
      expect(a.waterEdges[1]).toEqual(b.waterEdges[0])
      for(const name of ['rock','water']as const)for(let i=0;i<A.span;i++){
        expect(absolute(A[name],i+first,a.origin)).toEqual(absolute(B[name],i,b.origin))
      }
      const edge=new Map(b.shore.joins.flatMap(({a,b},i)=>b<B.span?[[a+':'+b,i] as const]:[]))
      for(const [i,join]of a.shore.joins.entries()){
        if(join.a<first)continue
        const j=edge.get((join.a-first)+':'+(join.b-first))!
        expect(j).toBeDefined()
        expect(absolute(a.shore.rock,a.shore.baseCount+i,a.origin)).toEqual(absolute(b.shore.water,b.shore.baseCount+j,b.origin))
      }
      for(const name of ['rock','water','bed','inward']as const)for(let j=0;j<A.rows;j++){
        const i=j*A.span
        expect(A[name].slice(i*3,(i+1)*3)).toEqual(A[name].slice((i+A.columns)*3,(i+A.columns+1)*3))
      }
    }
    expect(tubeTileAt(-.001)).toBe(-1)
    // Even the largest shell tilted off-axis cannot pull a tile cut into
    // the visible (non-clear-color) 3.25 Mm radius while moving.
    expect(.98*tubeWindowRadius*tubeTileSpan-80000).toBeGreaterThan(3_250_000)
  })
  it('closes the targeted land/water ray holes using only visible shared triangles',()=>{
    for(const seed of [616,43819]){
      const p=createTubeProfile(seed,'twist'),f=createCylinderTerrain(seed),w=createTubeWindow(p,f,6*tubeTileSpan,{},2)
      const A=new Vector3(),B=new Vector3(),a={x:0,y:0,z:0},b={x:0,y:0,z:0}
      let tested=0,holes=0
      for(const id of [5,6,7]){
        const tile=w.tile(id)!,L=tile.lattice,space=createTubeFlight(p,tile.origin),before=createTubeSurface(p,L)
        for(let row=0;row<L.rows-1;row++)for(let col=0;col<L.columns;col++){
          const i=row*L.span+col,s=L.signed(i)
          for(const k of [i+1,i+L.span,i+L.span-1]){
            if(k===i+L.span-1&&col===0)continue
            const d=L.signed(k)
            if(s*d>=0)continue
            const t=s/(s-d),mix=(buffer:Float32Array)=>A.fromArray(buffer,3*i).lerp(B.fromArray(buffer,3*k),t)
            const guess=(id+(row+.5)/(L.rows-1))*tubeTileSpan
            space.invert(mix(L.rock),guess,a);space.invert(mix(L.water),guess,b)
            const u=wrapArc(a.x+.5*deltaArc(b.x,a.x)),z=(a.z+b.z)/2
            if(z>id*tubeTileSpan+.1&&z<(id+1)*tubeTileSpan-.1&&!before.cast(u,z))holes++
            if(!w.cast(u,z))throw new Error('Unclosed shoreline ray '+JSON.stringify({seed,id,row,col,u,z}))
            tested++
          }
        }
      }
      expect(tested).toBeGreaterThan(1300)
      expect(holes).toBeGreaterThan(150)
    }
  })
  it('returns the visible rock/water contact on both sides of a tilted station seam',()=>{
    const window=createTubeWindow(profile,field,6*tubeTileSpan,{},1)
    const seam=6*tubeTileSpan
    let water=0,land=0
    for(let i=0;i<128;i++){
      const u=circumference*(i+.21)/128
      const a=window.cast(u,seam-.035),b=window.cast(u,seam+.035),c=window.cast(u,seam)
      expect(a).not.toBeNull();expect(b).not.toBeNull();expect(c).not.toBeNull()
      expect(Math.abs(a!.height-b!.height)).toBeLessThan(.15)
      if(c!.water)water++;else land++
      const under=window.terrain.surface(u,seam)
      expect(under).toBe(c!.height)
      expect(window.terrain.isWater(u,seam)).toBe(c!.water)
      expect(window.terrain.agl(u,under+3500,seam)).toBeCloseTo(3500,9)
      expect(window.terrain.surface(u+circumference,seam)).toBeCloseTo(under,7)
    }
    expect(water).toBeGreaterThan(12);expect(land).toBeGreaterThan(12)
  })
  it('keeps every overlapping tile and exact contact invariant as the cache moves and reverses',()=>{
    const added:number[]=[],removed:number[]=[]
    const w=createTubeWindow(profile,field,.8*tubeTileSpan,{added:t=>added.push(t.id),removed:t=>removed.push(t.id)},2)
    const station=1.5*tubeTileSpan,u=134235,original=w.tile(1),originalContact=w.cast(u,station)
    expect(originalContact).not.toBeNull()
    w.maintain(.99*tubeTileSpan)
    for(const z of [1.01,1.8,2.01,2.9,3.01,2.2,1.2,0.8,-.1,-1.1]){
      w.maintain(z*tubeTileSpan)
      const s=w.stats()
      expect(s.first).toBeLessThanOrEqual(s.core[0]!)
      expect(s.last).toBeGreaterThanOrEqual(s.core[1]!)
      expect(s.resident).toBeLessThanOrEqual(7)
      expect(s.created-s.evicted).toBe(s.resident)
      if(w.tile(1)){
        expect(w.tile(1)).toBe(original)
        expect(w.cast(u,station)).toEqual(originalContact)
      }
    }
    expect(w.stats().shifts).toBeGreaterThan(6);expect(removed.length).toBeGreaterThan(0)
    expect(added.length-removed.length).toBe(w.stats().resident)
    w.maintain(-5.1*tubeTileSpan)
    expect(w.cast(u,station)).toBeNull()
    w.maintain(1.02*tubeTileSpan)
    expect(w.tile(1)).not.toBe(original)
    expect(w.cast(u,station)).toEqual(originalContact)
  })
})
