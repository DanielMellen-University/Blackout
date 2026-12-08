/** Scheduled minute marks and heap peak helpers for the endurance memory summary. */

/**
 * One row per scheduled minute mark (0 s, 60 s, ...) up to the flight's final
 * simulated second, taking the first sample at or after each mark. A trailing
 * sample that falls off the schedule never becomes a row of its own, so the
 * minute-mark count always matches the runner's still cadence.
 * Returns `{ marks, missing }`; `missing` is the first mark second with no
 * sample at or after it, or null.
 */
export function scheduledMinuteMarks(samples, finalSeconds) {
  const marks = []
  for (let minute = 0; minute * 60 <= finalSeconds; minute++) {
    const sample = samples.find((s) => s.seconds >= minute * 60)
    if (!sample) return { marks, missing: minute * 60 }
    marks.push({ minute, sample })
  }
  return { marks, missing: null }
}

/** The highest-heap sample across every validated sample, first one on ties. */
export function peakSample(samples) {
  let peak = samples[0]
  for (const sample of samples) {
    if (sample.heapBytes > peak.heapBytes) peak = sample
  }
  return peak
}
