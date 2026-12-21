import { Vector3 } from 'three'
import { expect,it } from 'vitest'
import { cylinderColumns,cylinderRadius,cylinderStep } from '../rebuild/cylinderCoordinates'
import { createHabitatMotion } from '../rebuild/habitatMotion'
import { createTubeFlight } from '../rebuild/cylinderTubeFlight'
import { chooseTubeDeparture } from '../rebuild/cylinderTubeLaunch'
import { createTubeLandscape,tubeRockAxisReserve } from '../rebuild/cylinderTubeLandscape'
import { createHabitatProfile,tubePoint } from '../rebuild/cylinderTubeProfile'
import { buildTubeTileData,createTubeWindow } from '../rebuild/cylinderTubeTiles'
import { habitatNitro } from '../rebuild/habitatDynamics'
import { advance,start } from '../rebuild/race'
import { createTerrainQuery } from '../rebuild/terrainQuery'
import { galleryNames,galleryPlan } from '../rebuild/habitat/transferGallery'

it('keeps water and wrap exact while making only broad chambers tall enough for major alpine relief',()=>{
  const a=new Float32Array(3),b=new Float32Array(3),c=new Float32Array(3),habitats=new Set<string>()
  let highest=0,water=0
  for(const seed of [35,41,616,43819,2450242805]){
    const profile=createHabitatProfile(seed),land=createTubeLandscape(seed,profile),replica=createTubeLandscape(seed,profile)
    const rows=Array.from({length:18},(_,i)=>profile.byId(i-4)).flatMap(zone=>
      Array.from({length:18},(_,i)=>Math.round((zone.start+zone.length*i/18)/cylinderStep)))
    for(const j of rows){
      const radius=profile.radiusAt(j*cylinderStep)
      for(let i=0;i<cylinderColumns;i+=337){
        land.renderSample(i,j,a,0);replica.renderSample(i-cylinderColumns,j,b,0)
        if(a[2]!==0||b[2]!==0||a[0]!==b[0]||a[1]!==b[1])
          throw new Error('Inconsistent wrapped height or climate at '+[seed,i,j].join(','))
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
  expect(habitats).toEqual(new Set(['water','ocean','archipelago','glacier','fjord','highland','karst','prairie','basalt','canyon','salt-pan','dunes',...galleryNames]))
  expect(highest).toBeGreaterThan(88_000)
})

it('joins both zones with deterministic, sculpted and open transfer galleries',()=>{
  const kinds=new Set<string>(),before=new Float32Array(3),after=new Float32Array(3),edge=new Float32Array(3)
  for(const seed of [616,73,43819]){
    const profile=createHabitatProfile(seed),land=createTubeLandscape(seed,profile)
    for(const id of [-2,0,1,3]){
      const gate=profile.byId(id).a
      expect(gate).toEqual(profile.byId(id-1).b)
      const gallery=galleryPlan(seed,gate)
      kinds.add(gallery.name)
      expect(land.gridWeight(gate.station)).toBe(1)
      expect(land.gridWeight(gate.station-gate.half*1.21)).toBe(0)
      expect(land.gridWeight(gate.station+gate.half*1.21)).toBe(0)
      const rows=[-.65,-.30,0,.30,.65].map(d=>Math.round((gate.station+d*gate.half)/cylinderStep))
      let low=Infinity,high=-Infinity
      for(const row of rows)for(let i=0;i<cylinderColumns;i+=577){
        const z=row*cylinderStep
        land.renderSample(i,row,before,0)
        land.renderSample(i-cylinderColumns,row,after,0)
        expect(before).toEqual(after)
        expect(before[0]!).toBeLessThan(.61*profile.radiusAt(z))
        expect(land.habitatAt(i*cylinderStep,z).habitat).toBe(gallery.name)
        low=Math.min(low,before[0]!);high=Math.max(high,before[0]!)
      }
      expect(high-low).toBeGreaterThan(6500)
      const seam=Math.floor(gate.station/cylinderStep)
      for(let i=0;i<cylinderColumns;i+=577){
        // Compare the seam to neighboring slopes rather than assuming
        // the local wall is flat. A vertical seam would dwarf both.
        land.renderSample(i,seam-1,before,0);land.renderSample(i,seam+1,after,0)
        land.renderSample(i,seam-3,edge,0)
        const left=Math.abs(edge[0]!-before[0]!)
        land.renderSample(i,seam+3,edge,0)
        const right=Math.abs(edge[0]!-after[0]!)
        expect(Math.abs(before[0]!-after[0]!)).toBeLessThan(Math.max(left,right)+4)
        expect(Math.abs(before[1]!-after[1]!)).toBeLessThan(.002)
      }
    }
  }
  expect(kinds).toEqual(new Set(galleryNames))
})

it('gives separately built fine and coarse tiles exactly the same shared regional seam',()=>{
  const seed=616,p=createHabitatProfile(seed)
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
  const seed=2506440048,p=createHabitatProfile(seed),field=createTubeLandscape(seed,p)
  const u=Math.round(267428.075/cylinderStep),z=Math.round(1310044.133/cylinderStep)
  const a=new Float32Array(3),b=new Float32Array(3)
  field.renderSample(u,z,a,0);field.renderSample(u,z+512,b,0)
  // The exact fine cell in the straight Meadow repro rose over 34 km
  // before the alpine edge used a separate, broader approach.
  expect(Math.abs(b[0]!-a[0]!)).toBeLessThan(16_000)
})

it('chooses another heading before increasing departure height if the straight route is blocked',()=>{
  const p=createHabitatProfile(2020180402),home=p.chamber(0).length*.27
  const terrain=createTerrainQuery((x,z)=>x>=0&&z>home+16000&&z<home+72000?39000:4000)
  const transport={move(q:{x:number;y:number;z:number},x:number,y:number,z:number){q.x+=x;q.y+=y;q.z+=z},
    offset(){/* Only heading is used by the route survey. */}}
  const route=chooseTubeDeparture(p,terrain,home,0,transport)
  expect(route.arc).toBe(0)
  expect(route.yaw).toBeLessThan(0)
  expect(route.height).toBe(17500)
})

function flightAt(seed:number){
  const p=createHabitatProfile(seed),field=createTubeLandscape(seed,p)
  const home=field.home
  const {terrain,maintain}=createTubeWindow(p,field,home,{},3,'follow')
  const space=createTubeFlight(p,tubePoint(p.section(home),field.launchArc/cylinderRadius,22000))
  const flight=createHabitatMotion(p,space)
  const q=chooseTubeDeparture(p,terrain,home,field.launchArc,flight)
  const jet=start(10000)
  jet.x=q.arc;jet.y=q.height;jet.z=home
  jet.attitude.set(0,Math.sin(q.yaw/2),0,Math.cos(q.yaw/2))
  jet.hullPose.copy(jet.attitude);jet.direction.set(Math.sin(q.yaw),0,Math.cos(q.yaw))
  function fly(steps:number,key?:string,boost=false){
    const keys=new Set(key?[key]:[])
    if(boost)keys.add('ShiftLeft')
    for(let i=0;i<steps&&jet.state==='flying';i++){
      const z=jet.z
      advance(jet,keys,.08,terrain,flight)
      maintain(jet.z,(jet.z-z)/.08)
    }
  }
  return {jet,fly,home,terrain}
}

it('leaves room to react at full boost before the first spur',()=>{
  for(const seed of [2020180402,616,43819,73]){
    const {jet,home,fly}=flightAt(seed)
    fly(16,'ShiftLeft')
    expect(jet.impact).toBeNull()
    expect(jet.speed).toBeGreaterThan(11500)
    expect(jet.z-home).toBeGreaterThan(310000)
  }
})

it.each([false,true])('allows a low turn or straight high pass on the basalt bend, boost %s',boost=>{
  for(const line of ['high','low','dive']){
    const {jet,fly,terrain}=flightAt(517)
    const go=(frames:number,key?:string)=>fly(frames,key,boost)
    if(line==='high'){
      go(3,'KeyW');go(boost?14:25);go(3,'KeyS');go(boost?9:31)
    }else if(line==='dive'){
      go(17);go(9,'KeyS');go(22)
    }else{
      go(2,'KeyW');go(14);go(2,'KeyS')
      go(boost?5:22)
      go(5,'KeyA');go(1);go(5,'KeyD');go(boost?2:12)
    }
    if(line==='dive'){
      expect(jet.state).toBe('impact')
      expect(jet.impact?.point.y).toBeCloseTo(terrain.surface(jet.impact!.point.x,jet.impact!.point.z),1)
    }else{
      expect(jet.state,JSON.stringify({line,boost,z:jet.z,x:jet.x,h:jet.y,imp:jet.impact,clearance:terrain.agl(jet.x,jet.y,jet.z)})).toBe('flying')
      expect(jet.z).toBeGreaterThan(1860000)
      expect(terrain.agl(jet.x,jet.y,jet.z)).toBeGreaterThan(2500)
    }
  }
},20000)

// Start already at the cap to model a pilot arriving from a previous
// stretch. Start the turn earlier at the new top speed.
it.each(['high','low','dive'])('checks a full-speed basalt approach on the %s line',line=>{
  const {jet,fly}=flightAt(517)
  jet.speed=habitatNitro
  const go=(frames:number,key?:string)=>fly(frames,key,true)
  if(line==='high'){
    go(3,'KeyW');go(3);go(3,'KeyS')
  }else if(line==='dive'){
    go(2);go(7,'KeyS')
  }else{
    go(2,'KeyW');go(2,'KeyS');go(2,'KeyA');go(2,'KeyD')
  }
  expect(jet.speed).toBe(habitatNitro)
  expect(jet.state,JSON.stringify({line,z:jet.z,x:jet.x,h:jet.y,imp:jet.impact})).toBe(line==='dive'?'impact':'flying')
  expect(jet.z).toBeGreaterThan(line==='dive'?950000:1860000)
})

it('keeps the contact mesh closed and the flight frame invertible through the tightest bends',()=>{
  const p=createHabitatProfile(616),field=createTubeLandscape(616,p)
  const curve=Array.from({length:28},(_,i)=>p.byId(i)).flatMap(b=>b.curves).sort((a,b)=>b.heading-a.heading)[0]!
  const mid=curve.start+curve.length*.2764,local=new Vector3(),space=createTubeFlight(p,p.section(mid).center)
  const stations=[-1,0,1,mid-1,mid,mid+1,curve.start,curve.start+curve.length]
  for(const z of stations){
    const w=createTubeWindow(p,field,z,{},2)

    for(let i=0;i<96;i++){
      const x=(i+.15)/96*cylinderColumns*cylinderStep
      const hit=w.cast(x,z)
      if(!hit||!Number.isFinite(hit.height))throw new Error('Open neck at '+[x,z])
      const pose={x,y:hit.height+1,z}
      expect(w.terrain.clearsHull!(x,pose.y,z,2)).toBe(false)
      const back=space.invert(space.project(pose,local),z+10,{x:0,y:0,z:0})
      expect(back.x).toBeCloseTo(x,4)
      expect(back.y).toBeCloseTo(pose.y,4)
      expect(back.z).toBeCloseTo(z,4)
    }
  }
})
