import { describe,expect,it } from 'vitest'
import { circumference } from '../rebuild/cylinderCoordinates'
import { createCylinderTerrain } from '../rebuild/cylinderTerrain'
import { createTubeProfile } from '../rebuild/cylinderTubeProfile'
import { activateTubeTile,buildTubeTile,buildTubeTileData,createTubeWindow,tubeTileSpan } from '../rebuild/cylinderTubeTiles'
import { createTubeTilePrefetch } from '../rebuild/cylinderTubeTilePrefetch'
import { tubeTileBuffers,type TubeTileSpec,type TubeWorkerInput,type TubeWorkerOutput } from '../rebuild/cylinderTubeWorkerProtocol'

function mockPort(){
  const messages:TubeWorkerInput[]=[]
  let stops=0
  const port={
    postMessage(message:TubeWorkerInput){messages.push(message)},terminate(){stops++},
    onmessage:null as ((event:MessageEvent<TubeWorkerOutput>)=>void)|null,
    onmessageerror:null as ((event:MessageEvent)=>void)|null,
    onerror:null as ((event:Event)=>void)|null
  }
  const deliver=(reply:TubeWorkerOutput)=>port.onmessage?.({data:reply} as MessageEvent<TubeWorkerOutput>)
  return {port,messages,get stops(){return stops},deliver}
}

describe('streamed tube worker packets',()=>{
  it('uses the same quantized source data and collision triangles after ownership transfer',()=>{
    for(const [seed,id,dense,stitch]of [[616,-2,false,[false,false]],[43819,6,true,[false,true]]]as const){
      const p=createTubeProfile(seed,'twist'),f=createCylinderTerrain(seed)
      const parts=buildTubeTileData(p,f,id,dense,stitch),out=structuredClone(parts,{transfer:tubeTileBuffers(parts)})
      expect(parts.lattice.rock.byteLength).toBe(0)
      expect(parts.shore.waterFaces.byteLength).toBe(0)
      const old=buildTubeTile(p,createCylinderTerrain(seed),id,dense,stitch),incoming=activateTubeTile(p,out)
      const {signed:discardSign,faces:discardFaces,...oldData}=old.lattice
      expect(out.lattice).toEqual(oldData)
      expect(out.shore).toEqual(old.shore)
      expect(out.landEdges).toEqual(old.landEdges);expect(out.waterEdges).toEqual(old.waterEdges)
      for(let i=0;i<96;i++){
        const u=circumference*(i+.296)/96,z=(id+.14+.71*(i%7)/7)*tubeTileSpan
        expect(incoming.surface.cast(u,z)).toEqual(old.surface.cast(u,z))
        expect(incoming.surface.cast(u,z,true)).toEqual(old.surface.cast(u,z,true))
      }
    }
  })
  it('prepares a real window shift, then synchronously fills a late one without accepting stale replies',()=>{
    const seed=616,p=createTubeProfile(seed,'twist'),f=createCylinderTerrain(seed),m=mockPort()
    const b=createTubeTilePrefetch(seed,'twist',()=>m.port)
    const w=createTubeWindow(p,f,.86*tubeTileSpan,{},1,null,b,true)
    const base=createTubeWindow(p,createCylinderTerrain(seed),.86*tubeTileSpan,{},1)
    function deliver(id:number){
      const last=m.messages.findLast(x=>x.type==='build'&&x.spec.id===id)
      if(last?.type!=='build')throw new Error('Missing pending tile '+id)
      const {spec,token}=last,data=buildTubeTileData(p,createCylinderTerrain(seed),id,spec.detailed,spec.stitch)
      m.deliver({type:'tile',token,data,buildMs:12})
    }
    w.maintain(.9*tubeTileSpan);base.maintain(.9*tubeTileSpan)
    expect(w.tile(2)).toBeUndefined()
    deliver(2)
    w.maintain(.96*tubeTileSpan);base.maintain(.96*tubeTileSpan)
    expect(b.stats().adopted).toBe(1)
    expect(w.stats().builds?.[0]).toMatchObject({id:2,source:'worker',needed:false,workerMs:12})
    w.maintain(1.04*tubeTileSpan);base.maintain(1.04*tubeTileSpan)
    expect(w.cast(13000,2.3*tubeTileSpan)).toEqual(base.cast(13000,2.3*tubeTileSpan))
    w.maintain(1.83*tubeTileSpan);base.maintain(1.83*tubeTileSpan)
    expect(b.stats().inFlight).toBe(3)
    w.maintain(2.02*tubeTileSpan);base.maintain(2.02*tubeTileSpan)
    expect(w.stats().builds?.[1]).toMatchObject({id:3,source:'sync',needed:true})
    expect(w.cast(19000,3.31*tubeTileSpan)).toEqual(base.cast(19000,3.31*tubeTileSpan))
    const saved=w.tile(3)
    deliver(3);w.maintain(2.04*tubeTileSpan)
    expect(w.tile(3)).toBe(saved)
    expect(b.stats()).toMatchObject({adopted:1,late:1,dropped:1})
    expect(w.stats().peak).toBeLessThanOrEqual(5)
    b.close()
    expect(m.stops).toBe(1)
  })
  it('prepares either rim early and only adopts it at the rolling threshold',()=>{
    for(const sign of [-1,1]){
      const p=createTubeProfile(616,'twist'),f=createCylinderTerrain(616),m=mockPort()
      const b=createTubeTilePrefetch(616,'twist',()=>m.port)
      const w=createTubeWindow(p,f,.5*tubeTileSpan,{},3,'follow',b,true)
      w.maintain(.5*tubeTileSpan,sign*240000)
      const job=m.messages[1],id=4*sign
      if(job?.type!=='build')throw new Error('Expected rim lookahead')
      expect(job.spec.id).toBe(id)
      m.deliver({type:'tile',token:job.token,data:buildTubeTileData(p,f,id),buildMs:12})
      w.maintain((.5+sign*.07)*tubeTileSpan,sign*240000)
      expect(w.tile(id)).toBeUndefined()
      w.maintain((.5+sign*.14)*tubeTileSpan,sign*240000)
      expect(w.stats().builds?.[0]).toMatchObject({id,source:'worker',needed:false})
      expect(b.stats().dropped).toBe(0)
      b.close()
    }
  })
  it('limits lookahead and can become permanently synchronous without changing tile identity',()=>{
    const m=mockPort(),b=createTubeTilePrefetch(73,'radius',()=>m.port)
    const spec=(id:number):TubeTileSpec=>({id,detailed:false,stitch:[false,false]})
    for(let i=0;i<37;i++)b.request(spec(i))
    expect(b.stats()).toMatchObject({requests:1,inFlight:0,queued:36,peakJobs:2})
    b.retain(35,39)
    const first=m.messages[1]
    if(first?.type!=='build')throw new Error('Expected first active job')
    const p=createTubeProfile(73,'radius'),f=createCylinderTerrain(73)
    m.deliver({type:'tile',token:first.token,data:buildTubeTileData(p,f,0),buildMs:1})
    expect(b.stats()).toMatchObject({requests:2,inFlight:36,queued:null,ready:null})
    m.deliver({type:'failed',token:2})
    expect(b.stats()).toMatchObject({enabled:false,cause:'error',inFlight:null})
    expect(b.request(spec(37))).toBe(false)
    const missing=createTubeTilePrefetch(73,'radius',()=>{throw Error('No Worker')})
    expect(missing.stats()).toMatchObject({enabled:false,cause:'unavailable'})
  })
  it('lets a staged consumer claim one packet and abandons a stalled worker once',async()=>{
    const m=mockPort(),b=createTubeTilePrefetch(616,'twist',()=>m.port)
    const spec=(id:number):TubeTileSpec=>({id,detailed:false,stitch:[false,false]})
    const result=b.waitFor(spec(0),100)
    expect(()=>b.waitFor(spec(2),100)).toThrow('Only one staged')
    const p=createTubeProfile(616,'twist'),f=createCylinderTerrain(616)
    m.deliver({type:'tile',token:1,data:buildTubeTileData(p,f,0),buildMs:2})
    expect((await result)?.data.id).toBe(0)
    expect(b.stats()).toMatchObject({adopted:1,queued:null,ready:null})
    expect(await b.waitFor(spec(2),10)).toBeNull()
    m.deliver({type:'tile',token:2,data:buildTubeTileData(p,f,2),buildMs:2})
    expect(b.stats()).toMatchObject({enabled:false,adopted:1,queued:null,ready:null})
    expect(m.stops).toBe(1)
  })
  it('can cooperatively stage a full deterministic core without a worker',async()=>{
    const p=createTubeProfile(43819,'twist'),f=createCylinderTerrain(43819),home=5.25*tubeTileSpan
    const added:number[]=[],progress:number[]=[]
    const w=createTubeWindow(p,f,home,{added:t=>added.push(t.id)},1,null,null,false,true)
    const ready=w.prepare((done,total)=>{expect(total).toBe(3);progress.push(done)})
    expect(added).toHaveLength(0);expect(progress).toEqual([0])
    expect(await ready).toEqual({worker:0,sync:3,total:3})
    expect(added).toEqual([4,5,6]);expect(progress).toEqual([0,1,2,3])
    const fresh=createTubeWindow(p,createCylinderTerrain(43819),home,{},1)
    for(let i=0;i<48;i++){
      const u=circumference*i/48
      expect(w.cast(u,home)).toEqual(fresh.cast(u,home))
    }
    await expect(w.prepare(()=>{})).rejects.toThrow('only be staged once')
  })
})
