import {
  COURSE_BADGES_STORAGE_PREFIX,
  COURSE_BEST_STORAGE_PREFIX,
  COURSE_HISTORY_STORAGE_PREFIX,
  COURSE_STREAK_STORAGE_PREFIX,
  MAX_BEST_SCORE,
  MAX_PRECISION_STREAK,
  MAX_STORED_GATE_SPLITS,
  MASTERY_BADGE_COUNT,
  parseCourseHistory,
  readBestCoursePrecisionStreak,
  readBestCourseScore,
  readCourseHistory,
  readMasteryBadges,
  serializeCourseHistory,
  type CourseHistory,
  type MasteryBadgeId,
} from '../systems/ChallengeRun'
import {
  COURSE_FAVORITES_LIMIT,
  readCourseFavoriteIds,
  writeCourseFavoriteIds,
} from './CourseFavorites'
import {
  COURSE_RECENTS_LIMIT,
  readRecentCourseIds,
  writeRecentCourseIds,
} from './CourseRecents'
import {
  SEEDED_RANDOM_RECORD_RETENTION,
  SEEDED_RANDOM_RECORDS_STORAGE_KEY,
} from './CourseRecordRetention'

/**
 * Versioned back up and restore for ordinary pilot records.
 *
 * Covers the per-course records a mission finish writes (best score,
 * history, precision streak, mastery badges, best gate-split trace and
 * best ghost), plus course favorites, recent courses and the seeded
 * random-course manifest. Settings, preferences and replays are not pilot
 * records and are deliberately left out.
 *
 * Merge follows the mission-finish ranking rules in ChallengeRun: best
 * score and every peak take the max, best time takes the min, completion
 * counts take the max (an import never double-counts a run), badges
 * union, and the trace and ghost follow whichever side holds the winning
 * best score. An older backup therefore never overwrites a better local
 * record.
 *
 * Import is validate-then-apply: the whole backup is checked before
 * anything is written. Recovery after a storage failure is best effort.
 * Preview the import first with previewPilotBackupImport; it writes
 * nothing.
 */
export const PILOT_BACKUP_VERSION = 1
export const PILOT_BACKUP_APP = 'blackout'
/** Keep one backup small enough for a file download and a paste. */
export const PILOT_BACKUP_MAX_BYTES = 2 * 1024 * 1024
export const PILOT_BACKUP_MAX_COURSES = 512
export const PILOT_BACKUP_MAX_GHOSTS = 64
export const PILOT_BACKUP_MAX_ERRORS = 20

const TRACE_STORAGE_PREFIX = 'blackout.trace.'
/** Same prefix as GhostReplay GHOST_STORAGE_PREFIX; kept local so this core module stays free of three.js. */
const GHOST_STORAGE_PREFIX = 'blackout.ghost.'
/** Same bound as GhostReplay MAX_GHOST_SAMPLES. */
const MAX_GHOST_SAMPLES = 720
/** Badge order from ChallengeRun MASTERY_BADGES; union keeps this order. */
const MASTERY_BADGES: readonly MasteryBadgeId[] = [
  'first-flight',
  'gate-master',
  'streak-hunter',
  'gold-run',
]

export interface PilotBackupStorage {
  readonly length?: number
  key?(index: number): string | null
  getItem(key: string): string | null
  setItem?(key: string, value: string): void
  removeItem?(key: string): void
}

export interface PilotBackupSeededRecord {
  id: string
  touched: number
}

export interface PilotBackupRecords {
  best: Record<string, number>
  history: Record<string, CourseHistory>
  streak: Record<string, number>
  badges: Record<string, MasteryBadgeId[]>
  trace: Record<string, number[]>
  ghost: Record<string, string>
}

export interface PilotBackup {
  version: 1
  app: 'blackout'
  exportedAt: string
  records: PilotBackupRecords
  favorites: string[]
  recents: string[]
  seededRandomRecords: PilotBackupSeededRecord[]
}

export type PilotBackupParseResult =
  | { ok: true; backup: PilotBackup }
  | { ok: false; errors: string[] }

export interface PilotBackupCoursePreview {
  courseId: string
  bestLocal: number
  bestImported: number
  /** What happens to the best score: new record, local kept, import wins, or no change. */
  best: 'new' | 'kept-local' | 'import-wins' | 'unchanged'
  /** What happens to the history record. */
  history: 'new' | 'kept-local' | 'merged' | 'unchanged'
}

export interface PilotBackupPreview {
  courses: PilotBackupCoursePreview[]
  favoritesAdded: string[]
  recentsAdded: string[]
  seededAdded: number
  courseCount: number
}

export type PilotBackupPreviewResult =
  | { ok: true; preview: PilotBackupPreview }
  | { ok: false; errors: string[] }

export interface PilotBackupImportSummary {
  coursesAdded: number
  coursesMerged: number
  coursesKept: number
  favoritesAdded: string[]
  recentsAdded: string[]
  seededAdded: number
}

export type PilotBackupImportResult =
  | { ok: true; summary: PilotBackupImportSummary }
  | { ok: false; errors: string[] }

/** Collect every pilot record in storage into one versioned backup. */
export function exportPilotBackup(
  storage: PilotBackupStorage | null | undefined,
  exportedAt = new Date().toISOString(),
): PilotBackup {
  const store = storage ?? null
  const records: PilotBackupRecords = {
    best: {},
    history: {},
    streak: {},
    badges: {},
    trace: {},
    ghost: {},
  }
  for (const key of pilotRecordKeys(storage)) {
    const courseId = courseIdForPrefix(key, COURSE_BEST_STORAGE_PREFIX)
      ?? courseIdForPrefix(key, COURSE_HISTORY_STORAGE_PREFIX)
      ?? courseIdForPrefix(key, COURSE_STREAK_STORAGE_PREFIX)
      ?? courseIdForPrefix(key, COURSE_BADGES_STORAGE_PREFIX)
      ?? courseIdForPrefix(key, TRACE_STORAGE_PREFIX)
      ?? courseIdForPrefix(key, GHOST_STORAGE_PREFIX)
    if (!courseId) continue
    if (key.startsWith(COURSE_BEST_STORAGE_PREFIX)) {
      const score = readBestCourseScore(store, courseId)
      if (score > 0) records.best[courseId] = score
    } else if (key.startsWith(COURSE_HISTORY_STORAGE_PREFIX)) {
      const history = readCourseHistory(store, courseId)
      if (history) {
        // Canonical form: a history with no best time round-trips, and the
        // import validator accepts exactly what the game itself writes.
        records.history[courseId] = JSON.parse(serializeCourseHistory(history)) as CourseHistory
      }
    } else if (key.startsWith(COURSE_STREAK_STORAGE_PREFIX)) {
      const streak = readBestCoursePrecisionStreak(store, courseId)
      if (streak > 0) records.streak[courseId] = streak
    } else if (key.startsWith(COURSE_BADGES_STORAGE_PREFIX)) {
      const badges = readMasteryBadges(store, courseId)
      if (badges.length > 0) records.badges[courseId] = badges
    } else if (key.startsWith(TRACE_STORAGE_PREFIX)) {
      const trace = readStoredTrace(store, courseId)
      if (trace) records.trace[courseId] = trace
    } else if (key.startsWith(GHOST_STORAGE_PREFIX)) {
      const ghost = readStoredGhost(store, courseId)
      if (ghost) records.ghost[courseId] = ghost
    }
  }
  return {
    version: PILOT_BACKUP_VERSION,
    app: PILOT_BACKUP_APP,
    exportedAt,
    records,
    favorites: readCourseFavoriteIds(store),
    recents: readRecentCourseIds(store),
    seededRandomRecords: readSeededRandomRecords(store),
  }
}

/** Parse and strictly validate a backup. Nothing is written here. */
export function parsePilotBackup(raw: string): PilotBackupParseResult {
  const errors: string[] = []
  const fail = (message: string): void => {
    if (errors.length < PILOT_BACKUP_MAX_ERRORS) errors.push(message)
  }
  if (typeof raw !== 'string' || raw.length === 0) return { ok: false, errors: ['backup is empty'] }
  if (raw.length > PILOT_BACKUP_MAX_BYTES) {
    return { ok: false, errors: [`backup exceeds ${PILOT_BACKUP_MAX_BYTES} bytes`] }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, errors: ['backup is not valid JSON'] }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, errors: ['backup must be a JSON object'] }
  }
  const backup = parsed as Record<string, unknown>
  if (backup.version !== PILOT_BACKUP_VERSION) {
    fail(`backup version must be ${PILOT_BACKUP_VERSION}`)
  }
  if (backup.app !== PILOT_BACKUP_APP) fail(`backup app must be ${PILOT_BACKUP_APP}`)
  if (typeof backup.exportedAt !== 'string' || Number.isNaN(Date.parse(backup.exportedAt))) {
    fail('backup exportedAt must be an ISO date string')
  }
  const records = validateRecords(backup.records, fail)
  const favorites = validateCourseIdList(backup.favorites, 'favorites', COURSE_FAVORITES_LIMIT, fail)
  const recents = validateCourseIdList(backup.recents, 'recents', COURSE_RECENTS_LIMIT, fail)
  const seeded = validateSeededRecords(backup.seededRandomRecords, fail)
  if (errors.length > 0) return { ok: false, errors }
  const courseCount = new Set([
    ...Object.keys(records.best),
    ...Object.keys(records.history),
    ...Object.keys(records.streak),
    ...Object.keys(records.badges),
    ...Object.keys(records.trace),
    ...Object.keys(records.ghost),
  ]).size
  if (courseCount > PILOT_BACKUP_MAX_COURSES) {
    return { ok: false, errors: [`backup covers ${courseCount} courses, over the ${PILOT_BACKUP_MAX_COURSES} limit`] }
  }
  return {
    ok: true,
    backup: {
      version: PILOT_BACKUP_VERSION,
      app: PILOT_BACKUP_APP,
      exportedAt: backup.exportedAt as string,
      records,
      favorites,
      recents,
      seededRandomRecords: seeded,
    },
  }
}

/**
 * Describe what an import would do, without writing anything. The raw
 * backup is validated first; an invalid backup previews as errors.
 */
export function previewPilotBackupImport(
  storage: PilotBackupStorage | null | undefined,
  raw: string,
): PilotBackupPreviewResult {
  const parsed = parsePilotBackup(raw)
  if (!parsed.ok) return parsed
  const store = storage ?? null
  const backup = parsed.backup
  const courseIds = new Set([
    ...Object.keys(backup.records.best),
    ...Object.keys(backup.records.history),
    ...Object.keys(backup.records.streak),
    ...Object.keys(backup.records.badges),
    ...Object.keys(backup.records.trace),
    ...Object.keys(backup.records.ghost),
  ])
  const courses: PilotBackupCoursePreview[] = []
  for (const courseId of [...courseIds].sort()) {
    const bestLocal = readBestCourseScore(store, courseId)
    const bestImported = backup.records.best[courseId] ?? 0
    const localHistory = readCourseHistory(store, courseId)
    const importedHistory = backup.records.history[courseId]
    const hasLocal = bestLocal > 0 || localHistory !== null ||
      readBestCoursePrecisionStreak(store, courseId) > 0 ||
      readMasteryBadges(store, courseId).length > 0
    const hasImported = bestImported > 0 || importedHistory !== undefined ||
      (backup.records.streak[courseId] ?? 0) > 0 ||
      (backup.records.badges[courseId] ?? []).length > 0
    let best: PilotBackupCoursePreview['best'] = 'unchanged'
    if (!hasLocal && hasImported) best = 'new'
    else if (bestImported > bestLocal) best = 'import-wins'
    else if (bestImported > 0 && bestImported === bestLocal) best = 'unchanged'
    else if (bestImported > 0) best = 'kept-local'
    let history: PilotBackupCoursePreview['history'] = 'unchanged'
    if (!localHistory && importedHistory) history = 'new'
    else if (localHistory && importedHistory) {
      history = historiesEqual(localHistory, importedHistory) ? 'unchanged' : 'merged'
    } else if (localHistory && !importedHistory) history = 'kept-local'
    courses.push({ courseId, bestLocal, bestImported, best, history })
  }
  const localFavorites = readCourseFavoriteIds(store)
  const localRecents = readRecentCourseIds(store)
  return {
    ok: true,
    preview: {
      courses,
      favoritesAdded: backup.favorites.filter(id => !localFavorites.includes(id)),
      recentsAdded: backup.recents.filter(id => !localRecents.includes(id)),
      seededAdded: countNewSeededRecords(store, backup.seededRandomRecords),
      courseCount: courses.length,
    },
  }
}

/**
 * Validate the whole backup, then merge it into storage with the
 * mission-finish ranking rules. An invalid backup writes nothing.
 */
export function importPilotBackup(
  storage: PilotBackupStorage | null | undefined,
  raw: string,
): PilotBackupImportResult {
  const parsed = parsePilotBackup(raw)
  if (!parsed.ok) return parsed
  if (!storage || typeof storage.setItem !== 'function') {
    return { ok: false, errors: ['storage is unavailable'] }
  }
  // The ordinary record helpers tolerate denied storage. Stage their writes
  // in memory and remember read failures so they cannot look like empty saves.
  const writes = new Map<string, string>()
  const originals = new Map<string, string | null>()
  let readFailed = false
  const getItem = (key: string): string | null => {
    if (!originals.has(key)) {
      try {
        originals.set(key, storage.getItem(key))
      } catch {
        readFailed = true
        return null
      }
    }
    return originals.get(key) ?? null
  }
  const summary = stagePilotBackup({
    getItem,
    setItem(key, value) {
      getItem(key) // Also snapshot write-only keys such as a winning trace.
      writes.set(key, value)
    },
  }, parsed.backup)
  if (readFailed) return { ok: false, errors: ['storage could not be read'] }

  const applied: string[] = []
  for (const [key, value] of writes) {
    try {
      storage.setItem(key, value)
      applied.push(key)
    } catch {
      // Web Storage has no multi-key transaction. Undo successful writes in
      // reverse order and keep trying even if storage also denies a rollback.
      const errors = [key === SEEDED_RANDOM_RECORDS_STORAGE_KEY
        ? 'storage refused the seeded records manifest'
        : 'storage refused the pilot records']
      let incomplete = false
      for (const priorKey of applied.reverse()) {
        const prior = originals.get(priorKey)
        try {
          if (prior != null) storage.setItem(priorKey, prior)
          else if (storage.removeItem) storage.removeItem(priorKey)
          else incomplete = true
        } catch {
          incomplete = true
        }
      }
      if (incomplete) errors.push('rollback incomplete: some pilot records may have changed')
      return { ok: false, errors }
    }
  }
  return { ok: true, summary }
}

function stagePilotBackup(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  backup: PilotBackup,
): PilotBackupImportSummary {
  const summary: PilotBackupImportSummary = {
    coursesAdded: 0,
    coursesMerged: 0,
    coursesKept: 0,
    favoritesAdded: [],
    recentsAdded: [],
    seededAdded: 0,
  }
  const courseIds = new Set([
    ...Object.keys(backup.records.best),
    ...Object.keys(backup.records.history),
    ...Object.keys(backup.records.streak),
    ...Object.keys(backup.records.badges),
    ...Object.keys(backup.records.trace),
    ...Object.keys(backup.records.ghost),
  ])
  for (const courseId of [...courseIds].sort()) {
    const bestLocal = readBestCourseScore(storage, courseId)
    const bestImported = backup.records.best[courseId] ?? 0
    const hadLocal = bestLocal > 0 || readCourseHistory(storage, courseId) !== null ||
      readBestCoursePrecisionStreak(storage, courseId) > 0 ||
      readMasteryBadges(storage, courseId).length > 0
    const importedWins = bestImported > bestLocal
    if (importedWins && bestImported > 0) {
      storage.setItem(`${COURSE_BEST_STORAGE_PREFIX}${courseId}`, String(bestImported))
    }
    const mergedHistory = mergeCourseHistory(storage, courseId, backup.records.history[courseId], importedWins)
    if (mergedHistory) {
      storage.setItem(
        `${COURSE_HISTORY_STORAGE_PREFIX}${courseId}`,
        serializeCourseHistory(mergedHistory),
      )
    }
    const streakLocal = readBestCoursePrecisionStreak(storage, courseId)
    const streakImported = backup.records.streak[courseId] ?? 0
    if (streakImported > streakLocal) {
      storage.setItem(`${COURSE_STREAK_STORAGE_PREFIX}${courseId}`, String(streakImported))
    }
    const badgesLocal = readMasteryBadges(storage, courseId)
    const badgesImported = backup.records.badges[courseId] ?? []
    const badgesMerged = mergeBadges(badgesLocal, badgesImported)
    if (!arraysEqual(badgesMerged, badgesLocal)) {
      storage.setItem(`${COURSE_BADGES_STORAGE_PREFIX}${courseId}`, JSON.stringify(badgesMerged))
    }
    if (importedWins || bestLocal === 0) {
      const trace = backup.records.trace[courseId]
      if (trace) storage.setItem(`${TRACE_STORAGE_PREFIX}${courseId}`, JSON.stringify(trace))
      const ghost = backup.records.ghost[courseId]
      if (ghost) storage.setItem(`${GHOST_STORAGE_PREFIX}${courseId}`, ghost)
    } else if (bestImported === bestLocal && bestLocal > 0) {
      // Same best on both sides: keep the local trace and ghost, but fill a
      // gap when the local side never saved one.
      const trace = backup.records.trace[courseId]
      if (trace && !readStoredTrace(storage, courseId)) {
        storage.setItem(`${TRACE_STORAGE_PREFIX}${courseId}`, JSON.stringify(trace))
      }
      const ghost = backup.records.ghost[courseId]
      if (ghost && !readStoredGhost(storage, courseId)) {
        storage.setItem(`${GHOST_STORAGE_PREFIX}${courseId}`, ghost)
      }
    }
    if (!hadLocal) summary.coursesAdded += 1
    else if (importedWins || mergedHistory || streakImported > streakLocal || !arraysEqual(badgesMerged, badgesLocal)) {
      summary.coursesMerged += 1
    } else summary.coursesKept += 1
  }
  const localFavorites = readCourseFavoriteIds(storage)
  const mergedFavorites = mergeCourseIdList(localFavorites, backup.favorites, COURSE_FAVORITES_LIMIT)
  summary.favoritesAdded = mergedFavorites.filter(id => !localFavorites.includes(id))
  if (summary.favoritesAdded.length > 0) writeCourseFavoriteIds(storage, mergedFavorites)
  const localRecents = readRecentCourseIds(storage)
  const mergedRecents = mergeCourseIdList(localRecents, backup.recents, COURSE_RECENTS_LIMIT)
  summary.recentsAdded = mergedRecents.filter(id => !localRecents.includes(id))
  if (summary.recentsAdded.length > 0) writeRecentCourseIds(storage, mergedRecents)
  const seededBefore = readSeededRandomRecords(storage)
  const mergedSeeded = mergeSeededRecords(seededBefore, backup.seededRandomRecords)
  summary.seededAdded = mergedSeeded.filter(entry => !seededBefore.some(before => before.id === entry.id)).length
  if (summary.seededAdded > 0 || mergedSeeded.length !== seededBefore.length ||
    mergedSeeded.some((entry, index) => entry.touched !== seededBefore[index]?.touched)) {
    storage.setItem(SEEDED_RANDOM_RECORDS_STORAGE_KEY, JSON.stringify(mergedSeeded))
  }
  return summary
}

function pilotRecordKeys(storage: PilotBackupStorage | null | undefined): string[] {
  if (!storage || typeof storage.key !== 'function') return []
  const length = Number.isFinite(storage.length) ? Math.max(0, Math.floor(storage.length!)) : 0
  const keys: string[] = []
  for (let index = 0; index < length; index += 1) {
    try {
      const key = storage.key(index)
      if (typeof key === 'string' && key.length > 0) keys.push(key)
    } catch {
      return []
    }
  }
  return keys
}

function courseIdForPrefix(key: string, prefix: string): string | null {
  if (!key.startsWith(prefix)) return null
  const courseId = key.slice(prefix.length)
  return isValidCourseId(courseId) ? courseId : null
}

/** Course ids are the game's own run ids: letters, digits and : . _ - + only. */
function isValidCourseId(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 1 && value.length <= 160 &&
    /^[A-Za-z0-9:._+-]+$/.test(value)
}

function readStoredTrace(
  storage: PilotBackupStorage | null | undefined,
  courseId: string,
): number[] | null {
  try {
    const raw = storage?.getItem?.(`${TRACE_STORAGE_PREFIX}${courseId}`)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return isValidTrace(parsed) ? parsed : null
  } catch {
    return null
  }
}

function isValidTrace(value: unknown): value is number[] {
  return Array.isArray(value) && value.length <= MAX_STORED_GATE_SPLITS &&
    value.every(split => typeof split === 'number' && Number.isFinite(split) && split >= 0)
}

function readStoredGhost(
  storage: PilotBackupStorage | null | undefined,
  courseId: string,
): string | null {
  try {
    const raw = storage?.getItem?.(`${GHOST_STORAGE_PREFIX}${courseId}`)
    if (!raw) return null
    return isValidGhost(raw) ? raw : null
  } catch {
    return null
  }
}

/**
 * Ghosts are stored verbatim; only their shape is checked. The game still
 * applies its own world-generation check when it loads one.
 */
function isValidGhost(raw: string): boolean {
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false
    const candidate = parsed as { version?: unknown; samples?: unknown; score?: unknown }
    if (candidate.version !== 1 || !Array.isArray(candidate.samples)) return false
    const samples = candidate.samples
    if (samples.length < 8 || samples.length > MAX_GHOST_SAMPLES * 4 || samples.length % 4 !== 0) return false
    if (samples.some(value => typeof value !== 'number' || !Number.isFinite(value))) return false
    for (let index = 4; index < samples.length; index += 4) {
      if (samples[index]! < samples[index - 4]!) return false
    }
    return candidate.score === undefined ||
      (typeof candidate.score === 'number' && Number.isFinite(candidate.score) && candidate.score >= 0)
  } catch {
    return false
  }
}

function readSeededRandomRecords(storage: PilotBackupStorage | null | undefined): PilotBackupSeededRecord[] {
  try {
    const raw = storage?.getItem?.(SEEDED_RANDOM_RECORDS_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const byId = new Map<string, PilotBackupSeededRecord>()
    for (const value of parsed) {
      if (!value || typeof value !== 'object') continue
      const candidate = value as Partial<PilotBackupSeededRecord>
      if (!isValidCourseId(candidate.id) || typeof candidate.touched !== 'number' ||
        !Number.isFinite(candidate.touched) || candidate.touched < 0) continue
      const touched = Math.floor(candidate.touched)
      const existing = byId.get(candidate.id!)
      if (!existing || touched > existing.touched) byId.set(candidate.id!, { id: candidate.id!, touched })
    }
    return [...byId.values()]
      .sort((a, b) => b.touched - a.touched || a.id.localeCompare(b.id))
      .slice(0, SEEDED_RANDOM_RECORD_RETENTION)
  } catch {
    return []
  }
}

function validateRecords(
  value: unknown,
  fail: (message: string) => void,
): PilotBackupRecords {
  const records: PilotBackupRecords = { best: {}, history: {}, streak: {}, badges: {}, trace: {}, ghost: {} }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    fail('backup records must be an object')
    return records
  }
  const input = value as Record<string, unknown>
  for (const section of ['best', 'history', 'streak', 'badges', 'trace', 'ghost'] as const) {
    const group = input[section]
    if (group === undefined) continue
    if (!group || typeof group !== 'object' || Array.isArray(group)) {
      fail(`backup records.${section} must be an object`)
      continue
    }
    for (const [courseId, entry] of Object.entries(group as Record<string, unknown>)) {
      if (!isValidCourseId(courseId)) {
        fail(`backup records.${section} has an invalid course id ${JSON.stringify(courseId)}`)
        continue
      }
      if (section === 'best') {
        if (typeof entry !== 'number' || !Number.isInteger(entry) || entry < 1 || entry > MAX_BEST_SCORE) {
          fail(`backup records.best.${courseId} must be a whole score from 1 to ${MAX_BEST_SCORE}`)
        } else records.best[courseId] = entry
      } else if (section === 'history') {
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
          fail(`backup records.history.${courseId} must be an object`)
          continue
        }
        const parsed = parseCourseHistory(JSON.stringify(entry))
        if (!parsed || parsed.needsRepair) {
          fail(`backup records.history.${courseId} is not a canonical history record`)
        } else records.history[courseId] = parsed.history
      } else if (section === 'streak') {
        if (typeof entry !== 'number' || !Number.isInteger(entry) || entry < 1 || entry > MAX_PRECISION_STREAK) {
          fail(`backup records.streak.${courseId} must be a whole streak from 1 to ${MAX_PRECISION_STREAK}`)
        } else records.streak[courseId] = entry
      } else if (section === 'badges') {
        if (!Array.isArray(entry) || entry.some(badge => typeof badge !== 'string' || !MASTERY_BADGES.includes(badge as MasteryBadgeId))) {
          fail(`backup records.badges.${courseId} must be a list of known mastery badges`)
        } else {
          records.badges[courseId] = MASTERY_BADGES.filter(badge => entry.includes(badge))
        }
      } else if (section === 'trace') {
        if (!isValidTrace(entry)) {
          fail(`backup records.trace.${courseId} must be a list of finite gate splits`)
        } else records.trace[courseId] = [...entry]
      } else if (section === 'ghost') {
        if (typeof entry !== 'string' || !isValidGhost(entry)) {
          fail(`backup records.ghost.${courseId} must be a valid stored ghost`)
        } else records.ghost[courseId] = entry
      }
    }
  }
  const ghostCount = Object.keys(records.ghost).length
  if (ghostCount > PILOT_BACKUP_MAX_GHOSTS) {
    fail(`backup holds ${ghostCount} ghosts, over the ${PILOT_BACKUP_MAX_GHOSTS} limit`)
  }
  return records
}

function validateCourseIdList(
  value: unknown,
  field: string,
  limit: number,
  fail: (message: string) => void,
): string[] {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.some(id => typeof id !== 'string')) {
    fail(`backup ${field} must be a list of course ids`)
    return []
  }
  const normalized = value
    .map(id => (typeof id === 'string' ? id.trim().toLowerCase() : ''))
    .filter(id => /^[a-z0-9-]{1,48}$/.test(id))
  const unique = [...new Set(normalized)]
  if (unique.length !== value.length) fail(`backup ${field} has duplicate or invalid course ids`)
  if (unique.length > limit) fail(`backup ${field} holds ${unique.length} ids, over the ${limit} limit`)
  return unique.slice(0, limit)
}

function validateSeededRecords(
  value: unknown,
  fail: (message: string) => void,
): PilotBackupSeededRecord[] {
  if (value === undefined) return []
  if (!Array.isArray(value)) {
    fail('backup seededRandomRecords must be a list')
    return []
  }
  const records: PilotBackupSeededRecord[] = []
  for (const entry of value) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      fail('backup seededRandomRecords entries must be objects')
      continue
    }
    const candidate = entry as Partial<PilotBackupSeededRecord>
    if (!isValidCourseId(candidate.id) || typeof candidate.touched !== 'number' ||
      !Number.isFinite(candidate.touched) || candidate.touched < 0 || !Number.isInteger(candidate.touched)) {
      fail('backup seededRandomRecords entries need a course id and a whole touched time')
      continue
    }
    records.push({ id: candidate.id!, touched: candidate.touched })
  }
  if (records.length > SEEDED_RANDOM_RECORD_RETENTION) {
    fail(`backup seededRandomRecords holds ${records.length} entries, over the ${SEEDED_RANDOM_RECORD_RETENTION} limit`)
  }
  return records
}

function mergeCourseHistory(
  storage: PilotBackupStorage | null | undefined,
  courseId: string,
  imported: CourseHistory | undefined,
  importedWins: boolean,
): CourseHistory | null {
  const store = storage ?? null
  const local = readCourseHistory(store, courseId)
  if (!imported) return null
  if (!local) return imported
  const merged: CourseHistory = {
    completionCount: Math.max(local.completionCount, imported.completionCount),
    bestTimeSec: Math.min(local.bestTimeSec, imported.bestTimeSec),
  }
  const maxField = (field: keyof CourseHistory): number | undefined => {
    const a = local[field]
    const b = imported[field]
    if (typeof a !== 'number' && typeof b !== 'number') return undefined
    return Math.max(typeof a === 'number' ? a : 0, typeof b === 'number' ? b : 0)
  }
  const setMax = (field: keyof CourseHistory): void => {
    const value = maxField(field)
    if (value !== undefined && value > 0) merged[field] = value as never
  }
  for (const field of [
    'peakSpeedKts', 'peakAltitudeM', 'stuntRolls', 'combo', 'approachScore',
    'landingQuality', 'fuelRemainingPercent', 'destinations', 'biomes',
    'waterBodies', 'runStreak', 'runStreakRecord', 'contractWins',
    'contractStreak', 'contractStreakRecord', 'flightDistanceM',
    'peakPositiveG',
  ] as const) setMax(field)
  const negativeG = Math.min(
    typeof local.peakNegativeG === 'number' ? local.peakNegativeG : 0,
    typeof imported.peakNegativeG === 'number' ? imported.peakNegativeG : 0,
  )
  if (negativeG < 0) merged.peakNegativeG = negativeG
  if (merged.runStreakRecord !== undefined && merged.runStreak !== undefined) {
    merged.runStreakRecord = Math.max(merged.runStreakRecord, merged.runStreak)
  }
  if (merged.contractStreakRecord !== undefined && merged.contractStreak !== undefined) {
    merged.contractStreakRecord = Math.max(merged.contractStreakRecord, merged.contractStreak)
  }
  // The style belongs to the winning best score, same as a mission finish.
  merged.sortieStyle = importedWins
    ? imported.sortieStyle ?? local.sortieStyle
    : local.sortieStyle ?? imported.sortieStyle
  if (!merged.sortieStyle) delete merged.sortieStyle
  return historiesEqual(local, merged) ? null : merged
}

function historiesEqual(a: CourseHistory, b: CourseHistory): boolean {
  return serializeCourseHistory(a) === serializeCourseHistory(b)
}

function mergeBadges(
  local: readonly MasteryBadgeId[],
  imported: readonly MasteryBadgeId[],
): MasteryBadgeId[] {
  return MASTERY_BADGES.filter(badge => local.includes(badge) || imported.includes(badge))
    .slice(0, MASTERY_BADGE_COUNT)
}

function mergeCourseIdList(
  local: readonly string[],
  imported: readonly string[],
  limit: number,
): string[] {
  const merged = [...local]
  for (const id of imported) {
    if (!merged.includes(id)) merged.push(id)
  }
  return merged.slice(0, limit)
}

function mergeSeededRecords(
  local: readonly PilotBackupSeededRecord[],
  imported: readonly PilotBackupSeededRecord[],
): PilotBackupSeededRecord[] {
  const byId = new Map<string, PilotBackupSeededRecord>()
  for (const entry of [...local, ...imported]) {
    const existing = byId.get(entry.id)
    if (!existing || entry.touched > existing.touched) byId.set(entry.id, entry)
  }
  return [...byId.values()]
    .sort((a, b) => b.touched - a.touched || a.id.localeCompare(b.id))
    .slice(0, SEEDED_RANDOM_RECORD_RETENTION)
}

function countNewSeededRecords(
  storage: PilotBackupStorage | null | undefined,
  imported: readonly PilotBackupSeededRecord[],
): number {
  const local = readSeededRandomRecords(storage)
  return imported.filter(entry => !local.some(before => before.id === entry.id)).length
}

function arraysEqual<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index])
}
