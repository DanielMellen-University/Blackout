import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { nodeVersionNotice } from './helpers/nodeVersion'

describe('Node version notice', () => {
  it('stays quiet on the pinned major', () => {
    expect(nodeVersionNotice('v22.23.5', '22\n')).toBeNull()
    expect(nodeVersionNotice('22.1.0', 'v22')).toBeNull()
    expect(nodeVersionNotice('v22.0.0', '22.11.0')).toBeNull()
  })

  it('names both majors when they differ', () => {
    const notice = nodeVersionNotice('v24.22.1', '22')
    expect(notice).toContain('Node 24')
    expect(notice).toContain('Node 22')
    expect(notice).toContain('hydrology')
  })

  it('stays quiet when either version cannot be read', () => {
    expect(nodeVersionNotice('v24.1.0', '')).toBeNull()
    expect(nodeVersionNotice('v24.1.0', 'lts/*')).toBeNull()
    expect(nodeVersionNotice('nightly', '22')).toBeNull()
  })

  it('is wired into the vitest config', () => {
    const config = readFileSync(new URL('../vitest.config.ts', import.meta.url), 'utf8')
    expect(config).toContain("globalSetup: ['tests/setup/nodeVersion.ts']")
  })

  it('documents the Node 22-only requirement and why in the README', () => {
    // Backlog item 5, pin route: the token used for API commits has no
    // workflow scope, so .github/workflows/ci.yml cannot be edited that
    // way and no Node 24 CI job can be added from here. The pin stands
    // instead, and CI proves the documentation exists: the README must
    // name the pinned major, the newer major it warns about, and the
    // hydrology-hash rounding reason.
    const pinned = readFileSync(new URL('../.nvmrc', import.meta.url), 'utf8').trim()
    const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
    expect(readme).toContain(`Node ${pinned}`)
    expect(readme).toContain('Node 24')
    expect(readme).toContain('hydrology')
    expect(readme).toContain('round')
  })

  it('declares the pinned major in package engines', () => {
    const pinned = readFileSync(new URL('../.nvmrc', import.meta.url), 'utf8').trim()
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
    const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'))
    expect(pkg.engines?.node).toBe(`${pinned}.x`)
    expect(lock.packages?.['']?.engines?.node).toBe(`${pinned}.x`)
  })
})
