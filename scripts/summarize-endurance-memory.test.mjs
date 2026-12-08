// Run with: node --test scripts/summarize-endurance-memory.test.mjs
// (not yet wired into npm test, which lists its node --test files explicitly).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = fileURLToPath(new URL('..', import.meta.url))
const script = join(repoRoot, 'scripts', 'summarize-endurance-memory.mjs')

// Build a synthetic review-endurance.mjs flight record: samples every 5
// simulated seconds, heap growing linearly from startMB to endMB.
function makeFlight({ seed = 1337, duration = 900, startMB = 100, endMB = 190, errors = [], withPictures = true } = {}) {
  const samples = []
  for (let seconds = 0; seconds <= duration; seconds += 5) {
    const heapMB = startMB + ((endMB - startMB) * seconds) / duration
    samples.push({
      seconds, seed, course: 'free-flight', ratio: 1, paused: false, playing: true,
      status: 'flying', onGround: false, agl: 450,
      position: [18000 + seconds * 160, 5000, 35000], velocity: [160, 0, 0],
      weather: { id: 'clear' }, heapBytes: Math.round(heapMB * 1_000_000),
      geometries: 1200, textures: 4,
      streaming: { loaded: 800, pending: 300, inFlight: 0, ready: 16 },
    })
  }
  const pictures = []
  if (withPictures) {
    for (let minute = 0; minute * 60 <= duration; minute++) {
      for (const mode of ['chase', 'cockpit']) {
        pictures.push({ file: `${seed}-${minute * 60}s-${mode}.png`, sample: samples.findIndex((s) => s.seconds >= minute * 60) })
      }
    }
  }
  return { seed, duration, hookSha256: '00', servedSourceCommit: 'test', method: 'synthetic fixture',
    wallSeconds: duration + 30, errors, pictures, samples, final: samples.at(-1) }
}

async function writeFlight(t, flight, name = '1337.json') {
  const dir = await mkdtemp(join(tmpdir(), 'blackout-endurance-memory-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const file = join(dir, name)
  await writeFile(file, JSON.stringify(flight))
  return { dir, file }
}

function runSummarize(file, args = []) {
  return spawnSync(process.execPath, [script, file, ...args], { encoding: 'utf8' })
}

test('passes a complete 900s seed-1337 flight and reports the heap trend', async (t) => {
  const { dir, file } = await writeFlight(t, makeFlight())
  const result = runSummarize(file)
  assert.equal(result.status, 0, result.stderr)
  const summary = JSON.parse(await readFile(join(dir, '1337-memory-summary.json'), 'utf8'))
  assert.equal(summary.seed, 1337)
  assert.equal(summary.durationSeconds, 900)
  assert.equal(summary.minutes.length, 16)
  assert.equal(summary.minutes[0].heapMB, 100)
  assert.equal(summary.minutes[15].heapMB, 190)
  assert.equal(summary.heap.startMB, 100)
  assert.equal(summary.heap.endMB, 190)
  assert.equal(summary.heap.peakMB, 190)
  assert.equal(summary.heap.growthMB, 90)
  assert.ok(Math.abs(summary.heap.slopeMBPerMin - 6) < 0.01, `slope was ${summary.heap.slopeMBPerMin}`)
  assert.match(result.stdout, /00m .* heap +100\.0 MB/)
  assert.match(result.stdout, /slope 6\.00 MB\/min/)
})

// A separate final reading after the last scheduled mark, as the runner can
// write when the loop ends between 5 s ticks.
function withTrailingSample(flight, seconds = 901, heapMB = 191) {
  const last = flight.samples.at(-1)
  const trailing = { ...last, seconds, heapBytes: Math.round(heapMB * 1_000_000) }
  flight.samples.push(trailing)
  flight.final = trailing
  return flight
}

test('a separate 901s final sample keeps 16 minute marks and 32 stills', async (t) => {
  const { dir, file } = await writeFlight(t, withTrailingSample(makeFlight()))
  const result = runSummarize(file)
  assert.equal(result.status, 0, result.stderr)
  const summary = JSON.parse(await readFile(join(dir, '1337-memory-summary.json'), 'utf8'))
  assert.equal(summary.minutes.length, 16)
  assert.equal(summary.minutes.at(-1).seconds, 900)
  assert.equal(summary.finalSample.seconds, 901)
  assert.equal(summary.finalSample.heapMB, 191)
  assert.equal(summary.heap.endMB, 191)
  assert.equal(summary.heap.growthMB, 91)
})

test('finalSample is null when the last sample is a scheduled mark', async (t) => {
  const { dir, file } = await writeFlight(t, makeFlight())
  assert.equal(runSummarize(file).status, 0)
  const summary = JSON.parse(await readFile(join(dir, '1337-memory-summary.json'), 'utf8'))
  assert.equal(summary.finalSample, null)
})

test('reports a heap spike that falls between minute rows as the peak', async (t) => {
  const flight = makeFlight()
  const spike = flight.samples.find((s) => s.seconds === 485)
  spike.heapBytes = 400_000_000
  const { dir, file } = await writeFlight(t, flight)
  const result = runSummarize(file)
  assert.equal(result.status, 0, result.stderr)
  const summary = JSON.parse(await readFile(join(dir, '1337-memory-summary.json'), 'utf8'))
  assert.equal(summary.heap.peakMB, 400)
  assert.equal(summary.heap.peakSeconds, 485)
  assert.equal(summary.heap.peakBetweenMinuteRows, true)
  assert.equal(summary.heap.endMB, 190)
  assert.ok(summary.minutes.every((m) => m.heapMB < 400))
})

test('a peak on a minute row is not flagged as between rows', async (t) => {
  const { dir, file } = await writeFlight(t, makeFlight())
  assert.equal(runSummarize(file).status, 0)
  const summary = JSON.parse(await readFile(join(dir, '1337-memory-summary.json'), 'utf8'))
  assert.equal(summary.heap.peakSeconds, 900)
  assert.equal(summary.heap.peakBetweenMinuteRows, false)
})

test('stdout names the peak time, the off-row note and the trailing sample', async (t) => {
  const flight = withTrailingSample(makeFlight())
  flight.samples.find((s) => s.seconds === 485).heapBytes = 400_000_000
  const { file } = await writeFlight(t, flight)
  const result = runSummarize(file)
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /peak 400\.0 MB at 485\.0s/)
  assert.match(result.stdout, /note: the heap peak at 485\.0s falls between minute rows/)
  assert.match(result.stdout, /final sample 901\.0s heap 191\.0 MB/)
})

test('a trailing sample does not excuse a missing still', async (t) => {
  const flight = withTrailingSample(makeFlight())
  flight.pictures.pop()
  const { file } = await writeFlight(t, flight)
  const result = runSummarize(file)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /expected 32 stills \(16 minute marks x chase\/cockpit\), found 31/)
})

test('a trailing sample does not excuse a misplaced still', async (t) => {
  const flight = withTrailingSample(makeFlight())
  flight.pictures[31].file = '1337-901s-cockpit.png'
  const { file } = await writeFlight(t, flight)
  const result = runSummarize(file)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /picture 31 is 1337-901s-cockpit\.png/)
})

test('accepts a short flight when --min-seconds matches it (smoke baseline)', async (t) => {
  const { dir, file } = await writeFlight(t, makeFlight({ duration: 60, endMB: 106 }))
  const result = runSummarize(file, ['--min-seconds', '60'])
  assert.equal(result.status, 0, result.stderr)
  const summary = JSON.parse(await readFile(join(dir, '1337-memory-summary.json'), 'utf8'))
  assert.equal(summary.minutes.length, 2)
  assert.ok(Math.abs(summary.heap.slopeMBPerMin - 6) < 0.01)
})

test('rejects a short flight against the 900s default', async (t) => {
  const { file } = await writeFlight(t, makeFlight({ duration: 600 }))
  const result = runSummarize(file)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /600\.0 simulated seconds, under the 900s minimum/)
})

test('rejects a flight with errors', async (t) => {
  const { file } = await writeFlight(t, makeFlight({ errors: ['Browser page crashed'] }))
  const result = runSummarize(file)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /1 error\(s\): Browser page crashed/)
})

test('rejects the wrong seed', async (t) => {
  const { file } = await writeFlight(t, makeFlight({ seed: 73 }), '73.json')
  const result = runSummarize(file)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /seed is 73, expected 1337/)
})

test('rejects samples without a usable heap reading', async (t) => {
  const flight = makeFlight()
  delete flight.samples[10].heapBytes
  const { file } = await writeFlight(t, flight)
  const result = runSummarize(file)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /sample 10 has no usable heapBytes/)
})

test('rejects a stills cadence mismatch', async (t) => {
  const flight = makeFlight()
  flight.pictures[3].file = '1337-999s-cockpit.png'
  const { file } = await writeFlight(t, flight)
  const result = runSummarize(file)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /picture 3 is 1337-999s-cockpit\.png/)
})

test('missing input exits 2 with a readable error', (t) => {
  const result = runSummarize(join(repoRoot, 'does-not-exist-1337.json'))
  assert.equal(result.status, 2)
  assert.match(result.stderr, /cannot read flight record/)
  assert.doesNotMatch(result.stderr, /at file:\/\//)
})

test('malformed JSON exits 2 without a stack trace', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'blackout-endurance-memory-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const file = join(dir, 'bad.json')
  await writeFile(file, '{not json')
  const result = runSummarize(file)
  assert.equal(result.status, 2)
  assert.match(result.stderr, /cannot read flight record/)
  assert.doesNotMatch(result.stderr, /at file:\/\//)
})
