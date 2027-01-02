// Short entry-point diagnostic for paced dispatch after a stalled capture.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import binary from '@sparticuz/chromium'
import {preview} from 'vite'
import {installPacedClock} from './release-paced-clock.mjs'
import {verifyServedBundle} from './release-build-identity.mjs'
import {readFile} from 'node:fs/promises'

const {candidate} = JSON.parse(await readFile(new URL('../docs/rewrite-release/builds.json',import.meta.url)))
const out='artifacts/terrain/paced-clock-check'
await mkdir(out,{recursive:true})
const server=await preview({base:'/Blackout/',build:{outDir:process.env.BLACKOUT_PROFILE_DIST || 'dist-biome-playtest'},preview:{host:'127.0.0.1',port:5357,strictPort:true}})
let browser
try {
  const url=server.resolvedUrls.local[0]
  const manifestDigest=await verifyServedBundle(url,'candidate',candidate.buildCommit,candidate.files)
  browser=await chromium.launch({executablePath:await binary.executablePath(),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:480,height:270}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(installPacedClock)
  await page.addInitScript(()=>{window.blackoutObserveBiomes=true})
  await page.goto(url)
  const ready=phase=>page.waitForFunction(phase=>{
    window.flightClock.tick(0)
    return document.querySelector('#loading')?.hidden && window.blackoutTubePreview?.snapshot().phase===phase
  },phase,{polling:80,timeout:150000})
  await ready('ready')
  await page.locator('#play').click({force:true})
  await ready('flying')
  const snapshot=()=>page.evaluate(()=>{
    const s=window.blackoutTubePreview.snapshot()
    return {position:s.worldPosition,time:s.time,phase:s.phase,seed:s.seed,camera:s.camera,synchronousLoads:s.stream.synchronousLoads,impact:s.impact}
  })
  const before=await snapshot()
  await page.keyboard.down('ShiftLeft')
  await page.evaluate(()=>window.flightClock.advance(5))
  await page.screenshot({path:out+'/flight.jpg',quality:85})
  await page.waitForTimeout(200)
  await page.evaluate(()=>window.flightClock.advance(5))
  await page.keyboard.up('ShiftLeft')
  const after=await snapshot(),steps=await page.evaluate(()=>window.flightClock.steps)
  await writeFile(out+'/receipt.json',JSON.stringify({url,buildCommit:candidate.buildCommit,manifestDigest,before,after,steps,errors},null,2))
  assert.equal(page.url(),url)
  assert.equal(steps.length,10)
  for(const [i,step] of steps.entries()){
    assert(step.dispatched-step.start>=40)
    if(i){
      assert.equal(step.simulationMs-steps[i-1].simulationMs,40)
      assert(step.start>=steps[i-1].dispatched)
    }
  }
  assert(steps[5].start-steps[4].dispatched>=200)
  assert.deepEqual(errors,[])
  assert.equal(after.phase,'flying')
  assert.equal(after.synchronousLoads,0)
  assert.equal(after.impact,null)
  assert.notDeepEqual(after.position,before.position)
  console.log('Ten paced flight steps verified',manifestDigest)
} finally {await browser?.close();await server.close()}
