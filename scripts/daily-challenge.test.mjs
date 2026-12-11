import assert from 'node:assert/strict'
import test, { after, before } from 'node:test'
import {
  DAILY_CHALLENGE_MAX_DAYS,
  dailyChallengeDates,
  parseDailyChallengeArgs,
  parseDailyChallengeDate,
  resolveDailyChallengeDays,
} from './lib/daily-challenge-command.mjs'
import { openReplayLoader } from './lib/operation-replay-command.mjs'

let loader

before(async () => {
  loader = await openReplayLoader()
})

after(async () => {
  await loader.close()
})

test('daily challenge dates accept leap day and reject impossible dates', () => {
  assert.equal(parseDailyChallengeDate('2028-02-29'), '2028-02-29')
  assert.equal(parseDailyChallengeDate('2026-12-10'), '2026-12-10')
  for (const bad of ['2026-02-29', '2026-02-30', '2026-13-01', '2026-00-10', '2026-9-30', 'tomorrow', '', '2026/02/28']) {
    assert.throws(() => parseDailyChallengeDate(bad), /Invalid UTC date/)
  }
})

test('daily challenge range spans leap day and the midnight rollover', () => {
  assert.deepEqual(
    dailyChallengeDates('2028-02-28', '2028-03-01'),
    ['2028-02-28', '2028-02-29', '2028-03-01'],
  )
  assert.deepEqual(
    dailyChallengeDates('2026-09-30', '2026-10-01'),
    ['2026-09-30', '2026-10-01'],
  )
  assert.equal(dailyChallengeDates('2026-12-10', '2026-12-10').length, 1)
})

test('daily challenge range rejects reversed and over-long ranges', () => {
  assert.throws(() => dailyChallengeDates('2026-10-02', '2026-10-01'), /after --to/)
  assert.equal(dailyChallengeDates('2026-01-01', '2027-01-01').length, DAILY_CHALLENGE_MAX_DAYS)
  assert.throws(() => dailyChallengeDates('2026-01-01', '2027-01-02'), /exceeds the 366-day limit/)
})

test('daily challenge args accept one day or a range, never both', () => {
  assert.deepEqual(parseDailyChallengeArgs(['--date', '2028-02-29']), {
    from: '2028-02-29', to: '2028-02-29', format: 'text', baseUrl: 'http://localhost:5173/',
  })
  assert.equal(parseDailyChallengeArgs(['--from', '2026-09-30', '--to', '2026-10-01', '--format', 'json']).format, 'json')
  assert.throws(() => parseDailyChallengeArgs(['--date', '2026-12-10', '--from', '2026-12-10', '--to', '2026-12-11']), /does not combine/)
  assert.throws(() => parseDailyChallengeArgs(['--from', '2026-12-10']), /must be given together/)
  assert.throws(() => parseDailyChallengeArgs(['--format', 'yaml']), /Invalid --format/)
  assert.throws(() => parseDailyChallengeArgs(['--base-url', 'not-a-url']), /Invalid --base-url/)
  assert.throws(() => parseDailyChallengeArgs(['--base-url', 'ftp://example.com/']), /expected http or https/)
})

test('leap day resolves through the flight-plan rotation', async () => {
  const report = await resolveDailyChallengeDays(loader, ['2028-02-29'], 'http://localhost:5173/')
  assert.equal(report.course, 'daily-ops')
  assert.equal(report.from, '2028-02-29')
  assert.equal(report.to, '2028-02-29')
  const [day] = report.days
  assert.equal(day.date, '2028-02-29')
  assert.equal(day.seed, 327430)
  assert.equal(day.profile, 'storm')
  assert.equal(day.weather, 'storm')
  assert.equal(day.timeOfDay, null)
  assert.ok(day.runId.endsWith(':daily:2028-02-29'))
  assert.equal(day.replayLink, 'http://localhost:5173/?seed=327430&course=daily-ops&day=2028-02-29')
  assert.equal(day.replayDay, '2028-02-29')
  assert.equal(day.replaySeed, 327430)
})

test('midnight rollover gives the next day a different challenge', async () => {
  const report = await resolveDailyChallengeDays(loader, ['2026-09-30', '2026-10-01'], 'http://localhost:5173/')
  const [before, after] = report.days
  // 23:59:59 UTC on Sep 30 and 00:00:00 UTC on Oct 1 are different UTC days.
  const library = await loader.ssrLoadModule('/src/systems/CourseLibrary.ts')
  assert.equal(library.dailyOpsDayKey(Date.UTC(2026, 8, 30, 23, 59, 59)), '2026-09-30')
  assert.equal(library.dailyOpsDayKey(Date.UTC(2026, 9, 1, 0, 0, 0)), '2026-10-01')
  assert.notEqual(before.seed, after.seed)
  assert.notEqual(before.profile, after.profile)
  assert.equal(before.date, '2026-09-30')
  assert.equal(after.date, '2026-10-01')
  assert.equal(before.replayDay, '2026-09-30')
  assert.equal(after.replayDay, '2026-10-01')
})
