import assert from 'node:assert/strict'
import {afterAll, test} from 'vitest'
import { summarize } from '../scripts/release-flight-summary.mjs'

if (process.env.GITHUB_ACTIONS === 'true') {
  afterAll(() => console.info('Completed release flight validation suite: releaseFlightSummary.test.ts'))
}

test('counts a section-boundary stall once and breaks disjoint slow streaks', () => {
  const summary = summarize({ start: 1, flyingAt: 3, warmUntil: 10,
    timestamps: [0, 10, 30, 80, 100, 140], sections: [
      { time: 15, label: 'fork' }, { time: 75, label: 'reveal' }, { time: 115, label: 'fork' }] })
  assert.equal(summary.overall.durationMs, 130)
  assert.equal(summary.overall.frames, 4)
  assert.equal(summary.overall.longestSlowMs, 130)
  assert.equal(summary.sections.reveal.worstMs, 50)
  assert.equal(summary.sections.fork.longestSlowMs, 40)
  assert.equal(summary.sections.fork.estimatedMissed60Hz, 1)
  assert.deepEqual(summary.missingSections, ['chamber','reversal','squeeze'])
})

test('rejects malformed clocks and section markers', () => {
  const record = { start: 0, flyingAt: 0, warmUntil: 0, timestamps: [0, 10, 20], sections: [] }
  for (const timestamps of [[Infinity,10,20], [0,10,10], [10,0,20], [0]]) {
    assert.throws(() => summarize({ ...record, timestamps }))
  }
  for (const sections of [[{ time: 21, label: 'fork' }], [{ time: 4, label: 'typo' }],
    [{ time: 5, label: 'fork' }, { time: 4, label: 'reveal' }]]) {
    assert.throws(() => summarize({ ...record, sections }))
  }
})

import { verifyBundle } from '../scripts/release-build-identity.mjs'
import { readFileSync } from 'node:fs'
const builds = JSON.parse(readFileSync(new URL('../docs/rewrite-release/builds.json', import.meta.url), 'utf8'))
test('requires the exact asset manifest and source commit of the selected build', () => {
  const {buildCommit, files} = builds.candidate
  assert.match(verifyBundle('candidate', buildCommit, files), /^[0-9a-f]{64}$/)
  const missing = {...files}
  delete missing['index.html']
  for (const wrong of [missing, {...files, extra: files['index.html']}, {...files, 'index.html': 'bad'}, builds.baseline.files]) {
    assert.throws(() => verifyBundle('candidate',buildCommit,wrong))
  }
  assert.throws(() => verifyBundle('candidate', builds.baseline.buildCommit, files))
})

import { rendererKind, verifyDevice } from '../scripts/release-device.mjs'
test('rejects software, unrecognized or mismatched hardware and buffer evidence', () => {
  const renderer = 'ANGLE (Intel, Intel Iris Xe Graphics, D3D11)'
  const device = {renderer, buffer:[1920,1080]}
  assert.equal(verifyDevice(device,'hardware',renderer),'hardware')
  for (const fake of ['ANGLE SwiftShader','Intel llvmpipe','Microsoft Basic Render Driver',null,'ANGLE']) {
    assert.throws(() => verifyDevice({...device,renderer:fake},'hardware',fake))
  }
  assert.throws(() => verifyDevice(device,'hardware','other renderer'))
  assert.throws(() => verifyDevice({...device,buffer:[1280,720]},'hardware',renderer))
  assert.equal(rendererKind('SwiftShader Device'),'software')
})

import { verifyRefresh } from '../scripts/release-device.mjs'
test('requires a measured focused 60 Hz refresh calibration on hardware', () => {
  const capture = {timestamps:Array.from({length:32},(_,i)=>i*1000/60),focused:true,visible:'visible'}
  assert(Math.abs(verifyRefresh(capture,'hardware') - 1000/60) < 0.01)
  for (const change of [{focused:false},{visible:'hidden'},{timestamps:[0,17]},
    {timestamps:capture.timestamps.map(t=>t/2)},{timestamps:capture.timestamps.map(()=>17)}]) {
    assert.throws(() => verifyRefresh({...capture,...change},'hardware'))
  }
})

import {verifySectionCoverage} from '../scripts/release-flight-summary.mjs'
function fullCoverage() {
  const stamps = Array.from({length: 1261}, (_,i) => 500*i)
  return {flyingAt:0,warmUntil:30000,timestamps:stamps,samples:stamps.map(time=>({time,simSeconds:time/1000,position:[0,0,time/10]})),
    sections:[{time:30000,label:'chamber'},{time:211000,label:'reveal'},{time:213000,label:'fork'},
      {time:216000,label:'reversal'},{time:219000,label:'squeeze'},{time:222000,label:'transit'}]}
}
test('requires a continuous three-minute chamber and multiple moving samples at every maneuver', () => {
  verifySectionCoverage(fullCoverage())
  for (const mutate of [
    (r: ReturnType<typeof fullCoverage>) => {r.sections.splice(2,1)},
    (r: ReturnType<typeof fullCoverage>) => {r.sections[1].time = 209999},
    (r: ReturnType<typeof fullCoverage>) => {r.sections[3].time = r.sections[2].time + 17},
    (r: ReturnType<typeof fullCoverage>) => {r.sections.splice(1,0,{time:90000,label:'transit'},{time:92000,label:'chamber'})},
    (r: ReturnType<typeof fullCoverage>) => {r.samples.forEach(s=>s.position=[0,0,0])},
    (r: ReturnType<typeof fullCoverage>) => {r.samples.forEach(s=>s.simSeconds /= 2)},
  ]) {
    const flight=fullCoverage(); mutate(flight)
    assert.throws(()=>verifySectionCoverage(flight))
  }
})

import { atLandmark, routeId, verifyRoute } from '../scripts/release-route.mjs'
test('rejects a right label on the wrong camera, route, seed or side of the gallery', () => {
  const state={time:1,position:[-1760,-49,5200],camera:'chase',seed:219}
  const record={route:routeId,timestamps:[0,1,2,3],samples:[state,{...state,time:2,position:[-1970,-49,5200]}],sections:[{...state,label:'reveal'}]}
  verifyRoute(record)
  assert(atLandmark('fork',[596,900,23997]))
  assert(!atLandmark('fork',[596,900,5200]))
  for (const change of [{route:'some route'},{samples:[{...state,camera:'orbit'},state]},
    {sections:[{...state,label:'fork'}]}, {samples:[state,{...state,seed:57}]},
    {samples:[state,{...state,position:[-1760,-49,7000]}]}]) assert.throws(()=>verifyRoute({...record,...change}))
})

test('requires travel through each marked landmark even when all samples lie inside its bounds', () => {
  const record = (label:string, points:number[][]) => {
    const samples = points.map((position,i)=>({position,time:i+1,camera:'chase',seed:219,crossed:['regional-stream-v1/219/3/4/middle']}))
    return {route:routeId,timestamps:[0,1,2,3],samples,sections:[{...samples[0],label}]}
  }
  verifyRoute(record('fork',[[596,900,23700],[596,900,24200]]))
  verifyRoute(record('squeeze',[[-1400,45,10980],[-1380,55,11160]]))
  for (const bad of [record('fork',[[596,900,24100],[596,900,24200]]),
    record('reveal',[[-1750,-49,5200],[-1765,-49,5200]]),
    record('squeeze',[[-1750,-80,10980],[-1750,-80,11160]])]) assert.throws(()=>verifyRoute(bad))
})

import { verifyFlightSamples } from '../scripts/release-device.mjs'
test('requires drawing and foreground evidence throughout the saved flight', () => {
  const row={time:0,focused:true,visible:'visible',phase:'flying',draws:2,triangles:9,buffer:[1920,1080]}
  const valid={errors:[],focusLosses:[],timestamps:[0,1000,2000],samples:[row,{...row,time:1000},{...row,time:2000}]}
  verifyFlightSamples(valid)
  for (const bad of [{draws:0},{triangles:0},{buffer:[960,540]},{focused:false},{phase:'impact'},{time:1500}]) {
    assert.throws(()=>verifyFlightSamples({...valid,samples:[row,{...valid.samples[1],...bad},valid.samples[2]]}))
  }
  assert.throws(()=>verifyFlightSamples({...valid,samples:[row,valid.samples[2]]}))
  assert.throws(()=>verifyFlightSamples({...valid,focusLosses:[{time:10}]}))
})

import {verifyMarkerInput} from '../scripts/release-route.mjs'
test('requires a marker to match physical modifier, digit, timestamp and held controls', () => {
  const key={time:1,type:'keydown',code:'AltLeft',alt:true,trusted:true}
  const digit={...key,time:2,code:'Digit2'}
  const mark={time:2,label:'reveal',keys:['AltLeft','Digit2']}
  const record={flyingAt:0,timestamps:[0,15],input:[key,digit],sections:[mark]}
  verifyMarkerInput(record)
  for (const bad of [{input:[digit]}, {input:[key,{...digit,trusted:false}]},
    {sections:[{...mark,time:3}]},{sections:[{...mark,keys:['ShiftLeft']}]},{sections:[{...mark,label:'fork'}]}]) {
    assert.throws(()=>verifyMarkerInput({...record,...bad}))
  }
})

import {verifyFlightMotion} from '../scripts/release-route.mjs'
test('validates actual travel at cruise and boost and a pilot braking through the squeeze', () => {
  const points=[0,300,800,600,900,1100,1200]
  const keys=[[],['ShiftLeft'],['ShiftLeft'],[],['Space'],['Space'],[]]
  const record={samples:points.map((z,i)=>({position:[0,0,z],simSeconds:i,time:1000*i,keys:keys[i]})),
    sections:[{time:1000,label:'reversal'},{time:3000,label:'squeeze'}]}
  verifyFlightMotion(record)
  for (const samples of [
    record.samples.map(s=>({...s,keys:[]})), record.samples.map(s=>({...s,position:[0,0,s.time*.3]})),
    record.samples.map(s=>({...s,simSeconds:0})),record.samples.map(s=>({...s,keys:s.keys.filter(k=>k!=='Space')}))
  ]) assert.throws(()=>verifyFlightMotion({...record,samples}))
})

import {verifyServedBundle} from '../scripts/release-build-identity.mjs'
test('rejects a missing or substituted served bundle even with a correct disk manifest', async () => {
  const {buildCommit,files}=builds.baseline
  for (const response of [new Response('',{status:404}),new Response('stale preview',{status:200})]) {
    await assert.rejects(verifyServedBundle('http://localhost/Blackout/','baseline',buildCommit,files,
      async () => response.clone()))
  }
})

import {verifyRehearsal} from '../scripts/release-rehearsal.mjs'
test('rejects replaying a diagnostic smoke as a hardware rehearsal', () => {
  assert.throws(()=>verifyRehearsal({protocol:'software-smoke'}))
  const {buildCommit,files}=builds.candidate
  const digest=verifyBundle('candidate',buildCommit,files)
  assert.throws(()=>verifyRehearsal({protocol:'rehearsal',hardware:{role:'candidate',buildCommit},
    manifest:files,manifestDigest:digest,servedDigest:digest,url:'http://127.0.0.1:5358/Blackout/',
    rendererMode:'hardware',device:{renderer:'SwiftShader',buffer:[1920,1080]}}), /renderer class/)
})

import {verifyPairIdentity} from '../scripts/release-rehearsal.mjs'
test('requires different builds, separate cold launches and matching hardware configuration', () => {
  const machine={cpu:'test',gpu:'test',driver:'test',memory:'dual',power:'AC',route:routeId,memoryGiB:16,expectedRenderer:'Intel Iris Xe'}
  const base={hardware:{...machine,role:'baseline'},processStart:100,timeOrigin:110,timestamps:[0,10],rendererMode:'hardware',
    manifestDigest:'a',route:routeId,device:{renderer:machine.expectedRenderer,agent:'Chrome test'}}
  const candidate={...base,hardware:{...machine,role:'candidate'},manifestDigest:'b',timeOrigin:210,processStart:200}
  verifyPairIdentity(base,candidate,machine,'hardware')
  for (const change of [{rendererMode:'software'}, {processStart:112},{manifestDigest:'a'},
    {hardware:{...candidate.hardware,power:'battery'}},{hardware:{...candidate.hardware,memoryGiB:8}},
    {device:{...candidate.device,agent:'different'}}]) assert.throws(()=>verifyPairIdentity(base,{...candidate,...change},machine,'hardware'))
})

import {verifyRounds} from '../scripts/release-flight-series.mjs'
test('refuses reused cold profiles, lost runs and unrelated rehearsal receipts', () => {
  const digests=['before','after']
  const rows=[1,2,3].map(round=>({round,protocol:'hardware',hardware:{role:'candidate'},
    processStart:round*100,navigationStart:round*100+1,timeOrigin:round*100+2,start:1,flyingAt:3,
    timestamps:[4,9],rehearsalDigests:digests}))
  assert.equal(verifyRounds(rows,'candidate',digests).length,3)
  for (const broken of [rows.slice(1),[rows[0],rows[0],rows[2]],[rows[0],{...rows[1],processStart:105},rows[2]],
    [rows[0],rows[1],{...rows[2],rehearsalDigests:['x','y']} ]]) {
    assert.throws(()=>verifyRounds(broken,'candidate',digests))
  }
})

import {verifySampledControls} from '../scripts/release-route.mjs'
test('rejects invented held controls and physically unreachable marker locations', () => {
  const row={time:0,sampledAt:1,simSeconds:0,position:[0,0,0],camera:'chase',keys:[] as string[]}
  const marker={time:500,simSeconds:0.5,position:[0,0,250],camera:'chase'}
  const record={input:[{time:30,type:'keydown',code:'ShiftLeft'}],sections:[marker],
    samples:[row,{...row,time:1000,sampledAt:1001,simSeconds:1,position:[0,0,500],keys:['ShiftLeft']}]}
  verifySampledControls(record)
  assert.throws(()=>verifySampledControls({...record,input:[]}))
  assert.throws(()=>verifySampledControls({...record,sections:[{...marker,position:[5000,0,0]}]}))
  assert.throws(()=>verifySampledControls({...record,sections:[{...marker,simSeconds:3}]}))
})
