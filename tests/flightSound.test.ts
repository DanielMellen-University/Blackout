import { afterEach, expect, it, vi } from 'vitest'
import { flightSound, flightTone } from '../rebuild/flightSound'

it('keeps synthesis inputs finite, bounded and stable after repeated pause/resume',()=>{
  expect(flightTone(-1,false,false)).toEqual(flightTone(0,false,false))
  expect(flightTone(NaN,false,true)).toEqual(flightTone(0,false,true))
  expect(flightTone(Infinity,true,false)).toEqual(flightTone(0,true,false))
  expect(flightTone(1e10,true,true)).toEqual(flightTone(3000,true,true))
  for(const speed of [0,215,1000,2300,3000])for(const boost of [false,true])for(const inside of [false,true]){
    const p=flightTone(speed,boost,inside)
    expect(Object.values(p).every(Number.isFinite)).toBe(true)
    expect(p.motor).toBeGreaterThan(45)
    expect(p.motor).toBeLessThan(210)
    expect(p.harmonic).toBeGreaterThan(p.motor)
    expect(p.motorGain+p.airGain).toBeLessThan(.48)
    expect(p.rush).toBeGreaterThan(200)
  }
})

it('blends boost into the engine and damps the rush in the cockpit without changing engine pitch',()=>{
  const cruise=flightTone(1000,false,false),fast=flightTone(1600,true,false),cockpit=flightTone(1600,true,true)
  expect(fast.motor).toBeGreaterThan(cruise.motor)
  expect(fast.airGain).toBeGreaterThan(cruise.airGain)
  expect(cockpit.motor).toBe(fast.motor)
  expect(cockpit.airGain).toBeLessThan(fast.airGain)
  expect(cockpit.filter).toBeLessThan(fast.filter)
})

class DeferredAudio {
  state: AudioContextState='suspended'
  readonly sampleRate=32
  readonly currentTime=0
  readonly destination={}
  private pending: Array<()=>void>=[]
  private readonly node=()=>({connect:vi.fn()})
  private readonly param=()=>({value:0,setTargetAtTime:vi.fn()})
  createGain=()=>({...this.node(),gain:this.param()})
  createBiquadFilter=()=>({...this.node(),type:'',Q:this.param(),frequency:this.param()})
  createOscillator=()=>({...this.node(),type:'',frequency:this.param(),start:vi.fn()})
  createBuffer=(_channels:number,length:number)=>({getChannelData:()=>new Float32Array(length)})
  createBufferSource=()=>({...this.node(),start:vi.fn(),buffer:null,loop:false})
  resume=vi.fn(()=>new Promise<void>(resolve=>this.pending.push(()=>resolve())))
  suspend=vi.fn(async()=>{this.state='suspended'})
  opened(){
    this.state='running'
    for(const resolve of this.pending.splice(0))resolve()
  }
}

function flightAudioFixture(saved:boolean){
  vi.useFakeTimers()
  const audio=new DeferredAudio()
  const create=vi.fn(function(){return audio})
  vi.stubGlobal('AudioContext',create)
  vi.stubGlobal('window',{setTimeout,clearTimeout})
  vi.stubGlobal('localStorage',{getItem:()=>saved?'on':null,setItem:vi.fn()})
  const button={setAttribute:vi.fn(),addEventListener:vi.fn(),textContent:''} as unknown as HTMLButtonElement
  return {audio,create,sound:flightSound(button)}
}
afterEach(()=>{
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it.each(['pausing','muting'] as const)('suspends audio that opens after %s',async(action)=>{
  const {audio,create,sound}=flightAudioFixture(true)
  sound.enter()
  expect(create).toHaveBeenCalledOnce()
  if(action==='pausing')sound.leave()
  else sound.toggle()
  expect(audio.state).toBe('suspended')
  audio.opened()
  await Promise.resolve()
  await vi.advanceTimersByTimeAsync(239)
  expect(audio.suspend).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(audio.suspend).toHaveBeenCalledOnce()
  expect(audio.state).toBe('suspended')
})

it('allocates nothing by default, and keeps one context for active flight after a quick pause',async()=>{
  const {audio,create,sound}=flightAudioFixture(false)
  sound.enter()
  expect(create).not.toHaveBeenCalled()
  sound.toggle()
  sound.leave()
  sound.enter()
  audio.opened()
  await vi.advanceTimersByTimeAsync(240)
  expect(create).toHaveBeenCalledOnce()
  expect(audio.suspend).not.toHaveBeenCalled()
  expect(audio.state).toBe('running')
})
