// Run with: node --test scripts/lib/endurance-marks.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { peakSample, scheduledMinuteMarks } from './endurance-marks.mjs'

const every5 = (until, heap = () => 100) => {
  const samples = []
  for (let seconds = 0; seconds <= until; seconds += 5) samples.push({ seconds, heapBytes: heap(seconds) })
  return samples
}

test('takes the first sample at or after each scheduled minute mark', () => {
  const { marks, missing } = scheduledMinuteMarks(every5(120), 120)
  assert.equal(missing, null)
  assert.deepEqual(marks.map((m) => m.sample.seconds), [0, 60, 120])
  assert.deepEqual(marks.map((m) => m.minute), [0, 1, 2])
})

test('a trailing off-schedule sample does not add a mark', () => {
  const samples = [...every5(900), { seconds: 901, heapBytes: 100 }]
  const { marks } = scheduledMinuteMarks(samples, 901)
  assert.equal(marks.length, 16)
  assert.equal(marks.at(-1).sample.seconds, 900)
})

test('uses the next sample when the runner skipped a mark by a few seconds', () => {
  const samples = every5(180).filter((s) => s.seconds !== 60)
  const { marks } = scheduledMinuteMarks(samples, 180)
  assert.equal(marks[1].sample.seconds, 65)
})

test('reports the first mark that has no sample at or after it', () => {
  const { marks, missing } = scheduledMinuteMarks(every5(100), 130)
  assert.equal(missing, 120)
  assert.equal(marks.length, 2)
})

test('peakSample finds a spike between minute marks and keeps the first on ties', () => {
  const samples = every5(120, (s) => (s === 95 || s === 100 ? 500 : 100))
  assert.equal(peakSample(samples).seconds, 95)
  assert.equal(peakSample(samples).heapBytes, 500)
})
