import {expect,it} from 'vitest'
import {createTubeLandscape} from '../rebuild/cylinderTubeLandscape'
import {createHabitatProfile} from '../rebuild/cylinderTubeProfile'
import {createTubeWindow} from '../rebuild/cylinderTubeTiles'
import {reliefScale,zoneLandform} from '../rebuild/habitat/zoneLandforms'

const bins=180,tau=2*Math.PI,phase=1.27
const shape=(kind:number,z:number,radius:number,tier:number,sculpt=1)=>{
  const scale=reliefScale(radius,tier)
  const height=(angle:number)=>zoneLandform(kind,angle,z,radius,tier,phase,scale,.12,-.035,.08,sculpt)
  return {height,bands:Array.from({length:bins},(_,i)=>height(i*tau/bins))}
}
const rank=(values:number[],p:number)=>[...values].sort((a,b)=>a-b)[Math.round((values.length-1)*p)]!
const change=(a:number[],b:number[])=>a.reduce((sum,h,i)=>sum+Math.abs(h-b[i]!),0)/bins
function longest(values:number[],threshold:number){
  let count=0,best=0
  for(const value of [...values,...values]){
    count=value>=threshold?count+1:0
    best=Math.max(best,count)
  }
  return Math.min(values.length,best)
}

it('gives massive highlands a physically broad range and genuinely low basins',()=>{
  const heights:number[]=[]
  for(const z of [9600000,12600000,16800000]){
    const tiny=shape(2,z,162000,0).bands,large=shape(2,z,1280000,5).bands
    const old=shape(2,z,1280000,5,0).bands
    const floor=rank(large,.1),peaks=rank(large,.93)
    expect(floor).toBeLessThan(60000)
    expect(peaks).toBeGreaterThan(3.5*rank(tiny,.93))
    const physicalWidth=longest(large,floor+.47*(peaks-floor))*tau*1280000/bins
    expect(physicalWidth).toBeGreaterThan(800000)
    expect(change(large,old)).toBeGreaterThan(55000)
    heights.push(peaks)
  }
  // A change in the terrain cadence, not a permanent ridge of identical height.
  expect(Math.max(...heights)).toBeGreaterThan(300000)
  expect(Math.max(...heights)-Math.min(...heights)).toBeGreaterThan(90000)
})

it('distinguishes a glacial fan, submerged karst gaps and wide karst country by shape',()=>{
  for(const z of [9600000,12600000,16800000]){
    const coast=shape(3,z,162000,0).bands,karst=shape(3,z,430000,3).bands,ice=shape(0,z,430000,3).bands
    expect(coast.filter(h=>h<0).length).toBeGreaterThan(70)
    expect(coast.filter(h=>h>18000).length).toBeGreaterThan(24)
    expect(karst.filter(h=>h<0).length).toBeLessThan(20)
    expect(rank(karst,.93)-rank(karst,.1)).toBeGreaterThan(60000)
    expect(change(karst,shape(3,z,430000,3,0).bands)).toBeGreaterThan(25000)
    expect(rank(ice,.1)).toBeLessThan(0)
    // A broad connected fan/outwash bank remains rather than two
    // equal cliffs on the flanks of every cold valley.
    expect(longest(ice,rank(ice,.55))).toBeGreaterThan(25)
    expect(change(ice,shape(0,z,430000,3,0).bands)).toBeGreaterThan(10000)
    const second=shape(3,z+1300000,430000,3).bands
    expect(change(karst,second)).toBeGreaterThan(18000)
  }
})

it('retains a continuous angular seam for every redesigned landform at all six widths',()=>{
  for(const kind of [0,2,3])for(const [tier,radius] of [162000,285000,435000,600000,802000,1280000].entries()){
    for(const z of [-8300000,9170000,23100000]){
      const {height}=shape(kind,z,radius,tier)
      for(const a of [-6.1,-2,.26,3.1,6]){
        expect(height(a)).toBeCloseTo(height(a+tau),7)
      }
    }
  }
})

it('does not replace the existing low shoulder when the neighbouring chamber changes to wider terrain',()=>{
  const p=createHabitatProfile(73),exit=19646988.430032395
  const field=createTubeLandscape(73,p),stream=createTubeWindow(p,field,exit,{},2,'follow')
  // Recorded near-wall nitro route at the far side of the gallery. The
  // wider limestone draft extended a sheer lip here without the taper.
  expect(stream.terrain.agl(121364.86654402727,103770.64637492906,exit)).toBeGreaterThan(9000)
})

it('adds high landforms without raising the existing open low terrain',()=>{
  let low=0
  const radius=680000,tier=3,scale=reliefScale(radius,tier)
  for(const kind of [0,2,3])for(const z of [6800000,13900000,17600000])for(let i=0;i<bins;i++){
    const angle=i*tau/bins
    const original=zoneLandform(kind,angle,z,radius,tier,phase,scale,.12,-.035,.08,0)
    if(original<=.205*radius){
      low++
      expect(zoneLandform(kind,angle,z,radius,tier,phase,scale,.12,-.035,.08)).toBeLessThanOrEqual(original)
    }
  }
  expect(low).toBeGreaterThan(850)
})
