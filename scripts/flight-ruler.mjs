// Run with node scripts/flight-ruler.mjs. The test build adds references
// only in a temporary directory. No player controls or debug URLs ship.
import {build,preview} from 'vite'
import {chromium} from 'playwright-core'
import binary from '@sparticuz/chromium'
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'

const outDir=mkdtempSync(tmpdir()+'/blackout-'),proof='artifacts/terrain/ruler'
mkdirSync(proof,{recursive:true})
process.env.NODE_ENV='production'
const config={build:{outDir},logLevel:'error'}
await build({...config,plugins:[{name:'ruler',enforce:'pre',transform(code,id){
  if(id.endsWith('/rebuild/main.ts'))return code+`
    window.audit={T,renderer,scene,views,jet,terrain,cylinder,keys,get p(){return p},
      reset(){p=launch();keys.clear();transportFlightCamera(true)},
      tick(ms){frame(last+ms)}}
  `
  if(id.endsWith('/rebuild/cylinderTubePreviewWorld.ts'))
    return code.replace('active=next;seed=newSeed','window.survey=next;active=next;seed=newSeed')
}}]})
const server=await preview({...config,preview:{host:'127.0.0.1',port:5344}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await binary.executablePath(),
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1100,height:620},reducedMotion:'reduce'})
  page.on('pageerror',console.error)
  await page.goto(server.resolvedUrls.local[0]+'?seed=1',{waitUntil:'commit'})
  await page.waitForFunction(()=>window.audit&&document.querySelector('#loading').hidden,null,{timeout:90000})
  const displayScale=16*(282.167694/129.408550)/240000
  await page.evaluate(scale=>{
    // Step the game's normal frame function in simulation time.
    window.requestAnimationFrame=()=>1
    document.querySelector('#play').click()
    const a=window.audit,{renderer,jet,T,views,terrain,cylinder}=a
    const {profile,stream}=window.survey
    const draw=renderer.render.bind(renderer)
    renderer.render=(scene,lens)=>{
      if(scene===stream.scene)a.lens=lens
      draw(scene,lens)
    }
    a.tick(0)
    const V=T.Vector3,shell=jet.shell
    shell.geometry.computeBoundingBox()
    const b=shell.geometry.boundingBox
    a.length=shell.localToWorld(new V(0,0,b.min.z)).distanceTo(shell.localToWorld(new V(0,0,b.max.z)))
    a.check=()=>{
      const {lens}=a,view=views.camera
      const relative=lens.matrixWorld.clone().multiply(view.matrixWorldInverse)
      const origin=jet.mesh.getWorldPosition(new V()).applyMatrix4(relative)
      const down=new V(0,-1,0).transformDirection(relative)
      const ray=new T.Raycaster(origin,down)
      const hits=[]
      stream.scene.traverse(m=>{
        if(!m.geometry?.attributes.bed)return
        // Include triangles below and behind the lens, outside its frustum.
        const g=m.geometry,{start,count}=g.drawRange
        g.setDrawRange(0,Infinity)
        ray.intersectObject(m,false,hits)
        g.setDrawRange(start,count)
      })
      const hit=hits[0]
      return {jetLength:a.length,terrainScale:hit.object.getWorldScale(new V()).toArray(),
        projectionRatio:lens.projectionMatrix.elements[5]/view.projectionMatrix.elements[5],
        surface:hit.object.material.defines.WATER?'water':'land',gap:hit.distance,
        metres:hit.distance*16/a.length,hud:+document.querySelector('#agl').textContent}
    }
    // Track positions independently in the fixed section basis, including
    // across render-origin changes. Never read the speedometer's projection.
    a.point=()=>{
      const {x,y,z}=a.p,s=profile.section(z),angle=x/48000
      return new V(...s.center).addScaledVector(new V(...s.down),(s.radius-y)*Math.cos(angle))
        .addScaledVector(new V(...s.right),(s.radius-y)*Math.sin(angle))
    }
    const move=cylinder.flight.move
    cylinder.flight.move=(...args)=>{
      const before=a.point()
      move(...args)
      // Contact sweeps retry progressively longer offsets from the
      // same point. Only the final offset advances the simulation.
      if(a.previous?.equals(before))a.path-=a.segment
      a.previous=before
      a.segment=before.distanceTo(a.point())
      a.path+=a.segment
    }
    a.place=(wet,n)=>{
      a.reset()
      const p=a.p
      for(let i=0;i<1000;i++){
        if(terrain.isWater(p.x,p.z)===wet&&Math.abs(terrain.surface(p.x+30,p.z)-terrain.surface(p.x-30,p.z))<12)break
        p.x=(p.x+431)%(96000*Math.PI)
      }
      p.y=terrain.surface(p.x,p.z)+n*a.length
      a.views.setMode(a.views.mode,a.jet)
      a.tick(0)
      return a.check()
    }
    a.run=key=>{
      a.reset()
      const p=a.p
      p.y=profile.radiusAt(p.z)*.65
      if(key)a.keys.add(key)
      const first=a.point(),start=p.time
      let total=0,shown=0,worst=0
      for(let i=0;i<16;i++){
        const t=p.time
        a.previous=null;a.path=0
        a.tick(62.5)
        const dt=p.time-t,reading=+document.querySelector('#velocity').textContent
        const metres=a.path*scale
        total+=metres;shown+=reading*dt
        worst=Math.max(worst,Math.abs(reading-metres/dt))
      }
      return {seconds:p.time-start,path:total,chord:first.distanceTo(a.point())*scale,
        hudMean:shown/(p.time-start),hudLast:+document.querySelector('#velocity').textContent,worst,state:p.state}
    }
  },displayScale)
  const rows={}
  async function save(label,value){
    console.log(label,value)
    rows[label]=value
    writeFileSync(proof+'/measurements.json',JSON.stringify(rows,null,2))
    await page.screenshot({path:proof+'/'+label+'.png'})
  }
  await save('launch',await page.evaluate(()=>audit.check()))
  await save("high",await page.evaluate(()=>audit.place(false,182377/16)))
  for(const wet of [false,true])for(const n of [1,1.5,2]){
    const row=await page.evaluate(args=>audit.place(...args),[wet,n])
    await save((wet?'water':'land')+'-'+n*16,row)
    assert.equal(row.surface,wet?'water':'land')
    assert(Math.abs(row.metres-n*16)<.01&&row.hud===Number((row.gap*displayScale).toPrecision(2)))
    assert(Math.abs(row.projectionRatio-1)<1e-6&&row.terrainScale.every(s=>Math.abs(s-1)<1e-6))
  }
  for(const [name,key] of [['acceleration',''],['turn','KeyA'],['boost','ShiftLeft']]){
    const row=await page.evaluate(k=>audit.run(k),key)
    await save(name,row)
    assert(row.state==='flying'&&Math.abs(row.seconds-1)<1e-8&&row.worst<.51)
  }
}finally{
  await browser.close()
  await server.close()
  rmSync(outDir,{recursive:true,force:true})
}
