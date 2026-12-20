import { createHash } from 'node:crypto'
import { Mesh,Vector3,Vector4 } from 'three'
import { expect,it } from 'vitest'
import { createTubeLandscape } from '../rebuild/cylinderTubeLandscape'
import { buildTubeTile,buildTubeTileData,activateTubeTile } from '../rebuild/cylinderTubeTiles'
import { tubeTileBuffers } from '../rebuild/cylinderTubeWorkerProtocol'
import { createTubeScenery } from '../rebuild/cylinderTubeScenery'
import { cylinderStep } from '../rebuild/cylinderCoordinates'
import { aircraftLight,landLighting } from '../rebuild/cylinderTubeLighting'
import { createHabitatProfile } from '../rebuild/cylinderTubeProfile'
import { buildTubeLattice } from '../rebuild/cylinderTubeSurface'
import { joinTubeShore } from '../rebuild/cylinderTubeShore'

it('keeps lighting aligned with the local cylinder through a reversing bend and its cut shores',()=>{
  const profile=createHabitatProfile(34)
  const curve=Array.from({length:24},(_,i)=>profile.byId(i)).flatMap(b=>b.curves).sort((a,b)=>b.heading-a.heading)[0]!
  const rows=[0,.22,.5,.72,1].map(t=>Math.round((curve.start+t*curve.length)/cylinderStep))
  const lattice=buildTubeLattice(profile,{renderSample(i,j,data,k){data[k]=Math.cos(i*.001+j)*500}},
    rows,32,[0,0,0],0)
  const shore=joinTubeShore(lattice,1/16),axes=landLighting(lattice,shore)
  expect(axes.length).toBe(shore.rock.length/3*4)
  function decode(i:number){
    const x=(axes[4*i]!-128)/127,y=(axes[4*i+1]!-128)/127
    return new Vector3(x,y,Math.sqrt(1-x*x-y*y))
  }
  for(const [i,j] of rows.entries()){
    const axis=new Vector3().fromArray(profile.section(j*cylinderStep).tangent)
    for(const u of [0,12,32]){
      const found=decode(i*lattice.span+u)
      expect(found.angleTo(axis)).toBeLessThan(.007)
    }
  }
  expect(shore.joins.length).toBeGreaterThan(0)
  for(let i=shore.baseCount;i<shore.rock.length/3;i++)expect(decode(i).z).toBeGreaterThan(.32)
})

it('occludes both sides of a gully with equal lighting at the wrap and both resolutions',()=>{
  const profile=createHabitatProfile(73)
  const make=(columns:number)=>buildTubeLattice(profile,{renderSample(i,_j,out,k){
    out[k]=i===256||i===32768-256?.22*profile.radiusAt(72000*cylinderStep):0
  }},[72000,73024],columns,[0,0,680000],0,1/16)
  const coarse=landLighting(make(128)).filter((_,i)=>i%4>=2),fine=landLighting(make(256)).filter((_,i)=>i%4>=2)
  expect(coarse[0]).toBe(255)
  expect(coarse[1]).toBe(255)
  expect(coarse[2]).toBe(0)
  expect(coarse[3]).toBe(0)
  for(let i=0;i<=128;i++){
    expect(coarse[2*i]).toBe(fine[4*i])
    expect(coarse[2*i+1]).toBe(fine[4*i+1])
  }
})

it('projects distant peaks at their actual radius instead of their footprint on the shell',()=>{
  const profile=createHabitatProfile(73),z=72000*cylinderStep,r=profile.radiusAt(z)
  const lattice=buildTubeLattice(profile,{renderSample(i,_j,out,k){
    out[k]=i===8*256?.35*r:0
  }},[72000,73024],128,[0,0,z],0)
  const read=landLighting(lattice).subarray(2)
  expect(read[1]!/255).toBeCloseTo(.35/(2*.65*Math.sin(Math.PI/8)),2)
  expect(read[0]).toBe(0)
})

it('aligns flight lighting with the wall and restores the studio finish outside flight',()=>{
  const key=new Vector4()
  aircraftLight(0,120000,key)
  expect(Math.hypot(key.x,key.y,key.z)).toBeCloseTo(1,7)
  expect(key.x).toBeGreaterThan(0)
  expect(key.w).toBeGreaterThan(.4)
  const floor=key.w
  aircraftLight(5000,120000,key)
  expect(key.w).toBeGreaterThan(floor)
  aircraftLight(9500,18000,key)
  expect(key.w).toBe(1)
  aircraftLight(Infinity,18000,key)
  expect(key.w).toBe(-1)
})

it('keeps a common peak visible to fine vertices between the coarse columns',()=>{
  const lattice=buildTubeLattice(createHabitatProfile(73),{renderSample(i,_j,out,k){
    out[k]=i===1024?31000:0
  }},[72000,73024],256,[0,0,680000],0)
  const shade=landLighting(lattice)
  for(let i=1;i<8;i++){
    expect(shade[4*i+3]).toBeGreaterThanOrEqual(shade[4*(i-1)+3]!)
    expect(shade[4*i+3]).toBeGreaterThan(0)
  }
  expect(shade[4*8+3]).toBe(0)
})

it.each([[34,8],[34,14],[73,3]] as const)('matches both adjoining tile rims on seed %i tile %i',(seed,id)=>{
  const p=createHabitatProfile(seed)
  function lighting(i:number,detailed:boolean){
    const tile=buildTubeTile(p,createTubeLandscape(seed,p),i,detailed,[detailed,detailed])
    const {rows,span,columns}=tile.lattice
    const bytes=landLighting(tile.lattice,tile.shore)
    function rim(row:number){
      const samples=[]
      for(let k=0;k<=columns;k+=detailed?2:1){
        const start=4*(row*span+k)
        samples.push(...bytes.subarray(start,start+4))
      }
      return samples
    }
    return {first:rim(0),last:rim(rows-1)}
  }
  const middle=lighting(id,true)
  for(const detailed of [false,true]){
    expect(lighting(id-1,detailed).last).toEqual(middle.first)
    expect(lighting(id+1,detailed).first).toEqual(middle.last)
  }
})

it('shares light across the coast without changing contact buffers or legacy materials',()=>{
  const profile=createHabitatProfile(34)
  const packet=buildTubeTileData(profile,createTubeLandscape(34,profile),3,true,[true,true])
  const delivered=structuredClone(packet,{transfer:tubeTileBuffers(packet)})
  const digest=()=>{
    const hash=createHash('sha256')
    for(const buffer of tubeTileBuffers(delivered))hash.update(new Uint8Array(buffer))
    return hash.digest('hex')
  }
  const before=digest()
  const {lattice,shore,landEdges,waterEdges}=activateTubeTile(profile,delivered)
  for(const regional of [true,false]){
    const scene=createTubeScenery(lattice,{shore,landEdges,waterEdges,regional,offscreen:true})
    try{
      const [land,water]=scene.scene.children as [Mesh,Mesh]
      expect(land.geometry.getAttribute('position').array).toBe(shore.rock)
      expect(water.geometry.getAttribute('position').array).toBe(shore.water)
      expect(water.geometry.getAttribute('lighting')).toBe(land.geometry.getAttribute('lighting'))
      const lighting=land.geometry.getAttribute('lighting')
      if(regional){
        expect(lighting.normalized).toBe(true)
        expect(lighting.array.byteLength).toBe(shore.rock.length/3*4)
      }else expect(lighting).toBeUndefined()
    }finally{scene.dispose()}
    expect(digest()).toBe(before)
  }
})

it('interpolates the same gallery material over every generated shoreline vertex',()=>{
  const profile=createHabitatProfile(34)
  const lattice=buildTubeLattice(profile,{
    renderSample(i,j,out,k){out[k]=220*Math.sin(i*.0019+j*.31);out[k+1]=.45;out[k+2]=0}
  },[0,2,4,6,8],32,profile.section(0).center,0)
  const shore=joinTubeShore(lattice,1/16)
  const scenery=createTubeScenery(lattice,{shore,regional:true,gridWeight:z=>.2+.65*z/(8*cylinderStep)})
  try{
    const [land,water]=scenery.scene.children as [Mesh,Mesh]
    const gallery=land.geometry.getAttribute('gridWeight')
    expect(gallery.normalized).toBe(true)
    expect(water.geometry.getAttribute('gridWeight')).toBe(gallery)
    expect(shore.joins.length).toBeGreaterThan(5)
    for(const [i,{a,b,t}]of shore.joins.entries()){
      const expected=Math.round(gallery.array[a]!*(1-t)+gallery.array[b]!*t)
      expect(gallery.array[shore.baseCount+i]).toBe(expected)
      expect(expected).toBeGreaterThanOrEqual(51)
    }
  }finally{scenery.dispose()}
})
