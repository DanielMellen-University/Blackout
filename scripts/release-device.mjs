import assert from 'node:assert/strict'

export function rendererKind(renderer) {
  if (typeof renderer !== 'string') return 'unknown'
  if (/swiftshader|llvmpipe|softpipe|software|lavapipe|basic render|WARP\b/i.test(renderer)) return 'software'
  if (/Intel.*(?:Iris|Graphics|Arc)|AMD.*Radeon|Radeon.*Graphics|NVIDIA.*(?:GeForce|RTX)|Apple M\d/i.test(renderer)) return 'hardware'
  return 'unknown'
}

export function verifyDevice(device, mode, expectedRenderer) {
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
