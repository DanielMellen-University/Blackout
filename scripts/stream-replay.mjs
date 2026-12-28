// Author keyboard tapes offline. Runtime flight receives only the recorded key events.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { Quaternion, Vector3 } from 'three'
import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
try {
  const load = name => server.ssrLoadModule('/rebuild/' + name + '.ts')
  const { streamArms } = await load('streamArms'), { streamTurns } = await load('streamTurns')
  const { streamMesh } = await load('streamMesh'), { streamContact } = await load('streamContact')
  const { indexForkSurface } = await load('rewriteContact')
  const { start, advance } = await load('race'), { habitatLaunch, habitatScale } = await load('habitatDynamics')
  const { apparentMetres } = await load('scale'), m = apparentMetres(1)
  const out = 'artifacts/terrain/step4-tapes'
  await mkdir(out, { recursive: true })
  const arms = new Map(), meshes = new Map()
  function region(id) {
    if (!arms.has(id)) arms.set(id, streamArms(219, id))
    return arms.get(id)
  }
  const contact = streamContact(block => {
    if (!meshes.has(block)) {
      const mesh = streamMesh(219, block)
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
  for (const name of process.argv.slice(2).length ? process.argv.slice(2) : ['boost-middle','cruise-circuit','late-switch','boost-turn']) {
    const points = [], boost = name === 'boost-middle' || name === 'boost-turn'
    function arm(id,side,lane,from,to) {
      const passage=region(id).passages.find(p=>p.id===[id,side,lane].join('/'))
      for(let j=0;j<=400;j++) points.push(passage.station(from+(to-from)*j/400).center)
    }
    function turn(boundary,from,to) {
      const arc=streamTurns(219,boundary*6000,boundary*6000)[0]
      for(let j=0;j<=300;j++) points.push(arc.station(from+(to-from)*j/300).center)
    }
    let incoming='lower'
    if(name==='cruise-circuit'||name==='boost-turn') {
      for(let circuit=0;circuit<(name==='boost-turn'?1:2);circuit++) {
        for(let id=-1;id<=1;id++) {
          arm(id,'back',incoming,circuit===0&&id===-1?.95:1,0)
          incoming='lower'; arm(id,'front',incoming,0,1)
        }
        turn(2,1,0); incoming='upper'
        for(let id=1;id>=-1;id--) {
          arm(id,'front',incoming,1,0)
          incoming=id===-1?'upper':'lower';arm(id,'back',incoming,0,1)
        }
        turn(-1,0,1);incoming='lower'
      }
      arm(-1,'back','lower',1,.2)
    } else {
      for(let id=-1;id<=5;id++) {
        arm(id,'back',incoming,id===-1?.95:1,0)
        incoming=id===3?'middle':id===5?'lower':'upper'
        arm(id,'front',incoming,0,id===5?.85:1)
      }
    }
    const p=start(habitatLaunch), origin=points[0]
    p.x=origin.x/m;p.y=origin.y/m;p.z=origin.z/m
    let frame=0,cursor=0,distance=0,peak=0,minAGL=Infinity,previous=''
    const tape=[], samples=[], dt=.04
    while(frame<12000 && cursor<points.length-10) {
      const pos=new Vector3(p.x*m,p.y*m,p.z*m)
      while(cursor+1<points.length && points[cursor+1].distanceToSquared(pos)<=points[cursor].distanceToSquared(pos))cursor++
      if(cursor>=points.length-10) break
      const speed=apparentMetres(p.speed*habitatScale)
      const ahead=Math.ceil(Math.max(65,speed*.55)/7.5)
      const goal=points[Math.min(points.length-1,cursor+ahead)].clone()
      if(name==='late-switch' && pos.z>21000 && pos.z<22580) {
        // Continue the upper choice until 370 m before the nominal third mouth at z=22950 m.
        const alternate=region(3).passages.find(p=>p.id==='3/front/upper')
        goal.copy(alternate.station(Math.min(1,(goal.z-21000)/3000)).center)
      }
      const aim=goal.sub(pos).applyQuaternion(new Quaternion().copy(p.attitude).invert())
      const yaw=Math.atan2(aim.x,aim.z)-.259*p.command.y
      const pitch=Math.atan2(aim.y,Math.hypot(aim.x,aim.z))-.224*p.command.x
      const keys=new Set()
      if(yaw>.028)keys.add('KeyA')
      if(yaw<-.028)keys.add('KeyD')
      if(pitch>.025)keys.add('KeyW')
      if(pitch<-.025)keys.add('KeyS')
      if(boost)keys.add('ShiftLeft')
      const cmd=[...keys].sort().join(' ')
      if(cmd!==previous){tape.push([frame,cmd]);previous=cmd}
      const agl=contact.below(pos)?.gap
      assert(Number.isFinite(agl),name+' missing AGL '+frame)
      minAGL=Math.min(minAGL,agl)
      if(frame%20===0)samples.push({frame,distance,position:pos.toArray(),agl,speed})
      const travel=m*advance(p,keys,dt,terrain,flight)
      const next=new Vector3(p.x*m,p.y*m,p.z*m)
      assert(!p.impact,name+' contact at '+JSON.stringify(next.toArray()))
      assert(contact.clear(pos.clone().lerp(next,.5),50+pos.distanceTo(next)/2),name+' clearance at '+frame)
      distance+=travel;peak=Math.max(peak,travel/dt);frame++
    }
    assert(cursor>=points.length-10,name+' did not finish')
    assert(Math.abs(peak-(boost?500:300))<.01)
    const result={name,frame,dt,distance,peak,minAGL,tape,samples,end:[p.x*m,p.y*m,p.z*m]}
    await writeFile(out+'/'+name+'.json',JSON.stringify(result))
    console.log(name,{frame,distance,peak,minAGL})
  }
} finally { await server.close() }
