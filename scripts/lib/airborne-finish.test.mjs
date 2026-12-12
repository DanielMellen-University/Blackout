import assert from 'node:assert/strict'
import { test } from 'node:test'
import { expectedAirborneGates, passesAirborneFinish } from './airborne-finish.mjs'

const plan = { course: 'waterway-run', seed: 1337, gates: 12 }
const finish = {
  course: plan.course, seed: plan.seed, recordId: 'waterway-1337-test',
  status: 'ok', onGround: false, phase: 'complete', resultsOpen: true,
  impact: null, contact: null, next: 12, total: 12,
  gates: Array.from({ length: 12 }, () => ({ passed: true })),
  result: { courseId: 'waterway-1337-test', gatesTotal: 12, gatesCleared: 12 },
}

test('requires an independently specified generated gate count', () => {
  for (const n of ['8', '12', '20']) assert.equal(expectedAirborneGates(n), Number(n))
  for (const n of [undefined, '', 'five', '7', '12.5', '21']) assert.throws(() => expectedAirborneGates(n))
})

test('accepts a completed airborne run for the requested course, seed and gates', () => {
  assert.equal(passesAirborneFinish(finish, plan), true)
  for (const change of [{ course: 'desert-run' }, { seed: 42 }, { gates: 11 }]) {
    assert.equal(passesAirborneFinish(finish, { ...plan, ...change }), false)
  }
})

test('rejects incomplete progress, contact, failed and landed flights', () => {
  for (const change of [
    { next: 11 }, { total: 11 }, { gates: finish.gates.slice(1) },
    { gates: finish.gates.with(4, { passed: false }) }, { phase: 'running' },
    { phase: 'failed' }, { resultsOpen: false }, { result: null },
    { status: 'crashed' }, { status: 'landed' }, { onGround: true }, { onGround: undefined },
    { contact: { touch: 'ditch' } }, { impact: { surface: 'ground' } },
  ]) assert.equal(passesAirborneFinish({ ...finish, ...change }, plan), false, JSON.stringify(change))
})

test('rejects a stale, inconsistent or crashed result even if the final pose looks valid', () => {
  for (const change of [
    { courseId: 'older-record' }, { gatesTotal: 13 }, { gatesCleared: 11 },
    { endedByCrash: true }, { ditched: true },
  ]) {
    const result = { ...finish.result, ...change }
    assert.equal(passesAirborneFinish({ ...finish, result }, plan), false, JSON.stringify(change))
  }
})
