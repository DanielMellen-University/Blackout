import { biomePlaytest, biomeReference } from './biomePlaytest'
import * as T from 'three'
import {setGroundHeightSampler} from '../src/world/ground'
import {habitatLaunch,habitatScale} from './habitatDynamics'
import {start,type FlightSpace} from './race'
import {apparentMetres} from './scale'
import {createForkField,forkSeed,type ForkPassage} from './rewriteFork'
import {buildForkMesh,type ForkRepresentation} from './rewriteForkMesh'
import {createForkDraw} from './rewriteDraw'
import {indexForkSurface} from './rewriteContact'
import type {TerrainQuery} from './terrainQuery'

import { regionContract } from './regionalContract'
import { generateRegionalNetwork } from './regionalGeneration'
import { fitRegionalApertures } from './regionalApertures'
import { regionalGates } from './regionalCrossings'
import { passageHistory } from './regionalHistory'
import { collectRegions, requestRegion } from './regionalWorkers'
import { streamRuntime } from './streamRuntime'
import { gatesBetween } from './streamGates'
import { streamRegion } from './streamRegion'
import { regionalMesh } from './regionalMesh'

const metres=apparentMetres(1)
const passages:ForkPassage[]=['entry','brake','boost','cavern','exit']
const adjacent:Record<ForkPassage,ForkPassage[]>={
  entry:['brake','boost'],brake:['entry','cavern','boost'],boost:['entry','cavern','brake'],
  cavern:['brake','boost','exit'],exit:['cavern']
}

/** The ordinary Launch and keyboard integrator use Cartesian world units.
 * Only terrain vertices and the terrain-only lens use calibrated metres. */
export function createCylinderWorld(scene:T.Scene,requestedSeed?:number,workers=true,_low=false){
  const params=new URLSearchParams(location.search)
  const playtest=biomePlaytest
  const biomes=playtest || import.meta.env.DEV && params.get('network')==='biomes'
  const streaming=biomes || params.get('network')==='regional'
  const regional=streaming || params.get('network')==='bounded'
  const seed=regional?(requestedSeed??forkSeed):forkSeed
  const contracts=regional && !streaming?[-1,0,1].map(id=>regionContract(seed,id)):null
  const network=contracts?generateRegionalNetwork(contracts):null
  const gates=network?regionalGates(network):[]
  const returning=!playtest&&regional&&params.get('regionalStart')==='reverse'
  const startRegion=returning?1:-1
  const launchNetwork=streaming?streamRegion(seed,startRegion):network
  const launchArm=launchNetwork?.passages.find(p=>p.id===startRegion+'/'+(returning?'front':'back')+'/lower')
  const launchPoint=launchArm?.station(.95).center
  const currentGates = (from: T.Vector3, to: T.Vector3) => stream
    ? gatesBetween(stream.records, from.z, to.z) : gates
  let history=passageHistory(currentGates,launchArm?.id??'')
  const reverse=!playtest&&params.get('forkStart')==='recovery'
  const representation:ForkRepresentation=params.get('forkMesh')==='blocks'?'blocks':'shells'
  const field=regional?null:createForkField(),land=new T.Scene(),lens=new T.PerspectiveCamera()
  const position=new T.Vector3(),probe=new T.Vector3(),end=new T.Vector3()
  const material=new T.MeshLambertMaterial({vertexColors:true})
  const extended=biomeReference||!playtest&&params.get('streamReference')==='1'
  const stream=streaming?streamRuntime(seed,land,material,workers,extended?14000:6500,extended,biomes):null
  // Mineral bands follow terrain coordinates, including across shell collars.
  material.onBeforeCompile=shader=>{
    if(stream){
      shader.uniforms.streamObserverZ=stream.observerZ
      shader.uniforms.streamFineRadius=stream.fineRadius
    }
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 forkPosition;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nforkPosition = (modelMatrix * vec4(position, 1.)).xyz;')
    if(stream)shader.fragmentShader='uniform float streamObserverZ;\nuniform float streamFineRadius;\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 forkPosition;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 p = forkPosition;
        float stone = smoothstep(.0,.12,diffuseColor.r-diffuseColor.b);
        ${stream?'stone *= 1.-smoothstep(max(0.,streamFineRadius-800.),max(1.,streamFineRadius),abs(p.z-streamObserverZ));':''}
        if (stone > 0.) {
          float bedding = p.y + 0.08*p.x + 9.0*sin(p.z*.007) + 4.0*sin(p.x*.024+p.z*.012);
          float layer = smoothstep(.28,.76,sin(bedding*.23+.8*sin(bedding*.7)));
          float throat = smoothstep(4700.,5550.,p.z)*(1.-smoothstep(-50.,170.,p.x));
          vec3 stratum = mix(vec3(.67,.61,.53),vec3(1.14,1.08,1.0),layer);
          stratum *= mix(vec3(1.),vec3(1.28,.76,.56),throat);
          diffuseColor.rgb *= mix(vec3(1.),stratum,stone);
        }
        ${biomes?`
        float wet = 1.-smoothstep(.008,.035,length(vColor.rgb-vec3(.036,.27,.36)));
        if (wet > 0.) {
          float wave = .5+.5*sin(p.x*.051+p.z*.019+1.6*sin(p.z*.026));
          float swell = .5+.5*sin(p.z*.007-p.x*.013);
          float resolve = 1.-smoothstep(900.,3500.,abs(p.z-streamObserverZ));
          diffuseColor.rgb *= mix(vec3(1.),vec3(.81,.89,.95)+
            vec3(.33,.24,.17)*swell+.14*wave*resolve,wet);
        }`:''}`)
  }
  const lamp=new T.DirectionalLight(0xffe0bf,1.8)
  lamp.position.set(-.5,1,-.6)
  land.add(lamp,new T.HemisphereLight(0xd4e9ff,0xc7997f,1.65))
  land.background=new T.Color(biomes ? 0x383337 : 0x242326)
  land.fog=new T.FogExp2(0x383337,.00033)
  let geometry:T.BufferGeometry,contacts:ReturnType<typeof indexForkSurface>
  let draws:ReturnType<typeof createForkDraw>,submitted=0,drawCalls=0
  let metrics:ReturnType<typeof buildForkMesh>['metrics']
  let worker:Worker|undefined,passage:ForkPassage='entry'
  function down(x:number,y:number,z:number){
    return (stream?.contact ?? contacts).below(probe.set(x*metres,y*metres,z*metres))
  }
  const reference=new T.Vector3()
  function altitude(x:number,y:number,z:number){
    probe.set(x*metres,y*metres,z*metres)
    // Smoothly carry cylinder-radial down into the basin's fixed down.
    // At the cylinder axis the reference stays vertical.
    const ramp=(value:number)=>{const t=Math.min(1,Math.max(0,value));return t*t*(3-2*t)}
    const blend=!regional&&passage==='entry'?ramp((3200-probe.z)/650)*ramp(Math.hypot(probe.x,probe.y)/24):0
    const angle=Math.atan2(probe.x,-probe.y)*blend
    reference.set(Math.sin(angle),-Math.cos(angle),0)
    return ((stream?stream.contact.below(probe):contacts.cast(probe,reference))?.gap??0)/metres
  }
  const floor=(x:number,z:number)=>-((stream?.contact ?? contacts).below(probe.set(position.x+x*metres,position.y,position.z+z*metres))?.gap??0)/metres
  const terrain:TerrainQuery={
    height:(x,z)=>position.y/metres+floor(x-position.x/metres,z-position.z/metres),
    surface:(x,z)=>terrain.height(x,z),
    isWater:(x,z)=>down(x,position.y/metres,z)?.water??false,
    agl:altitude,
    sampleMany(pairs,out){for(let i=0;i<pairs.length;i+=2)out[i/2]=terrain.height(pairs[i]!,pairs[i+1]!)},
    clearsHull:(x,y,z,r)=>(stream?.contact ?? contacts).clear(probe.set(x*metres,y*metres,z*metres),r*metres)
  }
  const flight:FlightSpace={model:'habitat',travelScale:habitatScale,
    move(p,x,y,z){p.x+=x;p.y+=y;p.z+=z},
    offset(p,v){v.x+=p.x;v.y+=p.y;v.z+=p.z},
    project:(p,out)=>out.set(p.x,p.y,p.z),frameAt:(_p,q)=>q.identity(),
    sweepSphere(a,b,r){
      const hit=(stream?.contact ?? contacts).sweep(probe.copy(a).multiplyScalar(metres),end.copy(b).multiplyScalar(metres),r*metres)
      if(hit)hit.point.divideScalar(metres)
      return hit
    }}
  function restart(_requested?:number){
    if(launchPoint && launchArm){
      position.copy(launchPoint);history=passageHistory(currentGates,launchArm.id)
    }else{
      passage=reverse?'exit':'entry';position.set(reverse?180:0,reverse?700:0,reverse?-1050:0)
    }
  }
  function launch(){
    const pilot=start(habitatLaunch)
    restart();pilot.x=position.x/metres;pilot.y=position.y/metres;pilot.z=position.z/metres
    if(returning){
      pilot.attitude.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI)
      pilot.hullPose.copy(pilot.attitude);pilot.direction.set(0,0,-1)
    }
    return pilot
  }
  function move(x:number,y:number,z:number,_time?:number,_vx?:number,_vz?:number){
    if(!field){
      probe.set(x*metres,y*metres,z*metres)
      stream?.tick(probe.z)
      history.move(position,probe);position.copy(probe)
      return
    }
    position.set(x*metres,y*metres,z*metres)
    const room=(id:ForkPassage)=>field.sample(position.x,position.y,position.z,id)
    if(room(passage)<0){
      const next=adjacent[passage].find(id=>room(id)>0)
      if(next)passage=next
    }
  }
  async function prime(progress:(done:number,total:number)=>void){
    progress(0,1)
    if(stream && launchPoint){
      position.copy(launchPoint)
      await stream.prime(position.z,progress)
      setGroundHeightSampler(floor)
      return
    }
    let water:Uint8Array
    if(workers){
      const request=network?await collectRegions(seed,[-1,0,1],requestRegion):representation
      const builder=new Worker(new URL('./rewriteFork.worker.ts',import.meta.url),{type:'module'})
      worker=builder
      try{
        const reply=await new Promise<MessageEvent>((resolve,reject)=>{
          builder.onmessage=resolve;builder.onerror=reject;builder.postMessage(request)
        })
        const data=reply.data
        geometry=new T.BufferGeometry()
        for(const key of ['position','normal','color'])geometry.setAttribute(key,new T.BufferAttribute(data[key],3))
        geometry.setIndex(new T.BufferAttribute(data.index,1));water=data.water;metrics=data.metrics
      }finally{builder.terminate();worker=undefined}
    }else{
      const built=network?regionalMesh(network):buildForkMesh(representation)
      geometry=built.geometry;water=built.water;metrics=built.metrics
    }
    if(network)fitRegionalApertures(gates,geometry)
    contacts=indexForkSurface(geometry,water)
    draws=createForkDraw(geometry,material)
    land.add(draws.group)
    setGroundHeightSampler(floor)
    progress(1,1)
  }
  function draw(renderer:T.WebGLRenderer,view:T.PerspectiveCamera){
    lens.copy(view,false)
    view.getWorldPosition(lens.position).multiplyScalar(metres).add(position)
    view.getWorldQuaternion(lens.quaternion)
    // Rebase and scale depth for the terrain pass; leave the aircraft lens intact.
    lens.near=Math.max(.001,Math.min(.5,((stream?.contact ?? contacts).below(lens.position)?.gap??.01)*.2))
    lens.far=14000;lens.updateProjectionMatrix()
    const auto=renderer.autoClear
    try{
      renderer.autoClear=false;renderer.clear();renderer.render(land,lens)
      submitted=renderer.info.render.triangles;drawCalls=renderer.info.render.calls
      renderer.clearDepth();renderer.render(scene,view)
    }finally{renderer.autoClear=auto}
  }
  function snapshot(){return {...(playtest?{terrainLens:{position:lens.position.toArray(),projection:lens.projectionMatrix.toArray(),view:lens.matrixWorldInverse.toArray()}}:{}),seed,representation:stream?'streaming':network?'regional':representation,passage,passages,
    ...(stream?{...history.snapshot(),stream:stream.stats()}:{}),
    ...(network?{...history.snapshot(),passages:network.passages.map(p=>p.id),repairAttempt:network.attempt}:{}),worldPosition:position.toArray(),metrics,submitted,drawCalls,parts:draws?.parts??0,drawIndexBytes:draws?.indexBytes??0}}
  function dispose(){stream?.reset();worker?.terminate();draws?.dispose();geometry?.dispose();material.dispose();setGroundHeightSampler(null)}
  window.addEventListener('pagehide',e=>{if(!e.persisted)dispose()})
  return {world:{seed,terrain,launchY:0,restart},flight,launch,move,draw,floor,prime,
    beforeMovement: stream ? (z:number)=>stream.beforeMovement(z*metres) : undefined,
    async prepareRestart(requested:number|undefined,progress:(done:number,total:number)=>void){restart(requested);if(stream){stream.reset();await stream.prime(position.z,progress)}else progress(1,1)},
    crashAt(hit:NonNullable<ReturnType<typeof start>['impact']>){
      return {point:hit.point.clone().addScaledVector(position,-1/metres),water:hit.water}
    },
    shadeJet(_c:number,_x:number,_z:number,key:T.Vector4){key.set(0,0,0,-1)},
    snapshot,stats:snapshot,setReduced(_value:boolean){},pauseStreaming(){},dispose}
}
