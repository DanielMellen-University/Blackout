import { describe, expect, it } from 'vitest'
import { chooseEnergy, chooseRoute, createAttempt, recordStage, type OperationAttempt } from '../../src/systems/operation/attempt'
import { buildOperationPlan, stageSpec } from '../../src/systems/operation/plan'
import { createTranscript, type OperationTranscript } from '../../src/systems/operation/replay'
import {
  commitAttempt,
  emptyProgress,
  isProgress,
  loadProgress,
  loadProgressOrEmpty,
  memoryOperationStore,
  parseProgress,
  serializeProgress,
  toBest,
  writeProgress,
} from '../../src/systems/operation/save'
import type { FlightSample } from '../../src/systems/operation/samples'

function line(stage: 'ingress' | 'transit' | 'egress', route: 'valley' | 'ridge' | null, energy: 'conserve' | 'commit' | null): FlightSample[] {
  const spec = stageSpec(buildOperationPlan(42, route, energy), stage)
  return Array.from({ length: 11 }, (_, index) => ({
    t: index * 0.4,
    x: spec.lateralM,
    y: spec.altitudeM,
    z: index * (spec.endZ / 10),
    speed: 180,
    clearance: Math.max(50, spec.altitudeM - 200),
    airborne: true,
  }))
}

function finish(route: 'valley' | 'ridge' = 'valley'): OperationAttempt {
  let attempt = createAttempt(42)
  attempt = recordStage(attempt, line('ingress', null, null)).attempt
  attempt = chooseRoute(attempt, route).attempt
  attempt = recordStage(attempt, line('transit', route, null)).attempt
  attempt = chooseEnergy(attempt, 'conserve').attempt
  attempt = recordStage(attempt, line('egress', route, 'conserve')).attempt
  return attempt
}

function transcript(route: 'valley' | 'ridge' = 'valley'): OperationTranscript {
  const made = createTranscript(42, route, 'conserve', {
    ingress: line('ingress', null, null),
    transit: line('transit', route, null),
    egress: line('egress', route, 'conserve'),
  })
  if (!made) throw new Error('test transcript did not build')
  return made
}

function savedWithReplay() {
  return commitAttempt(emptyProgress(), finish('valley'), transcript('valley'))
}

describe('operation save robustness', () => {
  it('falls back to no saved progress when the stored document is corrupt JSON', () => {
    const store = memoryOperationStore('{"version":1,"best":')
    expect(loadProgress(store)).toBeNull()
    expect(loadProgressOrEmpty(store)).toEqual(emptyProgress())
  })

  it('falls back when a real saved document is truncated mid-transcript', () => {
    const text = serializeProgress(savedWithReplay())
    const cut = text.slice(0, Math.floor(text.length / 2))
    expect(parseProgress(cut)).toBeNull()
    expect(loadProgressOrEmpty(memoryOperationStore(cut))).toEqual(emptyProgress())
  })

  it('rejects an old version, a future version, and a missing version', () => {
    const good = savedWithReplay()
    expect(parseProgress(JSON.stringify({ ...good, version: 0 }))).toBeNull()
    expect(parseProgress(JSON.stringify({ ...good, version: 2 }))).toBeNull()
    const { version: _version, ...unversioned } = good
    expect(parseProgress(JSON.stringify(unversioned))).toBeNull()
  })

  it('rejects documents with missing fields', () => {
    const good = savedWithReplay()
    const { history: _history, ...noHistory } = good
    expect(parseProgress(JSON.stringify(noHistory))).toBeNull()
    expect(parseProgress(JSON.stringify({ ...good, best: { ...good.best, stages: undefined } }))).toBeNull()
    const attempt = finish()
    const { stages: _stages, ...noStages } = attempt
    expect(parseProgress(JSON.stringify({ ...good, active: noStages }))).toBeNull()
  })

  it('round-trips a real saved transcript through the store', () => {
    const store = memoryOperationStore()
    const saved = savedWithReplay()
    expect(writeProgress(store, saved)).toBe(true)
    const loaded = loadProgress(store)
    expect(loaded?.best?.score).toBe(saved.best?.score)
    expect(loaded?.best?.route).toBe('valley')
    expect(loaded?.replay?.route).toBe('valley')
    expect(loaded?.replay?.seed).toBe(42)
    expect(loaded?.history).toHaveLength(1)
    expect(parseProgress(serializeProgress(saved))).toEqual(saved)
    expect(isProgress(saved)).toBe(true)
  })

  it('writeProgress refuses invalid progress and keeps the good stored save', () => {
    const store = memoryOperationStore()
    const good = savedWithReplay()
    expect(writeProgress(store, good)).toBe(true)
    const badBest = { ...good, best: { ...good.best!, seed: -42 } }
    expect(isProgress(badBest)).toBe(false)
    expect(writeProgress(store, badBest)).toBe(false)
    expect(loadProgress(store)).toEqual(good)
    const badActive = { ...good, active: { ...good.active!, seed: 0 } }
    expect(writeProgress(store, badActive)).toBe(false)
    expect(loadProgress(store)).toEqual(good)
    const badReplay = structuredClone(good)
    badReplay.replay!.samples.transit[1]!.t = -1
    expect(writeProgress(store, badReplay)).toBe(false)
    expect(loadProgress(store)).toEqual(good)
  })

  it('a malformed replay is dropped but the valid best still saves', () => {
    const store = memoryOperationStore()
    const broken = transcript('valley')
    broken.samples.transit[1]!.t = -1
    const saved = commitAttempt(emptyProgress(), finish('valley'), broken)
    expect(saved.replay).toBeNull()
    expect(saved.best).toEqual(toBest(finish('valley')))
    expect(saved.history).toHaveLength(1)
    expect(parseProgress(serializeProgress(saved))).toEqual(saved)
    expect(writeProgress(store, saved)).toBe(true)
    expect(loadProgress(store)).toEqual(saved)
  })

  it('commitAttempt ignores an invalid attempt and leaves progress unchanged', () => {
    const before = savedWithReplay()
    const bad = { ...finish('ridge'), seed: 0 }
    expect(commitAttempt(before, bad)).toEqual(before)
    expect(commitAttempt(emptyProgress(), bad)).toEqual(emptyProgress())
  })

  it('a finish with a bad replay still records the new best and history', () => {
    const store = memoryOperationStore()
    const good = savedWithReplay()
    expect(writeProgress(store, good)).toBe(true)
    const broken = transcript('ridge')
    broken.samples.egress[1]!.t = -1
    const after = commitAttempt(good, finish('ridge'), broken)
    expect(after.replay).toBeNull()
    const ridgeScore = toBest(finish('ridge'))?.score ?? -Infinity
    expect(after.best?.score).toBe(Math.max(good.best!.score, ridgeScore))
    expect(after.history).toHaveLength(2)
    expect(parseProgress(serializeProgress(after))).toEqual(after)
    expect(writeProgress(store, after)).toBe(true)
    const loaded = loadProgress(store)
    expect(loaded).toEqual(after)
    expect(loaded?.replay).toBeNull()
    expect(loaded?.history).toHaveLength(2)
  })

  it('loadProgressOrEmpty falls back when the store throws', () => {
    const store = {
      read: () => { throw new Error('denied') },
      write: () => { throw new Error('full') },
    }
    expect(loadProgress(store)).toBeNull()
    expect(loadProgressOrEmpty(store)).toEqual(emptyProgress())
    expect(writeProgress(store, emptyProgress())).toBe(false)
  })
})
