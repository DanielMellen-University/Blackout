import { readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { CommandError, openReplayLoader } from './operation-replay-command.mjs'

export const PILOT_BACKUP_STORAGE_MAX_BYTES = 8 * 1024 * 1024

const usage = 'usage: node scripts/pilot-backup.mjs export|preview|import <storage.json> <backup.json>'

/**
 * A localStorage-shaped view over a plain JSON object, so the backup
 * commands can run on a storage dump without a browser.
 */
export function createJsonStorage(entries = {}) {
  const data = new Map(Object.entries(entries))
  return {
    get length() {
      return data.size
    },
    key(index) {
      return [...data.keys()][index] ?? null
    },
    getItem(key) {
      return data.get(key) ?? null
    },
    setItem(key, value) {
      data.set(key, value)
    },
    removeItem(key) {
      data.delete(key)
    },
    entries() {
      return Object.fromEntries(data)
    },
  }
}

export function loadStorageFile(path) {
  let text
  try {
    text = readFileSync(path, 'utf8')
  } catch {
    throw new CommandError(`Cannot read storage file ${JSON.stringify(path)}.\n${usage}`)
  }
  if (text.length > PILOT_BACKUP_STORAGE_MAX_BYTES) {
    throw new CommandError(`Storage file ${JSON.stringify(path)} exceeds the ${PILOT_BACKUP_STORAGE_MAX_BYTES}-byte limit.\n${usage}`)
  }
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new CommandError(`Storage file ${JSON.stringify(path)} is not valid JSON.\n${usage}`)
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) ||
    Object.values(parsed).some(value => typeof value !== 'string')) {
    throw new CommandError(`Storage file ${JSON.stringify(path)} must be a JSON object of string values.\n${usage}`)
  }
  return createJsonStorage(parsed)
}

export function saveStorageFile(path, storage) {
  writeFileSync(path, `${JSON.stringify(storage.entries(), null, 2)}\n`, 'utf8')
}

export function loadBackupFile(path) {
  try {
    return readFileSync(path, 'utf8')
  } catch {
    throw new CommandError(`Cannot read backup file ${JSON.stringify(path)}.\n${usage}`)
  }
}

export function formatPilotBackupPreview(preview) {
  const lines = [`Pilot backup preview: ${preview.courseCount} course(s).`]
  for (const course of preview.courses) {
    lines.push(`- ${course.courseId}: best local ${course.bestLocal} / import ${course.bestImported} (${course.best}), history ${course.history}`)
  }
  if (preview.favoritesAdded.length > 0) {
    lines.push(`Favorites added: ${preview.favoritesAdded.join(', ')}`)
  }
  if (preview.recentsAdded.length > 0) {
    lines.push(`Recents added: ${preview.recentsAdded.join(', ')}`)
  }
  if (preview.seededAdded > 0) {
    lines.push(`Seeded records added: ${preview.seededAdded}`)
  }
  return lines.join('\n')
}

export function formatPilotBackupSummary(summary) {
  return [
    `Pilot backup imported: ${summary.coursesAdded} course(s) added, ${summary.coursesMerged} merged, ${summary.coursesKept} kept.`,
    ...(summary.favoritesAdded.length > 0 ? [`Favorites added: ${summary.favoritesAdded.join(', ')}`] : []),
    ...(summary.recentsAdded.length > 0 ? [`Recents added: ${summary.recentsAdded.join(', ')}`] : []),
    ...(summary.seededAdded > 0 ? [`Seeded records added: ${summary.seededAdded}`] : []),
  ].join('\n')
}

function loadPilotBackupModule(loader) {
  return loader.ssrLoadModule('/src/core/PilotBackup.ts')
}

async function runExport(storagePath, backupPath, loader) {
  const storage = loadStorageFile(storagePath)
  const { exportPilotBackup } = await loadPilotBackupModule(loader)
  const backup = exportPilotBackup(storage)
  writeFileSync(backupPath, `${JSON.stringify(backup, null, 2)}\n`, 'utf8')
  console.log(`Pilot backup exported: ${Object.keys(backup.records.best).length} best score(s), ${Object.keys(backup.records.history).length} history record(s), ${backup.favorites.length} favorite(s), ${backup.recents.length} recent(s).`)
  return 0
}

async function runPreview(storagePath, backupPath, loader) {
  const storage = loadStorageFile(storagePath)
  const raw = loadBackupFile(backupPath)
  const { previewPilotBackupImport } = await loadPilotBackupModule(loader)
  const result = previewPilotBackupImport(storage, raw)
  if (!result.ok) {
    throw new CommandError(`Invalid backup ${JSON.stringify(backupPath)}:\n${result.errors.map(error => `- ${error}`).join('\n')}`)
  }
  console.log(formatPilotBackupPreview(result.preview))
  return 0
}

async function runImport(storagePath, backupPath, loader) {
  const storage = loadStorageFile(storagePath)
  const raw = loadBackupFile(backupPath)
  const { importPilotBackup } = await loadPilotBackupModule(loader)
  // Validate and merge in memory first; the storage file is only rewritten
  // once the import reports success, so a rejected import leaves it intact.
  const result = importPilotBackup(storage, raw)
  if (!result.ok) {
    throw new CommandError(`Invalid backup ${JSON.stringify(backupPath)}:\n${result.errors.map(error => `- ${error}`).join('\n')}`)
  }
  saveStorageFile(storagePath, storage)
  console.log(formatPilotBackupSummary(result.summary))
  return 0
}

/** Run one pilot-backup command. Exit codes: 0 ok, 2 unreadable or invalid. */
export async function runPilotBackupCommand(args) {
  const { values, positionals } = parseArgs({
    args,
    options: { help: { type: 'boolean' } },
    allowPositionals: true,
  })
  if (values.help) {
    console.log(`${usage}\nCommands: export writes a backup, preview shows what an import would do, import merges a backup into the storage file.`)
    return 0
  }
  const [command, storagePath, backupPath] = positionals
  if (!['export', 'preview', 'import'].includes(command) || !storagePath || !backupPath || positionals.length !== 3) {
    throw new CommandError(usage)
  }
  const loader = await openReplayLoader()
  try {
    if (command === 'export') return await runExport(storagePath, backupPath, loader)
    if (command === 'preview') return await runPreview(storagePath, backupPath, loader)
    return await runImport(storagePath, backupPath, loader)
  } finally {
    await loader.close()
  }
}
