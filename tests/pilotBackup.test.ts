import { describe, expect, it } from 'vitest'
import {
  exportPilotBackup,
  importPilotBackup,
  parsePilotBackup,
  previewPilotBackupImport,
  type PilotBackupStorage,
} from '../src/core/PilotBackup'
import { serializeCourseHistory, type CourseHistory } from '../src/systems/ChallengeRun'

const COURSE = 'seed:42:desert:r32:custom:s2'
const OTHER = 'seed:1337:valley:r32:custom:s2'

function createStorage(entries: Record<string, string> = {}): PilotBackupStorage & { snapshot(): Record<string, string> } {
  const data = new Map(Object.entries(entries))
  return {
    get length(): number {
      return data.size
    },
    key(index: number): string | null {
      return [...data.keys()][index] ?? null
    },
    getItem(key: string): string | null {
      return data.get(key) ?? null
    },
    setItem(key: string, value: string): void {
      data.set(key, value)
    },
    removeItem(key: string): void {
      data.delete(key)
    },
    snapshot(): Record<string, string> {
      return Object.fromEntries(data)
    },
  }
}

function historyEntry(history: CourseHistory): string {
  return serializeCourseHistory(history)
}

function ghostEntry(score: number): string {
  return JSON.stringify({
    version: 1,
    worldGeneration: 7,
    score,
    samples: [0, 1, 2, 3, 1.5, 4, 5, 6],
  })
}

function seededStorage(courseId: string, records: { completionCount: number; bestTimeSec: number; best: number }): PilotBackupStorage & { snapshot(): Record<string, string> } {
  return createStorage({
    [`blackout.best.${courseId}`]: String(records.best),
    [`blackout.history.${courseId}`]: historyEntry({
      completionCount: records.completionCount,
      bestTimeSec: records.bestTimeSec,
    }),
  })
}

describe('pilot backup export', () => {
  it('collects best, history, streak, badges, trace, ghost, favorites, recents and the seeded manifest', () => {
    const storage = createStorage({
      [`blackout.best.${COURSE}`]: '50000',
      [`blackout.history.${COURSE}`]: historyEntry({
        completionCount: 3,
        bestTimeSec: 60.5,
        peakSpeedKts: 500,
      }),
      [`blackout.streak.${COURSE}`]: '4',
      [`blackout.badges.${COURSE}`]: JSON.stringify(['first-flight', 'gold-run']),
      [`blackout.trace.${COURSE}`]: JSON.stringify([12.5, 25.1]),
      [`blackout.ghost.${COURSE}`]: ghostEntry(50000),
      'blackout.course-favorites': JSON.stringify(['storm-run']),
      'blackout.course-recents': JSON.stringify(['range-sweep']),
      'blackout.seededRandomRecords.r32.s2': JSON.stringify([{ id: COURSE, touched: 1700 }]),
      'blackout.keyboardYaw': '0.5',
    })
    const backup = exportPilotBackup(storage, '2026-12-10T04:00:00.000Z')
    expect(backup.version).toBe(1)
    expect(backup.app).toBe('blackout')
    expect(backup.records.best[COURSE]).toBe(50000)
    expect(backup.records.history[COURSE]).toEqual({
      completionCount: 3,
      bestTimeSec: 60.5,
      peakSpeedKts: 500,
    })
    expect(backup.records.streak[COURSE]).toBe(4)
    expect(backup.records.badges[COURSE]).toEqual(['first-flight', 'gold-run'])
    expect(backup.records.trace[COURSE]).toEqual([12.5, 25.1])
    expect(backup.records.ghost[COURSE]).toBe(ghostEntry(50000))
    expect(backup.favorites).toEqual(['storm-run'])
    expect(backup.recents).toEqual(['range-sweep'])
    expect(backup.seededRandomRecords).toEqual([{ id: COURSE, touched: 1700 }])
    // Settings are not pilot records.
    expect(JSON.stringify(backup)).not.toContain('keyboardYaw')
  })

  it('skips corrupt records instead of failing the export', () => {
    const storage = createStorage({
      [`blackout.best.${COURSE}`]: 'not-a-score',
      [`blackout.history.${COURSE}`]: '{broken',
      [`blackout.best.${OTHER}`]: '12000',
    })
    const backup = exportPilotBackup(storage)
    expect(backup.records.best).toEqual({ [OTHER]: 12000 })
    expect(backup.records.history).toEqual({})
  })
})

describe('pilot backup round-trip', () => {
  it('round-trips through empty storage', () => {
    const source = seededStorage(COURSE, { completionCount: 3, bestTimeSec: 60.5, best: 50000 })
    source.setItem(`blackout.streak.${COURSE}`, '4')
    source.setItem(`blackout.badges.${COURSE}`, JSON.stringify(['first-flight', 'gold-run']))
    source.setItem(`blackout.trace.${COURSE}`, JSON.stringify([12.5, 25.1]))
    source.setItem(`blackout.ghost.${COURSE}`, ghostEntry(50000))
    source.setItem('blackout.course-favorites', JSON.stringify(['storm-run']))
    source.setItem('blackout.course-recents', JSON.stringify(['range-sweep']))
    const backup = exportPilotBackup(source)
    const target = createStorage()
    const result = importPilotBackup(target, JSON.stringify(backup))
    expect(result).toEqual({
      ok: true,
      summary: {
        coursesAdded: 1,
        coursesMerged: 0,
        coursesKept: 0,
        favoritesAdded: ['storm-run'],
        recentsAdded: ['range-sweep'],
        seededAdded: 0,
      },
    })
    const roundTripped = exportPilotBackup(target)
    expect(roundTripped.records).toEqual(backup.records)
    expect(roundTripped.favorites).toEqual(backup.favorites)
    expect(roundTripped.recents).toEqual(backup.recents)
  })

  it('an older backup preserves better local records', () => {
    const local = seededStorage(COURSE, { completionCount: 5, bestTimeSec: 55, best: 50000 })
    local.setItem(`blackout.badges.${COURSE}`, JSON.stringify(['first-flight']))
    local.setItem(`blackout.trace.${COURSE}`, JSON.stringify([11, 22]))
    local.setItem(`blackout.ghost.${COURSE}`, ghostEntry(50000))
    const older = exportPilotBackup(
      seededStorage(COURSE, { completionCount: 3, bestTimeSec: 60.5, best: 30000 }),
    )
    const preview = previewPilotBackupImport(local, JSON.stringify(older))
    expect(preview.ok).toBe(true)
    if (!preview.ok) return
    expect(preview.preview.courses).toEqual([{
      courseId: COURSE,
      bestLocal: 50000,
      bestImported: 30000,
      best: 'kept-local',
      history: 'merged',
    }])
    const result = importPilotBackup(local, JSON.stringify(older))
    expect(result.ok).toBe(true)
    const after = exportPilotBackup(local)
    expect(after.records.best[COURSE]).toBe(50000)
    expect(after.records.history[COURSE]?.bestTimeSec).toBe(55)
    // Completion counts take the max, never double-count an import.
    expect(after.records.history[COURSE]?.completionCount).toBe(5)
    expect(after.records.trace[COURSE]).toEqual([11, 22])
    expect(after.records.ghost[COURSE]).toBe(ghostEntry(50000))
  })

  it('a better backup wins the best score and brings its trace and ghost', () => {
    const local = seededStorage(COURSE, { completionCount: 2, bestTimeSec: 70, best: 50000 })
    local.setItem(`blackout.trace.${COURSE}`, JSON.stringify([11, 22]))
    local.setItem(`blackout.ghost.${COURSE}`, ghostEntry(50000))
    local.setItem(`blackout.badges.${COURSE}`, JSON.stringify(['first-flight']))
    const better = exportPilotBackup(
      seededStorage(COURSE, { completionCount: 4, bestTimeSec: 58, best: 80000 }),
    )
    better.records.badges[COURSE] = ['gold-run']
    better.records.trace[COURSE] = [10, 20]
    better.records.ghost[COURSE] = ghostEntry(80000)
    const result = importPilotBackup(local, JSON.stringify(better))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.summary.coursesMerged).toBe(1)
    const after = exportPilotBackup(local)
    expect(after.records.best[COURSE]).toBe(80000)
    expect(after.records.history[COURSE]?.bestTimeSec).toBe(58)
    expect(after.records.history[COURSE]?.completionCount).toBe(4)
    expect(after.records.badges[COURSE]).toEqual(['first-flight', 'gold-run'])
    expect(after.records.trace[COURSE]).toEqual([10, 20])
    expect(after.records.ghost[COURSE]).toBe(ghostEntry(80000))
  })

  it('merges favorites, recents and the seeded manifest without duplicates', () => {
    const local = createStorage({
      'blackout.course-favorites': JSON.stringify(['storm-run']),
      'blackout.course-recents': JSON.stringify(['range-sweep']),
      'blackout.seededRandomRecords.r32.s2': JSON.stringify([{ id: COURSE, touched: 1700 }]),
    })
    const backup = exportPilotBackup(createStorage({
      'blackout.course-favorites': JSON.stringify(['storm-run', 'daily-ops']),
      'blackout.course-recents': JSON.stringify(['range-sweep', 'coastal-run']),
    }))
    backup.seededRandomRecords = [
      { id: COURSE, touched: 1600 },
      { id: OTHER, touched: 1800 },
    ]
    const result = importPilotBackup(local, JSON.stringify(backup))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.summary.favoritesAdded).toEqual(['daily-ops'])
    expect(result.summary.recentsAdded).toEqual(['coastal-run'])
    expect(result.summary.seededAdded).toBe(1)
    const after = exportPilotBackup(local)
    expect(after.favorites).toEqual(['storm-run', 'daily-ops'])
    expect(after.recents).toEqual(['range-sweep', 'coastal-run'])
    // The newer local touch wins for the shared seeded record.
    expect(after.seededRandomRecords).toEqual([
      { id: OTHER, touched: 1800 },
      { id: COURSE, touched: 1700 },
    ])
  })
})

describe('pilot backup validation', () => {
  it('rejects malformed backups and leaves saved data intact', () => {
    const local = seededStorage(COURSE, { completionCount: 5, bestTimeSec: 55, best: 50000 })
    const before = local.snapshot()
    const rejected = [
      'not json',
      JSON.stringify({ version: 2, app: 'blackout', exportedAt: '2026-12-10T00:00:00.000Z', records: {} }),
      JSON.stringify({ version: 1, app: 'other', exportedAt: '2026-12-10T00:00:00.000Z', records: {} }),
      JSON.stringify({
        version: 1, app: 'blackout', exportedAt: '2026-12-10T00:00:00.000Z',
        records: { best: { [COURSE]: 999999999 } },
      }),
      JSON.stringify({
        version: 1, app: 'blackout', exportedAt: '2026-12-10T00:00:00.000Z',
        records: { history: { [COURSE]: { completionCount: -1, bestTimeSec: 60 } } },
      }),
      JSON.stringify({
        version: 1, app: 'blackout', exportedAt: '2026-12-10T00:00:00.000Z',
        records: { badges: { [COURSE]: ['not-a-badge'] } },
      }),
      JSON.stringify({
        version: 1, app: 'blackout', exportedAt: '2026-12-10T00:00:00.000Z',
        records: { ghost: { [COURSE]: '{"version":1,"samples":[0,1]}' } },
      }),
    ]
    for (const raw of rejected) {
      expect(parsePilotBackup(raw).ok).toBe(false)
      expect(importPilotBackup(local, raw).ok).toBe(false)
      expect(previewPilotBackupImport(local, raw).ok).toBe(false)
      expect(local.snapshot()).toEqual(before)
    }
  })

  it('preview writes nothing', () => {
    const local = seededStorage(COURSE, { completionCount: 1, bestTimeSec: 90, best: 10000 })
    const before = local.snapshot()
    const backup = exportPilotBackup(
      seededStorage(COURSE, { completionCount: 2, bestTimeSec: 80, best: 20000 }),
    )
    const preview = previewPilotBackupImport(local, JSON.stringify(backup))
    expect(preview.ok).toBe(true)
    if (!preview.ok) return
    expect(preview.preview.courses[0]?.best).toBe('import-wins')
    expect(local.snapshot()).toEqual(before)
  })

  it('accepts an empty backup as a no-op import', () => {
    const local = seededStorage(COURSE, { completionCount: 1, bestTimeSec: 90, best: 10000 })
    const before = local.snapshot()
    const empty = JSON.stringify({
      version: 1,
      app: 'blackout',
      exportedAt: '2026-12-10T04:00:00.000Z',
      records: {},
      favorites: [],
      recents: [],
      seededRandomRecords: [],
    })
    expect(parsePilotBackup(empty).ok).toBe(true)
    expect(importPilotBackup(local, empty)).toEqual({
      ok: true,
      summary: {
        coursesAdded: 0,
        coursesMerged: 0,
        coursesKept: 0,
        favoritesAdded: [],
        recentsAdded: [],
        seededAdded: 0,
      },
    })
    expect(local.snapshot()).toEqual(before)
  })
})

describe('pilot backup storage failures', () => {
  const best = `blackout.best.${COURSE}`
  const streak = `blackout.streak.${COURSE}`
  const favorites = 'blackout.course-favorites'
  const recents = 'blackout.course-recents'
  const manifest = 'blackout.seededRandomRecords.r32.s2'
  const original = { [best]: '01000', [favorites]: '[ "storm-run" ]', unrelated: 'untouched' }
  const raw = JSON.stringify(exportPilotBackup(createStorage({
    [best]: '48000', [streak]: '5', [favorites]: '["range-sweep"]', [recents]: '["storm-run"]',
    [manifest]: JSON.stringify([{ id: COURSE, touched: 1700 }]),
  })))

  it.each([streak, favorites, recents, manifest])('restores exact values when %s fails', key => {
    const local = createStorage(original)
    const set = local.setItem!
    let failed = false
    local.setItem = (k, value) => {
      if (k === key) {
        failed = true
        throw new Error('quota')
      }
      set(k, value)
    }
    expect(importPilotBackup(local, raw).ok).toBe(false)
    expect(failed).toBe(true)
    expect(local.snapshot()).toEqual(original)
    local.setItem = set
    expect(importPilotBackup(local, raw).ok).toBe(true)
    expect(local.getItem(best)).toBe('48000')
    expect(local.getItem(streak)).toBe('5')
  })

  it('does not write when reading a local record fails', () => {
    const local = createStorage(original)
    const get = local.getItem
    local.getItem = key => {
      if (key === streak) throw new Error('denied')
      return get(key)
    }
    let writes = 0
    local.setItem = () => { writes++ }
    expect(importPilotBackup(local, raw).ok).toBe(false)
    expect(writes).toBe(0)
  })

  it('reports incomplete recovery but still restores earlier keys', () => {
    const local = createStorage(original)
    const set = local.setItem!
    local.setItem = (key, value) => {
      if (key === favorites) throw new Error('quota')
      set(key, value)
    }
    local.removeItem = () => { throw new Error('denied') }
    const result = importPilotBackup(local, raw)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors.join(' ')).toContain('incomplete')
    expect(local.getItem(best)).toBe(original[best])
    expect(local.getItem(streak)).toBe('5')
  })
})
