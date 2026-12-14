import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest'
import {prepareCylinderLaunch} from '../rebuild/cylinderLaunchPrep'
import {variedCylinderLaunch} from '../rebuild/cylinderLaunchSites'
import {createCylinderTerrain} from '../rebuild/cylinderTerrain'

const seed=387276917
const expected=variedCylinderLaunch(seed,createCylinderTerrain(seed))
type Reply='good'|'bad seed'|'invalid pose'|'error'|'messageerror'|'blocked'|'send throws'|'silent'
let reply:Reply
class MockWorker {
  static last:MockWorker
  onmessage:((event:{data:unknown})=>void)|null=null
  onerror:((event:{preventDefault:()=>void})=>void)|null=null
  onmessageerror:(()=>void)|null=null
  terminate=vi.fn()
  constructor(){
    if(reply==='blocked')throw Error('Workers unavailable')
    MockWorker.last=this
  }
  postMessage(value:number){
    if(reply==='send throws')throw Error('Unable to send')
    if(reply==='silent')return
    if(reply==='error')this.onerror?.({preventDefault:vi.fn()})
    else if(reply==='messageerror')this.onmessageerror?.()
    else this.onmessage?.({data:{seed:reply==='bad seed'?value-1:value,site:
      reply==='invalid pose'?{...expected,y:9e7}:expected}})
  }
}
function expectStopped(worker:MockWorker){
  expect(worker.terminate).toHaveBeenCalledTimes(1)
  expect(worker.onmessage).toBeNull()
  expect(worker.onerror).toBeNull()
  expect(worker.onmessageerror).toBeNull()
  expect(vi.getTimerCount()).toBe(0)
}

describe('one-shot opt-in launch worker',()=>{
  beforeEach(()=>{
    vi.useFakeTimers()
    vi.stubGlobal('Worker',MockWorker)
  })
  afterEach(()=>{
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })
  it.each(['good','bad seed','invalid pose','error','messageerror','send throws','silent'] as const)
  ('cleans up after %s and preserves the site',async which=>{
    reply=which
    const pending=prepareCylinderLaunch(seed)
    const worker=MockWorker.last
    if(which==='silent'){
      expect(worker.terminate).not.toHaveBeenCalled()
      await vi.advanceTimersByTimeAsync(1900)
    }
    const result=await pending
    expect(result.seed).toBe(seed)
    expect(result.fresh).toBe(false)
    expect(result.site).toEqual(expected)
    expectStopped(worker)
  })
  it('preserves the site on repeated workers-blocked and worker-off starts',async()=>{
    reply='blocked'
    for(const workers of [true,true,false]){
      const result=await prepareCylinderLaunch(seed,workers)
      expect(result.site).toEqual(expected)
      expect(vi.getTimerCount()).toBe(0)
    }
  })
  it('uses one fresh seed and avoids retaking equal draws',async()=>{
    const entropy=vi.fn((out:Uint32Array)=>{out[0]=616;return out})
    vi.stubGlobal('crypto',{getRandomValues:entropy})
    const result=await prepareCylinderLaunch(undefined,false)
    expect(entropy).toHaveBeenCalledTimes(2)
    expect(result.fresh).toBe(true)
    expect(result.seed).toBe(617)
    expect(result.site).toEqual(variedCylinderLaunch(617,createCylinderTerrain(617)))
  })
  it('terminates at once on abandonment without starting a second selection worker',async()=>{
    reply='silent'
    const controller=new AbortController()
    const pending=prepareCylinderLaunch(seed,true,controller.signal)
    const worker=MockWorker.last
    const result=expect(pending).rejects.toMatchObject({name:'AbortError'})
    controller.abort()
    expectStopped(worker)
    await result
    await expect(prepareCylinderLaunch(seed,true,controller.signal)).rejects.toMatchObject({name:'AbortError'})
    expect(MockWorker.last).toBe(worker)
  })
})
