import { Buffer } from 'node:buffer'
import { expect, it } from 'vitest'
import { circumference, cylinderColumns, cylinderStep } from '../rebuild/cylinderCoordinates'
import { createCylinderClipmap } from '../rebuild/cylinderClipmap'
import { createCylinderStream } from '../rebuild/cylinderStream'
import { createCylinderTerrain } from '../rebuild/cylinderTerrain'
import { buildCylinderTile,cylinderTileSide, type CylinderTile, type CylinderTileJob } from '../rebuild/cylinderTiles'

class WorkerStub {
  next?:CylinderTileJob
  stopped=false
  onmessage?:({data}:{data:CylinderTile})=>void
  onerror?:(event:{preventDefault():void})=>void
  postMessage(job:CylinderTileJob){
    if(this.next)throw Error('duplicate dispatch')
    this.next=job
  }
  deliver(data:Float32Array){
    const job=this.next!
    this.next=undefined
    this.onmessage?.({data:{...job,data,ms:2}})
  }
  terminate(){this.stopped=true}
}
function harness(now?:()=>number){
  const workers:WorkerStub[]=[]
  const stream=createCylinderStream(()=>{
    const w=new WorkerStub()
    workers.push(w)
    return w as unknown as Worker
  },now)
  return {stream,workers}
}

it('fetches periodic tiles near the player and returns the exact float32 surface samples',()=>{
  const {stream,workers}=harness(),field=createCylinderTerrain(73)
  stream.restart(73)
  expect(workers).toHaveLength(0)
  stream.tick(circumference-45,-130,1100,-850)
  expect(workers).toHaveLength(2)
  const out=new Float32Array(3)
  for(let i=0;i<24;i++){
    const worker=workers[i%2]!,job=worker.next
    if(!job)continue
    worker.deliver(buildCylinderTile(field,job,cylinderStep))
    const x=(job.x*cylinderTileSide+7)*job.stride-cylinderColumns
    const z=(job.z*cylinderTileSide+11)*job.stride
    expect(stream.sample(x,z,job.stride,out,0)).toBe(true)
    expect(out[0]).toBe(Math.fround(field.vertex(x,z)))
    expect(out[1]).toBe(Math.fround(field.aridity(x*cylinderStep,z*cylinderStep)))
    expect(out[2]).toBe(Math.fround(field.waterVertex(x,z)))
  }
  expect(stream.stats().hits).toBeGreaterThan(15)
})

it('discards older epochs on restart and stops cleanly if a worker fails',()=>{
  const {stream,workers}=harness()
  stream.restart(73);stream.tick(0,200,1000,0)
  const old=workers[0]!.next!
  stream.restart(43819);stream.restart(73);stream.tick(0,200,1000,0)
  const data=new Float32Array(cylinderTileSide*cylinderTileSide*3)
  workers[0]!.deliver(data)
  expect(workers[0]!.next!.epoch).not.toBe(old.epoch)
  expect(workers[0]!.next!.seed).toBe(73)
  expect(stream.stats()).toMatchObject({resident:0,finished:0})
  workers[0]!.onerror!({preventDefault(){}})
  expect(stream.stats()).toMatchObject({disabled:true,queued:0,jobs:0})
  expect(workers.every(w=>w.stopped)).toBe(true)
  expect(stream.sample(0,0,1,data,0)).toBe(false)
})

it('keeps worker tiles, messages and queues bounded along a high-speed route and repeated restarts',()=>{
  const {stream,workers}=harness()
  stream.restart(73)
  const tile=new Float32Array(cylinderTileSide*cylinderTileSide*3)
  for(let n=0;n<340;n++){
    if(n>0&&n%83===0)stream.restart(n)
    stream.tick((circumference-300+370*n)%circumference,1117*n,2400,1100)
    const active=workers.filter(w=>w.next).map(w=>w.next)
    if(active.length===2)expect(active[0]).not.toEqual(active[1])
    for(const worker of workers)if(worker.next)worker.deliver(tile)
    expect(stream.stats().queued).toBeLessThanOrEqual(40)
    expect(stream.stats().jobs).toBeLessThanOrEqual(2)
    expect(stream.stats().resident).toBeLessThanOrEqual(120)
    expect(stream.stats().bytes).toBeLessThanOrEqual(1474560)
  }
  stream.dispose()
  expect(stream.stats()).toMatchObject({resident:0,bytes:0,disabled:true,jobs:0})
})

it('produces identical clipmap buffers whether worker tiles arrive or the main thread must supply them',()=>{
  const {stream,workers}=harness()
  const cached=createCylinderClipmap(),direct=createCylinderClipmap(),field=createCylinderTerrain(3721)
  stream.restart(3721)
  const x=circumference-100,z=-460
  stream.tick(x,z,1700,1300)
  for(let i=0;i<40;i++){
    const worker=workers[i%2]!
    if(worker.next)worker.deliver(buildCylinderTile(field,worker.next,cylinderStep))
  }
  for(const [u,v] of [[x,z],[80,-220],[331,16],[18130,-4744],[-98359,71183]]){
    stream.tick(u,v,1700,1300)
    direct.move(field,u,v,false)
    cached.move(field,u,v,false,stream)
    for(let i=0;i<cached.rings.length;i++){
      const a=cached.rings[i]!.geometry,b=direct.rings[i]!.geometry
      for(const name of ['index','bed','grade','coarseBed','parentGrade']){
        const left=name==='index'?a.getIndex():a.getAttribute(name)
        const right=name==='index'?b.getIndex():b.getAttribute(name)
        const label=name+' at '+u+','+v+' ring '+i
        if(!left||!right)throw Error('missing '+label)
        expect(left.itemSize,label).toBe(right.itemSize)
        expect(left.array.constructor.name,label).toBe(right.array.constructor.name)
        const bytes=(array:ArrayBufferView)=>Buffer.from(array.buffer,array.byteOffset,array.byteLength)
        // Compare exact bytes, not boxed JS numbers across each 3D buffer.
        expect(bytes(left.array).equals(bytes(right.array)),label).toBe(true)
      }
    }
  }
  expect(stream.stats().hits).toBeGreaterThan(1000)
  expect(stream.stats().misses).toBeGreaterThan(1000)
  cached.dispose();direct.dispose();stream.dispose()
})
it('replaces a silent cylinder worker once without disrupting the healthy worker or accepting stale results',()=>{
  let time=0
  const {stream,workers}=harness(()=>time),data=new Float32Array(cylinderTileSide*cylinderTileSide*3)
  stream.restart(73)
  stream.tick(0,0,1000,0)
  for(time=250;time<=3500;time+=250){
    if(workers[1]!.next)workers[1]!.deliver(data)
    stream.tick(0,0,1000,0)
  }
  expect(workers).toHaveLength(3)
  expect(workers[0]!.stopped).toBe(true)
  expect(workers[1]!.stopped).toBe(false)
  expect(workers[2]!.next?.seed).toBe(73)
  const before=stream.stats().finished
  workers[0]!.deliver(data)
  workers[0]!.onerror?.({preventDefault(){}})
  expect(stream.stats()).toMatchObject({finished:before,disabled:false,workers:2,timeouts:1})
  workers[2]!.deliver(data)
  expect(stream.stats().finished).toBe(before+1)
  stream.dispose()
})

it('keeps worker replacement bounded and falls back if a replacement stays silent',()=>{
  let time=0
  const {stream,workers}=harness(()=>time)
  stream.restart(73);stream.tick(0,0,1000,0)
  for(time=250;time<=7250;time+=250)stream.tick(0,0,1000,0)
  expect(workers).toHaveLength(4)
  expect(workers.every(w=>w.stopped)).toBe(true)
  expect(stream.stats()).toMatchObject({disabled:true,workers:0,jobs:0,queued:0,timeouts:3})
  expect(stream.sample(0,0,1,new Float32Array(3),0)).toBe(false)
  stream.dispose()
})

it('does not punish paused or backgrounded workers for the time with no flight frames',()=>{
  let time=0
  const {stream,workers}=harness(()=>time)
  stream.restart(43819);stream.tick(0,0,1000,0)
  time=21000;stream.tick(0,0,1000,0)
  stream.pause()
  time=45000;stream.tick(0,0,1000,0)
  for(time=45250;time<=48000;time+=250)stream.tick(0,0,1000,0)
  expect(workers).toHaveLength(2)
  expect(stream.stats()).toMatchObject({disabled:false,workers:2,timeouts:0})
  stream.dispose()
})
it('predicts only awake terrain rings and resumes finer requests without a position change',()=>{
  const {stream,workers}=harness(),data=new Float32Array(cylinderTileSide*cylinderTileSide*3)
  stream.restart(73)
  stream.tick(0,200,2400,0,8)
  const consume=(rounds:number)=>{
    const steps:number[]=[]
    for(let n=0;n<rounds;n++)for(const worker of workers)if(worker.next){
      steps.push(worker.next.stride)
      worker.deliver(data)
    }
    return steps
  }
  const high=consume(7)
  expect(high.length).toBeGreaterThan(5)
  expect(high.every(stride=>stride>=8)).toBe(true)
  expect(stream.stats().strideFloor).toBe(8)
  stream.tick(0,200,2400,0,4)
  const preparing=consume(10)
  expect(preparing).toContain(4)
  expect(preparing.every(stride=>stride>=4)).toBe(true)
  stream.tick(0,200,2400,0,1)
  expect(consume(14)).toContain(1)
  expect(stream.stats().workers).toBe(2)
  stream.dispose()
})
