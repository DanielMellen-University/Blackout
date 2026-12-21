// Paired production-entry evidence, not hardware FPS. Browser real time
// measures the frame callback; a fixed simulation clock keeps poses equal.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {build,preview} from 'vite'
import {chromium,webkit} from 'playwright-core'
import binary from '@sparticuz/chromium'

const quick=process.argv.includes('--quick'),second=process.argv.includes('--webkit')
const brief=quick||process.argv.includes('--brief')
const bandsOnly=process.argv.includes('--bands-only'),skipBands=process.argv.includes('--no-bands')
const steady=process.argv.includes('--steady')
const massive=steady||process.argv.includes('--massive'),skipShots=process.argv.includes('--no-shots')
const seeds=(process.env.FAR_SEEDS??'13,8,73').split(',').map(Number)
const [width,height]=(process.env.FAR_VIEWPORT??'960x540').split('x').map(Number)
const viewport={width,height},outDir=process.env.FAR_DIST??'dist' 
const path=process.env.FAR_EVIDENCE??'artifacts/terrain/far-preview'
await mkdir(path,{recursive:true})
await build({mode:'production',build:{outDir},logLevel:'error'})
const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:+(process.env.FAR_PORT??5374),strictPort:true},logLevel:'error'})
const origin=server.resolvedUrls.local[0]
// The exact-head baseline can be a clean, already-built checkout. Keep
// both local origins in one invocation for isolated runner networks.
const baselineServer=process.env.FAR_BASELINE_ROOT?await preview({
  root:process.env.FAR_BASELINE_ROOT,
  preview:{host:'127.0.0.1',port:+(process.env.FAR_BASELINE_PORT??5375),strictPort:true},logLevel:'error'
}):null
const baseline=baselineServer?.resolvedUrls.local[0]??process.env.FAR_BASELINE_URL??origin
const shortBaseline=process.env.FAR_BASELINE_DISTANT!=='on'
const shots=[],runs=[],ranges=[],massiveViews=[],pairDrift=[],steadyFrames=[]
let browser
const percentile=(array,proportion)=>{
  const sorted=[...array].sort((a,b)=>a-b)
  return sorted[Math.ceil(proportion*sorted.length)-1]
}
const stats=(array)=>[percentile(array,.5),percentile(array,.95),Math.max(...array)].map(x=>Number(x.toFixed(3)))
const fixedPose=({seed,phase,station,arc,elevation,clearance,drawnHeight,time,worldPosition,direction,worldAttitude,worldCamera,impact})=>
  ({seed,phase,station,arc,elevation,clearance,drawnHeight,time,worldPosition,direction,worldAttitude,worldCamera,impact})

function instrumentFrame(){
  localStorage.setItem('blackout.paint.v1',JSON.stringify({pattern:'Original',scheme:'Ignition'}))
  let sim=0,batch=[],draw=true,submits=0,uploads=0,drawCalls=0,drawTriangles=0,gl,paintBands=0
  const probe=/\bbands=1\b/.test(location.search),real=performance.now.bind(performance)
  window.requestAnimationFrame=f=>batch.push(f)
  const now=()=>sim
  Object.defineProperty(performance,'now',{value:now})
  // This test-only shader substitution colors *final visible pixels*
  // by wall range, after precise and aircraft passes have occluded them.
  const web=WebGL2RenderingContext.prototype
  const shader=web.shaderSource
  web.shaderSource=function(obj,source){
    const marker='mix(tint,vec3('
    if(probe&&source.includes(marker)&&source.includes('range2>')){
      paintBands++
      source=source.replace(/gl_FragColor=vec4\(mix\(tint,vec3\([^;]+;/,
        'float probeRange=sqrt(range2);gl_FragColor=vec4(probeRange<1560000.?vec3(1.,.05,.7):probeRange<3120000.?vec3(.05,1.,.4):probeRange<4500000.?vec3(.05,.3,1.):vec3(1.,.05,.05),1.);')
    }
    return shader.call(this,obj,source)
  }
  const get=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type,...args){
    const context=get.call(this,type,...args)
    if(type==='webgl2'&&context&&this.id!=='hangar-preview')gl??=context
    return context
  }
  for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const original=web[key]
    web[key]=function(...args){
      if(!draw)return
      drawCalls++
      if(args[0]===4){
        const indexed=key.includes('Elements'),n=args[indexed?1:2]
        drawTriangles+=Math.floor(n/3)*(key.endsWith('Instanced')?args[indexed?4:3]:1)
      }
      return original.apply(this,args)
    }
  }
  for(const key of ['bufferData','bufferSubData']){
    const original=web[key]
    web[key]=function(...args){
      submits++
      const source=args[key==='bufferData'?1:2]
      uploads+=typeof source==='number'?source:source?.byteLength??0
      return original.apply(this,args)
    }
  }
  window.farBench={
    tick(ms,paint=true,finish=false){
      sim+=ms;draw=paint;submits=uploads=drawCalls=drawTriangles=0
      const todo=batch;batch=[]
      const start=real()
      for(const f of todo)f(sim)
      const callbacks=real()-start
      if(finish)gl.finish()
      return {callbacks,finish:real()-start,submits,uploads,drawCalls,drawTriangles}
    },
    renderer(){
      const ext=gl.getExtension('WEBGL_debug_renderer_info')
      return gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
    },
    bands(){
      const {drawingBufferWidth:w,drawingBufferHeight:h}=gl
      const pixels=new Uint8Array(w*h*4),counts=[0,0,0,0]
      let testPixels=0,skyPixels=0
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      for(let i=0;i<pixels.length;i+=4){
        const r=pixels[i],g=pixels[i+1],b=pixels[i+2],x=i/4%w,y=Math.floor(i/4/w)
        if(x>w*.1&&x<w*.9&&y>h*.15&&y<h*.85){
          testPixels++
          if(Math.abs(r-179)<3&&Math.abs(g-204)<3&&Math.abs(b-219)<3)skyPixels++
        }
        if(r>248&&g<20&&b>165&&b<190)counts[0]++
        if(r<22&&g>248&&b>89&&b<110)counts[1]++
        if(r<22&&g>65&&g<89&&b>248)counts[2]++
        if(r>248&&g<22&&b<22)counts[3]++
      }
      return {w,h,shaders:paintBands,bands:counts,skyFraction:skyPixels/testPixels}
    }
  }
}

async function massiveMatrix(){
  const poseEquality=[]
  for(const [trial,mode] of (steady?['off','on','on','off']:['off','on','bands']).entries()){
    const page=await browser.newPage({viewport,reducedMotion:'reduce'})
    try{
      const errors=[],poses=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      await page.addInitScript(instrumentFrame)
      const parameters='?previewStats=1&seed=8'+(mode==='off'&&shortBaseline?'&distant=off':mode==='bands'?'&bands=1':'')
      await page.goto((mode==='off'?baseline:origin)+parameters,{waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>{window.farBench.tick(16);return document.querySelector('#loading').hidden},
        null,{polling:20,timeout:60000})
      await page.locator('#play').click({force:true})
      const snap=()=>page.evaluate(()=>{window.farBench.tick(0);return window.blackoutTubePreview.snapshot()})
      const boot=await snap()
      const rotate=async(yaw,pitch)=>{
        // The orbit camera pans with a real middle-button drag. Split
        // the move so all input stays inside the actual game canvas.
        for(let i=0;i<2;i++){
          await page.mouse.move(width*.5,height*.47)
          await page.mouse.down({button:'middle'})
          await page.mouse.move(width*.5+yaw/2,height*.47+pitch/2,{steps:2})
          await page.mouse.up({button:'middle'})
        }
      }
      const viewChange=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.reduce((dot,n,i)=>dot+n*b[i],0))))
      assert(boot.zone.tier===5&&boot.clearance<20000,'Expected a low launch in a Massive zone')
      for(const height of ['low','high']){
        if(height==='high'){
          // Pitch up, then coast for long enough to clear the rim with real input.
          await page.keyboard.down('w')
          await page.evaluate(()=>{for(let i=0;i<60;i++)window.farBench.tick(16.667,false)})
          await page.keyboard.up('w')
          await page.evaluate(()=>{for(let i=0;i<150;i++)window.farBench.tick(16.667,false)})
          const high=await snap()
          assert(high.clearance-boot.clearance>500000,'Expected at least 500 km of genuine climb')
        }
        let ahead
        for(const [name,yaw,pitch] of [['forward',0,0],['ceiling',0,-374],['left',-314,-76],['right',314,-76]]){
          // Restore the normal orbit aim for each shot without moving the jet.
          let state=await snap()
          for(let taps=0;taps<3&&(taps===0||state.camera!=='orbit');taps++){
            await page.keyboard.press('c');state=await snap()
          }
          assert.equal(state.camera,'orbit')
          if(yaw||pitch){
            if(name==='ceiling'){
              await page.mouse.move(width*.5,viewport.height*.54)
              await page.mouse.wheel(0,500)
              await page.evaluate(()=>{})
            }
            await rotate(yaw,pitch)
            // The ordinary camera intentionally does not update on a zero
            // dt frame. Let its follow smoothing settle on both builds.
            await page.evaluate(n=>{for(let i=0;i<n;i++)window.farBench.tick(50,false)},name==='ceiling'?13:8)
          }
          const {state:current,range}=await page.evaluate(()=>{
            window.farBench.tick(0)
            return {state:window.blackoutTubePreview.snapshot(),range:window.farBench.bands()}
          })
          if(name==='forward')ahead=current.worldCamera
          else assert(viewChange(ahead,current.worldCamera)>.85,'Camera drag did not change the world view')
          assert.equal(current.phase,'flying')
          assert(current.clearance>0&&Math.abs(current.clearance+current.drawnHeight-current.elevation)<.01)
          if(steady&&((height==='low'&&name==='forward')||(height==='high'&&name==='ceiling'))){
            await page.waitForFunction(()=>{
              window.farBench.tick(0,false)
              const {window:near,worker}=window.blackoutTubePreview.snapshot()
              return near.refined===15&&(!worker||
                worker.inFlight===null&&worker.queued===null&&worker.ready===null)
            },null,{polling:20,timeout:18000})
            const samples=await page.evaluate(async()=>{
              const data=[]
              for(let i=0;i<46;i++){
                const mark=window.farBench.tick(0,true,i%8===7)
                if(i>=6)data.push(mark)
                if(i%8===7)await new Promise(resolve=>setTimeout(resolve,0))
              }
              return data
            })
            const row={trial,mode,height,name,callback:stats(samples.map(r=>r.callbacks)),
              synced:stats(samples.filter((_,i)=>(i+6)%8===7).map(r=>r.finish)),
              draws:stats(samples.map(r=>r.drawCalls)),triangles:stats(samples.map(r=>r.drawTriangles)),
              submittedBytes:samples.reduce((a,b)=>a+b.uploads,0),over16ms:samples.filter(r=>r.callbacks>16.667).length}
            steadyFrames.push(row)
            console.log('steady',JSON.stringify(row))
          }
          const file=!skipShots&&(mode!=='bands'||name==='ceiling'||name==='forward')
            ?'8-'+mode+'-'+height+'-'+name+'.png':null
          if(file)await page.screenshot({path:path+'/'+file,timeout:90000})
          if(name!=='forward'&&mode==='on')
            assert(range.skyFraction<.04,`Visible blank section in ${height}/${name}: ${range.skyFraction}`)
          massiveViews.push({mode,height,name,file,range,far:current.far,diameter:current.diameter,...fixedPose(current)})
          poses.push(fixedPose(current))
          console.log('massive',mode,height,name,Math.round(current.clearance),range)
        }
      }
      if(mode==='bands'){
        assert(massiveViews.some(r=>r.mode==='bands'&&r.name==='ceiling'&&r.range.bands[1]>100),
          'No verified far opposite-wall pixels')
        assert(massiveViews.some(r=>r.mode==='bands'&&r.name==='forward'&&r.range.bands[3]>10),
          'No verified axial wall pixels in the final distance band')
      }
      assert.deepEqual(errors,[])
      poseEquality.push(poses)
    }finally{await page.close()}
  }
  for(const pose of poseEquality.slice(1))assert.deepEqual(pose,poseEquality[0],'Variant changed flight or contact')
}

try{
  browser=second?await webkit.launch(process.env.PW_WEBKIT_PATH?{executablePath:process.env.PW_WEBKIT_PATH}:{}):
    await chromium.launch({executablePath:process.env.CHROMIUM_PATH??await binary.executablePath(),
      args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  if(massive)await massiveMatrix()
  else for(const seed of seeds){
    const compared=[]
    const repeat=bandsOnly?0:quick?1:2
    for(let rep=0;rep<repeat;rep++)for(const kind of rep%2?['on','off']:['off','on']){
      const page=await browser.newPage({viewport,reducedMotion:'reduce'})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      await page.addInitScript(instrumentFrame)
      const capture=async(name)=>{
        const state=await page.evaluate(()=>{window.farBench.tick(0);return window.blackoutTubePreview.snapshot()})
        const file=seed+'-'+kind+'-'+name+'.png'
        await page.screenshot({path:path+'/'+file,timeout:90000})
        shots.push({file,draws:state.nearDraws,nearTriangles:state.sceneTriangles,far:state.far,...fixedPose(state)})
        return state
      }
      const url=(kind==='off'?baseline:origin)+'?previewStats=1&seed='+seed+(kind==='off'&&shortBaseline?'&distant=off':'')
      const start=performance.now()
      await page.goto(url,{waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>{window.farBench.tick(16);return document.querySelector('#loading').hidden},null,{polling:20,timeout:30000})
      const ready=performance.now()-start
      const renderer=await page.evaluate(()=>window.farBench.renderer())
      await page.locator('#play').click({force:true})
      const first=await page.evaluate(()=>{const change=window.farBench.tick(0,true,true);return {change,phase:window.blackoutTubePreview.snapshot().phase}})
      assert.equal(first.phase,'flying')
      if(!rep&&!skipShots)await capture('launch')
      const stages=[]
      async function stage(name,frames,key){
        if(key)await page.keyboard.down(key)
        const measure=await page.evaluate(async({frames,syntheticOnly})=>{
          const data=[],poses=[]
          for(let i=0;i<frames;i++){
            data.push(window.farBench.tick(16.667,true,!syntheticOnly&&i%12===0))
            const current=window.blackoutTubePreview.snapshot()
            poses.push({phase:current.phase,station:current.station,arc:current.arc,
              elevation:current.elevation,clearance:current.clearance,drawnHeight:current.drawnHeight,
              draws:current.nearDraws??null,triangles:current.sceneTriangles,tiles:current.window.resident,
              farDraws:current.far?.draws??0,farTriangles:current.far?.triangles??0})
            if(i%8===0)await new Promise(resolve=>setTimeout(resolve,0))
          }
          return {data,poses}
        },{frames,syntheticOnly:quick||second})
        if(key)await page.keyboard.up(key)
        const {data,poses}=measure
        assert(poses.every(p=>p.phase==='flying'),JSON.stringify(poses.at(-1)))
        assert(poses.every(p=>p.clearance>0&&Math.abs(p.clearance+p.drawnHeight-p.elevation)<.01))
        stages.push({name,pose:poses.at(-1),callback:stats(data.map(s=>s.callbacks)),
          synchronized:quick||second?null:stats(data.filter((_,i)=>i%12===0).map(s=>s.finish)),
          preciseDraws:poses[0].draws===null?null:stats(poses.map(p=>p.draws)),
          preciseTriangles:stats(poses.map(p=>p.triangles)),preciseTiles:stats(poses.map(p=>p.tiles)),
          shellDraws:stats(poses.map(p=>p.farDraws)),shellTriangles:stats(poses.map(p=>p.farTriangles)),
          totalDraws:stats(data.map(s=>s.drawCalls)),totalTriangles:stats(data.map(s=>s.drawTriangles)),
          submittedBuffers:data.reduce((a,b)=>a+b.submits,0),submittedBytes:data.reduce((a,b)=>a+b.uploads,0),
          over16ms:data.filter(m=>m.callbacks>16.667).length})
        if(!rep&&!skipShots)await capture(name)
        return poses.map(({phase,station,arc,elevation,clearance,drawnHeight})=>
          ({phase,station,arc,elevation,clearance,drawnHeight}))
      }
      const flight=[]
      flight.push(await stage('cruise',brief?24:60))
      // A real eight-frame climb changes the camera and includes cross-wall
      // geometry; no test code injects a pose or moves the aircraft.
      flight.push(await stage('climb',8,'w'))
      flight.push(await stage('boost',brief?36:90,'Shift'))
      const end=await page.evaluate(()=>window.blackoutTubePreview.snapshot())
      assert(end.worker.enabled===true)
      assert.deepEqual(errors,[])
      compared.push(flight)
      runs.push({seed,rep,kind,renderer,ready:Math.round(ready),first:first.change,stages,far:end.far,near:end.window})
      console.log(seed,rep,kind,renderer,Math.round(ready),JSON.stringify(stages))
      await page.close()
    }
    for(let replay=1;replay<compared.length;replay++){
      let largest=0
      for(const [stage,frames] of compared[0].entries())for(const [i,original] of frames.entries()){
        const replayed=compared[replay][stage][i]
        assert.equal(replayed.phase,original.phase)
        for(const key of ['station','arc','elevation','clearance','drawnHeight']){
          const drift=Math.abs(replayed[key]-original[key])
          assert(drift<=.001,`Seed ${seed} phase ${stage} frame ${i}: ${key} drifted ${drift} m`)
          largest=Math.max(largest,drift)
        }
      }
      pairDrift.push({seed,replay,maxMetres:largest})
    }
    if(!second&&!skipBands){
      for(const kind of ['off','on']){
        const page=await browser.newPage({viewport,reducedMotion:'reduce'})
        try{
          await page.addInitScript(instrumentFrame)
          await page.goto(origin+'?previewStats=1&seed='+seed+'&bands=1'+(kind==='off'?'&distant=off':''),{waitUntil:'domcontentloaded'})
          await page.waitForFunction(()=>{window.farBench.tick(16);return document.querySelector('#loading').hidden},
            null,{polling:20,timeout:30000})
          await page.locator('#play').click({force:true})
          for(const [name,key,count] of [['launch',null,0],['climb','w',40],['nose','c',1]]){
            if(key)await page.keyboard.down(key)
            await page.evaluate(({n})=>{for(let i=0;i<n;i++)window.farBench.tick(16.667,false)},{n:count})
            if(key)await page.keyboard.up(key)
            const {range,state}=await page.evaluate(()=>{
              window.farBench.tick(0)
              return {range:window.farBench.bands(),state:window.blackoutTubePreview.snapshot()}
            })
            assert.equal(state.phase,'flying')
            if(kind==='off')assert.equal(range.shaders,0)
            else assert(range.shaders>0,'The test-only shader substitution did not compile')
            const file=seed+'-'+kind+'-'+name+'-bands.png'
            await page.screenshot({path:path+'/'+file,timeout:90000})
            ranges.push({seed,kind,name,file,camera:state.camera,pose:fixedPose(state),...range})
            console.log('bands',seed,kind,name,range.bands)
          }
        }finally{await page.close()}
      }
    }
  }
  const expected=bandsOnly||massive?0:seeds.length*(quick?1:2)
  for(const mode of ['off','on'])assert.equal(runs.filter(x=>x.kind===mode).length,expected)
  if(!massive&&!second&&!skipBands){
    assert(ranges.some(r=>r.kind==='on'&&r.bands[2]>30),'No verified wall pixels in the 3,120–4,500 km range')
    assert(ranges.some(r=>r.kind==='on'&&r.bands[3]>10),'No verified wall pixels in the 4,500–4,680 km range')
  }
  await writeFile(path+'/evidence.json',JSON.stringify({runs,shots,ranges,massiveViews,pairDrift,steadyFrames},null,2)+'\n')
}finally{
  await browser?.close()
  for(const host of [server,baselineServer])if(host){
    host.httpServer.closeAllConnections?.()
    await new Promise(resolve=>host.httpServer.close(resolve))
  }
}
