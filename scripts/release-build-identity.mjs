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

export async function verifyServedBundle(base, role, commit, files, request = fetch) {
  verifyBundle(role, commit, files)
  const served = {}
  for (const path of Object.keys(files)) {
    const url = new URL(path, base)
    const response = await request(url, { redirect: 'error', cache: 'no-store' })
    assert.equal(response.status,200,'Missing served asset: ' + path)
    served[path] = createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex')
  }
  return verifyBundle(role,commit,served)
}
