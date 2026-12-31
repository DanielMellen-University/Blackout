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
