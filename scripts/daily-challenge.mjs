import { runDailyChallengeCommand } from './lib/daily-challenge-command.mjs'

try {
  process.exitCode = await runDailyChallengeCommand(process.argv.slice(2))
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 2
}
