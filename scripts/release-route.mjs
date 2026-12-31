import assert from 'node:assert/strict'

// Bounds in calibrated terrain metres, from the seed-219 gallery, slalom,
// return and boost-middle tapes. Crossing the remote middle collar also
// requires its actual passage history, independently of the position box.
export const routeId = 'seed219-cavern-circuit'
const bounds = {
  chamber: [[-3350,-400,-6000],[300,620,18000]],
  reveal: [[-2490,-175,4870],[-1230,150,5550]],
  fork: [[300,650,22900],[850,1150,25000]],
  reversal: [[-2450,-300,14800],[-950,220,16600]],
  squeeze: [[-1800,-200,9900],[-1260,190,13900]]
}
export function atLandmark(label, position) {
  const box = bounds[label]
  return !!box && Array.isArray(position) && position.length === 3 &&
    position.every((v,i) => Number.isFinite(v) && v >= box[0][i] && v <= box[1][i])
}
export function verifyRoute(report) {
  assert.equal(report.route, routeId, 'Wrong release route')
  assert(report.samples.length >= 2, 'Missing route samples')
  assert(report.samples.every(s => s.seed === 219 && s.camera === 'chase' &&
    Array.isArray(s.position) && s.position.length === 3 && s.position.every(Number.isFinite)), 'Invalid route or camera')
  for (const [index, mark] of report.sections.entries()) {
    if (mark.label === 'transit') continue
    const stop = report.sections[index + 1]?.time ?? report.timestamps.at(-1)
    assert(mark.seed === 219 && mark.camera === 'chase' && atLandmark(mark.label,mark.position), 'Misplaced marker: ' + mark.label)
    const rows = report.samples.filter(s => s.time >= mark.time && s.time < stop)
    assert(rows.length && rows.every(s => atLandmark(mark.label,s.position)), 'Flight outside marked section: ' + mark.label)
    if (mark.label === 'fork') assert(rows.some(s => s.crossed.includes('regional-stream-v1/219/3/4/middle')), 'Missing middle collar')
  }
}

export const markerCodes = {Digit1:'chamber',Digit2:'reveal',Digit3:'fork',Digit4:'reversal',Digit5:'squeeze',Digit0:'transit'}
export function verifyMarkerInput(report) {
  const held = new Set(), markers = []
  let last = -Infinity
  for (const key of report.input) {
    assert(Number.isFinite(key.time) && key.time >= last && key.time >= report.flyingAt &&
      key.time <= report.timestamps.at(-1) && key.trusted, 'Invalid keyboard event')
    last = key.time
    if (key.type === 'keydown') held.add(key.code)
    else { assert.equal(key.type,'keyup'); held.delete(key.code) }
    if (key.type === 'keydown' && key.alt && markerCodes[key.code]) {
      assert(held.has('AltLeft') || held.has('AltRight'), 'Missing Alt keydown')
      markers.push({time:key.time,label:markerCodes[key.code],keys:[...held].sort()})
    }
  }
  assert.deepEqual(report.sections.map(({time,label,keys})=>({time,label,keys})),markers,'Marker/input mismatch')
}
