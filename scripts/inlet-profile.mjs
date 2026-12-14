// External production-preview probe. No code from this script ships to the game.
// Start preview on 5204. Supply Playwright and a Chromium binary as described in README.
import { writeFileSync } from 'node:fs'
const { chromium } = await import(process.env.PLAYWRIGHT_PATH || 'playwright-core')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try {
  const page = await browser.newPage({viewport:{width:800,height:500},deviceScaleFactor:.8})
  page.on('pageerror',error=>console.error(error))
  page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
  await page.addInitScript(()=>{
    const raf = window.requestAnimationFrame.bind(window)
    const gl = WebGL2RenderingContext.prototype
    const rows = window.samples = []
    let frame
    for(const name of ['bufferSubData','bufferData','drawElements','drawArrays']){
      const method = gl[name]
      gl[name] = function(...args){
        const begin = performance.now()
        const result = method.apply(this,args)
        if(frame){
          if(name.startsWith('buffer')){
            frame.uploads++
            frame.uploadMs += performance.now()-begin
          }else{
            frame.draws++
            frame.drawMs += performance.now()-begin
          }
        }
        return result
      }
    }
    // Only wrap callbacks scheduled by the page, never change their timestamps.
    window.requestAnimationFrame = callback=>raf(t=>{
      const begin = performance.now()
      frame = {begin,t,uploads:0,uploadMs:0,draws:0,drawMs:0}
      callback(t)
      const end = performance.now()
      if(frame.draws){
        frame.cpu = end-begin
        frame.game = Number(document.querySelector('#hud').dataset.flightSeconds)
        const previous = rows.at(-1)
        if(previous){
          previous.interval = t-previous.t
          previous.idle = begin-previous.begin-previous.cpu
        }
        rows.push(frame)
      }
      frame = undefined
    })
  })
  // Trace separately from ordinary timing runs. Retain only long browser
  // operations and thread names, not page content or a raw browser trace.
  const trace = process.env.INLET_TRACE === '1' ? await browser.newBrowserCDPSession() : null
  const threads = new Map()
  const events = []
  if(trace){
    trace.on('Tracing.dataCollected',({value})=>{
      for(const event of value){
        if(event.name==='thread_name') threads.set(event.tid,event.args.name)
        if(event.dur>100000) events.push(event)
      }
    })
    await trace.send('Tracing.start',{categories:'gpu,toplevel,devtools.timeline,blink,cc,renderer.scheduler,viz'})
  }
  await page.goto('http://127.0.0.1:5204/?flight')
  const wait = count=>page.waitForFunction(n=>window.samples.length>=n,count,{timeout:120000})
  await wait(Number(process.argv[2] || 3))
  if(trace){
    const complete=new Promise(resolve=>trace.once('Tracing.tracingComplete',resolve))
    await trace.send('Tracing.end')
    await complete
    const longest=events.sort((a,b)=>b.dur-a.dur).slice(0,18)
    console.table(longest.map(e=>({thread:threads.get(e.tid),operation:e.name,ms:e.dur/1000,start:e.ts/1000})))
  }
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>window.samples.at(-1)?.game>=12,null,{timeout:120000})
  const rows = await page.evaluate(()=>window.samples.slice(0,-1))
  if(!rows.length) throw Error('No WebGL frames observed')
  const flight = rows.filter(r=>r.game>0)
  if(flight.length<=10) throw Error('Insufficient flight frames')
  const sampled = flight.slice(10)
  const sorted = list=>list.map(r=>r.interval).sort((a,b)=>a-b)
  const stats = list=>{
    const a=sorted(list)
    return [a.length,a[Math.floor(a.length*.5)],a[Math.floor(a.length*.95)],a.at(-1)]
  }
  const idle = rows.filter(r=>r.game===0)
  console.log('first submission ms',rows[0].begin+rows[0].cpu)
  console.log('count, median, p95, max ms', {menu:stats(idle),flight:stats(sampled),late:stats(flight.filter(r=>r.game>=4))})
  console.log('worst interval follows',rows.reduce((a,b)=>a.interval>b.interval?a:b))
  // rAF timestamps may lag callback delivery by a whole frame.
  console.log('largest wait between callbacks follows',rows.reduce((a,b)=>a.idle>b.idle?a:b))
  if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(rows))
} finally {
  await browser.close()
}
