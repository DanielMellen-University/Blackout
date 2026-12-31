import assert from 'node:assert/strict'
import {test} from 'vitest'
import { summarize } from '../scripts/release-flight-summary.mjs'

test('counts a section-boundary stall once and breaks disjoint slow streaks', () => {
  const summary = summarize({ start: 1, flyingAt: 3, warmUntil: 10,
    timestamps: [0, 10, 30, 80, 100, 140], sections: [
      { time: 15, label: 'fork' }, { time: 75, label: 'reveal' }, { time: 115, label: 'fork' }] })
  assert.equal(summary.overall.durationMs, 130)
  assert.equal(summary.overall.frames, 4)
  assert.equal(summary.overall.longestSlowMs, 130)
  assert.equal(summary.sections.reveal.worstMs, 50)
  assert.equal(summary.sections.fork.longestSlowMs, 40)
  assert.equal(summary.sections.fork.estimatedMissed60Hz, 1)
  assert.deepEqual(summary.missingSections, ['chamber','reversal','squeeze'])
})

test('rejects malformed clocks and section markers', () => {
  const record = { start: 0, flyingAt: 0, warmUntil: 0, timestamps: [0, 10, 20], sections: [] }
  for (const timestamps of [[Infinity,10,20], [0,10,10], [10,0,20], [0]]) {
    assert.throws(() => summarize({ ...record, timestamps }))
  }
  for (const sections of [[{ time: 21, label: 'fork' }], [{ time: 4, label: 'typo' }],
    [{ time: 5, label: 'fork' }, { time: 4, label: 'reveal' }]]) {
    assert.throws(() => summarize({ ...record, sections }))
  }
})
