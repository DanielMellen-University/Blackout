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
