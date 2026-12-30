import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,readdir,readFile,writeFile} from 'node:fs/promises'
import {preview} from 'vite'
import {chromium} from 'playwright-core'
import binary from '@sparticuz/chromium'

const dist='dist-biome-playtest',out='artifacts/terrain/step5-project-launch'
await mkdir(out,{recursive:true})
const server=await preview({base:'/Blackout/',build:{outDir:dist},preview:{host:'127.0.0.1',port:5399,strictPort:true}})
let browser
try{
  const url='http://127.0.0.1:5399/Blackout/',files={}
  for(const entry of await readdir(dist,{recursive:true,withFileTypes:true})){
    if(!entry.isFile())continue
    const path=entry.parentPath+'/'+entry.name
    const name=path.slice(path.indexOf(dist)+dist.length+1)
    const response=await fetch(url+name)
    assert.equal(response.status,200)
    const local=await readFile(path)
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),local)
    files[name]=createHash('sha256').update(local).digest('hex')
  }
  browser=await chromium.launch({executablePath:await binary.executablePath(),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:960,height:540}})
  const errors=[],workers=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('worker',w=>workers.push(w.url()))
  await page.goto(url)
  await page.waitForFunction(()=>document.querySelector('#loading').hidden,null,{timeout:180000})
  await page.locator('#play').click()
  await page.waitForFunction(()=>document.querySelector('#loading').hidden&&document.querySelector('#panel').hidden,null,{timeout:180000})
  await page.keyboard.down('ShiftLeft')
  await page.waitForTimeout(900)
  await page.keyboard.up('ShiftLeft')
  await page.screenshot({path:out+'/launch.jpg',quality:90,timeout:120000})
  const hud=await page.locator('body').innerText()
  assert.equal(page.url(),url)
  assert.equal(await page.evaluate(()=>typeof window.blackoutTubePreview),'undefined')
  assert(workers.some(w=>w.startsWith(url+'assets/streamMesh.worker-')))
  assert(hud.includes('AGL'))
  assert.deepEqual(errors,[])
  await writeFile(out+'/receipt.json',JSON.stringify({url,hud,workers,errors,files},null,2))
  console.log(url,Object.keys(files).length,'files verified',workers.length,'workers',hud)
}finally{await browser?.close();await server.close()}
