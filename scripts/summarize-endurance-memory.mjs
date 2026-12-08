// Summarize a 15-minute seed-1337 endurance flight into a memory trend.
//
// Input: one per-seed JSON written by scripts/review-endurance.mjs, e.g.
//   docs/reviews/endurance-11.045/real/1337.json
// Output: <input-dir>/<seed>-memory-summary.json plus a one-line-per-minute
// table on stdout. Rows are scheduled minute marks only. A separate trailing
// sample after the last mark (for example 901 s) is reported as finalSample
// and sets heap.endMB, but it adds no row and no still. heap.peakMB is the
// highest reading across every validated sample, with peakSeconds and a
// peakBetweenMinuteRows flag, so a spike between minute rows is not lost. Heap is Chrome's precise performance.memory reading
// (usedJSHeapSize), not process memory or VRAM. There is no forced GC and no
// post-quiescence acceptance here, so the output is a trend record, not a
// leak verdict: a rising heap over one flight does not prove a leak, and a
// flat heap does not prove there is none.
//
// Run with:
//   node scripts/summarize-endurance-memory.mjs docs/reviews/endurance-11.045/real/1337.json
// Options:
//   --output <file>        summary path (default: <input-dir>/<seed>-memory-summary.json)
//   --min-seconds <n>      required simulated flight seconds (default: 900)
//   --seed <n>             required world seed (default: 1337)
//
// Exit codes: 0 the flight is a complete 15-minute record, 1 the record
// fails validation (message on stderr, no summary written), 2 the input
// cannot be read or parsed.
import { readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { peakSample, scheduledMinuteMarks } from './lib/endurance-marks.mjs'

const DECIMAL_MB = 1_000_000

function fail(code, message) {
  console.error(`summarize-endurance-memory: ${message}`)
  process.exit(code)
}

function parseArgs(argv) {
  const options = { minSeconds: 900, seed: 1337, output: null, input: null }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--output') options.output = argv[++i]
    else if (arg === '--min-seconds') options.minSeconds = Number(argv[++i])
    else if (arg === '--seed') options.seed = Number(argv[++i])
    else if (arg.startsWith('--')) fail(2, `unknown option: ${arg}`)
    else if (!options.input) options.input = arg
    else fail(2, `unexpected argument: ${arg}`)
  }
  if (!options.input) fail(2, 'usage: summarize-endurance-memory.mjs <flight.json> [--output <file>] [--min-seconds <n>] [--seed <n>]')
  if (!Number.isFinite(options.minSeconds) || options.minSeconds <= 0) fail(2, '--min-seconds must be a positive number')
  if (!Number.isFinite(options.seed)) fail(2, '--seed must be a number')
  if (!options.output) options.output = join(dirname(options.input), `${options.seed}-memory-summary.json`)
  return options
}

function leastSquaresSlope(xs, ys) {
  const n = xs.length
  if (n < 2) return 0
  const meanX = xs.reduce((a, b) => a + b, 0) / n
  const meanY = ys.reduce((a, b) => a + b, 0) / n
  let num = 0
  let den = 0
  for (let i = 0; i < n; i++) {
    num += (xs[i] - meanX) * (ys[i] - meanY)
    den += (xs[i] - meanX) ** 2
  }
  return den === 0 ? 0 : num / den
}

const options = parseArgs(process.argv.slice(2))

let flight
try {
  flight = JSON.parse(await readFile(options.input, 'utf8'))
} catch (error) {
  fail(2, `cannot read flight record ${options.input} (${error.code || error.message})`)
}

const failValidation = (message) => fail(1, message)

if (flight.seed !== options.seed) failValidation(`seed is ${flight.seed}, expected ${options.seed}`)
if (!Array.isArray(flight.samples) || flight.samples.length === 0) failValidation('no samples in flight record')
if (Array.isArray(flight.errors) && flight.errors.length) failValidation(`flight has ${flight.errors.length} error(s): ${flight.errors[0]}`)
if (!flight.final || typeof flight.final.seconds !== 'number') failValidation('no final flight state in flight record')
const targetSeconds = typeof flight.duration === 'number' ? flight.duration : options.minSeconds
if (flight.final.seconds < options.minSeconds) {
  failValidation(`flight ran ${flight.final.seconds.toFixed(1)} simulated seconds, under the ${options.minSeconds}s minimum`)
}
if (flight.final.seconds < targetSeconds) failValidation(`flight ran ${flight.final.seconds.toFixed(1)}s, under its ${targetSeconds}s duration`)

let previousSeconds = -Infinity
for (const [i, sample] of flight.samples.entries()) {
  if (typeof sample.seconds !== 'number' || !Number.isFinite(sample.seconds)) failValidation(`sample ${i} has no numeric seconds`)
  if (sample.seconds < previousSeconds) failValidation(`samples are not in time order at index ${i}`)
  previousSeconds = sample.seconds
  if (sample.seed !== options.seed) failValidation(`sample ${i} seed is ${sample.seed}, expected ${options.seed}`)
  if (sample.course !== 'free-flight') failValidation(`sample ${i} course is ${sample.course}, expected free-flight`)
  if (sample.ratio !== 1) failValidation(`sample ${i} pixel ratio is ${sample.ratio}, expected 1`)
  if (sample.paused || !sample.playing) failValidation(`sample ${i} was paused or not playing`)
  if (typeof sample.heapBytes !== 'number' || !Number.isFinite(sample.heapBytes) || sample.heapBytes <= 0) {
    failValidation(`sample ${i} has no usable heapBytes`)
  }
}

// One row per scheduled minute mark of simulated flight, taking the first
// sample at or after each mark. A trailing sample that is off the schedule
// (for example a separate final reading at 901 s) is reported as finalSample
// and does not add a row or a still.
const { marks: scheduled, missing } = scheduledMinuteMarks(flight.samples, flight.final.seconds)
if (missing !== null) failValidation(`no sample at or after ${missing}s`)
const toRow = (minute, sample) => ({ minute, seconds: sample.seconds, heapMB: sample.heapBytes / DECIMAL_MB,
  geometries: sample.geometries ?? null, textures: sample.textures ?? null, streaming: sample.streaming ?? null })
const marks = scheduled.map(({ minute, sample }) => toRow(minute, sample))
const last = flight.samples.at(-1)
const finalSample = last.seconds === marks.at(-1).seconds ? null : toRow(last.seconds / 60, last)

// Picture cadence: the runner shoots chase and cockpit at every minute mark.
if (Array.isArray(flight.pictures)) {
  const expectedPictures = marks.length * 2
  if (flight.pictures.length !== expectedPictures) {
    failValidation(`expected ${expectedPictures} stills (${marks.length} minute marks x chase/cockpit), found ${flight.pictures.length}`)
  }
  for (const [i, picture] of flight.pictures.entries()) {
    const minute = Math.floor(i / 2) * 60
    const mode = i % 2 === 0 ? 'chase' : 'cockpit'
    if (!picture.file.endsWith(`-${minute}s-${mode}.png`)) {
      failValidation(`picture ${i} is ${picture.file}, expected a -${minute}s-${mode}.png still`)
    }
    const sampleSeconds = flight.samples[picture.sample]?.seconds
    if (typeof sampleSeconds !== 'number' || sampleSeconds < minute || sampleSeconds > minute + 12) {
      failValidation(`picture ${i} sample is at ${sampleSeconds}s, expected within ${minute}s to ${minute + 12}s`)
    }
  }
}

const heapMB = marks.map((m) => m.heapMB)
const peak = peakSample(flight.samples)
const peakMB = peak.heapBytes / DECIMAL_MB
const minutes = marks.map((m) => m.minute)
const summary = {
  input: basename(options.input),
  seed: options.seed,
  durationSeconds: targetSeconds,
  servedSourceCommit: flight.servedSourceCommit ?? null,
  method: 'Seed-1337 Free flight, controls-only pilot from scripts/browser-endurance-review.js; heap sampled from performance.memory at 5s intervals, one row per minute. No forced GC, so this is a trend record, not a leak test.',
  samples: flight.samples.length,
  wallSeconds: flight.wallSeconds ?? null,
  minutes: marks,
  finalSample,
  heap: {
    startMB: heapMB[0],
    endMB: last.heapBytes / DECIMAL_MB,
    peakMB,
    peakSeconds: peak.seconds,
    peakBetweenMinuteRows: !marks.some((m) => m.seconds === peak.seconds) && peakMB > Math.max(...heapMB),
    growthMB: last.heapBytes / DECIMAL_MB - heapMB[0],
    slopeMBPerMin: leastSquaresSlope(minutes, heapMB),
  },
  note: 'No FPS change is claimed. The real 15-minute Chrome/Intel GPU comparison is a separate pass; see docs/reviews/endurance-11.045/README.md.',
}
await writeFile(options.output, JSON.stringify(summary, null, 2) + '\n')
for (const mark of marks) {
  console.log(`${String(mark.minute).padStart(2, '0')}m ${mark.seconds.toFixed(1).padStart(7, ' ')}s heap ${mark.heapMB.toFixed(1).padStart(7, ' ')} MB geometries ${mark.geometries ?? '-'} textures ${mark.textures ?? '-'}`)
}
console.log(`heap start ${summary.heap.startMB.toFixed(1)} MB, end ${summary.heap.endMB.toFixed(1)} MB, peak ${summary.heap.peakMB.toFixed(1)} MB at ${summary.heap.peakSeconds.toFixed(1)}s, growth ${summary.heap.growthMB.toFixed(1)} MB, slope ${summary.heap.slopeMBPerMin.toFixed(2)} MB/min`)
if (summary.heap.peakBetweenMinuteRows) console.log(`note: the heap peak at ${summary.heap.peakSeconds.toFixed(1)}s falls between minute rows`)
if (finalSample) console.log(`final sample ${finalSample.seconds.toFixed(1)}s heap ${finalSample.heapMB.toFixed(1)} MB (after the last minute mark)`)
console.log(`SAVED ${options.output}`)
