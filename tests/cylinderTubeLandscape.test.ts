import { expect,it } from 'vitest'
import { cylinderColumns,cylinderRadius,cylinderStep } from '../rebuild/cylinderCoordinates'
import { createCylinderTerrain } from '../rebuild/cylinderTerrain'
import { createTubeFlight } from '../rebuild/cylinderTubeFlight'
import { chooseTubeDeparture } from '../rebuild/cylinderTubeLaunch'
import { createTubeLandscape,tubeRockAxisReserve } from '../rebuild/cylinderTubeLandscape'
import { createTubeProfile,tubePoint } from '../rebuild/cylinderTubeProfile'
import { buildTubeTileData,createTubeWindow,tubeTileAt,tubeTileSpan } from '../rebuild/cylinderTubeTiles'
import { advance,start } from '../rebuild/race'
import { createTerrainQuery } from '../rebuild/terrainQuery'

it('keeps water and wrap exact while making only broad chambers tall enough for major alpine relief',()=>{
  const a=new Float32Array(3),b=new Float32Array(3),c=new Float32Array(3),habitats=new Set<string>()
  let highest=0,water=0
  for(const seed of [616,43819,2450242805]){
    const profile=createTubeProfile(seed,'twist'),land=createTubeLandscape(seed,profile),original=createCylinderTerrain(seed)
    for(let j=-2048;j<540000;j+=2501){
      const radius=profile.radiusAt(j*cylinderStep)
      for(let i=0;i<cylinderColumns;i+=337){
        land.renderSample(i,j,a,0);original.renderSample(i,j,b,0)
        if(a[2]!==b[2]||(a[0]!<a[2]!)!==(b[0]!<b[2]!))
          throw new Error('Regional height moved the water boundary at '+[seed,i,j].join(','))
        if(a[0]!>radius-tubeRockAxisReserve+.02||a[1]!<0||a[1]!>1)
          throw new Error('Regional terrain left its safe habitat envelope at '+[seed,i,j].join(','))
        if(a[0]!<a[2]!)water++
        if(a[0]!>87_000)expect(radius).toBeGreaterThan(110_000)
        highest=Math.max(highest,a[0]!)
        if(i%3===0)habitats.add(land.habitatAt(i*cylinderStep,j*cylinderStep).habitat)
      }
      land.renderSample(cylinderColumns-31,j,a,0)
      land.renderSample(-31,j,c,0)
      expect(a).toEqual(c)
    }
  }
  expect(water).toBeGreaterThan(100)
  expect(habitats).toEqual(new Set(['water','coastal','wet-valley','meadow','badland','canyon','alpine','summit']))
  expect(highest).toBeGreaterThan(72_000)
  const rareSeed=2450242805,rare=createTubeProfile(rareSeed,'twist')
  const rareHeight=createTubeLandscape(rareSeed,rare).habitatAt(cylinderColumns*cylinderStep*14.0625/360,2012190.0946)
  expect(rareHeight.height).toBeGreaterThan(88_000)
  expect(rare.radiusAt(2012190.0946)).toBeGreaterThan(150_000)
})

it('gives separately built fine and coarse tiles exactly the same shared regional seam',()=>{
  const seed=616,p=createTubeProfile(seed,'twist')
  const a=buildTubeTileData(p,createTubeLandscape(seed,p),7,true,[false,true])
  const b=buildTubeTileData(p,createTubeLandscape(seed,p),8)
  const start=(a.lattice.rows-1)*a.lattice.span
  for(let k=0;k<b.lattice.span;k++){
    for(let z=0;z<3;z++){
      expect(a.lattice.bed[3*(start+2*k)+z]).toBe(b.lattice.bed[3*k+z])
      expect(a.lattice.rock[3*(start+2*k)+z]!+a.origin[z]!).toBe(b.lattice.rock[3*k+z]!+b.origin[z]!)
    }
    expect(a.landEdges[1].slice(6*k,6*k+3)).toEqual(b.landEdges[0].slice(3*k,3*k+3))
  }
})

it('leads into an alpine wall with a broad toe rather than a one-cell blade',()=>{
  const seed=2506440048,p=createTubeProfile(seed,'twist'),field=createTubeLandscape(seed,p)
  const u=Math.round(267428.075/cylinderStep),z=Math.round(1310044.133/cylinderStep)
  const a=new Float32Array(3),b=new Float32Array(3)
  field.renderSample(u,z,a,0);field.renderSample(u,z+512,b,0)
  // The exact fine cell in the straight Meadow repro rose over 34 km
  // before the alpine edge used a separate, broader approach.
  expect(b[0]!-a[0]!).toBeLessThan(16_000)
  expect(b[0]).toBeGreaterThan(a[0]!)
})

it('chooses another heading before increasing departure height if the straight route is blocked',()=>{
  const p=createTubeProfile(2020180402,'twist'),home=p.chamber(0).length*.27
  const terrain=createTerrainQuery((x,z)=>x>1500&&z>home+16000&&z<home+72000?39000:4000)
  const transport={move(q:{x:number;y:number;z:number},x:number,y:number,z:number){q.x+=x;q.y+=y;q.z+=z},
    offset(){/* Only heading is used by the route survey. */}}
  const route=chooseTubeDeparture(p,terrain,home,0,transport)
  expect(route.arc).toBe(0)
  expect(route.yaw).toBeLessThan(0)
  expect(route.height).toBe(23500)
})

it('retains clear full-boost launch past the 2020180402 departure wall',()=>{
  const seed=2020180402,p=createTubeProfile(seed,'twist'),field=createTubeLandscape(seed,p),bay=p.chamber(0)
  const home=Math.ceil(bay.length*.27/tubeTileSpan)*tubeTileSpan-28000,id=tubeTileAt(home)
  const {terrain,maintain}=createTubeWindow(p,field,home,{},2,[id-1,id+3])
  const space=createTubeFlight(p,tubePoint(p.section(home),field.launchArc/cylinderRadius,22000))
  const q=chooseTubeDeparture(p,terrain,home,field.launchArc,space.flight)
  const jet=start(3000)
  jet.x=q.arc;jet.y=q.height;jet.z=home
  jet.attitude.set(0,Math.sin(q.yaw/2),0,Math.cos(q.yaw/2))
  jet.hullPose.copy(jet.attitude);jet.direction.set(Math.sin(q.yaw),0,Math.cos(q.yaw))
  for(let i=0;i<90;i++){
    advance(jet,new Set(['ShiftLeft']),.08,terrain,space.flight)
    maintain(jet.z)
    expect(jet.impact).toBeNull()
  }
  expect(jet.speed).toBe(5000)
  expect(jet.z-home).toBeGreaterThan(265000)
})
