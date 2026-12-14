// npm run terrain:shots. Keep capture tooling and its dependencies out of the game.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const regions=process.argv.includes('--regions')
const v2=regions||!process.argv.includes('--classic')
const output=regions?'artifacts/terrain/regions':v2?'artifacts/terrain/v2':'artifacts/terrain'
const viewport={width:960,height:540}
const pad=n=>String(n).padStart(2,'0')

async function browserOptions(){
  if(process.env.CHROMIUM_PATH)return {executablePath:process.env.CHROMIUM_PATH}
  if(process.platform==='linux' && process.arch==='x64'){
    const {default:binary}=await import('@sparticuz/chromium')
    return {executablePath:await binary.executablePath()}
  }
  return {channel:'chrome'}
}

async function contactSheet(browser,frames){
  const sheet=await browser.newPage({viewport:{width:1916,height:100}})
  await sheet.setContent(`<!doctype html><meta charset="utf-8">
    <style>
      *{box-sizing:border-box}body{margin:0;padding:18px;background:#081122;color:#edf4ff;font:16px system-ui}
      header,footer{display:flex;align-items:baseline;justify-content:space-between}
      header{font-size:28px;font-weight:800;margin-bottom:18px;letter-spacing:1px}
      section{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
      figure{margin:0;background:#102037;border-radius:7px;overflow:hidden}
      img{display:block;width:100%;aspect-ratio:16/9}
      footer{padding:10px 12px 4px;font-weight:700}
      b{color:#ffae59;margin-right:8px}small{color:#a5dbea;font:14px monospace}
      figcaption{padding:0 12px 12px;color:#a4b7d2;font:13px monospace}
    </style>
    <header>BLACKOUT / ${regions?'CLIMATE REGIONS':v2?'ARCHIPELAGO':'TERRAIN'} <small>${frames.length} FIXED VIEWS &nbsp; / &nbsp; 60° FOV &nbsp; / &nbsp; METRES</small></header>
    <section></section>`)
  for(const {id,name,seed,x,y,z,yaw,pitch,bytes} of frames){
    await sheet.evaluate(async shot=>{
      const figure=document.createElement('figure')
      const image=new Image()
      image.src='data:image/png;base64,'+shot.png
      await image.decode()
      const footer=document.createElement('footer')
      const caption=document.createElement('figcaption')
      const label=document.createElement('span')
      const number=document.createElement('b')
      number.textContent=shot.id
      label.append(number,shot.name)
      const seed=document.createElement('small')
      seed.textContent='SEED '+shot.seed
      footer.append(label,seed)
      caption.textContent='XYZ '+[shot.x,shot.y,shot.z].join('  ')+'   /   yaw '+shot.yaw+'°   pitch '+shot.pitch+'°'
      figure.append(image,footer,caption)
      document.querySelector('section').append(figure)
    },{id:pad(id),name,seed,x,y,z,yaw,pitch,png:bytes.toString('base64')})
  }
  await sheet.screenshot({path:join(output,'contact-sheet.png'),fullPage:true})
}

const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:5242,hmr:false}})
let browser
try{
  await server.listen()
  const url=server.resolvedUrls.local[0]
  const catalog=await server.ssrLoadModule('/rebuild/terrainShots.ts')
  const shots=regions?catalog.regionShots:v2?catalog.archipelagoShots:catalog.shots
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({
    ...await browserOptions(),
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  })
  const page=await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
  const frames=[]
  for(const [i,shot] of shots.entries()){
    const id=i+1, file=pad(id)+'.png'
    await page.goto(url+'?terrainShot='+id+(v2?'':'&terrain=classic')+(regions?'&survey=regions':''))
    await page.waitForSelector('canvas[data-terrain-shot="'+id+'"]')
    const bytes=await page.screenshot({path:join(output,file)})
    if(errors.length)throw new Error(file+': '+errors.join('\n'))
    frames.push({...shot,id,file,bytes})
    console.log(file,shot.name,'seed',shot.seed)
  }
  await contactSheet(browser,frames)
  const poses=frames.map(({bytes,...pose})=>pose)
  await writeFile(join(output,'poses.json'),JSON.stringify({viewport,poses},null,2)+'\n')
  console.log('Saved '+frames.length+' views and '+join(output,'contact-sheet.png'))
} finally {
  await browser?.close()
  await server.close()
}
