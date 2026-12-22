// Run against a local production preview or the development comparison URL.
import assert from 'node:assert/strict'
import {mkdir, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import binary from '@sparticuz/chromium'
import {preview} from 'vite'

const output = process.env.BASELINE_OUT ?? 'artifacts/terrain/rewrite-baseline'
const viewport = {width: 960, height: 540}
const fixtures = [
  {name: 'cruise', seed: 140659058, duration: 1.85, inputs: []},
  {name: 'boost-brake', seed: 8, duration: 3.25, inputs: [[0, 'ShiftLeft', true], [0.06, 'KeyW', true], [1, 'KeyW', false], [2.5, 'ShiftLeft', false], [2.6, 'Space', true], [3.1, 'Space', false]]},
  {name: 'bank', seed: 219, duration: 2.0, inputs: [[0.35, 'KeyW', true], [0.6, 'KeyW', false], [1, 'KeyQ', true], [1.35, 'KeyQ', false]]},
]
const server = process.env.BASELINE_URL ? null : await preview({
  preview: {host: '127.0.0.1', port: 5358, strictPort: true}, logLevel: 'error',
})
let browser
try {
  await mkdir(output, {recursive: true})
  browser = await chromium.launch({executablePath: await binary.executablePath(),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']})
  const requested = process.argv.slice(2)
  assert(requested.every(name => fixtures.some(fixture => fixture.name === name)), 'Unknown flight fixture')
  for (const fixture of fixtures.filter(item => !requested.length || requested.includes(item.name))) {
    const page = await browser.newPage({viewport, deviceScaleFactor: 1})
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(({inputs, duration}) => {
      const raf = window.requestAnimationFrame.bind(window)
      const rows = [], applied = []
      let prior, nextInput = 0
      window.baseline = {rows, applied, done: false}
      window.requestAnimationFrame = callback => raf(timestamp => {
        if (window.baseline.done) return // Hold the final image after the measured flight.
        const hud = document.getElementById('hud')
        if (!hud || hud.hidden) return callback(timestamp)
        const seconds = Number(hud.dataset.flightSeconds || 0)
        while (nextInput < inputs.length && inputs[nextInput][0] <= seconds) {
          const [, code, down] = inputs[nextInput++]
          document.activeElement.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {code, bubbles: true}))
          applied.push({seconds, code, down})
        }
        const start = performance.now()
        callback(timestamp)
        const end = performance.now()
        const elapsed = Number(hud.dataset.flightSeconds)
        if (prior !== undefined && elapsed > seconds) rows.push({
          elapsed, intervalMs: start - prior, callbackMs: end - start,
          speed: Number(document.getElementById('velocity').textContent),
          altitude: Number(document.getElementById('agl').textContent),
          drive: document.getElementById('drive').textContent,
        })
        prior = start
        if (elapsed >= duration) window.baseline.done = true
      })
    }, fixture)
    const url = new URL(process.env.BASELINE_URL ?? server.resolvedUrls.local[0])
    url.searchParams.set('seed', fixture.seed)
    await page.goto(url.href, {waitUntil: 'domcontentloaded'})
    await page.locator('#loading').waitFor({state: 'hidden', timeout: 120000})
    const readyMs = await page.evaluate(() => performance.now())
    await page.getByRole('button', {name: /^Launch flight/}).click()
    await page.waitForFunction(() => window.baseline.done || (window.baseline.rows.length && document.getElementById('hud').hidden), null, {timeout: 180000, polling: 250})
      .catch(async error => {
        console.error(await page.evaluate(() => ({flight: document.getElementById('hud').dataset.flightSeconds,
          title: document.getElementById('title').textContent, hudHidden: document.getElementById('hud').hidden,
          rows: window.baseline.rows.slice(-2)})), errors)
        throw error
      })
    const report = await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      const driver = gl.getExtension('WEBGL_debug_renderer_info')
      return {...window.baseline, renderer: gl.getParameter(driver.UNMASKED_RENDERER_WEBGL),
        buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight]}
    })
    assert.deepEqual(errors, [])
    assert(report.done, fixture.name + ' ended early: ' + JSON.stringify(report.rows.at(-1)))
    assert.match(report.renderer, /SwiftShader/i)
    assert.equal(report.applied.length, fixture.inputs.length)
    assert(report.rows.length > 20 && report.rows.every(row => row.altitude > 0 && Number.isFinite(row.speed)))
    if (fixture.name === 'boost-brake') {
      assert(report.rows.some(row => row.drive === 'Boost') && report.rows.some(row => row.drive === 'Brake'))
    }
    const summary = {}
    for (const metric of ['intervalMs', 'callbackMs']) {
      const sorted = report.rows.map(row => row[metric]).sort((a, b) => a - b)
      summary[metric] = [0.5, 0.95, 1].map(q => +sorted[Math.ceil(q * sorted.length) - 1].toFixed(2))
    }
    console.log('Capturing', fixture.name, report.rows.length)
    await page.screenshot({path: join(output, fixture.name + '.jpg'), quality: 88})
    await writeFile(join(output, fixture.name + '.json'), JSON.stringify({
      fixture, readyMs, browser: browser.version(), viewport, summary, ...report,
    }, null, 2) + '\n')
    console.log(fixture.name, report.rows.length, summary)
    await page.close()
  }
} finally {
  await browser?.close()
  await server?.close()
}
