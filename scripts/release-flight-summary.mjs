// Summarize consecutive real rAF timestamps. Boundary-spanning frames belong
// to the section in which they ended, so stalls cannot disappear at a marker.
import { verifyBundle } from './release-build-identity.mjs'
import { verifyDevice, verifyRefresh, verifyFlightSamples } from './release-device.mjs'
import { verifyRoute, verifySampledControls, verifyMarkerInput, verifyFlightMotion } from './release-route.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const requiredSections = ['chamber','reveal','fork','reversal','squeeze']

export function verifySectionCoverage(report) {
  assert(report.warmUntil - report.flyingAt >= 30000, 'Missing 30 second warmup')
  const end = report.timestamps.at(-1)
  assert(end - report.warmUntil >= 600000, 'Incomplete ten-minute flight')
  const covered = new Set()
  for (const [index, mark] of report.sections.entries()) {
    if (!requiredSections.includes(mark.label)) continue
    const start = Math.max(mark.time, report.warmUntil)
    const finish = Math.min(report.sections[index + 1]?.time ?? end, end)
    const frames = report.timestamps.filter(t => t >= start && t < finish)
    const samples = report.samples.filter(s => s.time >= start && s.time < finish)
    const chamberFlight = mark.label !== 'chamber' ||
      samples.length >= 2 && samples.at(-1).simSeconds - samples[0].simSeconds >= 180
    if (chamberFlight && finish - start >= (mark.label === 'chamber' ? 180000 : 1000) &&
      frames.length >= 3 && samples.length >= 2 &&
      samples.some(s => Math.hypot(...s.position.map((v,i) => v - samples[0].position[i])) > 1)) {
      covered.add(mark.label)
    }
  }
  for (const section of requiredSections) assert(covered.has(section), 'Incomplete section: ' + section)
}

export function summarize(report) {
  if (report.protocol === 'hardware') {
    const { hardware, manifest, manifestDigest } = report
    assert.equal(verifyBundle(hardware.role,hardware.buildCommit,manifest),manifestDigest)
    assert.equal(report.servedDigest,manifestDigest,'Served bundle mismatch')
    assert.equal(report.url,'http://127.0.0.1:5358/Blackout/','Unexpected Launch URL')
    verifyDevice(report.device,'hardware',hardware.expectedRenderer)
    verifyRefresh(report.refresh,'hardware')
    verifyFlightSamples(report)
    verifySectionCoverage(report)
    verifyRoute(report)
    verifyMarkerInput(report)
    verifySampledControls(report)
    verifyFlightMotion(report)
  }
  const budget = 1000 / 60
  const sections = new Map()
  const markers = report.sections
  const stamps = report.timestamps
  assert(stamps.length >= 2 && stamps.every(Number.isFinite), 'Invalid frame timestamps')
  assert(Number.isFinite(report.warmUntil) && report.warmUntil >= report.flyingAt, 'Invalid warmup')
  for (const [index, mark] of markers.entries()) {
    assert(['transit','chamber','reveal','fork','reversal','squeeze'].includes(mark.label), 'Unknown section')
    assert(Number.isFinite(mark.time) && mark.time >= report.flyingAt && mark.time <= stamps.at(-1) &&
      (!index || mark.time > markers[index - 1].time), 'Invalid section marker time')
  }
  let marker = 0, label = 'transit'
  for (let i = 1; i < report.timestamps.length; i++) {
    const previous = report.timestamps[i - 1], time = report.timestamps[i]
    assert(Number.isFinite(time) && time > previous, 'Invalid frame timestamp')
    if (previous < report.warmUntil) continue
    while (marker < markers.length && markers[marker].time <= time) label = markers[marker++].label
    const intervals = sections.get(label) ?? []
    intervals.push({ time, ms: time - previous })
    sections.set(label, intervals)
  }
  function stats(rows) {
    const sorted = rows.map(r => r.ms).sort((a,b) => a-b)
    const percentile = q => sorted[Math.ceil(q * sorted.length) - 1]
    let longestSlowMs = 0, streak = 0, previousEnd = -Infinity, missed = 0
    for (const { time, ms } of rows) {
      if (Math.abs(time - ms - previousEnd) > 0.01) streak = 0
      // Allow sub-millisecond timestamp rounding around a 60 Hz refresh.
      streak = ms > budget + 0.5 ? streak + ms : 0
      longestSlowMs = Math.max(longestSlowMs, streak)
      previousEnd = time
      missed += Math.max(0, Math.round(ms / budget) - 1)
    }
    const durationMs = sorted.reduce((a,b) => a+b, 0)
    return { frames: rows.length, durationMs, fps: 1000 * rows.length / durationMs,
      medianMs: percentile(.5), p95Ms: percentile(.95), p99Ms: percentile(.99),
      worstMs: sorted.at(-1), worstEnd: rows.reduce((a,b) => a.ms >= b.ms ? a : b).time,
      estimatedMissed60Hz: missed, longestSlowMs }
  }
  assert(sections.size, 'No warmed intervals')
  const all = [...sections.values()].flat().sort((a,b) => a.time-b.time)
  return { launchToFlightMs: report.flyingAt - report.start, overall: stats(all),
    sections: Object.fromEntries([...sections].map(([key,rows]) => [key, stats(rows)])),
    missingSections: ['chamber','reveal','fork','reversal','squeeze'].filter(key => !sections.has(key)) }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const diagnostic = args[0] === '--diagnostic'
  if (diagnostic) args.shift()
  assert(args.length, 'Provide a flight receipt')
  for (const file of args) {
    const report = JSON.parse(await readFile(file, 'utf8'))
    if (!diagnostic) assert.equal(report.protocol, 'hardware', 'Hardware receipt required')
    console.log(JSON.stringify({ file, ...summarize(report) }, null, 2))
  }
}
