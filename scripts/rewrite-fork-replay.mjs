// Author keyboard tapes against the existing integrator, then replay them
// open-loop against the rendered triangles. No game module imports this tool.
import {createServer} from 'vite'
import {CatmullRomCurve3,Vector3,Quaternion} from 'three'
import {mkdir,writeFile} from 'node:fs/promises'
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
try{
  const load=file=>server.ssrLoadModule('/rebuild/'+file+'.ts')
  const {forkStations}=await load('rewriteFork')
  const {advance,start}=await load('race'), {habitatLaunch}=await load('habitatDynamics')
  const {apparentMetres}=await load('scale'),m=apparentMetres(1)
  const {buildForkMesh}=await load('rewriteForkMesh'),{indexForkSurface}=await load('rewriteContact')
  const representation=process.argv[2]??'shells'
  const {geometry,water,metrics}=buildForkMesh(representation)
  const mesh=indexForkSurface(geometry,water),tmp=new Vector3(),end=new Vector3()
  const terrain={clearsHull:(x,y,z,r)=>mesh.clear(tmp.set(x*m,y*m,z*m),r*m)}
  const flight={model:'habitat',travelScale:24,move(p,x,y,z){p.x+=x;p.y+=y;p.z+=z},
    sweepSphere(a,b,r){
      const hit=mesh.sweep(tmp.copy(a).multiplyScalar(m),end.copy(b).multiplyScalar(m),r*m)
      if(hit)hit.point.divideScalar(m)
      return hit
    }}
  const dt=.04,dir='artifacts/terrain/step2-tapes'
  await mkdir(dir,{recursive:true})
  const variants=process.argv.slice(3)
  for(const variant of variants.length?variants:['normal','over','wing','tail','water','cruise','return','no-brake','late-boost','late-brake']){
  const impact=['wing','tail','water'].includes(variant)
  const brakeAt=variant.startsWith('brake-at-')?Number(variant.slice(9)):4300
  for(const branch of (variant==='normal'?['brake','boost']:['late-boost','cruise'].includes(variant)?['boost']:['brake']))for(const reverse of (variant==='normal'?[false,true]:[false])){
    let points=[]
    for(const id of ['entry',branch,'cavern','exit']){
      const stations=forkStations[id]
      const curve=new CatmullRomCurve3(stations.map(([x,y,z])=>new Vector3(x,y,z)))
      const samples=curve.getSpacedPoints(Math.ceil(curve.getLength()/8))
      points.push(...(points.length?samples.slice(1):samples))
    }
    if(variant.startsWith('late-'))for(const p of points){
      if(p.z>4550&&p.z<5550&&p.y<100)p.x+=(branch==='boost'?-1:1)*75*Math.sin(Math.PI*(p.z-4550)/1000)**2
    }
    if(variant==='over')for(const p of points){
      if(p.z>3000&&p.z<4620&&p.y===0)p.y+=145*Math.sin(Math.PI*(p.z-3000)/1620)**2
    }
    if(impact)for(const p of points){
      if(p.y===0&&p.z>3070&&p.z<4110)p.y=(p.z-3070)*(variant==='water'?-.15:variant==='wing'?.076:.072)
    }
    let turnIndex=Infinity
    if(variant==='return'){
      const end=points.findIndex((p,i)=>i>points.length/2&&p.z<-700)
      const outbound=points.slice(0,end),last=outbound.at(-1)
      points=[...outbound]
      turnIndex=points.length
      for(let i=1;i<=32;i++){
        const angle=Math.PI*i/32
        points.push(new Vector3(last.x+60*(1-Math.cos(angle)),last.y,last.z-60*Math.sin(angle)))
      }
      for(const p of outbound.reverse()){
        const weight=Math.max(0,1-(p.z-last.z)/450)
        points.push(p.clone().add(new Vector3(120*weight,0,0)))
      }
    }
    if(reverse)points.reverse()
    const p=start(habitatLaunch),q=new Quaternion(),pos=new Vector3(),aim=new Vector3()
    p.x=reverse?180/m:0;p.y=reverse?700/m:0;p.z=reverse?-1050/m:0
    // Reverse approaches the exit squeeze facing +Z, and returns toward -Z in the entry.
    let index=0,lowest=Infinity,latest=[],previous=null,firstHit=null
    const tape=[],landmarks=[]
    let peakMeasured=0,contactError=null
    for(let frame=0;frame<5000;frame++){
      pos.set(p.x*m,p.y*m,p.z*m)
      while(index<points.length-1&&points[index+1].distanceToSquared(pos)<=points[index].distanceToSquared(pos))index++
      if(index>=points.length-18)break
      const speed=apparentMetres(p.speed*24)
      const narrow=variant!=='no-brake'&&branch==='brake'&&(reverse?pos.y>120&&pos.z>2900:pos.z>brakeAt)
      const turning=variant==='return'&&Math.abs(index-turnIndex)<480
      const limit=turning?90:narrow?(pos.z>6380?105:195):500
      const ahead=Math.max(55,.48*speed)
      aim.copy(points[Math.min(points.length-1,index+Math.ceil(ahead/8))]).sub(pos).applyQuaternion(q.copy(p.attitude).invert())
      const yaw=Math.atan2(aim.x,aim.z)-.14*1.85*p.command.y
      const pitch=Math.atan2(aim.y,Math.hypot(aim.x,aim.z))-.14*1.6*p.command.x
      const keys=new Set()
      if(yaw>.028)keys.add('KeyA')
      if(yaw<-.028)keys.add('KeyD')
      if(pitch>.025)keys.add('KeyW')
      if(pitch<-.025)keys.add('KeyS')
      const {x,y,z,w}=p.attitude
      const bank=Math.atan2(2*(x*y+w*z),1-2*(x*x+z*z))
      const desired=variant==='wing'&&pos.z>2900?1.18:Math.max(-.35,Math.min(.35,-yaw))
      if(desired-bank-.17*p.command.z>.06)keys.add('KeyE')
      if(desired-bank-.17*p.command.z<-.06)keys.add('KeyQ')
      if(speed>limit+2)keys.add('Space')
      else if((!narrow&&!turning)||speed<limit-4)keys.add('ShiftLeft')
      if(variant==='cruise')keys.delete('ShiftLeft')
      const commands=[...keys].sort().join(' ')
      if(commands!==previous){tape.push([frame,commands]);previous=commands}
      if(frame%25===0)landmarks.push({frame,position:pos.toArray(),speed})
      lowest=Math.min(lowest,mesh.below(pos)?.gap??Infinity)
      const distance=advance(p,keys,dt,terrain,flight)
      if(!p.impact)peakMeasured=Math.max(peakMeasured,m*distance/dt)
      latest=[frame,index,points.length,pos.toArray(),p.state]
      if(p.impact){
        const pos=geometry.attributes.position,idx=geometry.index.array
        const {Triangle}=await import('three')
        const vertices=[0,1,2].map(j=>new Vector3().fromBufferAttribute(pos,idx[3*p.impact.face+j]))
        const tri=new Triangle(...vertices),strike=p.impact.point.clone().multiplyScalar(m)
        contactError=tri.closestPointToPoint(strike,new Vector3()).distanceTo(strike)
        if(contactError>1e-7)throw new Error('Contact outside rendered triangle')
        firstHit={sample:p.impact.sample,point:p.impact.point.clone().multiplyScalar(m).toArray(),water:p.impact.water};break}
    }
    function playback(offsetX=0,offsetY=0,delay=0){
    const replay=start(habitatLaunch)
    replay.x=reverse?180/m:0;replay.y=reverse?700/m:0;replay.z=reverse?-1050/m:0
    replay.x+=offsetX/m;replay.y+=offsetY/m
    let command=0,keys=new Set()
    for(let frame=0;frame<=latest[0];frame++){
      if(tape[command]?.[0]===frame-(frame>350?delay:0))keys=new Set(tape[command++][1].split(' ').filter(Boolean))
      advance(replay,keys,dt,terrain,flight)
    }
    return replay
    }
    const replay=playback()
    const tolerances=[]
    if(variant==='normal')for(const [dx,dy,delay] of [[5,5,0],[-5,-5,0],[0,0,1],[0,0,2]]){
      const result=playback(dx,dy,delay)
      tolerances.push({offset:[dx,dy],delayMs:delay*40,state:result.state,end:[result.x*m,result.y*m,result.z*m]})
    }
    if(replay.state!==p.state||replay.z!==p.z)throw new Error('Open-loop replay diverged')
    const name=variant==='normal'?branch+'-'+(reverse?'reverse':'forward'):variant
    const passed=impact||variant==='no-brake'?p.state==='impact':p.state==='flying'&&index>=points.length-18
    console.log(name,passed,latest,firstHit,tolerances.map(sample=>sample.state))
    await writeFile(dir+'/'+representation+'-'+name+'.json',JSON.stringify({representation,metrics,name,firstHit,peakMeasured,contactError,tolerances,dt,tape,landmarks,passed,latest,lowest}))
    if(variant==='water'&&!firstHit?.water)throw new Error('Water impact missed')
    if(variant==='cruise'&&Math.abs(peakMeasured-300)>.001)throw new Error('Cruise displacement mismatch')
    if((variant==='wing'||variant==='tail')&&firstHit?.sample!==(variant==='wing'?14:11))throw new Error('Wrong first hull sample')
    if(!passed&&!variant.startsWith('brake-at-'))process.exitCode=1
  }
  }
}finally{await server.close()}
