import assert from 'node:assert/strict'

export function rendererKind(renderer) {
  if (typeof renderer !== 'string') return 'unknown'
  if (/swiftshader|llvmpipe|softpipe|software|lavapipe|basic render|WARP\b/i.test(renderer)) return 'software'
  if (/Intel.*(?:Iris|Graphics|Arc)|AMD.*Radeon|Radeon.*Graphics|NVIDIA.*(?:GeForce|RTX)|Apple M\d/i.test(renderer)) return 'hardware'
  return 'unknown'
}

export function verifyDevice(device, mode, expectedRenderer) {
  assert(['hardware','software'].includes(mode),'Unknown renderer mode')
  assert.deepEqual(device.buffer, [1920, 1080], 'Wrong WebGL drawing buffer')
  assert.equal(rendererKind(device.renderer), mode, 'Unexpected renderer class')
  if (mode === 'hardware') {
    assert(expectedRenderer && device.renderer === expectedRenderer, 'Unexpected hardware renderer')
  }
  return mode
}

export function verifyRefresh(capture, mode) {
  const { timestamps, focused, visible } = capture
  assert(focused && visible === 'visible', 'Browser must be focused and visible')
  assert(timestamps.length >= 31 && timestamps.every(Number.isFinite), 'Missing refresh calibration')
  const intervals = timestamps.slice(1).map((time, i) => time - timestamps[i])
  assert(intervals.every(ms => ms > 0), 'Invalid refresh clock')
  intervals.sort((a,b) => a - b)
  const medianMs = intervals[Math.floor(intervals.length / 2)]
  if (mode === 'hardware') assert(Math.abs(medianMs - 1000/60) < 1, 'Reference refresh must be 60 Hz')
  return medianMs
}

export function verifyFlightSamples(report) {
  assert.deepEqual(report.errors, [], 'Browser errors during capture')
  assert.deepEqual(report.focusLosses, [], 'Focus lost during capture')
  assert(report.samples.length >= 2, 'Missing flight evidence')
  let previous = -Infinity
  const frames = new Set(report.timestamps)
  for (const row of report.samples) {
    assert(frames.has(row.time) && row.time > previous, 'Unmatched flight sample clock')
    assert(row.focused === true && row.visible === 'visible' && row.phase === 'flying', 'Invalid foreground flight')
    assert(Number.isInteger(row.draws) && row.draws > 0 && Number.isInteger(row.triangles) && row.triangles > 0, 'No terrain draws')
    assert.deepEqual(row.buffer,[1920,1080], 'Drawing buffer changed')
    previous = row.time
  }
  assert.equal(report.samples[0].time, report.timestamps[0], 'Missing initial sample')
  assert.equal(report.samples.at(-1).time, report.timestamps.at(-1), 'Missing final sample')
  // A stall may span seconds. Every available callback after one second must
  // include a sample, regardless of the duration between callbacks.
  const samples = new Set(report.samples.map(s => s.time))
  previous = report.timestamps[0]
  for (const time of report.timestamps) {
    assert(time - previous < 1000 || samples.has(time), 'Missing scheduled flight sample')
    if (samples.has(time)) previous = time
  }
}
