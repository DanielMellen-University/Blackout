import { expect, it } from 'vitest'
import { createArchipelago } from '../rebuild/archipelago'
import { createGround, steps } from '../rebuild/inlet'
import { createTerrainStream } from '../rebuild/terrainStream'
import { address, fillTile, tileBank, tileBytes, tileCount, tileSide } from '../rebuild/terrainTiles'
import type { TileData, TileJob, TileResult } from '../rebuild/terrainTiles'

class Stub {
  job?:TileJob
  stopped=false
  onmessage?: (event:{data:TileResult})=>void
  onerror?: (event:{preventDefault():void})=>void
  postMessage(data:TileJob){
    if(this.job)throw Error('Duplicate dispatch')
    this.job=data
  }
  finish(data:TileData,ms=15){
    const job=this.job!
    this.job=undefined
    this.onmessage!({data:{...job,...data,ms}})
  }
  terminate(){this.stopped=true}
}
function harness(){
  const pool:Stub[]=[]
  const stream=createTerrainStream(()=>{
    const worker=new Stub()
    pool.push(worker)
    return worker as unknown as Worker
  })
  return {pool,stream}
}

it('reads the exact field across negative tile boundaries, including coast and hot rock',()=>{
  for(const [seed,step,i,j] of [[73,10,-1,0],[73,20,0,-1],[987654,10,-44,136],[3721,2560,-1,-1]]){
    const field=createArchipelago(seed)
    const key={step,x:i,z:j}
    const data=fillTile(field,key)
    const direct={height:0,zone:0,water:0}
    let mismatches=0
    for(let z=0;z<tileSide;z++)for(let x=0;x<tileSide;x++){
      const u=step*(i*tileSide+x),v=step*(j*tileSide+z)
      field.sample(u,v,direct)
      const n=address(u,v,step)
      if(n!==z*tileSide+x||data.heights[n]!==direct.height||data.zones[n]!==direct.zone||data.water[n]!==direct.water)mismatches++
    }
    expect(mismatches).toBe(0)
    if(seed===987654)expect(data.zones.some(zone=>zone<0)).toBe(true)
    if(step===2560)expect(data.heights.some(y=>y<0)).toBe(true)
  }
})

it('wraps a five by five bank without aliasing opposite edges or retaining an evicted last hit',()=>{
  const bank=tileBank(10)
  const tile={step:10,epoch:1,seed:1,ms:1,heights:new Float64Array(tileCount),zones:new Float32Array(tileCount),water:new Float32Array(tileCount)}
  for(let i=-3;i<=1;i++)for(let j=-2;j<=2;j++)bank.install({...tile,x:i,z:j})
  expect(bank.size).toBe(25)
  expect(bank.get(-1,-10)).toMatchObject({x:-1,z:-1})
  bank.install({...tile,x:4,z:-1})
  expect(bank.get(-1,-10)).toBeUndefined()
  expect(bank.get(5120,-10)).toMatchObject({x:4,z:-1})
  expect(bank.size).toBe(25)
  bank.clear()
  expect(bank.get(5120,-10)).toBeUndefined()
  expect(bank.size).toBe(0)
  expect((25*steps.length+3)*tileBytes).toBeLessThan(60_000_000)
})

it('starts only in flight, covers the forward edge first, and never issues the same request twice',()=>{
  const {stream,pool}=harness()
  stream.createWorld(73)
  expect(pool).toHaveLength(0)
  stream.tick(640,1150,0,3000)
  expect(pool).toHaveLength(3)
  expect(pool.some(s=>s.job!.step===10&&s.job!.z===1)).toBe(true)
  const initial=pool.map(w=>w.job)
  expect(stream.stats()).toMatchObject({inFlight:3,queued:222})
  stream.tick(640,1150,0,-3000)
  expect(pool.map(w=>w.job)).toEqual(initial)
  expect(stream.stats().queued).toBe(222)
  const keys=new Set<string>()
  const data={heights:new Float64Array(tileCount),zones:new Float32Array(tileCount),water:new Float32Array(tileCount)}
  for(let n=0;n<225;n++){
    const worker=pool[n%3]!
    const {step,x,z}=worker.job!
    keys.add([step,x,z].join(','))
    worker.finish(data,10+n)
  }
  expect(keys.size).toBe(225)
  expect(stream.stats()).toMatchObject({resident:225,inFlight:0,queued:0,finished:225,p95:228})
  stream.tick(670,1160,0,-3000)
  expect(stream.stats().inFlight).toBe(0)
  stream.tick(65280,500,-3000,0)
  expect(stream.stats().inFlight).toBe(3)
  stream.pause()
  for(const worker of pool)worker.finish(data)
  expect(stream.stats()).toMatchObject({queued:0,inFlight:0,finished:225})
})

it('never changes the 10 metre triangle query when real worker tiles arrive mid-flight',()=>{
  const {stream,pool}=harness()
  const cached=stream.createWorld(73),direct=createArchipelago(73)
  expect(cached.launchY).toBe(direct.launchY)
  const expected=createGround(73,direct)
  const point={height:0,zone:0,water:0},actual={height:0,zone:0,water:0}
  stream.tick(-180,-300,550,-800)
  const arrivals=pool.map(w=>[w,w.job!] as const)
  for(const [w,job] of arrivals){
    const x=(job.x*tileSide+49)*job.step,z=(job.z*tileSide+54)*job.step
    direct.sample(x,z,point)
    cached.sample!(x,z,actual,job.step)
    expect(actual).toEqual(point)
    const hits=stream.stats().hits
    w.finish(fillTile(direct,job))
    cached.sample!(x,z,actual,job.step)
    expect(actual).toEqual(point)
    expect(stream.stats().hits).toBe(hits+1)
    expect(cached.height(x+.125,z)).toBe(direct.height(x+.125,z))
    if(job.step!==10)continue
    const ground=createGround(73,cached)
    for(let i=-62;i<=80;i++){
      const u=x+9.8*i,v=z+3.2*i
      expect(ground(u,v)).toBe(expected(u,v))
    }
    expect(stream.stats().hits).toBeGreaterThan(hits+80)
  }
})

it('rejects stale worker replies on restart even if the same seed is reused',()=>{
  const {stream,pool}=harness()
  const old=stream.createWorld(73)
  stream.tick(500,500,0,1000)
  stream.createWorld(3721)
  const fresh=stream.createWorld(73)
  stream.tick(500,500,0,1000)
  const bad={heights:new Float64Array(tileCount).fill(999999),zones:new Float32Array(tileCount),water:new Float32Array(tileCount)}
  for(const w of pool)w.finish(bad)
  expect(stream.stats()).toMatchObject({resident:0,inFlight:3,finished:0})
  expect(fresh.height(500,500)).toBe(old.height(500,500))
  expect(stream.stats().misses).toBe(1)
  expect(pool).toHaveLength(3)
})

it('continues to serve correct ground if worker creation or execution is blocked',()=>{
  const blocked=createTerrainStream(()=>{throw Error('Workers disabled')})
  const field=blocked.createWorld(43819)
  blocked.tick(0,0,0,1000)
  expect(blocked.stats()).toMatchObject({disabled:true,inFlight:0,queued:0})
  const {pool,stream}=harness()
  const fallback=stream.createWorld(43819)
  stream.tick(0,0,0,1000)
  pool[0]!.onerror!({preventDefault(){}})
  expect(pool.every(w=>w.stopped)).toBe(true)
  expect(stream.stats()).toMatchObject({disabled:true,inFlight:0,queued:0})
  const actual=createArchipelago(43819).height(56000,-106000)
  expect(field.height(56000,-106000)).toBe(actual)
  expect(fallback.height(56000,-106000)).toBe(actual)
})
