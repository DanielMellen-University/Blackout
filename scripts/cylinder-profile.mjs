// Same-drive production software comparison. No profiling hooks in the game.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {build,preview} from 'vite'
import {chromium} from 'playwright-core'

const calibrated=(nominal)=>Math.round(nominal*24*16/15.7)

const args=process.argv.slice(2)
assert(args.length<=1&&args.every(arg=>arg==='--hardware'),'Usage: npm run cylinder:profile [-- --hardware]')
const hardware=args.includes('--hardware')
const output='artifacts/terrain/cylinder-profile'
const viewport={width:640,height:360}
const rounds=[false,true,true,false]
const frameLimit=120,warmFrames=24
const softwareArgs=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
async function browserOptions(){
  if(process.env.CHROMIUM_PATH)return {executablePath:process.env.CHROMIUM_PATH}
  if(!hardware&&process.platform==='linux'&&process.arch==='x64'){
    const {default:binary}=await import('@sparticuz/chromium')
    return {executablePath:await binary.executablePath()}
  }
  return {channel:'chrome'}
}
function quantiles(list){
  assert(list.length>0)
  list.sort((a,b)=>a-b)
  return Object.fromEntries(['p50','p95','max'].map((key,i)=>[key,
    +list[Math.ceil(list.length*[.5,.95,1][i])-1].toFixed(2)]))
}

process.env.NODE_ENV='production'
await build({logLevel:'error',mode:'production'})
const game=await preview({preview:{host:'127.0.0.1',port:5375,strictPort:true},logLevel:'error'})
let browser
try{
  browser=await chromium.launch({...await browserOptions(),args:hardware?[]:softwareArgs})
  const reports=[]
  for(const reduced of rounds){
    const page=await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.addInitScript(({reduced,frameLimit})=>{
      localStorage.setItem('blackout.view-scale',reduced?'reduced':'standard')
      const seeds=[72,73]
      const nativeRandom=crypto.getRandomValues.bind(crypto)
      Object.defineProperty(crypto,'getRandomValues',{value:out=>{
        if(out instanceof Uint32Array&&out.length===1&&seeds.length){
          out[0]=seeds.shift();return out
        }
        return nativeRandom(out)
      }})
      const raf=requestAnimationFrame.bind(window),gl=WebGL2RenderingContext.prototype
      const profile=window.cylinderProfile={done:false,rows:[]}
      let flight=false,gameTime=0,last=0,current
      addEventListener('click',event=>{
        if(!flight&&event.target instanceof Element&&event.target.closest('#play')){
          flight=true
          gameTime=performance.now()
        }
      })
      for(const name of ['drawElements','drawArrays']){
        const original=gl[name]
        gl[name]=function(...args){
          if(current){
            current.draws++
            if(args[0]===this.TRIANGLES)current.triangles+=args[name==='drawElements'?1:2]/3
          }
          return original.apply(this,args)
        }
      }
      window.requestAnimationFrame=callback=>raf(t=>{
        const start=performance.now()
        const measuring=flight&&!profile.done
        current=measuring?{draws:0,triangles:0,gap:last>0?start-last:0}:undefined
        if(measuring)last=start
        // Apply the same virtual 15 ms to the game while measuring
        // real callback timing; browser delivery is never simulated.
        callback(measuring?(gameTime+=15):t)
        if(current&&!document.getElementById('hud').hidden){
          current.cpu=performance.now()-start
          current.time=+document.getElementById('hud').dataset.flightSeconds
          current.agl=+document.getElementById('agl').textContent
          current.speed=+document.getElementById('velocity').textContent
          profile.rows.push(current)
          profile.done=profile.rows.length===frameLimit
        }
        current=undefined
      })
    },{reduced,frameLimit})
    await page.goto(game.resolvedUrls.local[0],{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>document.getElementById('loading')?.hidden)
    await page.waitForTimeout(3500)
    await page.locator('#play').click()
    await page.waitForFunction(()=>window.cylinderProfile?.done,null,{timeout:140000,polling:180})
    const run=await page.evaluate(()=>{
      const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2')
      const driver=gl.getExtension('WEBGL_debug_renderer_info')
      return {width:canvas.width,height:canvas.height,antiAlias:gl.getContextAttributes().antialias,
        renderer:driver?gl.getParameter(driver.UNMASKED_RENDERER_WEBGL):'unreported',
        ...window.cylinderProfile}
    })
    assert.deepEqual(errors,[])
    assert.equal(run.rows.length,frameLimit)
    assert(run.rows.every(r=>r.agl>30&&r.speed===calibrated(10000)&&r.draws>0),'Profile flight did not stay clear')
    reports.push({mode:reduced?'reduced':'standard',...run})
    await page.close()
  }
  const standard=reports[0],base=standard.rows.at(-1)
  for(const run of reports){
    const samePoint=run.rows.at(-1)
    assert(Math.abs(base.time-samePoint.time)<.021&&Math.abs(base.agl-samePoint.agl)<3,
      'The measured route drifted; do not compare these runs')
    const cssWidth=run.mode==='reduced'?Math.floor(viewport.width*.82):viewport.width
    assert.equal(run.width,cssWidth)
    assert.equal(run.antiAlias,standard.antiAlias)
  }
  const outputRows=[]
  for(const mode of ['standard','reduced']){
    const same=reports.filter(r=>r.mode===mode),rows=same.flatMap(r=>r.rows.slice(warmFrames))
    const sample={mode,renderer:same[0].renderer,canvas:[same[0].width,same[0].height],
      measuredFrames:rows.length,frameIntervalMs:quantiles(rows.map(r=>r.gap)),
      gameCallbackMs:quantiles(rows.map(r=>r.cpu)),triangles:quantiles(rows.map(r=>r.triangles))}
    outputRows.push(sample)
    console.log(JSON.stringify(sample))
  }
  await mkdir(output,{recursive:true})
  await writeFile(join(output,'results.json'),JSON.stringify({viewport,hardwareRequested:hardware,
    warmFrames,virtualFrameMs:15,seed:73,summary:outputRows,reports},null,2)+'\n')
  console.log('Saved '+join(output,'results.json')+'; frame gaps include the browser, game callback time excludes async graphics.')
}finally{
  await browser?.close()
  await game.close()
}
