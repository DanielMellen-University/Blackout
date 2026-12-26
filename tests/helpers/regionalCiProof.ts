import { basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll } from 'vitest'

/** Make each executed regional test file identifiable in the CI dot reporter. */
export function reportRegionalTestFile(url: string) {
  if (process.env.GITHUB_ACTIONS === 'true') {
    afterAll(() => console.info('Completed regional test file: ' + basename(fileURLToPath(url))))
  }
}
