import {build,preview} from 'vite'
import {chromium} from 'playwright-core'
import binary from '@sparticuz/chromium'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'

// This page is not an entry of the ordinary game build.
const dir=resolve('artifacts/variable-tube'),out=resolve(dir,'dist')
const port=Number(process.env.PROOF_PORT??5892)
await mkdir(dir,{recursive:true})
await build({logLevel:'error',build:{outDir:out,emptyOutDir:true,rolldownOptions:{input:resolve('radius-proof.html')}}})
const server=await preview({logLevel:'error',build:{outDir:out},preview:{host:'127.0.0.1',port,strictPort:true}})
let browser
try {
  browser=await chromium.launch({executablePath:await binary.executablePath(),
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1280,height:760},deviceScaleFactor:1})
  const errors=[]
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(new URL('radius-proof.html',server.resolvedUrls.local[0]).href,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.variableTubeProof,null,{timeout:20000})
  const tests=[
    ['Blackout-Variable-Cylinder','radius',false],
    ['Blackout-Widest-Chamber','radius',true],
    ['Blackout-Bending-Centreline','bend',false],
    ['Blackout-Twisting-Terrain','twist',false]
  ]
  const proof=[]
  for(const [name,stage,wide]of tests){
    const data=await page.evaluate(async ({stage,wide})=>{
      window.variableTubeProof.select(stage,wide)
      await document.fonts.ready
      return window.variableTubeProof.measure()
    },{stage,wide})
    assert.equal(data.seed,616)
    assert.equal(data.fov,64)
    assert.equal(data.clearance,18000)
    assert.equal(data.results.length,2)
    assert(data.results.every(r=>r.visibleTerrain>50000))
    assert.deepEqual(errors,[])
    const totals=data.results.map(r=>({
      mode:r.mode,diameter:r.diameter,bands:r.bands.map(b=>b.sectors.reduce((a,s)=>a+s,0))
    }))
    console.log(name,JSON.stringify(totals))
    if(stage==='radius'&&wide)assert.equal(data.results[1].diameter,384000)
    const file=name+'.png'
    await page.screenshot({path:resolve(dir,file),fullPage:true,timeout:20000})
    proof.push({...data,file})
  }
  await writeFile(resolve(dir,'geometry-proof.json'),JSON.stringify({seed:616,renderer:'Chromium SwiftShader',proof},null,2)+'\n')
  console.log('Confirmed all four rendered comparisons without JavaScript or shader errors.')
}finally{
  await browser?.close()
  await server.close()
}
