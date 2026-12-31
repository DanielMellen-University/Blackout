import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const builds = JSON.parse(readFileSync(new URL('../docs/rewrite-release/builds.json', import.meta.url), 'utf8'))

export function verifyBundle(role, buildCommit, files) {
  const expected = builds[role]
  assert(['baseline','candidate'].includes(role) && expected, 'Unknown build role')
  assert.equal(buildCommit, expected.buildCommit, 'Wrong build commit')
  assert.deepEqual(files, expected.files, 'Bundle manifest mismatch')
  const sorted = Object.entries(files).sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0)
  return createHash('sha256').update(JSON.stringify(sorted)).digest('hex')
}
