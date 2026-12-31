import assert from 'node:assert/strict'
import { verifyBundle } from './release-build-identity.mjs'
import { verifyDevice, verifyFlightSamples, verifyRefresh } from './release-device.mjs'
import { routeId, verifySampledControls, verifyMarkerInput, verifyRoute } from './release-route.mjs'

export function verifyRehearsal(report) {
  assert.equal(report.protocol,'rehearsal')
  const { hardware, manifest, manifestDigest } = report
  assert.equal(verifyBundle(hardware.role,hardware.buildCommit,manifest),manifestDigest)
  assert.equal(report.servedDigest,manifestDigest)
  assert.equal(report.url,'http://127.0.0.1:5358/Blackout/')
  verifyDevice(report.device,report.rendererMode,hardware.expectedRenderer)
  verifyRefresh(report.refresh,report.rendererMode)
  verifyFlightSamples(report)
  verifyMarkerInput(report)
  verifySampledControls(report)
  verifyRoute(report)
  assert.equal(report.route,routeId)
  assert.deepEqual(report.sections.map(s => s.label),['chamber','transit'])
  const [begin,end] = report.sections
  assert(begin.position[2] >= -5851 && begin.position[2] < -4800, 'Wrong rehearsal launch landmark')
  assert(end.position[2] > begin.position[2] + 1, 'No forward flight between markers')
  assert(begin.keys.includes('ShiftLeft') && !end.keys.includes('ShiftLeft'), 'Missing pilot boost and release')
  assert(report.samples.filter(s=>s.time >= begin.time && s.time < end.time).length >= 2, 'Missing marked samples')
}

export function verifyPairIdentity(baseline, candidate, target, mode) {
  assert.equal(baseline.hardware.role,'baseline')
  assert.equal(candidate.hardware.role,'candidate')
  assert.notEqual(baseline.manifestDigest,candidate.manifestDigest,'Reused build')
  for (const report of [baseline,candidate]) {
    assert.equal(report.rendererMode,mode)
    assert.equal(report.route,routeId)
    for (const key of ['cpu','gpu','driver','memory','power','route']) {
      assert(typeof target[key] === 'string' && target[key].trim(), 'Missing machine field: '+key)
      assert.equal(report.hardware[key],target[key], 'Different '+key)
    }
    if (mode === 'hardware') {
      assert.equal(report.hardware.memoryGiB,16)
      assert.equal(target.memoryGiB,16)
      assert.equal(report.device.renderer,target.expectedRenderer)
    }
  }
  assert.equal(candidate.device.renderer,baseline.device.renderer)
  assert.equal(candidate.device.agent,baseline.device.agent)
  const first = baseline.processStart < candidate.processStart ? baseline : candidate
  const next = first === baseline ? candidate : baseline
  assert(first.timeOrigin + first.timestamps.at(-1) < next.processStart, 'Overlapping cold browser launches')
}
export function verifyRehearsalPair(baseline,candidate,target,mode) {
  verifyRehearsal(baseline)
  verifyRehearsal(candidate)
  verifyPairIdentity(baseline,candidate,target,mode)
}
