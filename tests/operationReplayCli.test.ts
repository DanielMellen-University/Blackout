import { spawn, spawnSync } from 'node:child_process'
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync, truncateSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'
import { flyOperation } from '../src/systems/operation/harness'
import { OPERATION_REPLAY_MAX_BYTES, replayFileTranscript, serializeOperationReplayFile } from '../src/systems/operation/replayFile'

const script = fileURLToPath(new URL('../scripts/verify-operation.mjs', import.meta.url))
const debriefScript = fileURLToPath(new URL('../scripts/debrief-operation.mjs', import.meta.url))
const fixturePath = fileURLToPath(new URL('../docs/reviews/operation-11.040/seed-42-valley-commit.replay.json', import.meta.url))
const fixtureText = readFileSync(fixturePath, 'utf8')
const fixture = JSON.parse(fixtureText)
const dir = mkdtempSync(join(tmpdir(), 'operation-replay-'))
let invocation = 0
afterAll(() => rmSync(dir, { recursive: true, force: true }))

function run(args: string[], entrypoint = script) {
  return new Promise<{ status: number | null; stdout: string; stderr: string }>((resolve, reject) => {
    const stdoutPath = join(dir, `${invocation++}.stdout`)
    const stderrPath = join(dir, `${invocation}.stderr`)
    const stdout = openSync(stdoutPath, 'w')
    const stderr = openSync(stderrPath, 'w')
    // File descriptors also work in runners that cannot capture subprocess pipes.
    const child = spawn(process.execPath, [entrypoint, ...args], { timeout: 25_000, cwd: dir, stdio: ['ignore', stdout, stderr] })
    closeSync(stdout)
    closeSync(stderr)
    child.on('error', reject)
    child.on('close', status => resolve({
      status, stdout: readFileSync(stdoutPath, 'utf8'), stderr: readFileSync(stderrPath, 'utf8'),
    }))
  })
}

describe('operation replay debrief CLI', { timeout: 30_000 }, () => {
  it('reports the recorded flight score and stage times from any working directory', async () => {
    const result = await run([fixturePath], debriefScript)
    expect(result.status).toBe(0)
    expect(result.stdout).toContain('Seed 42 · valley then commit · complete · score verified')
    expect(result.stdout).toContain('Total: 61472 points (gold), 28.850 s')
    expect(result.stdout).toContain('transit: 18737 points,')
    expect(result.stderr).toBe('')
  })

  it('compares two checked exports in baseline to candidate order', async () => {
    const candidate = flyOperation(42, 'ridge', 'conserve')
    const path = join(dir, 'ridge-conserve.json')
    const stages = {
      ingress: candidate.stages[0]!.score,
      transit: candidate.stages[1]!.score,
      egress: candidate.stages[2]!.score,
    }
    writeFileSync(path, serializeOperationReplayFile(candidate.transcript!, { total: candidate.score, stages }))
    const result = await run([fixturePath, path], debriefScript)
    expect(result.status).toBe(0)
    expect(result.stdout).toContain('Candidate minus baseline: -18525 points, +8.883 s')
    expect(result.stdout).toContain('ingress: 0 points, 0.000 s')
    expect(result.stdout).toMatch(/transit: .*Different route/)
    expect(result.stdout).toMatch(/egress: .*Different energy choice/)
    const json = await run(['--format=json', fixturePath, path], debriefScript)
    const { stages: differences } = JSON.parse(json.stdout).comparison
    expect(differences[0].gates).toHaveLength(3)
    expect(differences[1].gates).toEqual([])
    expect(differences[2].gates).toEqual([])
    expect(result.stderr).toBe('')
  })

  it('emits an inspection as versioned JSON', async () => {
    const result = await run(['--format=json', fixturePath], debriefScript)
    expect(result.status).toBe(0)
    expect(result.stderr).toBe('')
    const report = JSON.parse(result.stdout)
    expect(report).toMatchObject({
      schemaVersion: 1,
      kind: 'inspection',
      flight: { score: 61472, matches: true, stages: [{ id: 'ingress', score: 17245 }, {}, {}] },
    })
    for (const stage of report.flight.stages) {
      const { time, flying, gates, discipline } = stage.scoreBreakdown
      expect(time + flying + gates + discipline).toBe(stage.score)
      expect(stage.gates).toHaveLength(3)
      expect(stage.gates.reduce((points: number, gate: { points: number }) => points + gate.points, 0)).toBe(gates)
      expect(stage.gates.every((gate: { elapsedSec: number }) => gate.elapsedSec >= 0 && gate.elapsedSec <= stage.elapsedSec)).toBe(true)
    }
  })

  it('emits a comparison as versioned JSON with numeric deltas', async () => {
    const result = await run(['--format=json', fixturePath, fixturePath], debriefScript)
    expect(result.status).toBe(0)
    expect(result.stderr).toBe('')
    expect(JSON.parse(result.stdout)).toMatchObject({
      schemaVersion: 1,
      kind: 'comparison',
      comparison: {
        score: 0, elapsedSec: 0,
        stages: [{
          id: 'ingress', brief: 'same', score: 0, elapsedSec: 0,
          scoreBreakdown: { time: 0, flying: 0, gates: 0, discipline: 0 },
          gates: [
            { number: 1, distanceM: 0, elapsedSec: 0, points: 0 },
            { number: 2, distanceM: 0, elapsedSec: 0, points: 0 },
            { number: 3, distanceM: 0, elapsedSec: 0, points: 0 },
          ],
        }, {}, {}],
      },
    })
  })

  it.skipIf(process.platform === 'win32')('renders a standalone comparison and escapes replay names', async () => {
    const path = join(dir, 'pilot-<test>&.json')
    writeFileSync(path, fixtureText)
    const result = await run(['--format=html', path, fixturePath], debriefScript)
    expect(result.status).toBe(0)
    expect(result.stderr).toBe('')
    expect(result.stdout).toContain('<!doctype html>')
    expect(result.stdout).toContain('pilot-&lt;test&gt;&amp;.json')
    expect(result.stdout).toContain('<th scope="row">transit</th>')
    expect(result.stdout).toContain('<td>0.000 s</td>')
    expect(result.stdout).toContain('<h2>Gate differences</h2>')
    expect(result.stdout).not.toContain('<script')
  })

  it('rejects a file with a modified payload and its original checksum', async () => {
    const path = join(dir, 'tampered-debrief.json')
    writeFileSync(path, JSON.stringify({ ...fixture, seed: 73 }))
    const result = await run([path], debriefScript)
    expect(result.status).toBe(2)
    expect(result.stdout).toBe('')
    expect(result.stderr).toContain('integrity-mismatch at $.integrity')
  })
})

describe('operation replay CLI', { timeout: 30_000 }, () => {
  it('exits 0 for the sample from any working directory and prints a short summary', async () => {
    const result = await run([fixturePath])
    expect(result.status).toBe(0)
    expect(result.stdout).toContain('MATCH ridge-relay seed 42, valley then commit: 61472 (gold), 28.850 s, complete')
    expect(result.stdout).toContain('transit: claimed 18737, actual 18737, difference 0')
    expect(result.stderr).toBe('')
  })

  it('exits 1 for an intact file whose stage claim differs', async () => {
    const claimed = structuredClone(fixture.claimed)
    claimed.stages.transit += 10
    const path = join(dir, 'wrong-score.json')
    writeFileSync(path, serializeOperationReplayFile(replayFileTranscript(fixture), claimed))
    const result = await run([path])
    expect(result.status).toBe(1)
    expect(result.stdout).toContain('MISMATCH')
    expect(result.stdout).toContain('transit: claimed 18747, actual 18737, difference -10')
    expect(result.stderr).toBe('')
  })

  it('reports offsetting stage errors even when the total claim matches', async () => {
    const claimed = structuredClone(fixture.claimed)
    claimed.stages.ingress += 20
    claimed.stages.transit -= 20
    const path = join(dir, 'offsetting-score-errors.json')
    writeFileSync(path, serializeOperationReplayFile(replayFileTranscript(fixture), claimed))
    const result = await run([path])
    expect(result.status).toBe(1)
    expect(result.stdout).toContain('ingress: claimed 17265, actual 17245, difference -20')
    expect(result.stdout).toContain('transit: claimed 18717, actual 18737, difference 20')
    expect(result.stdout).toContain('Total: claimed 61472, actual 61472, difference 0')
    expect(result.stderr).toBe('')
  })

  it.each([
    ['truncated', '{', 'invalid-json'],
    ['tampered', JSON.stringify({ ...fixture, seed: 73 }), 'integrity-mismatch'],
  ])('exits 2 for %s input with a specific reason', async (name, contents, reason) => {
    const path = join(dir, `${name}.json`)
    writeFileSync(path, contents)
    const result = await run([path])
    expect(result.status).toBe(2)
    expect(result.stderr).toContain(`Invalid replay: ${reason} at $`)
    expect(result.stderr).toContain(JSON.stringify(path))
    expect(result.stdout).toBe('')
  })

  it.each([
    ['root', fixtureText.replace('{', '{"seed":0,'), '$.seed'],
    ['nested', fixtureText.replace('"total":', '"total":99999,"total":'), '$.claimed.total'],
    ['sample', fixtureText.replace('"speed":', '"speed":0,"speed":'), '$.samples.egress[0].speed'],
    ['escape-equivalent', fixtureText.replace('"total":', String.raw`"\u0074otal":99999,"total":`), '$.claimed.total'],
  ])('exits 2 for duplicate %s keys even when the last value preserves the hash', async (name, contents, fieldPath) => {
    const path = join(dir, `duplicate-${name}.json`)
    writeFileSync(path, contents)
    const result = await run([path])
    expect(result.status).toBe(2)
    expect(result.stderr).toContain(`Invalid replay: duplicate-key at ${fieldPath}`)
    expect(result.stdout).toBe('')
  })

  it('exits 2 for an unreadable file', async () => {
    const result = await run([join(dir, 'missing.json')])
    expect(result.status).toBe(2)
    expect(result.stderr).toContain(`Cannot read replay ${JSON.stringify(join(dir, 'missing.json'))}: ENOENT`)
    expect(result.stderr).not.toContain('Invalid replay:')
    expect(result.stdout).toBe('')
  })

  it.skipIf(process.platform === 'win32')('escapes quotes and control characters in replay paths', async () => {
    const path = join(dir, 'invalid"\nreplay.json')
    writeFileSync(path, '{')
    const result = await run([path])
    expect(result.status).toBe(2)
    expect(result.stderr).toContain(JSON.stringify(path))
    expect(result.stderr).toContain('invalid-json at $')
    expect(result.stderr).not.toContain(path)
    expect(result.stdout).toBe('')
  })

  it('rejects directories explicitly rather than depending on OS read behavior', async () => {
    const result = await run([dir])
    expect(result.status).toBe(2)
    expect(result.stderr).toContain(`Cannot read replay ${JSON.stringify(dir)}: expected a regular file`)
    expect(result.stdout).toBe('')
  })

  it.skipIf(process.platform === 'win32')('rejects a FIFO without waiting for a writer', async () => {
    const path = join(dir, 'replay.pipe')
    const created = spawnSync('mkfifo', [path])
    expect(created.status).toBe(0)
    const result = await run([path])
    expect(result.status).toBe(2)
    expect(result.stderr).toContain('expected a regular file')
    expect(result.stdout).toBe('')
  })

  it('rejects an oversized file at the reader before decoding its content', async () => {
    const path = join(dir, 'oversized.json')
    writeFileSync(path, '')
    truncateSync(path, 16 * 1024 * 1024 + 1)
    const result = await run([path])
    expect(result.status).toBe(2)
    expect(result.stderr).toContain(`Cannot read replay ${JSON.stringify(path)}: exceeds the ${OPERATION_REPLAY_MAX_BYTES}-byte replay limit`)
    expect(result.stdout).toBe('')
  })

  it.each([{ args: [] }, { args: [fixturePath, fixturePath] }])('exits 2 for incorrect arguments %#', async ({ args }) => {
    const result = await run(args)
    expect(result.status).toBe(2)
    expect(result.stderr).toContain('usage: npm run verify:operation -- <file>')
    expect(result.stderr).toContain(`Expected exactly one replay file; received ${args.length} arguments.`)
    expect(result.stderr).toContain('Exit codes: 0 match, 1 mismatch, 2 unreadable or invalid.')
    expect(result.stderr).not.toContain('Invalid replay:')
    expect(result.stdout).toBe('')
  })
})
