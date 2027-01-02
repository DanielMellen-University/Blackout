// Author keyboard tapes offline. Runtime flight receives only the recorded key events.
import {directChamberCrossing,squeezeRoundTrip} from './biome-long-routes.mjs'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { Quaternion, Vector3 } from 'three'
import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
try {
  const load = name => server.ssrLoadModule('/rebuild/' + name + '.ts')
  const { streamArms } = await load('streamArms')
  const { streamMesh } = await load('streamMesh'), { streamContact } = await load('streamContact')
  const { indexForkSurface } = await load('rewriteContact')
  const { start, advance } = await load('race'), { habitatLaunch, habitatScale } = await load('habitatDynamics')
  const { apparentMetres } = await load('scale'), m = apparentMetres(1)
  const name = process.argv[2] ?? 'cruise'
  const long=['long-cruise','long-boost','long-late','long-direct-cruise','long-direct-boost'].includes(name)
  const seed = long ? 222 : name === 'crystal' ? 57 : 219
  const out = 'artifacts/terrain/step5-tapes'
  await mkdir(out, { recursive: true })
  const arms = new Map(), meshes = new Map()
  function region(id) {
    if (!arms.has(id)) arms.set(id, streamArms(seed,id))
    return arms.get(id)
  }
  const contact = streamContact(block => {
    if (!meshes.has(block)) {
      if(long)for(const id of meshes.keys())if(Math.abs(id-block)>3)meshes.delete(id)
      const mesh = streamMesh(seed,block,false,true)
      meshes.set(block, { contacts: indexForkSurface(mesh.geometry, mesh.water) })
    }
    return meshes.get(block)
  })
  const a = new Vector3(), b = new Vector3()
  const terrain = { clearsHull: (x,y,z,r) => contact.clear(a.set(x*m,y*m,z*m),r*m) }
  const flight = { model:'habitat', travelScale:habitatScale, move(p,x,y,z) {p.x+=x;p.y+=y;p.z+=z},
    sweepSphere(from,to,r) {
      const hit=contact.sweep(a.copy(from).multiplyScalar(m),b.copy(to).multiplyScalar(m),r*m)
      if(hit) hit.point.divideScalar(m)
      return hit
    } }
  {
    const boost = !name.endsWith('cruise')
    const origin = region(-1).passages.find(p=>p.id==='-1/back/lower').station(.95).center
    const end = [-680,-120,17700]
    const direct=[[-680,-120,-4000],end]
    const islands=[[-820,-115,-3900],[-1680,-120,-1900],[-1740,-125,-500],
      [-1530,-75,600],[-1050,-80,2600],[-1010,-70,6000],[-1430,-85,8150],
      [-1620,-80,9900],[-1610,-80,10500],[-1590,-80,11080],[-1610,-80,11660],
      [-1590,-80,12240],[-1610,-80,12820],[-1590,-80,13400],[-1610,-80,13980],
      [-1230,-95,15700],end]
    const crystal=[[-810,-135,-4200],[-1450,-130,-2800],[-1980,-100,-1850],
      [-1600,-70,-400],[-1970,-40,1200],[-1570,-10,2400],[-1130,60,3400],
      [-1000,90,6000],[-1720,20,8200],[-1520,-75,9900]]
    // Dive through the water plane in the open shore lane, well clear of the ridge.
    const waterStrike=[[-680,-120,-4100],[-680,-120,-2800],[-680,-440,-1600]]
    const impactRun=name==='strike'||name==='water'
    const precision=['slalom','late','full'].includes(name)
    const islandRoute=precision||name==='islands'||name==='return'
    const returning=[...islands.slice(0,-2),[-1250,-95,15500]]
    for(let i=1;i<=40;i++){
      const a=Math.PI*i/40
      returning.push([-1800+550*Math.cos(a),-95,15500+550*Math.sin(a)])
    }
    returning.push([-2080,-95,14700],...islands.slice(0,-2).reverse(),[-680,-120,-5650])
    const narrow=islands.map(([x,y,z])=>[11080,12240,13400].includes(z)?[-1370,60,z]:[x,y,z])
    const strike=[...islands.filter(row=>row[2]<9900),[-1375,-80,10500],[-1375,-80,11400]]
    const gallery=[[-820,-118,-3900],[-1410,-130,-1900],[-1740,-135,-500],[-1090,-80,2200],[-890,-82,4120],[-880,-90,4680],[-950,-100,5050],[-1210,-83,5190],[-1680,-49,5200],[-2220,-6,5200],[-2475,11,5220],[-2600,40,5500],[-2410,75,6300],[-1860,-45,7900],[-1100,-90,9400]]
    const routes={ water:waterStrike, gallery, strike, return:returning, islands, crystal,
      slalom:narrow, late:narrow, full:narrow, cruise:direct, boost:direct }
    if(long) routes[name]=name.startsWith('long-direct-') ? directChamberCrossing(region) : squeezeRoundTrip(region)
    const path=routes[name]
    assert(path,'unknown keyboard route '+name)
    const points=[origin]
    for (const row of path) {
      const a=points.at(-1), b=new Vector3(...row), count=Math.ceil(a.distanceTo(b)/7.5)
      for(let i=1;i<=count;i++)points.push(a.clone().lerp(b,i/count))
    }
    const p=start(habitatLaunch)
    p.x=origin.x/m;p.y=origin.y/m;p.z=origin.z/m
    let frame=0,cursor=0,distance=0,peak=0,minAGL=Infinity,previous=''
    const tape=[], samples=[], dt=.04
    while(frame<(long?18000:12000) && cursor<points.length-10) {
      const pos=new Vector3(p.x*m,p.y*m,p.z*m)
      while(cursor+1<points.length && points[cursor+1].distanceToSquared(pos)<=points[cursor].distanceToSquared(pos))cursor++
      if(cursor>=points.length-10) break
      const speed=apparentMetres(p.speed*habitatScale)
      const ahead=Math.ceil(Math.max(65,speed*.55)/7.5)
      const goal=points[Math.min(points.length-1,cursor+ahead)].clone()
      const aim=goal.sub(pos).applyQuaternion(new Quaternion().copy(p.attitude).invert())
      const yaw=Math.atan2(aim.x,aim.z)-.259*p.command.y
      const pitch=Math.atan2(aim.y,Math.hypot(aim.x,aim.z))-.224*p.command.x
      const keys=new Set()
      if(yaw>.028)keys.add('KeyA')
      if(yaw<-.028)keys.add('KeyD')
      if(pitch>.025)keys.add('KeyW')
      if(pitch<-.025)keys.add('KeyS')
      if(boost && !(islandRoute && pos.z>7500 && (pos.z<14300 || name==='return'))) keys.add('ShiftLeft')
      if(islandRoute && ((pos.z>7700 && pos.z<9600)||(name==='return' && pos.z>14900 && speed>160))) keys.add('Space')
      if(name==='gallery'&&pos.z>3600&&pos.z<6400){
        keys.delete('ShiftLeft')
        if(speed>155)keys.add('Space')
      }
      if(precision && pos.z>7500 && pos.z<14400){
        keys.delete('ShiftLeft');keys.delete('Space')
        const begin=name==='late'?10800:8050
        if(name==='full')keys.add('ShiftLeft')
        else if(pos.z>begin && speed>90)keys.add('Space')
      }
      if(long && pos.z>(name==='long-late'?49250:49150)){
        keys.delete('ShiftLeft')
        if(speed>92)keys.add('Space')
      }
      if(name.startsWith('long-direct-') && (pos.z<-12800 || (cursor<1200 && pos.z>-4800))){
        keys.delete('ShiftLeft')
        if(speed>85)keys.add('Space')
      }
      const cmd=[...keys].sort().join(' ')
      if(cmd!==previous){tape.push([frame,cmd]);previous=cmd}
      const agl=contact.below(pos)?.gap
      assert(Number.isFinite(agl),name+' missing AGL '+frame)
      minAGL=Math.min(minAGL,agl)
      if(frame%20===0)samples.push({frame,distance,position:pos.toArray(),agl,speed})
      const travel=m*advance(p,keys,dt,terrain,flight)
      const next=new Vector3(p.x*m,p.y*m,p.z*m)
      if(impactRun && p.impact){
        distance+=travel;frame++
        break
      }
      assert(!p.impact,name+' contact at '+JSON.stringify(next.toArray()))
      if(!impactRun)assert(contact.clear(pos.clone().lerp(next,.5),8+pos.distanceTo(next)/2),name+' clearance at '+frame+' '+JSON.stringify(next.toArray()))
      distance+=travel;peak=Math.max(peak,travel/dt);frame++
    }
    if(impactRun)assert(p.impact && p.impact.water===(name==='water'),'unexpected impact surface')
    else assert(cursor>=points.length-10,name+' did not finish '+JSON.stringify({cursor,frame,position:[p.x*m,p.y*m,p.z*m]}))
    assert(Math.abs(peak-(boost?500:300))<.01)
    const result={name,frame,dt,distance,peak,minAGL,seed,tape,samples,impact:p.impact?{water:p.impact.water,face:p.impact.face,point:p.impact.point.clone().multiplyScalar(m).toArray()}:null,end:[p.x*m,p.y*m,p.z*m]}
    await writeFile(out+'/'+name+'.json',JSON.stringify(result))
    console.log(name,{frame,distance,peak,minAGL})
  }
} finally { await server.close() }
