// The requested gate count comes from the benchmark plan, never the observed run.
export function expectedAirborneGates(value) {
  const count = Number(value)
  if (!Number.isInteger(count) || count < 8 || count > 20) {
    throw Error('REVIEW_PART=airborne requires REVIEW_EXPECTED_GATES from 8 to 20')
  }
  return count
}

export function passesAirborneFinish(final, { course, seed, gates }) {
  if (!final || final.course !== course || final.seed !== seed) return false
  if (final.status !== 'ok' || final.onGround !== false || final.phase !== 'complete' ||
      final.resultsOpen !== true || final.impact || final.contact) return false
  if (final.total !== gates || final.next !== gates || !Array.isArray(final.gates) ||
      final.gates.length !== gates || !final.gates.every(gate => gate?.passed === true)) return false

  // The result stores the versioned record ID, not the catalog course slug.
  const result = final.result
  return typeof final.recordId === 'string' && final.recordId.length > 0 &&
    result?.courseId === final.recordId && result.gatesCleared === gates &&
    result.gatesTotal === gates && !result.endedByCrash && !result.ditched
}
