import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { Quaternion, Triangle, Vector3 } from 'three'
import { createServer } from 'vite'

const server = await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
try {
  const load = name => server.ssrLoadModule('/rebuild/'+name+'.ts')
  const {regionContract}=await load('regionalContract'), {generateRegionalNetwork}=await load('regionalGeneration')
  const {regionalMesh}=await load('regionalMesh'), {indexForkSurface}=await load('rewriteContact')
  const {start,advance}=await load('race'), {habitatScale,habitatLaunch}=await load('habitatDynamics')
  const {apparentMetres}=await load('scale'), m=apparentMetres(1)
  const network=generateRegionalNetwork([-1,0,1].map(id=>regionContract(219,id)))
  const mesh=regionalMesh(network), contacts=indexForkSurface(mesh.geometry,mesh.water)
  const a=new Vector3(), b=new Vector3()
  const terrain={clearsHull:(x,y,z,r)=>contacts.clear(a.set(x*m,y*m,z*m),r*m)}
  const flight={model:'habitat',travelScale:habitatScale,move(p,x,y,z){p.x+=x;p.y+=y;p.z+=z},
    sweepSphere(from,to,radius){
      const hit=contacts.sweep(a.copy(from).multiplyScalar(m),b.copy(to).multiplyScalar(m),radius*m)
      if(hit) hit.point.divideScalar(m)
      return hit
    }}
  const out='artifacts/terrain/step3-tapes'
  await mkdir(out,{recursive:true})
  const routes=['upper-forward','lower-forward','upper-reverse','lower-reverse','loop','impact','wing','tail']
  for(const name of (process.argv.length>2?process.argv.slice(2):routes)) {
    assert(routes.includes(name))
    const intendedImpact=['impact','wing','tail'].includes(name)
    const lane=name.startsWith('upper')?'upper':'lower', reverse=name.endsWith('reverse')
    const points=[]
    for(const id of [-1,0,1]) for(const side of ['back','front']){
      const route=(id===-1&&side==='back')||(id===1&&side==='front')?'lower':lane
      const passage=network.passages.find(p=>p.id===[id,side,route].join('/'))
      for(let j=0;j<=400;j++){
        const t=side==='back'?1-j/400:j/400
        if(((id===-1&&side==='back')||(id===1&&side==='front'&&name!=='loop')) && t>.9500001)continue
        points.push(passage.station(t).center)
      }
    }
    if(name==='loop'){
      const turn=network.passages.find(p=>p.id==='return/front')
      for(let j=1;j<=300;j++) points.push(turn.station(1-j/300).center)
      const upper=network.passages.find(p=>p.id==='1/front/upper')
      for(let j=1;j<=400;j++) points.push(upper.station(1-j/400).center)
      const onward=network.passages.find(p=>p.id==='1/back/lower')
      for(let j=1;j<=370;j++) points.push(onward.station(j/400).center)
    }
    if(name==='tail')for(const point of points){
      const climb=Math.max(0,(point.z+5500)*.075)
      point.y+=climb;point.x-=.3*climb
    }
    if(reverse)points.reverse()
    function pilot(offset=0){
      const p=start(habitatLaunch)
      p.x=(points[0].x+offset)/m;p.y=(points[0].y+offset)/m;p.z=points[0].z/m
      if(reverse){p.attitude.setFromAxisAngle(new Vector3(0,1,0),Math.PI);p.hullPose.copy(p.attitude);p.direction.set(0,0,-1)}
      return p
    }
    const p=pilot(), dt=.04, tape=[], samples=[]
    let previous='', cursor=0, frame=0, peak=0, minimumAGL=Infinity, distance=0
    let contact=null
    // A ball at the midpoint, enlarged by half the step distance, encloses
    // every translated 16 m aircraft bound along the straight step segment.
    const clearanceRadius=50
    let clearSegments=0
    for(;frame<3500;frame++){
      const position=new Vector3(p.x*m,p.y*m,p.z*m)
      while(cursor+1<points.length && points[cursor+1].distanceToSquared(position)<=points[cursor].distanceToSquared(position))cursor++
      if(cursor>=points.length-10)break
      const speed=apparentMetres(p.speed*habitatScale)
      const ahead=Math.ceil(Math.max(65,speed*.55)/7.5)
      const aim=points[Math.min(points.length-1,cursor+ahead)].clone().sub(position).applyQuaternion(new Quaternion().copy(p.attitude).invert())
      const yaw=Math.atan2(aim.x,aim.z)-.259*p.command.y
      const pitch=Math.atan2(aim.y,Math.hypot(aim.x,aim.z))-.224*p.command.x
      const keys=new Set()
      if(yaw>.028)keys.add('KeyA')
      if(yaw<-.028)keys.add('KeyD')
      if(pitch>.025)keys.add('KeyW')
      if(pitch<-.025)keys.add('KeyS')
      if(lane==='upper'||name==='tail')keys.add('ShiftLeft')
      if(name==='wing'){
        keys.clear();keys.add('ShiftLeft')
        if(frame>=100&&frame<103)keys.add('KeyW')
      }
      if(name==='impact'&&frame>140){keys.clear();keys.add('KeyS')}
      const cmd=[...keys].sort().join(' ')
      if(previous!==cmd){previous=cmd;tape.push([frame,cmd])}
      const agl=contacts.below(position)?.gap
      assert(Number.isFinite(agl))
      minimumAGL=Math.min(minimumAGL,agl)
      if(frame%20===0)samples.push({frame,distance,position:position.toArray(),speed,agl})
      const travel=m*advance(p,keys,dt,terrain,flight)
      if(!intendedImpact){
        const next=new Vector3(p.x*m,p.y*m,p.z*m)
        const midpoint=position.clone().lerp(next,.5)
        assert(contacts.clear(midpoint,clearanceRadius+position.distanceTo(next)/2),
          name+' lost its 50 m clearance ball at frame '+frame)
        clearSegments++
      }
      distance+=travel
      if(!p.impact)peak=Math.max(peak,travel/dt)
      if(p.impact){
        const v=mesh.geometry.attributes.position, indices=mesh.geometry.index
        const triangle=new Triangle(...[0,1,2].map(k=>new Vector3().fromBufferAttribute(v,indices.getX(3*p.impact.face+k))))
        const point=p.impact.point.clone().multiplyScalar(m)
        contact={face:p.impact.face,sample:p.impact.sample,point:point.toArray(),
          error:triangle.closestPointToPoint(point,new Vector3()).distanceTo(point)}
        frame++
        break
      }
    }
    assert.equal(!!contact,intendedImpact,name+' '+JSON.stringify({frame,cursor,contact}))
    if(contact){
      assert(contact.error<1e-6)
      if(name==='wing')assert.equal(contact.sample,9)
      if(name==='tail')assert.equal(contact.sample,11)
    }
    else {assert(cursor>=points.length-10);assert(Math.abs(peak-(lane==='upper'?500:300))<.01)}
    const playback=[]
    for(const [offset,delay] of [[0,0],[5,0],[-5,0],[0,1],[0,2]]){
      const replay=pilot(offset),changes=new Map(tape)
      let keys=new Set()
      for(let f=0;f<frame&&!replay.impact;f++){
        const index=f<100?f:f-delay
        if((f<100||index>=100)&&changes.has(index))keys=new Set(changes.get(index).split(' ').filter(Boolean))
        advance(replay,keys,dt,terrain,flight)
      }
      const error=Math.hypot(replay.x-p.x,replay.y-p.y,replay.z-p.z)*m
      playback.push({offset,delayMs:delay*40,state:replay.state,endError:error})
      if(!offset&&!delay){assert(error<1e-7);assert.equal(replay.state,p.state)}
    }
    const result={name,dt,frame,distance,clearSegments,clearanceRadius:intendedImpact?null:clearanceRadius,peak,minimumAGL,tape,samples,contact,playback,
      end:[p.x*m,p.y*m,p.z*m],metrics:mesh.metrics}
    await writeFile(out+'/'+name+'.json',JSON.stringify(result))
    console.log(name,frame,Math.round(distance),peak,minimumAGL,playback.map(t=>t.state))
  }
} finally {await server.close()}
