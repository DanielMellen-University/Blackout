// Run on the reference PC with the pilot at the controls. Each browser launch
// gets its own temporary profile. The snapshots observe the normal game clock.
import assert from 'node:assert/strict'
import { verifyDevice, verifyRefresh } from './release-device.mjs'
import { verifyRehearsal, verifyRehearsalPair } from './release-rehearsal.mjs'
import { markerCodes, routeId } from './release-route.mjs'
import { summarize } from './release-flight-summary.mjs'
import { verifyBundle, verifyServedBundle } from './release-build-identity.mjs'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const smoke = ['--software-smoke','--software-rehearsal'].includes(process.argv[2])
const rehearsal = smoke || process.argv[2] === '--rehearse'
const role = process.argv[3] ?? 'candidate'
const builds = JSON.parse(await readFile(new URL('../docs/rewrite-release/builds.json',import.meta.url)))
if (smoke) assert(['baseline','candidate'].includes(role))
const hardware = smoke ? { cpu:'cloud', gpu:'SwiftShader', driver:'software', memory:'unmeasured',
  power:'unmeasured', route:routeId, role, buildCommit:builds[role].buildCommit } :
  JSON.parse(await readFile(process.argv[rehearsal ? 3 : 2], 'utf8'))
for (const key of ['cpu', 'gpu', 'driver', 'memory', 'power', 'route', 'buildCommit']) {
  assert(typeof hardware[key] === 'string' && hardware[key].trim(), 'Missing hardware/run field ' + key)
}
let rehearsalDigests
if (!rehearsal) {
  const bytes = await Promise.all(['baseline','candidate'].map(role => readFile(hardware.rehearsals[role])))
  const [baseline,candidate] = bytes.map(b => JSON.parse(b))
  verifyRehearsalPair(baseline,candidate,hardware,'hardware')
  rehearsalDigests = bytes.map(b => createHash('sha256').update(b).digest('hex'))
}
const dist = process.env.BLACKOUT_PROFILE_DIST ?? 'dist-biome-playtest'
const root = 'artifacts/terrain/' + (smoke ? 'step6-recorder-smoke' : 'step6-hardware')
await mkdir(root, { recursive: true })
const out = await mkdtemp(join(root, 'profile-'))
const manifest = {}
for (const entry of await readdir(dist, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue
  const path = join(entry.parentPath, entry.name)
  manifest[relative(dist, path).split('\\').join('/')] = createHash('sha256').update(await readFile(path)).digest('hex')
}
const manifestDigest = verifyBundle(hardware.role, hardware.buildCommit, manifest)
await writeFile(join(out, 'inputs.json'), JSON.stringify({ hardware, manifest, manifestDigest }, null, 2))
const server = await preview({ base: '/Blackout/', build: { outDir: dist },
  preview: { host: '127.0.0.1', port: 5358, strictPort: true } })

const launchUrl = 'http://127.0.0.1:5358/Blackout/'
let servedDigest

async function flight(round) {
  const errors = []
  const processStart = Date.now()
  const browser = smoke ? await chromium.launch({
    executablePath: await (await import('@sparticuz/chromium')).default.executablePath(),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  }) : await chromium.launch({ channel: 'chrome', headless: false })
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    await page.addInitScript(() => { window.blackoutObserveBiomes = true })
    await page.bringToFront()
    const refresh = await page.evaluate(() => new Promise(resolve => {
      const timestamps = []
      function sample(time) {
        timestamps.push(time)
        if (timestamps.length < 32) requestAnimationFrame(sample)
        else resolve({ timestamps, focused: document.hasFocus(), visible: document.visibilityState })
      }
      requestAnimationFrame(sample)
    }))
    verifyRefresh(refresh, smoke ? 'software' : 'hardware')
    const navigationStart = Date.now()
    await page.goto(launchUrl)
    assert.equal(page.url(),launchUrl)
    await page.waitForFunction(() => window.blackoutTubePreview && document.querySelector('#loading').hidden, null, { timeout: 180000 })
    const device = await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      return { renderer: info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
        buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], agent: navigator.userAgent }
    })
    verifyDevice(device, smoke ? 'software' : 'hardware', hardware.expectedRenderer)
    const start = await page.evaluate(() => performance.now())
    await page.locator('#play').click()
    await page.waitForFunction(() => document.querySelector('#loading').hidden &&
      document.querySelector('#panel').hidden && window.blackoutTubePreview.snapshot().phase === 'flying', null, { timeout: 180000 })
    console.log('Round', round, 'is flying. Keep focus and fly the agreed route.')
    const pending = page.evaluate(async ({ warmMs, flightMs, labels, rehearsal }) => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      const flyingAt = performance.now(), timeOrigin = performance.timeOrigin
      const timestamps = [], samples = [], input = [], sections = [], focusLosses = []
      for (const type of ['blur','visibilitychange']) {
        const target = type === 'blur' ? window : document
        target.addEventListener(type, () => {
          if (!document.hasFocus() || document.hidden) focusLosses.push({time:performance.now(), type})
        })
      }
      const held = new Set()
      for (const type of ['keydown','keyup']) addEventListener(type, event => {
        if (event.repeat) return
        const time = performance.now()
        input.push({time, type, code:event.code, alt:event.altKey, trusted:event.isTrusted})
        if (type === 'keydown') held.add(event.code)
        else held.delete(event.code)
        if (type === 'keydown' && event.altKey && labels[event.code]) {
          event.preventDefault()
          const state = window.blackoutTubePreview.snapshot()
          sections.push({time, label:labels[event.code], position:state.worldPosition,
            camera:state.camera, seed:state.seed, simSeconds:state.time, keys:[...held].sort()})
        }
      })
      window.blackoutRehearsal = { ready:true, markedSamples:0 }
      let lastSample = -Infinity
      return new Promise(resolve => {
        function frame(time) {
          timestamps.push(time)
          if (time - lastSample >= 1000 || time - flyingAt >= warmMs + flightMs || rehearsal && sections.at(-1)?.label === 'transit') {
            const state = window.blackoutTubePreview.snapshot()
            samples.push({ time, sampledAt:performance.now(), phase: state.phase, position: state.worldPosition, simSeconds:state.time, stream: state.stream,
              seed: state.seed, camera: state.camera, keys:[...held].sort(), crossed: state.crossed, triangles: state.submitted, draws: state.drawCalls,
              heap: performance.memory?.usedJSHeapSize, visible: document.visibilityState, focused: document.hasFocus(),
              buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight] })
            if (sections.at(-1)?.label === 'chamber') window.blackoutRehearsal.markedSamples++
            lastSample = time
          }
          const finished = rehearsal ? sections.at(-1)?.label === 'transit' || time - flyingAt >= 180000 : time - flyingAt >= warmMs + flightMs
          if (!finished && samples.at(-1).phase === 'flying') requestAnimationFrame(frame)
          else resolve({ timeOrigin, flyingAt, warmUntil: flyingAt + warmMs, timestamps, samples, input, sections, focusLosses })
        }
        requestAnimationFrame(frame)
      })
    }, { rehearsal, labels: markerCodes, warmMs: rehearsal ? 0 : 30000, flightMs: rehearsal ? 180000 : 600000 })
    if (rehearsal) {
      await page.waitForFunction(() => window.blackoutRehearsal?.ready)
      await page.keyboard.down('ShiftLeft')
      await page.keyboard.press('AltLeft+Digit1')
      await page.waitForFunction(() => window.blackoutRehearsal.markedSamples >= 3,null,{timeout:150000})
      await page.keyboard.up('ShiftLeft')
      await page.keyboard.press('AltLeft+Digit0')
    }
    const report = await pending
    const receipt = { round, rehearsalDigests, hardware, manifest, manifestDigest, servedDigest, url:page.url(), route: hardware.route, rendererMode:smoke ? 'software' : 'hardware', protocol: rehearsal ? 'rehearsal' : 'hardware', device, refresh, processStart, navigationStart, start, errors, ...report }
    await writeFile(join(out, 'round-' + round + '.json'), JSON.stringify(receipt))
    if (rehearsal) { verifyRehearsal(receipt); return }
    summarize(receipt)
    assert(report.timestamps.at(-1) >= report.warmUntil + (smoke ? 5000 : 600000), 'Incomplete flight')
    assert(report.samples.every(s => s.phase === 'flying' && s.seed === 219 && s.draws > 0 && s.visible === 'visible' &&
      s.buffer[0] === 1920 && s.buffer[1] === 1080), 'Invalid flight sample')
    assert(report.samples.every(s => s.focused) && report.focusLosses.length === 0, 'Flight lost focus')
    assert.deepEqual(errors, [])
  } finally { await browser.close() }
}
try {
  servedDigest = await verifyServedBundle(launchUrl,hardware.role,hardware.buildCommit,manifest)
  for (let round = 1; round <= (rehearsal ? 1 : 3); round++) await flight(round)
  console.log('Completed raw captures:', out)
} finally { await server.close() }
