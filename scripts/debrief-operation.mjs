import { CommandError, openReplayLoader, readReplay } from './lib/operation-replay-command.mjs'

const args = process.argv.slice(2)
let loader
try {
  if (args.length < 1 || args.length > 2) {
    throw new CommandError('usage: npm run debrief:operation -- <replay> [candidate]')
  }
  loader = await openReplayLoader()
  const { OPERATION_REPLAY_MAX_BYTES } = await loader.ssrLoadModule('/src/systems/operation/replayFile.ts')
  const {
    inspectOperationReplay, compareOperationReplays, formatReplayDebrief, formatReplayComparison,
  } = await loader.ssrLoadModule('/src/systems/operation/replayDebrief.ts')
  const flights = args.map(path => {
    const result = inspectOperationReplay(path, readReplay(path, OPERATION_REPLAY_MAX_BYTES))
    if (!result.ok) throw new CommandError(`Invalid replay ${JSON.stringify(path)}: ${result.reason} at ${result.path}`)
    return result.flight
  })
  const [baseline, candidate] = flights
  console.log(candidate
    ? formatReplayComparison(compareOperationReplays(baseline, candidate))
    : formatReplayDebrief(baseline))
  process.exitCode = flights.every(flight => flight.matches) ? 0 : 1
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 2
} finally {
  if (loader) await loader.close()
}
