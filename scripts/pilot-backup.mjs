import { runPilotBackupCommand } from './lib/pilot-backup-command.mjs'

try {
  process.exitCode = await runPilotBackupCommand(process.argv.slice(2))
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 2
}
