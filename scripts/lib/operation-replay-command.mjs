import { closeSync, constants, fstatSync, openSync, readSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

export class CommandError extends Error {}

export function openReplayLoader() {
  // Load the TypeScript scorer without opening a listening port.
  return createServer({
    root: fileURLToPath(new URL('../../', import.meta.url)),
    configFile: false,
    logLevel: 'silent',
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
  })
}

export function readReplay(path, maxBytes) {
  let fd
  try {
    // Nonblocking open lets us reject FIFOs before waiting for a writer.
    fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK)
    const stat = fstatSync(fd)
    if (!stat.isFile()) throw new Error('expected a regular file')
    if (stat.size > maxBytes) throw new Error(`exceeds the ${maxBytes}-byte replay limit`)
    const chunks = []
    let length = 0
    for (;;) {
      // Read at most one byte beyond the budget, even if the file grows after stat.
      const chunk = Buffer.allocUnsafe(Math.min(64 * 1024, maxBytes - length + 1))
      const count = readSync(fd, chunk, 0, chunk.length, null)
      if (count === 0) break
      length += count
      if (length > maxBytes) throw new Error(`exceeds the ${maxBytes}-byte replay limit`)
      chunks.push(chunk.subarray(0, count))
    }
    return Buffer.concat(chunks, length).toString('utf8')
  } catch (error) {
    throw new CommandError(`Cannot read replay ${JSON.stringify(path)}: ${error.code ?? error.message}`)
  } finally {
    if (fd !== undefined) closeSync(fd)
  }
}
