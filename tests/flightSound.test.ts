import { expect, it } from 'vitest'
import { flightTone } from '../rebuild/flightSound'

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
