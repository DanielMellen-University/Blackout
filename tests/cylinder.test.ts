import { BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, DoubleSide, Quaternion, Raycaster, Vector3 } from 'three'
import { expect, it } from 'vitest'
import {
  circumference, cylinderCameraFloor, cylinderCeiling, cylinderColumns, cylinderFlight,
  cylinderLaunchYaw, cylinderPace, cylinderRadius, cylinderStep, deltaArc, parseCylinderSeed, projectCylinder, wrapArc
} from '../rebuild/cylinderCoordinates'
import { createCylinderTerrain, cylinderLaunchClearance, cylinderReliefCeiling, wrappedNoise } from '../rebuild/cylinderTerrain'
import { advance, start } from '../rebuild/race'
import { createTerrainQuery } from '../rebuild/terrainQuery'

const up=new Vector3(0,1,0)
const seeds=[0,73,987654,3721,0xffffffff]
const forward=new Vector3(0,0,1)
function plane(seed:number){
  const p=start(cylinderPace.cruise),f=createCylinderTerrain(seed)
  p.x=f.launchArc
  p.y=f.launchY
  p.attitude.setFromAxisAngle(up,cylinderLaunchYaw)
  p.direction.copy(forward).applyQuaternion(p.attitude)
  return {p,f}
}

it('accepts only unsigned decimal world codes, including zero',()=>{
  expect(parseCylinderSeed('0')).toBe(0)
  expect(parseCylinderSeed('00043819')).toBe(43819)
  expect(parseCylinderSeed('4294967295')).toBe(0xffffffff)
  for(const invalid of [null,'','-1','4294967296','1e4','1.5','0x10',' 32','5 ']){
    expect(parseCylinderSeed(invalid)).toBeUndefined()
  }
})

it('uses the real radius and left-handed convention of the stock chase frame',()=>{
  const p=new Vector3()
  projectCylinder(p,35000,0,432,0,92)
  expect(cylinderRadius).toBe(48000)
  expect(circumference).toBeCloseTo(Math.PI*96000,7)
  expect(cylinderStep).toBeCloseTo(9.2039,3)
  expect(p.y).toBeCloseTo(cylinderRadius*(1-Math.cos(35000/cylinderRadius)),7)
  expect(p.z).toBe(340)
  expect(p.x).toBeCloseTo(cylinderRadius*Math.sin(35000/cylinderRadius),7)
  expect(Math.hypot(p.x,cylinderRadius-p.y)).toBeCloseTo(cylinderRadius,8)
  projectCylinder(p,5,384,-9,circumference-10,3)
  expect(p.x).toBeCloseTo(15*(1-384/cylinderRadius),3)
  expect(p.y).toBeCloseTo(384+(cylinderRadius-384)*(1-Math.cos(15/cylinderRadius)),5)
  expect(p.z).toBe(-12)
})

it('wraps the noise and the surface cleanly, including negative and very distant axial rows',()=>{
  for(const seed of seeds){
    const f=createCylinderTerrain(seed),copy=createCylinderTerrain(seed)
    expect(f.vertex(0,7)).toBe(f.vertex(cylinderColumns,7))
    expect(f.vertex(-1,7)).toBe(f.vertex(cylinderColumns-1,7))
    for(const z of [-93215831,0,628,77527839]){
      for(const u of [-30001,-6000,-.1,0,.1,428,12415]){
        expect(wrappedNoise(u,z,46,36000,seed)).toBeCloseTo(wrappedNoise(u+circumference,z,46,36000,seed),10)
        expect(f.height(u,z)).toBeCloseTo(copy.height(u+circumference,z),7)
      }
      const e=.01
      expect(Math.abs((f.raw(-e,z)-f.raw(0,z))+(f.raw(e,z)-f.raw(0,z)))).toBeLessThan(.001)
    }
  }
  expect(createCylinderTerrain(0).height(54817,18191)).not.toBe(createCylinderTerrain(73).height(54817,18191))
})

it('queries the same rendered triangles at the seam, over slopes and far from launch',()=>{
  const {height,vertex}=createCylinderTerrain(73),point=new Vector3()
  const ray=new Raycaster(new Vector3(0,cylinderRadius,0),new Vector3(0,-1,0))
  const mesh=new Mesh(new BufferGeometry(),new MeshBasicMaterial({side:DoubleSide}))
  mesh.geometry.setIndex([0,1,2, 1,3,2])
  for(const [u,z] of [[-.008,30.4],[.008,30.4],[-125.863,699.474],
    [17984.31,9938.999],[220339,26629],[11653,35039135],[-8273,-41257424]]){
    const i=Math.floor(wrapArc(u)/cylinderStep),j=Math.floor(z/cylinderStep)
    const a:number[]=[]
    for(const [x,y] of [[i,j],[i+1,j],[i,j+1],[i+1,j+1]]){
      projectCylinder(point,x*cylinderStep,vertex(x,y),y*cylinderStep,u,z)
      a.push(...point.toArray())
    }
    mesh.geometry.setAttribute('position',new Float32BufferAttribute(a,3))
    mesh.geometry.computeBoundingSphere()
    const hits=ray.intersectObject(mesh)
    expect(hits.length).toBeGreaterThan(0)
    expect(hits[0]!.point.y).toBeCloseTo(height(u,z),2)
    expect(cylinderCameraFloor(u,z,0,0,height)).toBeCloseTo(height(u,z),7)
  }
})

it('flies through the wrap without altitude or attitude jumps and reaches a new axial tile',()=>{
  const passed=new Set()
  for(const seed of seeds){
    const {p,f}=plane(seed)
    let crossed=false
    const v0=new Quaternion().copy(p.attitude)
    for(let i=0;i<50;i++){
      const before=p.x
      advance(p,new Set(),.08,f.terrain,cylinderFlight)
      expect(p.state).toBe('flying')
      if(before>circumference-200&&p.x<200)crossed=true
      passed.add(f.terrain.isWater(p.x,p.z))
      expect(p.y).toBe(f.launchY)
    }
    expect(crossed).toBe(true)
    expect(p.attitude.angleTo(v0)).toBeLessThan(1e-6)
    expect(deltaArc(p.x,f.launchArc)).toBeGreaterThan(3200)
    expect(p.z).toBeGreaterThan(2200)
  }
  expect(passed.has(false)).toBe(true)
  const coast=createCylinderTerrain(73)
  const u=coast.launchArc-1370*Math.cos(cylinderLaunchYaw),z=1370*Math.sin(cylinderLaunchYaw)
  expect(coast.terrain.isWater(u,z)).toBe(true)
  expect(coast.terrain.agl(u,235,z)).toBe(235)
})

it('keeps eight untouched launch seconds clear in the surveyed narrow valleys',()=>{
  // These representative worlds reached the smallest clearances in a
  // 4,106-seed survey. Leave the pilot at the ordinary heading and speed.
  const tight=[3844512159,2294932844,2980801112,3639188521]
  const timesteps=[[.05],[1/60,.08,1/144,.042,.027]]
  const keys=new Set<string>()
  for(const seed of tight){
    for(const pattern of timesteps){
      const {p,f}=plane(seed)
      let elapsed=0,lowest=Infinity
      for(let i=0;elapsed<8&&p.state==='flying';i++){
        const dt=Math.min(pattern[i%pattern.length]!,8-elapsed)
        advance(p,keys,dt,f.terrain,cylinderFlight)
        elapsed+=dt
        lowest=Math.min(lowest,f.terrain.agl(p.x,p.y,p.z))
      }
      expect(p.state).toBe('flying')
      expect(p.time).toBeCloseTo(8,7)
      expect(lowest).toBeGreaterThan(4)
    }
  }
})

it('continues original turn, pitch, roll and stabilization in the transported frame',()=>{
  const flat=start(),round=start()
  flat.y=round.y=14000
  round.x=circumference-7
  const noGround=createTerrainQuery(()=>-300)
  const oldMotion={move:cylinderFlight.move,offset:cylinderFlight.offset}
  for(let i=0;i<102;i++){
    const keys=new Set(i<6?['KeyQ','KeyW']:i<8?['KeyD']:i>83?['KeyS','ShiftLeft']:[])
    advance(flat,keys,.05,noGround)
    advance(round,keys,.05,noGround,oldMotion)
    expect(round.y).toBe(flat.y)
    expect(round.z).toBe(flat.z)
    expect(round.speed).toBe(flat.speed)
    expect(round.attitude.angleTo(flat.attitude)).toBeLessThan(1e-6)
  }
  expect(round.levelDelay).toBeLessThan(0)
})

it('sweeps across a two-metre obstacle at full boost and distinguishes water from rock',()=>{
  for(const water of [false,true]){
    const p=start();p.x=circumference-3; p.y=60;p.speed=3000
    p.attitude.setFromAxisAngle(up,Math.PI/2)
    p.hullPose.copy(p.attitude)
    p.direction.set(1,0,0)
    const obstruction=(u:number)=>u>30&&u<32?110:-200
    const t=createTerrainQuery(water?()=>-200:obstruction, undefined,water?obstruction:()=>0)
    advance(p,new Set(['ShiftLeft']),.08,t,cylinderFlight)
    expect(p.state).toBe('impact')
    expect(p.impact?.water).toBe(water)
    expect(p.impact?.point.y).toBe(110)
    expect(p.impact?.point.x).toBeGreaterThan(30)
    expect(p.impact?.point.x).toBeLessThan(32)
  }
})

it('keeps the radial ceiling outside the singularity and permits pitch down immediately',()=>{
  const p=start(),g=createTerrainQuery(()=>-100)
  p.y=cylinderCeiling-400
  p.attitude.setFromAxisAngle(new Vector3(1,0,0),-1.28)
  p.direction.copy(forward).applyQuaternion(p.attitude)
  for(let i=0;i<45;i++)advance(p,new Set(['ShiftLeft']),.08,g,cylinderFlight)
  expect(p.y).toBeGreaterThan(cylinderCeiling-400)
  expect(p.y).toBeLessThan(cylinderCeiling)
  const at=p.y
  advance(p,new Set(),.4,g,cylinderFlight)
  expect(p.y).toBeLessThan(cylinderCeiling)
  expect(Math.hypot(p.x,p.y,p.z)).toBeGreaterThan(0)
  const fall=start()
  fall.y=at
  cylinderFlight.move(fall,1,-21,0)
  expect(fall.y).toBe(at-21)
})

it('provides two-sided coastal approaches and distinct wet and warm lowlands',()=>{
  const a=createCylinderTerrain(73),b=createCylinderTerrain(43819)
  const x=1370*Math.cos(cylinderLaunchYaw),z=-1370*Math.sin(cylinderLaunchYaw)
  expect(a.terrain.isWater(a.launchArc-x,-z)).toBe(true)
  expect(b.terrain.isWater(b.launchArc+x,z)).toBe(true)
  expect(a.terrain.isWater(a.launchArc+x,z)).toBe(false)
  expect(b.terrain.isWater(b.launchArc-x,-z)).toBe(false)
  expect(b.aridity(b.launchArc,0)-a.aridity(a.launchArc,0)).toBeGreaterThan(.20)
})

it('clears only hulls proved above both rendered ground and water',()=>{
  for(const seed of [73,987654,43819]){
    const {f}=plane(seed)
    const t=f.terrain
    const r=7.6
    let safelyAbove=0
    for(let i=-18;i<=18;i++)for(let j=-21;j<=21;j++){
      const u=f.launchArc+1723.8*i,z=3115.4*j
      const h=t.surface(u,z)
      for(const y of [h-.03,h+r,h+9,h+83,h+660,cylinderCeiling-1]){
        const clear=t.clearsHull!(u,y,z,r)
        if(y<=h+r&&clear)throw Error("Ignored contact under the jet")
        if(!clear)continue
        safelyAbove++
        const span=cylinderRadius*Math.atan2(r,cylinderRadius-y-r)
        for(const x of [-span,-span*.37,0,span*.39,span]){
          for(const dz of [-r,-r*.44,0,r*.17,r]){
            if(t.surface(u+x,z+dz)>=y-r)throw Error("Clearance bound failed for "+[seed,u,y,z,x,dz])
          }
        }
      }
    }
    expect(safelyAbove).toBeGreaterThan(3000)
  }
})

it('keeps exact speed, attitude, and impact results when the fast clearance path is disabled',()=>{
  const probe=(water:boolean)=>{
    const {p,f}=plane(73)
    if(water){
      p.x=f.launchArc-1370*Math.cos(cylinderLaunchYaw)
      p.z=1370*Math.sin(cylinderLaunchYaw)
    }
    p.y=f.terrain.surface(p.x,p.z)+30
    p.speed=3000
    p.attitude.setFromAxisAngle(new Vector3(1,0,0),.41)
    p.direction.copy(forward).applyQuaternion(p.attitude)
    p.hullPose.copy(p.attitude)
    return {p,f}
  }
  for(const expectedWater of [true,false]){
    const fast=probe(expectedWater),slow=probe(expectedWater)
    const direct=createTerrainQuery(slow.f.height,slow.f.height,slow.f.water)
    const keys=new Set(['ShiftLeft'])
    for(let i=0;i<15&&fast.p.state==='flying';i++){
      advance(fast.p,keys,.002,fast.f.terrain,cylinderFlight)
      advance(slow.p,keys,.002,direct,cylinderFlight)
      expect(fast.p).toEqual(slow.p)
    }
    expect(fast.p.impact?.water).toBe(expectedWater)
  }
  for(const seed of seeds){
    const fast=plane(seed),slow=plane(seed)
    const direct=createTerrainQuery(slow.f.height,slow.f.height,slow.f.water)
    for(let i=0;i<62;i++){
      const keys=new Set(i>42?['KeyW','ShiftLeft']:['ShiftLeft'])
      advance(fast.p,keys,.075,fast.f.terrain,cylinderFlight)
      advance(slow.p,keys,.075,direct,cylinderFlight)
      expect(fast.p).toEqual(slow.p)
    }
  }
})

it('widens the wet basin or keeps the arid valley narrow without erasing the coast',()=>{
  const samples=(seed:number)=>{
    const f=createCylinderTerrain(seed)
    let water=0
    const dx=Math.sin(cylinderLaunchYaw),dz=Math.cos(cylinderLaunchYaw)
    for(let along=3000;along<=11000;along+=200)for(let across=-5200;across<=5200;across+=150){
      const x=f.launchArc+dx*along+dz*across,z=dz*along-dx*across
      if(f.terrain.isWater(x,z))water++
    }
    return water
  }
  expect(samples(73)).toBeGreaterThan(800)
  expect(samples(43819)).toBeGreaterThan(130)
  expect(samples(73)).toBeGreaterThan(samples(43819)*2)
})

it('holds seeded high lakes below a continuous solid rim, not the infinite sea plane',()=>{
  for(const seed of [73,987654,3721,43819]){
    const f=createCylinderTerrain(seed)
    const visited=new Set<number>()
    for(let x=0;x<circumference;x+=9000)for(let z=-134000;z<137000;z+=10000){
      const basin=f.basinAt(x,z)
      if(!basin||visited.has(basin.arc+basin.axial*578.5))continue
      visited.add(basin.arc+basin.axial*578.5)
      const {arc,axial,across,along,cos,sin,level}=basin
      expect(level).toBeGreaterThan(700)
      expect(f.height(arc,axial)).toBeLessThan(level-164)
      expect(f.terrain.isWater(arc,axial)).toBe(true)
      expect(f.terrain.agl(arc,level+82,axial)).toBeCloseTo(82,3)
      expect(f.water(arc+circumference,axial)).toBeCloseTo(f.water(arc,axial),6)
      // Probe the full rim, not just a favourable point.
      for(let i=0;i<24;i++){
        const angle=i*Math.PI/12
        const u=across*1.025*Math.cos(angle),v=along*1.025*Math.sin(angle)
        const x=arc+u*cos-v*sin,z=axial+u*sin+v*cos
        expect(f.height(x,z)).toBeGreaterThan(level+359)
        expect(f.terrain.isWater(x,z)).toBe(false)
      }
    }
    expect(visited.size).toBeGreaterThan(5)
  }
})

it('collides with the curved water plane before the floor of a high lake',()=>{
  const f=createCylinderTerrain(73)
  let site
  for(let z=-120000;z<=120000&&!site;z+=10500)for(let x=0;x<circumference&&!site;x+=11000)site=f.basinAt(x,z)
  expect(site).toBeTruthy()
  const {arc,axial,level}=site!
  const p=start()
  p.x=arc;p.y=level+18;p.z=axial;p.speed=1000
  p.attitude.setFromAxisAngle(new Vector3(1,0,0),.38)
  p.direction.copy(forward).applyQuaternion(p.attitude)
  advance(p,new Set(),.08,f.terrain,cylinderFlight)
  expect(p.state).toBe('impact')
  expect(p.impact?.water).toBe(true)
  expect(p.impact?.point.y).toBeCloseTo(level,3)
})

it('gives cold launch provinces high hanging shelves without closing their low route',()=>{
  const dx=Math.sin(cylinderLaunchYaw),dz=Math.cos(cylinderLaunchYaw)
  for(const seed of [73,616]){
    const field=createCylinderTerrain(seed)
    let shelf=-Infinity,route=-Infinity
    const height=(along:number,across:number)=>field.terrain.surface(
      field.launchArc+along*dx+across*dz,along*dz-across*dx)
    for(let along=4000;along<=12500;along+=650){
      for(let across=6900;across<=12500;across+=510){
        shelf=Math.max(shelf,height(along,across),height(along,-across))
      }
    }
    for(let along=0;along<=8300;along+=170)route=Math.max(route,height(along,0))
    expect(shelf).toBeGreaterThan(7000)
    expect(field.launchY-route).toBeGreaterThan(150)
  }
})

it('opens an oblique pass in very dry country without lifting the low launch corridor',()=>{
  const dx=Math.sin(cylinderLaunchYaw),dz=Math.cos(cylinderLaunchYaw)
  const {p,f:field}=plane(43819)
  const point=(along:number,across:number):[number,number]=>
    [field.launchArc+along*dx+across*dz,along*dz-across*dx]
  const height=(along:number,across:number)=>field.terrain.surface(...point(along,across))
  const floor=Math.max(height(4800,-12200),height(7200,-12200))
  const ridge=Math.min(height(2400,-12200),height(9600,-12200))
  expect(ridge-floor).toBeGreaterThan(2500)
  expect(field.terrain.isWater(...point(7200,-12200))).toBe(false)
  let route=-Infinity
  for(let along=0;along<=8300;along+=170)route=Math.max(route,height(along,0))
  expect(field.launchY-route).toBeGreaterThan(180)

  // Follow the newly generated right-hand tributary from ordinary
  // launch. This is a through-route below both shoulders, not a sample
  // on an isolated depression in the mesh.
  const keys=new Set(['ShiftLeft'])
  let clearance=Infinity
  for(let i=0;i<63;i++){
    if(i===7)keys.add('KeyW')
    if(i===12)keys.add('KeyD')
    if(i===27)keys.delete('KeyW')
    if(i===36)keys.delete('KeyD')
    advance(p,keys,1/16,field.terrain,cylinderFlight)
    clearance=Math.min(clearance,field.terrain.agl(p.x,p.y,p.z))
  }
  expect(p.state).toBe('flying')
  expect(clearance).toBeGreaterThan(150)
  expect(deltaArc(p.x,field.launchArc)*dz-p.z*dx).toBeLessThan(-12000)
  expect(p.y).toBeLessThan(ridge)
})

it('gives highland lakes coves and uneven rims without moving their water plane',()=>{
  const field=createCylinderTerrain(73),lake=field.basinAt(209780,-123092)
  if(!lake)throw Error('missing highland lake')
  expect(lake.level).toBe(6870)
  const crossings:number[]=[],rims:number[]=[]
  for(let i=0;i<24;i++){
    const u=lake.across*Math.cos(i*Math.PI/12),v=lake.along*Math.sin(i*Math.PI/12)
    const x=u*lake.cos-v*lake.sin,z=u*lake.sin+v*lake.cos
    let low=.3,high=1.035
    expect(field.terrain.isWater(lake.arc+low*x,lake.axial+low*z)).toBe(true)
    expect(field.terrain.isWater(lake.arc+high*x,lake.axial+high*z)).toBe(false)
    for(let step=0;step<12;step++){
      const mid=(low+high)*.5
      if(field.terrain.isWater(lake.arc+mid*x,lake.axial+mid*z))low=mid
      else high=mid
    }
    crossings.push((low+high)*.5)
    rims.push(field.height(lake.arc+1.025*x,lake.axial+1.025*z)-lake.level)
  }
  expect(Math.max(...crossings)-Math.min(...crossings)).toBeGreaterThan(.08)
  expect(Math.min(...rims)).toBeGreaterThan(459)
  expect(Math.max(...rims)-Math.min(...rims)).toBeGreaterThan(200)
})

it('forms a broad raised inland shelf well beyond the launch valley without blocking flight',()=>{
  const {p,f}=plane(73)
  let low=Infinity,high=-Infinity
  for(let u=-2400;u<=2400;u+=1200)for(let v=-2200;v<=2200;v+=1100){
    const x=16640+u,z=-210800+v,level=f.height(x,z)
    expect(f.terrain.isWater(x,z)).toBe(false)
    low=Math.min(low,level)
    high=Math.max(high,level)
  }
  expect(low).toBeGreaterThan(4400)
  expect(high-low).toBeLessThan(1550)
  expect(f.terrain.agl(f.launchArc,f.launchY,0)).toBeCloseTo(cylinderLaunchClearance,6)

  p.x=16640
  p.y=8392
  p.z=-207300
  const yaw=3.14,keys=new Set<string>()
  p.attitude.setFromAxisAngle(up,yaw)
  p.hullPose.copy(p.attitude)
  p.direction.set(Math.sin(yaw),0,Math.cos(yaw))
  let clearance=Infinity
  for(let i=0;i<76;i++){
    if(i===20)keys.add('ShiftLeft')
    advance(p,keys,1/16,f.terrain,cylinderFlight)
    clearance=Math.min(clearance,f.terrain.agl(p.x,p.y,p.z))
  }
  expect(p.state).toBe('flying')
  expect(clearance).toBeGreaterThan(700)
})
it('flights entirely above the shared terrain envelope match exact hull sampling',()=>{
  const {p:fast,f}=plane(73),{p:detail}=plane(73)
  const reference={...f.terrain,clearsHull:undefined}
  const keys=new Set(['ShiftLeft','KeyA'])
  for(const p of [fast,detail]){
    p.x=circumference-50
    p.y=cylinderReliefCeiling+1800
    p.z=1445000
    p.speed=3000
  }
  for(let j=0;j<14;j++){
    if(j===5)keys.delete('KeyA')
    advance(fast,keys,.08,f.terrain,cylinderFlight)
    advance(detail,keys,.08,reference,cylinderFlight)
    expect(fast).toEqual(detail)
  }
  expect(fast.state).toBe('flying')
})
it('carries each seed’s opening climate through the approach and into the world',()=>{
  const starts=new Set<number>()
  for(const seed of [...seeds,43819,616,2450242805]){
    const field=createCylinderTerrain(seed)
    const climate=(m:number)=>Math.floor(6*field.aridity(
      field.launchArc+m*Math.sin(cylinderLaunchYaw),m*Math.cos(cylinderLaunchYaw)))
    const start=climate(0)
    starts.add(start)
    for(let m=1000;m<=30000;m+=1000)expect(climate(m)).toBe(start)
    const route=new Set<number>()
    for(let m=-1500000;m<=1500000;m+=5000)route.add(climate(m))
    expect(route.size).toBe(6)
  }
  expect(starts.size).toBe(6)
})
it('packs visual height, moisture and water without changing any canonical samples',()=>{
  const data=new Float32Array(5).fill(-1)
  for(const seed of seeds){
    const f=createCylinderTerrain(seed)
    for(const [i,j] of [[-1,-180000003],[0,32],[cylinderColumns,32],[65631,190001284]] as const){
      f.renderSample(i,j,data,1)
      expect([...data]).toEqual([-1,Math.fround(f.vertex(i,j)),
        Math.fround(f.aridity(i*cylinderStep,j*cylinderStep)),Math.fround(f.waterVertex(i,j)),-1])
    }
  }
})
it('keeps the final terrain stable when noise cells are visited in different orders',()=>{
  const positions=[[-.01,102.7],[circumference-.01,102.7],[49159,80231],[-193031,-93750914.21],
    [128214,115882115.83],[271.9,198.15],[182779.3,-73200.2]] as const
  for(const seed of [0,73,43819,4294967295]){
    const field=createCylinderTerrain(seed)
    const read=(u:number,z:number)=>[field.raw(u,z),field.aridity(u,z),
      field.terrain.surface(u,z),field.terrain.isWater(u,z)]
    const first=positions.map(([u,z])=>read(u,z))
    for(const [i,[u,z]] of [...positions.entries()].reverse()){
      field.raw(u+45033,z+127066)
      expect(read(u,z)).toEqual(first[i])
    }
  }
})
