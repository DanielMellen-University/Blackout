import assert from 'node:assert/strict'
import { verifyBundle } from './release-build-identity.mjs'
import { verifyDevice, verifyFlightSamples, verifyRefresh } from './release-device.mjs'
import { routeId, verifyMarkerInput, verifyRoute } from './release-route.mjs'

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
  verifyRoute(report)
  assert.equal(report.route,routeId)
  assert.deepEqual(report.sections.map(s => s.label),['chamber','transit'])
  const [begin,end] = report.sections
  assert(begin.position[2] >= -5851 && begin.position[2] < -4800, 'Wrong rehearsal launch landmark')
  assert(end.position[2] > begin.position[2] + 1, 'No forward flight between markers')
  assert(begin.keys.includes('ShiftLeft') && !end.keys.includes('ShiftLeft'), 'Missing pilot boost and release')
  assert(report.samples.filter(s=>s.time >= begin.time && s.time < end.time).length >= 2, 'Missing marked samples')
}
