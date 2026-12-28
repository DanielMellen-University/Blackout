import assert from 'node:assert/strict'
import {writeFile,mkdir} from 'node:fs/promises'
import {Triangle,Vector3} from 'three'
import {chromium} from 'playwright-core'
import binary from '@sparticuz/chromium'
import {createServer} from 'vite'
const server=await createServer({server:{port:5373,strictPort:true,host:'127.0.0.1',hmr:false}})
await server.listen()
let browser
try{
  const load=n=>server.ssrLoadModule('/rebuild/'+n+'.ts')
  const {streamRegion}=await load('streamRegion'),{streamMesh}=await load('streamMesh')
  const {indexForkSurface}=await load('rewriteContact'),{streamContact}=await load('streamContact')
  const {start,advance}=await load('race'),{habitatScale,habitatLaunch}=await load('habitatDynamics')
  const {apparentMetres}=await load('scale'),m=apparentMetres(1)
  const records=new Map(),pilot=start(habitatLaunch)
  const contact=streamContact(id=>{
    if(!records.has(id)){const mesh=streamMesh(219,id)
      records.set(id,{geometry:mesh.geometry,contacts:indexForkSurface(mesh.geometry,mesh.water)})}
    return records.get(id)
  })
  const pos=streamRegion(219,-1).passages.find(p=>p.id==='-1/back/lower').station(.95).center
  pilot.x=pos.x/m;pilot.y=pos.y/m;pilot.z=pos.z/m
  const a=new Vector3(),b=new Vector3()
  const terrain={clearsHull:(x,y,z,r)=>contact.clear(a.set(x*m,y*m,z*m),r*m)}
  const flight={model:'habitat',travelScale:habitatScale,move(p,x,y,z){p.x+=x;p.y+=y;p.z+=z},
    sweepSphere(from,to,r){const hit=contact.sweep(a.copy(from).multiplyScalar(m),b.copy(to).multiplyScalar(m),r*m)
      if(hit)hit.point.divideScalar(m);return hit}}
  let frame=0
  for(;frame<500&&!pilot.impact;frame++){
    const keys=new Set(['ShiftLeft'])
    if(frame>=100&&frame<103)keys.add('KeyW')
    advance(pilot,keys,.04,terrain,flight)
  }
  assert(pilot.impact)
  const point=pilot.impact.point.clone().multiplyScalar(m),block=Math.floor(point.z/512),face=pilot.impact.face
  const geo=records.get(block).geometry,tri=new Triangle()
  for(const [i,v] of [tri.a,tri.b,tri.c].entries())v.fromBufferAttribute(geo.getAttribute('position'),geo.index.getX(face*3+i))
  browser=await chromium.launch({executablePath:await binary.executablePath(),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:960,height:540}})
  await page.addInitScript(()=>{let now=0,queue=[],visible=false
    window.requestAnimationFrame=f=>queue.push(f)
    Object.defineProperty(performance,'now',{value:()=>now})
    for(const name of ['drawElements','drawArrays']){const gl=WebGL2RenderingContext.prototype,fn=gl[name]
      gl[name]=function(...args){if(visible)return fn.apply(this,args)}}
    window.tick=(dt,draw)=>{now+=dt;visible=draw;const fs=queue;queue=[];for(const f of fs)f(now)}
  })
  await page.goto(server.resolvedUrls.local[0]+'?terrain=rewrite&network=regional&seed=219&previewStats=1')
  await page.waitForFunction(()=>{window.tick(16,false);return !!window.blackoutTubePreview},null,{polling:25,timeout:120000})
  await page.locator('#play').click({force:true});await page.keyboard.down('Shift')
  const out='docs/rewrite-streaming';await mkdir(out+'/views',{recursive:true})
  for(let i=0;i<frame;i++){
    if(i===100)await page.keyboard.down('w')
    if(i===103)await page.keyboard.up('w')
    await page.evaluate(draw=>window.tick(40,draw),i>=frame-2)
    if(i===frame-2)await page.screenshot({path:out+'/views/wing-approach.jpg',quality:88})
  }
  const s=await page.evaluate(()=>window.blackoutTubePreview.snapshot())
  assert.equal(s.phase,'burst');assert.equal(s.impact.sample,pilot.impact.sample);assert.equal(s.impact.face,face)
  const actual=new Vector3(...s.impact.point).multiplyScalar(m)
  const result={frame,block,face,sample:s.impact.sample,reference:point.toArray(),browser:actual.toArray(),
    error:actual.distanceTo(point),triangleError:tri.closestPointToPoint(actual,new Vector3()).distanceTo(actual)}
  assert(result.error<.025&&result.triangleError<.025)
  await page.screenshot({path:out+'/views/wing-contact.jpg',quality:88})
  await writeFile(out+'/wing-contact.json',JSON.stringify(result,null,2))
  console.log(result)
}finally{await browser?.close();await server.close()}
