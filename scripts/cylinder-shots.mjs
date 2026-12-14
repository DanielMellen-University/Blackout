// Fixed route captures through the actual Blackout menu and chase camera.
import { mkdir,writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { build,createServer,preview } from 'vite'
import { chromium } from 'playwright-core'

const viewport={width:960,height:540}
const args=process.argv.slice(2)
assert(args.length<=8 && args.every(x=>/^\d{1,10}$/.test(x)&&Number(x)<=0xffffffff),
  'Supply up to eight unsigned 32-bit decimal seeds')
const seeds=args.length?args.map(Number):[987654,3721,43819]
const output=args.length?join('artifacts/terrain/cylinder','seeds-'+seeds.join('-')):'artifacts/terrain/cylinder'
const pad=n=>String(n).padStart(2,'0')
const browserArgs=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
async function browserOptions(){
  if(process.env.CHROMIUM_PATH)return {executablePath:process.env.CHROMIUM_PATH}
  if(process.platform==='linux'&&process.arch==='x64'){
    const {default:binary}=await import('@sparticuz/chromium')
    return {executablePath:await binary.executablePath()}
  }
  return {channel:'chrome'}
}

// Only the independent reference simulation needs Vite's source loader.
const reference=await createServer({server:{middlewareMode:true,hmr:false},logLevel:'error'})
let browser,server
try{
  await build({logLevel:'error'})
  server=await preview({preview:{host:'127.0.0.1',port:5305,strictPort:true},logLevel:'error'})
  const {createCylinderTerrain}=await reference.ssrLoadModule('/rebuild/cylinderTerrain.ts')
  const {cylinderPilot}=await reference.ssrLoadModule('/rebuild/cylinderWorld.ts')
  const {cylinderFlight}=await reference.ssrLoadModule('/rebuild/cylinderCoordinates.ts')
  const {advance}=await reference.ssrLoadModule('/rebuild/race.ts')
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({...await browserOptions(),args:browserArgs})
  const frames=[]
  for(const seed of seeds){
    const page=await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.addInitScript(seed=>{
      const fixed=[0x4fae91b3,seed]
      const random=crypto.getRandomValues.bind(crypto)
      Object.defineProperty(crypto,'getRandomValues',{value:out=>{
        if(out instanceof Uint32Array&&out.length===1&&fixed.length){
          out[0]=fixed.shift()
          return out
        }
        return random(out)
      }})
      let now=0,pending=[]
      window.requestAnimationFrame=callback=>pending.push(callback)
      Object.defineProperty(performance,'now',{value:()=>now})
      window.captureCylinder=elapsed=>{
        now+=elapsed
        const callbacks=pending
        pending=[]
        for(const f of callbacks)f(now)
        return {ready:document.getElementById('loading').hidden,
          hud:!document.getElementById('hud').hidden,
          agl:Number(document.getElementById('agl').textContent),
          speed:Number(document.getElementById('velocity').textContent)}
      }
    },seed)
    await page.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'})
    const tick=dt=>page.evaluate(value=>window.captureCylinder(value),dt)
    let state
    for(let i=0;i<160;i++){
      state=await tick(16)
      if(state.ready)break
      await page.waitForTimeout(10)
    }
    assert.ok(state.ready,'Flight deck did not load')
    await page.keyboard.press('Enter')
    state=await tick(0)
    const field=createCylinderTerrain(seed),p=cylinderPilot(field)
    const capture=async(label)=>{
      const file=pad(frames.length+1)+'.png'
      const bytes=await page.screenshot({path:join(output,file)})
      frames.push({seed,label,file,bytes,time:p.time,agl:state.agl,speed:state.speed,x:p.x,y:p.y,z:p.z})
      console.log(file,label,'seed',seed,state.agl+' m AGL')
    }
    const verify=()=>{
      assert.ok(state.hud)
      assert.equal(state.agl,Math.round(field.terrain.agl(p.x,p.y,p.z)))
      assert.equal(state.speed,Math.round(p.speed))
      assert.equal(p.state,'flying')
    }
    verify()
    await capture('Launch')
    const controls=new Set()
    for(let i=1;i<=86;i++){
      if(i===25){await page.keyboard.down('Shift');controls.add('ShiftLeft')}
      if(i===34){await page.keyboard.down('w');controls.add('KeyW')}
      if(i===41){await page.keyboard.up('w');controls.delete('KeyW')}
      if(i===69){await page.keyboard.down('q');controls.add('KeyQ')}
      if(i===74){await page.keyboard.up('q');controls.delete('KeyQ')}
      advance(p,controls,.08,field.terrain,cylinderFlight)
      state=await tick(80)
      verify()
      if(i===24)await capture('Low approach')
      if(i===86)await capture('Boosted climb')
    }
    assert.deepEqual(errors,[])
    await page.close()
  }

  const sheet=await browser.newPage({viewport:{width:1580,height:100},deviceScaleFactor:1})
  await sheet.setContent(`<!doctype html><meta charset="utf-8"><style>
    *{box-sizing:border-box}
    body{margin:0;padding:16px;background:#0a1324;color:#eff6fc;font:18px system-ui}
    header{margin-bottom:14px;font-size:26px;font-weight:800;letter-spacing:.04em}
    small{font:14px monospace;color:#a1d5e8}
    section{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
    figure{margin:0;background:#132139;border-radius:6px;overflow:hidden}
    img{display:block;width:100%;aspect-ratio:16/9}
    figcaption{padding:10px 12px;font-size:15px}
  </style><header>BLACKOUT / CYLINDER <small>STOCK CHASE · 96 km RADIUS · METRES</small></header><section></section>`)
  for(const {bytes,...frame} of frames){
    await sheet.evaluate(async ({label,seed,png,agl,speed})=>{
      const fig=document.createElement('figure'),img=document.createElement('img'),cap=document.createElement('figcaption')
      img.src='data:image/png;base64,'+png
      await img.decode()
      cap.textContent=label+' / SEED '+seed+' / '+agl+' m AGL / '+speed+' m/s'
      fig.append(img,cap)
      document.querySelector('section').append(fig)
    },{...frame,png:bytes.toString('base64')})
  }
  await sheet.screenshot({path:join(output,'contact-sheet.png'),fullPage:true})
  await writeFile(join(output,'routes.json'),JSON.stringify({viewport,frames:frames.map(({bytes,...pose})=>pose)},null,2)+'\n')
  console.log('Saved '+frames.length+' production flight views and '+join(output,'contact-sheet.png'))
}finally{
  await browser?.close()
  await server?.close()
  await reference.close()
}
