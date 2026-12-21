import {expect,it} from 'vitest'
import {dryTerrainMaterial,reliefScale,zoneLandform} from '../rebuild/habitat/zoneLandforms'

const tau=2*Math.PI,count=160,tier=3,radius=435000,scale=reliefScale(radius,tier)
const canyon=6,playa=7,dunes=8
function bands(kind:number,z:number){
  return Array.from({length:count},(_,i)=>zoneLandform(kind,tau*i/count,z,radius,tier,1.37,scale,.14,-.05,.04))
}
function at(q:number,s:number,a:number,sculpt=1){
  return zoneLandform(q,a,s,radius,tier,1.37,scale,.14,-.05,.04,sculpt)
}

it('gives the dry wash, playa and crescent fields different shapes',()=>{
  let soft=0,wash=0,dune=0
  for(const s of [5800000,9600000,12700000,15900000,18400000]){
    const basin=bands(playa,s),scar=bands(canyon,s),erg=bands(dunes,s)
    const span=(values:number[])=>Math.max(...values)-Math.min(...values)
    expect(span(scar)).toBeGreaterThan(span(basin)+21000)
    expect(span(erg)).toBeGreaterThan(24500)
    for(const histogram of [basin,scar,erg])expect(Math.min(...histogram)).toBeGreaterThan(0)
    soft+=basin.filter(h=>h<9500).length
    wash+=scar.filter(h=>h<23000).length
    dune+=erg.filter(h=>h>36000).length
  }
  expect(soft).toBeGreaterThan(120)
  expect(wash).toBeGreaterThan(95)
  // Keep conspicuous dune crests, but leave most bearings below them.
  expect(dune/(count*5)).toBeGreaterThan(.10)
  expect(dune/(count*5)).toBeLessThan(.25)
})

it('keeps rock and dry flats joined through the angle wrap',()=>{
  for(const kind of [canyon,playa,dunes])for(const z of [-10900000,5300000,16200000]){
    for(const a of [-6.1,-1.8,.40,4.62,7.3]){
      expect(at(kind,z,a)).toBeCloseTo(at(kind,z,a+tau),7)
    }
  }
})

it('tapers the dry forms into the established exit ground without raising low flight lines',()=>{
  let reshaped=0
  for(const q of [canyon,playa,dunes])for(const z of [5800000,12700000,18400000])for(let i=0;i<count;i++){
    const a=i*tau/count,original=at(q,z,a,0),final=at(q,z,a),half=at(q,z,a,.5)
    if(Math.abs(original-final)>3000)reshaped++
    expect(half).toBeCloseTo((original+final)*.5,7)
    if(original<=.205*radius)expect(final).toBeLessThanOrEqual(original)
  }
  expect(reshaped).toBeGreaterThan(250)
})

it('uses pale dry floors and exposed-rock shoulders, leaving wet terrain and transfer mouths unchanged',()=>{
  const salt=7/8
  const flat=dryTerrainMaterial(salt,2900,1,1),ridge=dryTerrainMaterial(salt,60000,1,1)
  expect(flat).toBeGreaterThan(salt)
  expect(ridge).toBeLessThan(salt)
  expect(flat-ridge).toBeGreaterThan(.07)
  expect(dryTerrainMaterial(salt,2900,1,0)).toBe(salt)
  expect(dryTerrainMaterial(.445,4000,1,1)).toBe(.445)
  for(const m of [6/8,6.6/8,7/8,7.5/8,1])for(const h of [3000,23000,75000]){
    expect(dryTerrainMaterial(m,h,1,1)).toBeGreaterThanOrEqual(.75)
    expect(dryTerrainMaterial(m,h,1,1)).toBeLessThanOrEqual(1)
  }
})
