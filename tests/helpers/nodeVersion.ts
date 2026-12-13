export function nodeVersionNotice(runningVersion: string, pinned: string): string | null {
  const running = /^v?(\d+)\./.exec(runningVersion.trim())?.[1]
  const wanted = /^v?(\d+)(?:\.|$)/.exec(pinned.trim())?.[1]
  if (!running || !wanted || running === wanted) return null
  return `Running tests on Node ${running}, but .nvmrc pins Node ${wanted}. ` +
    'Use the pinned version to match CI.'
}
