import { describe,expect,it } from 'vitest'
import { Box3,Vector3 } from 'three'
import { circumference,cylinderColumns,deltaArc,wrapArc } from '../rebuild/cylinderCoordinates'
import { createCylinderTerrain } from '../rebuild/cylinderTerrain'
import { createTubeFlight } from '../rebuild/cylinderTubeFlight'
import { neckVisibility } from '../rebuild/cylinderTubeStreamScenery'
import { createHabitatProfile,createTubeProfile } from '../rebuild/cylinderTubeProfile'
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
  it('stitches both orientations of an exact 2:1 land/water edge with matching grade',()=>{
    const window=createTubeWindow(profile,field,5.1*tubeTileSpan,{},2,[5,6])
    const edge=(tile:NonNullable<ReturnType<typeof window.tile>>,last:boolean)=>{
      const {shore,lattice,origin}=tile
      const row=last?(lattice.rows-1)*lattice.span:0
      const base=(i:number)=>i>=row&&i<row+lattice.span
      function along(i:number){
        if(i<shore.baseCount)return base(i)
        const pair=shore.joins[i-shore.baseCount]!
        return base(pair.a)&&base(pair.b)
      }
      const segments=new Set<string>()
      for(const [faces,points]of [[shore.landFaces,shore.rock],[shore.waterFaces,shore.water]]as const){
        for(let k=0;k<faces.length;k+=3)for(const [a,b]of [[0,1],[1,2],[2,0]]){
          const i=faces[k+a!]!,j=faces[k+b!]!
          if(along(i)&&along(j))segments.add([absolute(points,i,origin).join(','),absolute(points,j,origin).join(',')].sort().join('|'))
        }
      }
      return [...segments].sort()
    }
    for(const join of [5,6,7]){
      const A=window.tile(join-1)!,B=window.tile(join)!
      const actualEdge=edge(A,true)
      expect(actualEdge.length).toBeGreaterThanOrEqual(128)
      expect(edge(B,false)).toEqual(actualEdge)
      const fine=Math.min(A.lattice.columns,B.lattice.columns)
      const sA=A.lattice.columns/fine,sB=B.lattice.columns/fine
      for(const channel of ['landEdges','waterEdges']as const)for(let i=0;i<=fine;i++){
        expect(A[channel][1].slice(i*sA*3,i*sA*3+3)).toEqual(B[channel][0].slice(i*sB*3,i*sB*3+3))
      }
      for(let i=0;i<512;i++){
        const u=circumference*(i+.131)/512,z=join*tubeTileSpan
        const a=window.cast(u,z-.035),b=window.cast(u,z+.035)
        expect(a).not.toBeNull();expect(b).not.toBeNull()
        expect(Math.abs(a!.height-b!.height)).toBeLessThan(.18)
      }
    }
  })
  it('retains more of the underlying valley and bank relief along the matched low passes',()=>{
    for(const seed of [616,43819]){
      const p=createTubeProfile(seed,'twist'),f=createCylinderTerrain(seed),bay=p.chamber(0)
      const home=Math.ceil((bay.start+bay.length*.27)/tubeTileSpan)*tubeTileSpan-28000,id=tubeTileAt(home)
      const windows=[createTubeWindow(p,f,home,{},2),createTubeWindow(p,f,home,{},2,[id-1,id+3])]
      const errors:number[][]=[[],[]]
      for(let i=0;i<96;i++)for(let j=0;j<72;j++){
        const u=wrapArc(f.launchArc+(i+.347-48)*650),z=home+11000+(j+.213)*1150
        const truth=Math.max(f.height(u,z),f.water(u,z))
        for(const [k,w]of windows.entries()){
          const hit=w.cast(u,z)
          if(!hit)throw new Error('No surface on low-flight field probe '+JSON.stringify({seed,u,z}))
          errors[k]!.push(Math.abs(hit.height-truth))
        }
      }
      for(const v of errors)v.sort((a,b)=>a-b)
      const p95=Math.floor(96*72*.95)
      expect(errors[1]![p95]!).toBeLessThan(errors[0]![p95]!*.45)
    }
  })
})

it('predicts both directions while keeping the contact tile and resident count stable',()=>{
  const w=createTubeWindow(profile,field,.5*tubeTileSpan,{},10,'follow')
  for(const direction of [1,-1]){
    for(let k=0;k<7;k++){
      const id=direction===1?k:7-k
      const middle=(id+.5)*tubeTileSpan
      for(let j=0;j<3;j++)w.maintain(middle,direction*40000)
      const tile=w.tile(id),hit=w.cast(125000,middle)
      expect(tile?.detailed).toBe(true)
      expect(hit).toBeTruthy()
      for(let j=0;j<4;j++)w.maintain(middle+direction*.39*tubeTileSpan,direction*40000)
      expect(w.tile(id)).toBe(tile)
      expect(w.cast(125000,middle)).toEqual(hit)
      expect(w.tile(id+8*direction)?.detailed).toBe(true)
      expect(w.tile(id-7*direction)?.detailed).toBe(false)
      expect(w.stats().refined).toBe(15)
      expect(w.stats().peak).toBeLessThanOrEqual(23)
      for(let i=-1;i<=1;i++)expect(w.tile(id+i)?.lattice.stitch).toEqual([true,true])
    }
  }
})

it('culls only beyond a neck and keeps rays through the opening in both directions',()=>{
  const p=createHabitatProfile(73),at=p.section(0),r=at.radius
  const bounds=(x:number,z:number)=>new Box3(new Vector3(x-100,-100,z-100),new Vector3(x+100,100,z+100))
  for(const sign of [-1,1]){
    const visible=neckVisibility(p,sign*300000,at.center,new Vector3(1.3*r,0,sign*300000))
    expect(visible(bounds(-1.3*r,-sign*300000))).toBe(true)
    expect(visible(bounds(4*r,-sign*300000))).toBe(false)
    expect(visible(bounds(4*r,sign*10000))).toBe(true)
  }
})
