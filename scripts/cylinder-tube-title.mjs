import { build,preview } from 'vite'
import { chromium } from 'playwright-core'
import binary from '@sparticuz/chromium'
import { mkdir,readFile,writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { compareTubePictures } from './cylinder-tube-pixels.mjs'

const dir=resolve(process.env.TUBE_TITLE_OUT??'artifacts/variable-tube-title')
await mkdir(dir,{recursive:true})
const dirs=['default-dist','preview-dist'].map(v=>resolve(dir,v))
await build({logLevel:'error',mode:'production',build:{outDir:dirs[0]}})
await build({logLevel:'error',mode:'tube-preview',build:{outDir:dirs[1]}})
const servers=[]
let browser
try{
  for(let i=0;i<2;i++)servers.push(await preview({logLevel:'error',build:{outDir:dirs[i]},
    preview:{host:'127.0.0.1',port:5898+i,strictPort:true}}))
  browser=await chromium.launch({executablePath:await binary.executablePath(),
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  async function open(){
    const page=await browser.newPage({viewport:{width:1152,height:648},deviceScaleFactor:1,reducedMotion:'reduce'})
    const errors=[],requests=[]
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',event=>{if(event.type()==='error')errors.push(event.text())})
    page.on('request',request=>requests.push(request.url()))
    // Native startup and controls. Only delivered frame intervals are
    // pinned after the menu for reproducible camera/HUD comparisons.
    await page.addInitScript(()=>{
      const realFrame=window.requestAnimationFrame.bind(window),realNow=performance.now.bind(performance)
      let fixed=false,pending=[],time=realNow()
      window.requestAnimationFrame=f=>fixed?(pending.push(f),pending.length):realFrame(f)
      window.titleLock=()=>{
        fixed=true;time=10000
        Object.defineProperty(performance,'now',{value:()=>time,configurable:true})
      }
      window.titleTick=(ms)=>{
        const batch=pending;pending=[];time+=ms
        for(const f of batch)f(time)
        return window.blackoutTubePreview?.snapshot()??null
      }
      window.titlePresent=()=>new Promise(resolve=>{
        document.querySelector('canvas')?.getContext('webgl2')?.finish()
        realFrame(()=>realFrame(resolve))
      })
      if(new URL(location.href).searchParams.get('preview')==='variable-cylinder'){
        const draw=Crypto.prototype.getRandomValues,seeds=[43819,73]
        Crypto.prototype.getRandomValues=function(target){
          if(target instanceof Uint32Array&&target.length===1&&seeds.length>0){target[0]=seeds.shift();return target}
          return draw.call(this,target)
        }
      }
    })
    return {page,errors,requests}
  }
  const url=(i,query)=>new URL('/'+query,servers[i].resolvedUrls.local[0]).href
  const ready=async page=>{
    await page.locator('#loading').waitFor({state:'hidden',timeout:50000})
    assert(await page.locator('#panel').isVisible())
    assert(await page.getByRole('button',{name:/Launch flight/}).isVisible())
  }
  const tick=(page,ms=80)=>page.evaluate(ms=>window.titleTick(ms),ms)
  async function png(page,name){
    await page.evaluate(()=>window.titlePresent())
    return page.screenshot({path:resolve(dir,name+'.png'),timeout:45000})
  }
  const {page,errors,requests}=await open()
  await page.goto(url(1,'?preview=variable-cylinder&seed=616&previewStats=1'),{waitUntil:'domcontentloaded'})
  await ready(page)
  assert.equal(await page.locator('#flight-world-label').textContent(),'Variable cylinder · preview')
  assert((await page.locator('#detail').textContent()).startsWith('World 616 selected'))
  assert(await page.locator('#exit-tube-preview').isVisible())
  const read=()=>page.evaluate(()=>window.blackoutTubePreview.snapshot())
  const before=await read()
  assert(before.sceneTriangles>40000&&before.phase==='ready')
  await png(page,'Blackout-Variable-Tube-Native-Title')
  await page.keyboard.press('h')
  assert(await page.getByRole('dialog',{name:'How to play'}).isVisible())
  await page.keyboard.press('Escape')
  await page.locator('#play').focus()
  await page.evaluate(()=>window.titleLock())
  await page.keyboard.press('Enter')
  assert.equal((await tick(page,0)).phase,'flying')
  await page.keyboard.down('Shift')
  let boosted
  for(let i=0;i<20;i++)boosted=await tick(page)
  await page.keyboard.up('Shift')
  assert.equal(boosted.speed,5000);assert.equal(boosted.worldSpeed,40000)
  assert(boosted.station-before.station>53000&&boosted.window.shifts>=1)
  assert(boosted.clearance===boosted.elevation-boosted.drawnHeight)
  assert.equal(await page.locator('#velocity').textContent(),'5000')
  assert.equal((await page.locator('#agl').textContent()),String(Math.round(boosted.clearance)))
  const views=[]
  for(const camera of ['orbit','cockpit','chase']){
    await page.keyboard.press('c')
    const row=await tick(page,40)
    assert.equal(row.camera,camera);assert.equal(row.phase,'flying')
    views.push(row)
    await png(page,'Blackout-Variable-Tube-Native-'+camera)
  }
  await page.keyboard.press('Escape')
  const paused=await tick(page),still=await tick(page,1000)
  assert.equal(paused.phase,'pause');assert.equal(still.time,paused.time)
  assert.equal(still.station,paused.station)
  assert(await page.getByRole('button',{name:/Resume flight/}).isVisible())
  await page.locator('#play').focus();await page.keyboard.press('Enter')
  assert.equal((await tick(page,0)).phase,'flying')
  await page.keyboard.press('r')
  await page.waitForFunction(()=>!document.getElementById('loading').hidden,null,{polling:20,timeout:5000})
  await page.keyboard.press('r')
  await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:20,timeout:45000})
  const restarted=await tick(page,0)
  assert(restarted.phase==='flying'&&restarted.seed===43819&&restarted.seed!==before.seed)
  assert.equal(restarted.speed,3000);assert.equal(restarted.time,0)
  assert.equal(restarted.station,restarted.home);assert.equal(restarted.window.shifts,0)
  const typedWorkers=()=>page.workers().filter(w=>/cylinderTubeTileWorker-/.test(w.url()))
  assert(typedWorkers().length===1,'restarting must retire the old terrain worker')
  await page.keyboard.down('s')
  let impact
  for(let i=0;i<60;i++){
    const row=await tick(page)
    if(row.impact){impact=row;break}
  }
  await page.keyboard.up('s')
  assert(impact?.impact?.water,'expected native visible water contact in world 43819')
  assert.equal(impact.impact.height,impact.impact.drawnHeight)
  let report
  for(let i=0;i<45;i++){
    report=await tick(page)
    if(report.phase==='impact')break
  }
  assert.equal(report.phase,'impact')
  assert(await page.getByRole('heading',{name:'Water impact',exact:true}).isVisible())
  await png(page,'Blackout-Variable-Tube-Native-Impact')
  await page.locator('#exit-tube-preview').focus()
  await page.keyboard.press('Enter')
  await page.waitForURL(href=>!href.searchParams.has('preview'))
  await ready(page)
  assert.equal(await page.locator('#flight-world-label').textContent(),'Cylinder habitat')
  assert.equal(await page.locator('#exit-tube-preview').count(),0)
  assert(!await page.evaluate(()=>!!window.blackoutTubePreview))
  assert.equal(typedWorkers().length,0)
  assert.deepEqual(errors,[])
  assert(requests.some(v=>/cylinderTubePreviewWorld-/.test(v)))
  const previous=process.env.TUBE_TITLE_REFERENCE,previewParity=[]
  if(previous)for(const base of ['Title','orbit','cockpit','chase','Impact']){
    const name='Blackout-Variable-Tube-Native-'+base+'.png'
    const a=await readFile(resolve(previous,name)),b=await readFile(resolve(dir,name))
    previewParity.push({name,...await compareTubePictures(page,a,b,'preserved variable preview '+base)})
  }
  await page.close()

  const defaults=[]
  for(const target of [0,1]){
    const s=await open()
    // Even with the URL opt-in, a normal production build cannot load
    // the experiment; the local preview build without opt-in stays normal.
    const query='?seed=616&cylinderWorkers=off'+(target===0?'&preview=variable-cylinder':'')
    await s.page.goto(url(target,query),{waitUntil:'domcontentloaded'})
    await ready(s.page)
    assert.equal(await s.page.locator('#flight-world-label').textContent(),'Cylinder habitat')
    assert.equal(await s.page.locator('#exit-tube-preview').count(),0)
    const title=await png(s.page,'normal-'+target+'-title')
    await s.page.locator('#play').focus()
    await s.page.evaluate(()=>window.titleLock())
    await s.page.keyboard.press('Enter');await tick(s.page,0)
    await s.page.keyboard.down('Shift')
    for(let i=0;i<15;i++)await tick(s.page)
    await s.page.keyboard.up('Shift')
    const flight=await png(s.page,'normal-'+target+'-flight')
    const hud=await s.page.locator('#hud').evaluate(x=>({html:x.textContent,dt:x.dataset.flightSeconds}))
    assert(!s.requests.some(v=>/cylinderTube/.test(v)))
    assert.deepEqual(s.errors,[])
    defaults.push({title,flight,hud,page:s.page})
  }
  assert.deepEqual(defaults[0].hud,defaults[1].hud)
  const comparisons={}
  for(const key of ['title','flight']){
    comparisons[key]=await compareTubePictures(defaults[1].page,defaults[0][key],defaults[1][key],'standard '+key+' in preview build')
    assert.equal(comparisons[key].changed,0)
  }
  for(const s of defaults)await s.page.close()
  const proof={before,boosted,views,paused,restarted,impact,report,standard:defaults.map(s=>s.hud),comparisons,previewParity,errors}
  await writeFile(resolve(dir,'native-title-proof.json'),JSON.stringify(proof,null,2)+'\n')
  console.log(JSON.stringify({mode:'tube-preview',seed:before.seed,boostSpeed:boosted.speed,worldSpeed:boosted.worldSpeed,
    travelKm:(boosted.station-before.station)/1000,cameras:views.map(p=>p.camera),newSeed:restarted.seed,
    impact:impact.impact,exited:true,standard:comparisons,errors},null,1))
}finally{
  await browser?.close()
  for(const s of servers)await s.close()
}
