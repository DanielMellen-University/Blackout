import { Vector3 } from 'three'
import { expect,it } from 'vitest'
import { cylinderStep } from '../rebuild/cylinderCoordinates'
import { lightAxes,ridgeShelter } from '../rebuild/cylinderTubeLighting'
import { createHabitatProfile } from '../rebuild/cylinderTubeProfile'
import { buildTubeLattice } from '../rebuild/cylinderTubeSurface'
import { joinTubeShore } from '../rebuild/cylinderTubeShore'

it('keeps lighting aligned with the local cylinder through a reversing bend and its cut shores',()=>{
  const profile=createHabitatProfile(34),{a}=profile.byId(1)
  const rows=[-1,-.5,0,.5,1].map(t=>Math.round((a.station+t*a.leg)/cylinderStep))
  const lattice=buildTubeLattice(profile,{renderSample(i,j,data,k){data[k]=Math.cos(i*.001+j)*500}},
    rows,32,[0,0,0],0)
  const shore=joinTubeShore(lattice,1/16),axes=lightAxes(lattice,shore)
  expect(axes.length).toBe(shore.rock.length)
  for(const [i,j] of rows.entries()){
    const axis=new Vector3().fromArray(profile.section(j*cylinderStep).tangent)
    for(const u of [0,12,32]){
      const found=new Vector3().fromArray(axes,3*(i*lattice.span+u)).normalize()
      expect(found.angleTo(axis)).toBeLessThan(.007)
    }
  }
  expect(shore.joins.length).toBeGreaterThan(0)
  for(let i=shore.baseCount;i<axes.length/3;i++)expect(new Vector3().fromArray(axes,3*i).length()).toBeGreaterThan(110)
})

it('occludes both sides of a gully with equal lighting at the wrap and both resolutions',()=>{
  const profile=createHabitatProfile(73)
  const make=(columns:number)=>buildTubeLattice(profile,{renderSample(i,_j,out,k){
    out[k]=i===256||i===32768-256?23000:0
  }},[72000,73024],columns,[0,0,680000],0,1/16)
  const coarse=ridgeShelter(make(128)),fine=ridgeShelter(make(256))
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
  const read=ridgeShelter(lattice)
  expect(read[1]!/255).toBeCloseTo(.35/(2*.65*Math.sin(Math.PI/8)),2)
  expect(read[0]).toBe(0)
})
