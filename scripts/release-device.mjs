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
