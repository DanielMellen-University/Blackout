import { build } from 'vite'
import { chromium } from 'playwright-core'
import binary from '@sparticuz/chromium'
import { mkdir,readFile,writeFile } from 'node:fs/promises'
import { dirname,resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

// Package the opt-in survey only. No server, CDN, extra files or normal-game changes.
const streamed=process.argv.includes('--stream')
const pageName=streamed?'radius-stream.html':'radius-flight.html'
const dir=resolve(streamed?'artifacts/variable-tube-stream-portable':'artifacts/variable-tube-portable'),scratch=resolve(dir,'bundle')
await mkdir(dir,{recursive:true})
await build({configFile:false,base:'./',logLevel:'error',publicDir:false,
  build:{outDir:scratch,emptyOutDir:true,modulePreload:false,
    rolldownOptions:{input:resolve(pageName),output:{codeSplitting:false,entryFileNames:'flight.js'}}}})
const entry=resolve(scratch,pageName),markup=await readFile(entry,'utf8')
const external=/<script\b[^>]*\bsrc="([^"]+)"[^>]*>\s*<\/script>/g
const scripts=[...markup.matchAll(external)]
assert.equal(scripts.length,1)
const script=await readFile(resolve(dirname(entry),scripts[0][1]),'utf8')
assert(!/<\/script/i.test(script),'Could not safely embed compiled JavaScript')
const wrapped=markup.replace(external,()=>'<script type="module">\n'+script+'\n</script>')
  .replace('</style>','.controls a{color:#9ceadf;text-underline-offset:2px}.controls a:focus-visible{outline:2px solid #ffc275}</style>')
  .replace('Esc pause · R reset</p>', streamed
    ? 'Esc pause · R reset<br>Try <a href="?seed=616">World 616</a> · <a href="?seed=43819">World 43819</a></p>'
    : 'Esc pause · R reset<br>Start at <a href="?start=approach">Approach</a> · <a href="?start=wide">Wide chamber</a> · <a href="?start=neck">Narrow neck</a></p>')
assert.notEqual(wrapped,markup)
assert(!/<script\s[^>]*\bsrc=/.test(wrapped),'Portable file must not reference a script file')
const file=resolve(dir,streamed?'Blackout-Streamed-Tube-Preview.html':'Blackout-Tube-Flight-Preview.html')
await writeFile(file,wrapped)
const digest=createHash('sha256').update(wrapped).digest('hex')

let browser
try{
  browser=await chromium.launch({executablePath:await binary.executablePath(),
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const context=await browser.newContext({offline:true,viewport:{width:1152,height:648},deviceScaleFactor:1})
  const page=await context.newPage(),errors=[],requests=[]
  page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addInitScript(()=>{
    let pending=[],clock=1000
    window.requestAnimationFrame=f=>(pending.push(f),pending.length)
    window.portableTick=(n)=>{
      const frame=pending;pending=[];clock+=n
      for(const f of frame)f(clock)
      return window.tubeSurveyFlight.snapshot()
    }
  })
  await page.goto(pathToFileURL(file).href,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.tubeSurveyFlight,null,{timeout:25000})
  const tick=(n)=>page.evaluate(n=>window.portableTick(n),n)
  const ready=await tick(0)
  assert.equal(ready.state,'ready');assert.equal(ready.launchSite,'approach')
  await page.getByRole('button',{name:'Launch',exact:true}).click()
  for(let i=0;i<9;i++)await tick(80)
  const flight=await tick(80)
  assert.equal(flight.state,'flying');assert(flight.station>ready.station+14000)
  let crossing=null
  if(streamed){
    await page.keyboard.down('Shift')
    for(let i=0;i<102;i++){
      crossing=await tick(80)
      assert.equal(crossing.state,'flying')
      if(crossing.window.shifts>=2)break
    }
    await page.keyboard.up('Shift')
    assert(crossing&&crossing.window.shifts===2&&crossing.station>ready.station+250000)
    assert(crossing.window.peak<=35)
  }
  await page.getByRole('link',{name:streamed?'World 43819':'Wide chamber',exact:true}).click()
  await page.waitForFunction(()=>!!window.tubeSurveyFlight,null,{timeout:20000})
  const wide=await tick(0)
  if(streamed){assert.equal(wide.seed,43819);assert.equal(wide.window.shifts,0)}
  else{assert.equal(wide.launchSite,'wide');assert.equal(wide.diameter,384000)}
  await page.getByRole('button',{name:'Launch',exact:true}).click()
  for(let i=0;i<10;i++)await tick(80)
  const wideFlight=await tick(80)
  assert.equal(wideFlight.state,'flying');assert(wideFlight.station>wide.station+15000)
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[])
  console.log('Offline Chromium passed from a single file:',file)
  console.log('SHA256',digest,'bytes',Buffer.byteLength(wrapped),'; external requests:',requests.length)
  await writeFile(resolve(dir,'offline-proof.json'),JSON.stringify({digest,bytes:Buffer.byteLength(wrapped),ready,flight,crossing,wide,wideFlight,requests,errors},null,2)+'\n')
}finally{await browser?.close()}
