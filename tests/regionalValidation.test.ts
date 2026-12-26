import { arrivalGraph } from '../rebuild/regionalArrivals'
import { expect, it } from 'vitest'
import { boundedNetwork } from '../rebuild/regionalNetwork'
import { validateRegionalNetwork } from '../rebuild/regionalValidation'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('rejects blocked arms, missing distant exits and mismatched collars', () => {
  const world = boundedNetwork(219)
  expect(validateRegionalNetwork(world)).toEqual([])
  const arm = world.passages[0]!, original = arm.station
  arm.station = t => ({...original(t), radius: t===.5 ? 0 : original(t).radius})
  expect(validateRegionalNetwork(world)).toContain('Insufficient flight clearance '+arm.id)
  arm.station = t => {
    const station = original(t)
    station.center.x += 15
    return station
  }
  expect(validateRegionalNetwork(world).some(p=>p.startsWith('Mismatched collar'))).toBe(true)
  world.passages.pop()
  expect(validateRegionalNetwork(world).some(p=>p.startsWith('No onward route'))).toBe(true)
})

it('rejects a geometrically impossible turn despite paired collar coordinates and graph degree', () => {
  const world = boundedNetwork(219), arm = world.passages[0]!, original = arm.station
  arm.station = t => {
    const station = original(t)
    station.center.x += 1800*Math.sin(Math.PI*t)
    return station
  }
  const problems=validateRegionalNetwork(world)
  expect(problems.some(p=>p.startsWith('Unflyable opening turn'))).toBe(true)
  expect(problems.some(p=>p.startsWith('Mismatched collar'))).toBe(false)
})

it('rejects an intact symbolic cycle when rock closes both approaches to the distant exit', () => {
  const world=boundedNetwork(219)
  const before=arrivalGraph(world)
  for(const lane of ['upper','lower']){
    const arm=world.passages.find(p=>p.id==='1/back/'+lane)!
    const original=arm.station
    arm.station=t=>({...original(t),radius:t===.5?0:original(t).radius})
  }
  expect(arrivalGraph(world)).toEqual(before)
  const problems=validateRegionalNetwork(world)
  expect(problems).toContain('No onward route to front from '+JSON.stringify(['-1/back/lower','junction/-1']))
})
