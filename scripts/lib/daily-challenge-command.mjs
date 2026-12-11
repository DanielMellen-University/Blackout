import { parseArgs } from 'node:util'
import { CommandError, openReplayLoader } from './operation-replay-command.mjs'

/** Longest preview window: one leap year, so a range stays a calendar, not a dump. */
export const DAILY_CHALLENGE_MAX_DAYS = 366
/** Dev origin used by the existing replay-link tests; only builds the link string. */
export const DAILY_CHALLENGE_DEFAULT_BASE_URL = 'http://localhost:5173/'

export const DAILY_CHALLENGE_USAGE =
  'usage: npm run daily-challenge -- [--date YYYY-MM-DD | --from YYYY-MM-DD --to YYYY-MM-DD] [--format text|json] [--base-url URL]'

const DAY_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const DAY_MS = 86_400_000

/**
 * Accept only a real UTC calendar date. Reject malformed keys and
 * impossible dates (2026-02-29, 2026-02-30, 2026-13-01) instead of
 * letting Date.parse roll them into a neighbouring day.
 */
export function parseDailyChallengeDate(value) {
  if (typeof value !== 'string' || !DAY_KEY_PATTERN.test(value)) {
    throw new CommandError(`Invalid UTC date ${JSON.stringify(value)}. Expected YYYY-MM-DD.\n${DAILY_CHALLENGE_USAGE}`)
  }
  const match = DAY_KEY_PATTERN.exec(value)
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day) ||
    month < 1 || month > 12 || day < 1 || day > 31) {
    throw new CommandError(`Invalid UTC date ${JSON.stringify(value)}. Expected YYYY-MM-DD.\n${DAILY_CHALLENGE_USAGE}`)
  }
  const timestamp = Date.UTC(year, month - 1, day)
  const check = new Date(timestamp)
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    throw new CommandError(`Invalid UTC date ${JSON.stringify(value)}: no such calendar day.\n${DAILY_CHALLENGE_USAGE}`)
  }
  return value
}

/** Inclusive UTC date list for a bounded range, in calendar order. */
export function dailyChallengeDates(from, to) {
  const start = parseDailyChallengeDate(from)
  const end = parseDailyChallengeDate(to)
  const startMs = Date.parse(`${start}T00:00:00.000Z`)
  const endMs = Date.parse(`${end}T00:00:00.000Z`)
  if (endMs < startMs) {
    throw new CommandError(`Invalid range: --from ${start} is after --to ${end}.\n${DAILY_CHALLENGE_USAGE}`)
  }
  const count = Math.round((endMs - startMs) / DAY_MS) + 1
  if (count > DAILY_CHALLENGE_MAX_DAYS) {
    throw new CommandError(`Invalid range: ${count} days exceeds the ${DAILY_CHALLENGE_MAX_DAYS}-day limit.\n${DAILY_CHALLENGE_USAGE}`)
  }
  return Array.from({ length: count }, (_, index) =>
    new Date(startMs + index * DAY_MS).toISOString().slice(0, 10))
}

/** Today's UTC date, for the no-argument default. */
export function dailyChallengeToday() {
  return new Date().toISOString().slice(0, 10)
}

function loadDailyChallengeModules(loader) {
  return Promise.all([
    loader.ssrLoadModule('/src/systems/CourseLibrary.ts'),
    loader.ssrLoadModule('/src/core/WorldSeed.ts'),
  ])
}

/**
 * Resolve one UTC day through the same rotation the flight plan uses:
 * resolveCourseDefinition on daily-ops at noon UTC, and the replay link
 * through worldSeedReplayUrl. The link is verified by parsing it back:
 * its day param must round-trip to this date and its seed param must
 * match the resolved seed, or the day fails instead of printing a
 * link that would launch a different challenge.
 */
function resolveDailyChallengeDay(library, worldSeed, date, baseUrl) {
  const timestamp = library.dailyOpsTimestampForDayKey(date)
  if (timestamp === null) {
    throw new CommandError(`Cannot resolve Daily challenge for ${date}: not a valid UTC day.`)
  }
  const resolved = library.resolveCourseDefinition(library.courseDefinitionForId('daily-ops'), timestamp)
  if (resolved.seed === null || resolved.profile === null) {
    throw new CommandError(`Cannot resolve Daily challenge for ${date}: no seed or profile.`)
  }
  const replayLink = worldSeed.worldSeedReplayUrl(baseUrl, resolved.seed, 'daily-ops', date)
  if (replayLink === null) {
    throw new CommandError(`Cannot build a replay link for ${date}.`)
  }
  let replayDay = null
  let replaySeed = null
  try {
    const params = new URL(replayLink).searchParams
    const dayTimestamp = library.dailyOpsTimestampForDayKey(params.get('day'))
    replayDay = dayTimestamp === null ? null : library.dailyOpsDayKey(dayTimestamp)
    replaySeed = Number(params.get('seed'))
  } catch {
    throw new CommandError(`Cannot verify the replay link for ${date}.`)
  }
  if (replayDay !== date || replaySeed !== resolved.seed) {
    throw new CommandError(`Replay link for ${date} resolves to ${replayDay ?? 'nothing'} / seed ${replaySeed}, not this challenge.`)
  }
  return {
    date,
    course: 'daily-ops',
    label: 'Daily challenge',
    seed: resolved.seed,
    profile: resolved.profile,
    weather: resolved.weather ?? null,
    timeOfDay: resolved.timeOfDay ?? null,
    runId: library.courseRunId(library.courseDefinitionForId('daily-ops'), timestamp),
    replayLink,
    replayDay,
    replaySeed,
  }
}

export async function resolveDailyChallengeDays(loader, dates, baseUrl) {
  const [library, worldSeed] = await loadDailyChallengeModules(loader)
  const days = dates.map(date => resolveDailyChallengeDay(library, worldSeed, date, baseUrl))
  return {
    course: 'daily-ops',
    label: 'Daily challenge',
    from: dates[0],
    to: dates[dates.length - 1],
    days,
  }
}

export function formatDailyChallengeReport(report, format) {
  if (format === 'json') return `${JSON.stringify(report, null, 2)}\n`
  const count = report.days.length
  const lines = [`Daily challenge ${report.from} to ${report.to} (${count} day${count === 1 ? '' : 's'}):`]
  for (const day of report.days) {
    const time = day.timeOfDay === null ? '' : ` timeOfDay ${day.timeOfDay}`
    lines.push(`${day.date} | Daily challenge | seed ${day.seed} | profile ${day.profile} | weather ${day.weather ?? 'none'}${time} | run ${day.runId}`)
    lines.push(`  replay ${day.replayLink}`)
  }
  return `${lines.join('\n')}\n`
}

export async function runDailyChallengeCommand(args) {
  const parsed = parseDailyChallengeArgs(args)
  if (parsed.help) {
    console.log(DAILY_CHALLENGE_USAGE)
    return 0
  }
  const dates = dailyChallengeDates(parsed.from, parsed.to)
  const loader = await openReplayLoader()
  try {
    const report = await resolveDailyChallengeDays(loader, dates, parsed.baseUrl)
    process.stdout.write(formatDailyChallengeReport(report, parsed.format))
    return 0
  } finally {
    await loader.close()
  }
}

function parseDailyChallengeBaseUrl(value) {
  if (value === undefined) return DAILY_CHALLENGE_DEFAULT_BASE_URL
  let url
  try {
    url = new URL(value)
  } catch {
    throw new CommandError(`Invalid --base-url ${JSON.stringify(value)}: not a URL.\n${DAILY_CHALLENGE_USAGE}`)
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new CommandError(`Invalid --base-url ${JSON.stringify(value)}: expected http or https.\n${DAILY_CHALLENGE_USAGE}`)
  }
  return value
}

/**
 * One day (--date), one bounded range (--from/--to), or today by default.
 * --date and --from/--to do not mix; --from without --to (and vice versa)
 * is a usage error, not a silent default.
 */
export function parseDailyChallengeArgs(args) {
  const { values } = parseArgs({
    args,
    options: {
      date: { type: 'string' },
      from: { type: 'string' },
      to: { type: 'string' },
      format: { type: 'string', default: 'text' },
      'base-url': { type: 'string' },
      help: { type: 'boolean' },
    },
    allowPositionals: true,
  })
  if (values.help) return { help: true }
  if (values.format !== 'text' && values.format !== 'json') {
    throw new CommandError(`Invalid --format ${JSON.stringify(values.format)}. Expected text or json.\n${DAILY_CHALLENGE_USAGE}`)
  }
  const baseUrl = parseDailyChallengeBaseUrl(values['base-url'])
  if (values.date !== undefined) {
    if (values.from !== undefined || values.to !== undefined) {
      throw new CommandError(`--date does not combine with --from/--to.\n${DAILY_CHALLENGE_USAGE}`)
    }
    const date = parseDailyChallengeDate(values.date)
    return { from: date, to: date, format: values.format, baseUrl }
  }
  if ((values.from === undefined) !== (values.to === undefined)) {
    throw new CommandError(`--from and --to must be given together.\n${DAILY_CHALLENGE_USAGE}`)
  }
  if (values.from === undefined) {
    const today = dailyChallengeToday()
    return { from: today, to: today, format: values.format, baseUrl }
  }
  const from = parseDailyChallengeDate(values.from)
  const to = parseDailyChallengeDate(values.to)
  return { from, to, format: values.format, baseUrl }
}

