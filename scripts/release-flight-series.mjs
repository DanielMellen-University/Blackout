import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { summarize } from './release-flight-summary.mjs'
import { verifyPairIdentity, verifyRehearsalPair } from './release-rehearsal.mjs'

export function verifyRounds(rows, role, rehearsalDigests) {
  assert.equal(rows.length,3,'Three cold launches required per build')
  assert.deepEqual(rows.map(r=>r.round).sort(),[1,2,3],'Duplicate or missing round')
  const ordered = [...rows].sort((a,b)=>a.round-b.round)
  for (const [i,r] of ordered.entries()) {
    assert.equal(r.protocol,'hardware')
    assert.equal(r.hardware.role,role)
    assert.deepEqual(r.rehearsalDigests,rehearsalDigests,'Rehearsal receipt mismatch')
    assert(Number.isFinite(r.processStart) && r.processStart <= r.navigationStart &&
      r.navigationStart <= r.timeOrigin + r.start && r.start <= r.flyingAt,'Invalid cold-launch clock')
    if (i) assert(ordered[i-1].timeOrigin + ordered[i-1].timestamps.at(-1) < r.processStart,'Reused or overlapping launch')
  }
  return ordered
}

export async function compareSeries(rehearsalFiles, roundFiles) {
  assert.equal(rehearsalFiles.length,2)
  assert.equal(roundFiles.length,6)
  const bytes = await Promise.all(rehearsalFiles.map(file => readFile(file)))
  const rehearsals = bytes.map(b=>JSON.parse(b))
  const digests = bytes.map(b=>createHash('sha256').update(b).digest('hex'))
  const target = rehearsals[1].hardware
  verifyRehearsalPair(rehearsals[0],rehearsals[1],target,'hardware')
  const rounds = await Promise.all(roundFiles.map(async file=>JSON.parse(await readFile(file))))
  const [before,after] = ['baseline','candidate'].map(role=>verifyRounds(rounds.filter(r=>r.hardware.role===role),role,digests))
  const all = [...rounds].sort((a,b)=>a.processStart-b.processStart)
  for (const [i,r] of all.entries()) {
    assert(r.processStart > Math.max(...rehearsals.map(h=>h.timeOrigin+h.timestamps.at(-1))),'Full flight preceded rehearsal')
    if (i) assert(all[i-1].timeOrigin + all[i-1].timestamps.at(-1) < r.processStart,'Overlapping full flights')
  }
  return before.map((baseline,i)=>{
    const candidate = after[i]
    verifyPairIdentity(baseline,candidate,target,'hardware')
    assert.equal(baseline.device.agent,rehearsals[0].device.agent)
    const times = r=>({ browserStartToFlightMs:r.timeOrigin+r.flyingAt-r.processStart,
      navigationToFlightMs:r.timeOrigin+r.flyingAt-r.navigationStart, ...summarize(r) })
    return { round:i+1,baseline:times(baseline),candidate:times(candidate) }
  })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = process.argv.slice(2)
  console.log(JSON.stringify(await compareSeries(files.slice(0,2),files.slice(2)),null,2))
}
