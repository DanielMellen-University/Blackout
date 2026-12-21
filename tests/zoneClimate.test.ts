import { expect,it } from 'vitest'
import { createTubeLandscape,provinces,tubeRockAxisReserve } from '../rebuild/cylinderTubeLandscape'
import { createHabitatProfile } from '../rebuild/cylinderTubeProfile'
import { cylinderColumns,cylinderStep } from '../rebuild/cylinderCoordinates'
import { climateAt,climateFor,climateProgress } from '../rebuild/habitat/zoneClimate'
import { reliefScale,zoneLandform } from '../rebuild/habitat/zoneLandforms'

it('gives each seeded zone three broad related provinces without a wrap seam',()=>{
  const climates=new Set<string>()
  for(const seed of [8,13,34,41,73]){
    const p=createHabitatProfile(seed)
    for(let id=-36;id<=36;id++){
      const zone=p.byId(id),c=climateFor(seed,id,zone.tier)
      climates.add(c.name)
      expect(climateFor(seed,zone.id,zone.tier)).toEqual(c)
      const midpoint=zone.lo+.5*(zone.hi-zone.lo)
      expect(climateProgress(zone,midpoint)).toBeCloseTo(.5)
      const end=zone.hi-zone.lo
      expect(end*.09).toBeGreaterThan(500000)
      // Measure flat parts of the climate switch before, between and
      // after its broad transitions at every angular bearing.
      const seen=new Set<number>()
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6
        for(let j=0;j<=32;j++){
          const x=climateAt(c,j/32,a,.15)
          const wrapped=climateAt(c,j/32,a+Math.PI*2,.15)
          // Preserve all 144,540 probes and the original tolerances,
          // without constructing three assertion objects per sample.
          if(!Number.isFinite(x)||!Number.isFinite(wrapped)||x<c.first-1e-9||x>c.first+2+1e-9||Math.abs(x-wrapped)>=.5e-10)
            throw new Error(`Climate sample ${seed}/${id}/${i}/${j} escaped its range or did not wrap: ${x}, ${wrapped}`)
          if(Math.abs(x-Math.round(x))<.001)seen.add(Math.round(x))
        }
      }
      expect(seen).toEqual(new Set([c.first,c.first+1,c.first+2]))
    }
  }
  expect(climates.size).toBe(5)
})

it('scales mountains physically with the zone without multiplying the tiny features into walls',()=>{
  function survey(radius:number,tier:number,type:number){
    const amplitudes=[]
    for(let offset=0;offset<28;offset++){
      const station=2e6+offset*310000
      const values=Array.from({length:96},(_,i)=>zoneLandform(type,2*Math.PI*i/96,station,radius,tier,3.1,
        reliefScale(radius,tier),.18*Math.sin(i*.2),.25*Math.cos(i*.5),.17*Math.sin(i*.84)))
      amplitudes.push(Math.max(...values)-Math.min(...values))
    }
    return amplitudes.sort((a,b)=>a-b)[16]!
  }
  const mountain=survey(137000,0,2),giant=survey(1270000,5,2)
  const country=survey(1270000,5,4)
  expect(giant).toBeGreaterThan(265000)
  expect(giant).toBeGreaterThan(4*mountain)
  expect(giant).toBeGreaterThan(2.5*country)
  expect(country).toBeGreaterThan(40000)
})

it('exposes a small-zone archipelago and a wet-to-dry shore in independent surface samples',()=>{
  const samples=new Set<string>(),a=new Float32Array(3),b=new Float32Array(3)
  let islandLand=0,islandWater=0,highest=0
  for(const seed of [8,13,35,79,616]){
    const profile=createHabitatProfile(seed),land=createTubeLandscape(seed,profile)
    for(const id of [-2,0,1,4,6]){
      const zone=profile.byId(id)
      for(let j=2;j<20;j++){
        const z=Math.round((zone.lo+(zone.hi-zone.lo)*j/20)/cylinderStep)
        const max=profile.radiusAt(z*cylinderStep)-tubeRockAxisReserve
        for(let i=0;i<cylinderColumns;i+=521){
          land.renderSample(i,z,a,0);land.renderSample(i-cylinderColumns,z,b,0)
          if(a[0]!==b[0]||a[1]!==b[1]||a[2]!==b[2]||!Number.isFinite(a[0])||a[0]!>max+.1)
            throw new Error('Invalid shared surface at '+[seed,id,i,z].join(','))
          samples.add(provinces[Math.round(a[1]!*8)]!.name)
          highest=Math.max(highest,a[0]!)
          const info=land.habitatAt(i*cylinderStep,z*cylinderStep)
          if(info.habitat==='archipelago'){
            if(info.height>8000)islandLand++
            if(info.height<0)islandWater++
          }
        }
      }
    }
  }
  expect(samples.size).toBe(provinces.length)
  expect(islandLand).toBeGreaterThan(200)
  expect(islandWater).toBeGreaterThan(200)
  expect(highest).toBeGreaterThan(220000)
})
