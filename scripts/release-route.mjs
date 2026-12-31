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
// Look for ordered samples on both sides of an authored plane. Interpolate
// the crossing on the observed flight segment, in calibrated terrain metres.
function crosses(rows, axis, plane, accepts) {
  return rows.some((row,i) => {
    if (!i) return false
    const a = rows[i-1].position, b = row.position
    if (a[axis] === b[axis]) return false
    const t = (plane-a[axis])/(b[axis]-a[axis])
    return t > 0 && t <= 1 && accepts(a.map((v,j)=>v+t*(b[j]-v)),row)
  })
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
    const path = [mark,...rows]
    if (mark.label === 'reveal') {
      const bore = path.findIndex(s => s.position[0] >= -1760)
      assert(bore >= 0 && path.slice(bore+1).some(s=>s.position[0] <= -1940), 'Missing west gallery reveal')
    }
    if (mark.label === 'fork') {
      assert(crosses(path,2,24000,(_,s)=>s.crossed?.includes('regional-stream-v1/219/3/4/middle')),
        'Missing middle collar crossing')
    }
    if (mark.label === 'squeeze') {
      assert(crosses(path,2,11080,([x,y])=>Math.abs(x+1385)<=120 && Math.abs(y-52)<=80),
        'Missing slalom slot crossing')
    }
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

export function verifyFlightMotion(report) {
  let cruise = false, boost = false
  const segments = []
  for (let i = 1; i < report.samples.length; i++) {
    const a = report.samples[i-1], b = report.samples[i]
    const seconds = b.simSeconds - a.simSeconds
    assert(seconds > 0 && Number.isFinite(seconds), 'Invalid simulation clock')
    const speed = Math.hypot(...b.position.map((v,j) => v-a.position[j])) / seconds
    const boosted = a.keys.includes('ShiftLeft') || a.keys.includes('ShiftRight')
    if (!boosted && !a.keys.includes('Space') && Math.abs(speed - 300) <= 3) cruise = true
    if (boosted && Math.abs(speed - 500) <= 5) boost = true
    segments.push({start:a.time,end:b.time,speed,boosted,braking:a.keys.includes('Space'),dz:b.position[2]-a.position[2]})
  }
  assert(cruise && boost, 'Missing measured cruise or full boost displacement')
  function marked(label, predicate) {
    return report.sections.some((mark,i) => mark.label === label &&
      predicate(segments.filter(s => s.start >= mark.time && s.end <= (report.sections[i+1]?.time ?? Infinity))))
  }
  assert(marked('reversal', rows => rows.some((s,i) => Math.abs(s.dz)>10 &&
    rows.slice(i+1).some(t=>Math.sign(t.dz)===-Math.sign(s.dz) && Math.abs(t.dz)>10)) &&
    rows.some(s=>s.boosted)), 'Missing boost reversal')
  assert(marked('squeeze', rows => rows.some((s,i) => s.braking && i > 0 &&
    s.speed < rows[i-1].speed)), 'Missing manual braking at the squeeze')
}

export function verifySampledControls(report) {
  let i=0, previous=-Infinity
  const held=new Set()
  for (const row of report.samples) {
    assert(Number.isFinite(row.sampledAt) && row.sampledAt >= row.time && row.sampledAt >= previous,
      'Invalid sample observation time')
    previous=row.sampledAt
    while (i<report.input.length && report.input[i].time <= row.sampledAt) {
      const event=report.input[i++]
      if (event.type==='keydown') held.add(event.code)
      else held.delete(event.code)
    }
    assert.deepEqual(row.keys,[...held].sort(),'Sampled controls disagree with keyboard')
  }
  for (const mark of report.sections) {
    assert(Number.isFinite(mark.simSeconds),'Missing marker simulation time')
    const after=report.samples.findIndex(s=>s.sampledAt >= mark.time)
    const neighbors = after < 0 ? report.samples.slice(-1) : report.samples.slice(Math.max(0,after-1),after+1)
    assert(neighbors.length,'Missing marker observations')
    for (const row of neighbors) {
      const elapsed=row.simSeconds-mark.simSeconds
      assert(Number.isFinite(elapsed) && (row.sampledAt>=mark.time ? elapsed>=0 : elapsed<=0),'Marker clock mismatch')
      const distance=Math.hypot(...row.position.map((v,j)=>v-mark.position[j]))
      assert(distance<=500.01*Math.abs(elapsed)+0.05,'Marker position exceeds flight envelope')
      assert.equal(row.camera,mark.camera)
    }
  }
}
