import { parseArgs } from 'node:util'
import { CommandError, openReplayLoader, readReplay } from './lib/operation-replay-command.mjs'

const usage = 'usage: npm run debrief:operation -- [--format=text|json|html] <replay> [candidate]'

async function debrief(args) {
  const { values, positionals } = parseArgs({
    args,
    options: { format: { type: 'string', default: 'text' }, help: { type: 'boolean' } },
    allowPositionals: true,
  })
  if (values.help) {
    console.log(`${usage}\nExit codes: 0 verified, 1 score claim mismatch, 2 unreadable or invalid.`)
    return 0
  }
  if (values.format !== 'text' && values.format !== 'json' && values.format !== 'html') {
    throw new CommandError(`Invalid format ${JSON.stringify(values.format)}.\n${usage}`)
  }
  if (positionals.length < 1 || positionals.length > 2) throw new CommandError(usage)

  const loader = await openReplayLoader()
  try {
    const { OPERATION_REPLAY_MAX_BYTES } = await loader.ssrLoadModule('/src/systems/operation/replayFile.ts')
    const {
      inspectOperationReplay, createReplayDebriefReport, formatReplayReport,
    } = await loader.ssrLoadModule('/src/systems/operation/replayDebrief.ts')
    const flights = positionals.map(path => {
      const result = inspectOperationReplay(path, readReplay(path, OPERATION_REPLAY_MAX_BYTES))
      if (!result.ok) throw new CommandError(`Invalid replay ${JSON.stringify(path)}: ${result.reason} at ${result.path}`)
      return result.flight
    })
    const [baseline, candidate] = flights
    const report = createReplayDebriefReport(baseline, candidate)
    if (values.format === 'html') {
      const { formatReplayReportHtml } = await loader.ssrLoadModule('/src/systems/operation/replayDebriefHtml.ts')
      console.log(formatReplayReportHtml(report))
    } else {
      console.log(values.format === 'json' ? JSON.stringify(report, null, 2) : formatReplayReport(report))
    }
    return flights.every(flight => flight.matches) ? 0 : 1
  } finally {
    await loader.close()
  }
}

try {
  process.exitCode = await debrief(process.argv.slice(2))
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 2
}
