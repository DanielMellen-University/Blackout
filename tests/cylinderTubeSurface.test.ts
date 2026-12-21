import { Mesh,PerspectiveCamera,Vector3 } from 'three'
import { expect,it } from 'vitest'
import { circumference,cylinderRadius,cylinderStep,deltaArc } from '../rebuild/cylinderCoordinates'
import { createTubeProfile,tubePoint } from '../rebuild/cylinderTubeProfile'
import { buildTubeLattice,createTubeSurface } from '../rebuild/cylinderTubeSurface'
import { createTubeFlight } from '../rebuild/cylinderTubeFlight'
import { createTubeScenery } from '../rebuild/cylinderTubeScenery'
import { joinTubeShore } from '../rebuild/cylinderTubeShore'
import { advance,start } from '../rebuild/race'
import { airframeWorldLength,worldMetres } from '../rebuild/scale'

function fixture(flooded=false){
  const profile=createTubeProfile(616,'twist'),station=1_375_000,col=64
  const start=Math.floor(station/cylinderStep),rows=Array.from({length:13},(_,i)=>start+(i-6)*128)
  const origin=tubePoint(profile.section(station),0,12000)
  const lattice=buildTubeLattice(profile,{renderSample(u,z,v,i){
    v[i]=flooded?-3000:3600+1800*Math.sin(u/32768*Math.PI*2)+96*Math.cos(z*.0017)
    v[i+1]=.5;v[i+2]=flooded?2000:2100
  }},rows,col,origin,station)
  return {profile,origin,lattice,station,cast:createTubeSurface(profile,lattice),space:createTubeFlight(profile,origin)}
}
const vertex=(data:Float32Array,i:number)=>new Vector3(data[3*i],data[3*i+1],data[3*i+2])
it('raycasts the same submitted positions, wet triangle rule and wrap as the browser',()=>{
  for(const flooded of [false,true]){
    const {lattice,station,cast}=fixture(flooded)
    for(let i=0;i<45;i++){
      const u=circumference*i/45,z=station+(i-20)*157
      const hit=cast.cast(u,z)!
      expect(hit).toBeTruthy()
      expect(cast.terrain.isWater(u,z)).toBe(hit.water)
      const data=hit.water?lattice.water:lattice.rock
      const indices=hit.water?lattice.waterFaces:lattice.landFaces
      const point=new Vector3().fromArray(hit.point),math=new Vector3()
      const [a,b,c]=hit.triangle
      expect(indices.some((v,j)=>j%3===0&&v===a&&indices[j+1]===b&&indices[j+2]===c)).toBe(true)
      for(let k=0;k<3;k++)math.addScaledVector(vertex(data,hit.triangle[k]!),hit.bary[k]!)
      expect(point.distanceTo(math)).toBeLessThan(1e-6)
      expect(cast.terrain.agl(u,hit.height+810,z)).toBeCloseTo(810,9)
      for(const [lengths,metres] of [[1,16],[1.5,24],[2,32]] as const){
        const p={x:u,y:hit.height+lengths*airframeWorldLength,z}
        expect(Math.round(worldMetres(cast.terrain.agl(p.x,p.y,p.z)))).toBe(metres)
      }
      expect(cast.cast(u+circumference,z)!.height).toBeCloseTo(hit.height,7)
      expect(cast.terrain.clearsHull!(u,hit.height+.75,z,3)).toBe(false)
    }
    expect(cast.cast(0,station+100000)).toBeNull()
  }
})
it('inverts physical hull positions and preserves world distance through curved wide sections',()=>{
  const {space,station}=fixture()
  for(const u of [-.05,.1,circumference*.49,circumference-.042]){
    const p={x:u,y:12500,z:station+527.1},point=space.project(p,new Vector3())
    const back=space.invert(point,p.z+5,{x:0,y:0,z:0})
    expect(deltaArc(back.x,p.x)).toBeCloseTo(0,6)
    expect(back.y).toBeCloseTo(p.y,6)
    expect(back.z).toBeCloseTo(p.z,6)
    const offset=new Vector3(2.8,-.4,1.3)
    space.flight.offset(p,offset)
    const hull=space.project({x:offset.x,y:offset.y,z:offset.z},new Vector3())
    expect(hull.distanceTo(point)).toBeCloseTo(Math.hypot(2.8,-.4,1.3),6)
    space.flight.move(p,1.5,-2.1,4.6)
    expect(space.project(p,new Vector3()).distanceTo(point)).toBeCloseTo(Math.hypot(1.5,2.1,4.6),6)
  }
})
it('changes radial altitude when flying straight through a widening room',()=>{
  const p=createTubeProfile(616)
  const z=p.chamber(0).length*.28,x=cylinderRadius*.53,y=7000
  const space=createTubeFlight(p,tubePoint(p.section(z),0,0))
  const after={x,y,z}
  space.flight.move(after,0,0,16000)
  expect(after.y-y).toBeCloseTo(p.radiusAt(z+16000)-p.radiusAt(z),6)
  expect(after.z).toBe(z+16000)
})
it('reports actual land and water with the existing 8x swept flight controls',()=>{
  for(const flooded of [false,true]){
    const {space,cast,station}=fixture(flooded),p=start(3000)
    p.z=station;p.x=100;p.y=cast.terrain.surface(p.x,p.z)+2.2
    p.attitude.setFromAxisAngle(new Vector3(1,0,0),.42)
    p.hullPose.copy(p.attitude);p.direction.set(0,0,1).applyQuaternion(p.attitude)
    advance(p,new Set(),.045,cast.terrain,space.flight)
    expect(p.impact?.water).toBe(flooded)
    expect(p.time).toBeGreaterThan(0)
    expect(p.time).toBeLessThan(.01)
    const q=p.impact?.point!
    expect(q.y).toBeCloseTo(cast.cast(q.x,q.z)!.height,6)
  }
})

it('proves low flight clear of coarse boxes without losing nearby visible contacts',()=>{
  for(const flooded of [false,true]){
    const {profile,lattice,station,space}=fixture(flooded)
    const {terrain}=createTubeSurface(profile,lattice,joinTubeShore(lattice,1/16))
    for(const arc of [-.02,.02,circumference*.219,circumference*.74]){
      const z=station+157,h=terrain.surface(arc,z)
      expect(terrain.clearsHull!(arc,h+150,z,25)).toBe(true)
      expect(terrain.clearsHull!(arc,h+145,z+2,10)).toBe(true)
      expect(terrain.clearsHull!(arc,h+2,z,25)).toBe(false)
      expect(terrain.clearsHull!(arc,h-4,z,25)).toBe(false)
      expect(terrain.clearsHull!(arc,h+12000,lattice.stations[0]!*cylinderStep+.5,25)).toBe(false)
    }
    const run=(query:typeof terrain)=>{
      const p=start(3000)
      p.z=station;p.x=100;p.y=terrain.surface(p.x,p.z)+37
      p.attitude.setFromAxisAngle(new Vector3(1,0,0),.42)
      p.hullPose.copy(p.attitude);p.direction.set(0,0,1).applyQuaternion(p.attitude)
      advance(p,new Set(),.045,query,space.flight)
      return p
    }
    const fast=run(terrain),reference=run({...terrain,clearsHull:()=>false})
    expect(fast.impact?.water).toBe(flooded)
    expect(fast).toEqual(reference)
  }
})

it('culls only off-camera axial strips and restores the full indices across a reversal',()=>{
  const profile=createTubeProfile(616,'radius')
  const lattice=buildTubeLattice(profile,{renderSample(i,j,v,k){
    v[k]=2000*Math.cos(i/32768*2*Math.PI)+100*Math.sin(j*.001)
    v[k+1]=.5;v[k+2]=200
  }},[-8192,-4096,-2048,-1024,0,1024,2048,4096,8192],64,tubePoint(profile.section(0),0,18000),0)
  const scenery=createTubeScenery(lattice),camera=new PerspectiveCamera(64,16/9,120,1e6)
  const meshes=scenery.scene.children.filter((o):o is Mesh=>o instanceof Mesh)
  const counts=()=>meshes.map(m=>[m.geometry.drawRange.start,m.geometry.drawRange.count])
  scenery.select(camera,false);const whole=counts()
  camera.lookAt(0,0,1);scenery.select(camera);const forward=counts()
  camera.lookAt(0,0,-1);scenery.select(camera);const back=counts()
  for(const selected of [forward,back])for(let i=0;i<selected.length;i++){
    expect(selected[i]![1]).toBeGreaterThan(0)
    expect(selected[i]![1]).toBeLessThan(whole[i]![1]!)
  }
  expect(forward).not.toEqual(back)
  scenery.select(camera,false)
  expect(counts()).toEqual(whole)
  scenery.dispose()
})
