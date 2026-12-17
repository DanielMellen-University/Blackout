// Compare normal-Launch captures only after exact pose and LOD checks.
// Brightness and contrast describe fixed crops, never a visual pass score.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {chromium} from 'playwright-core'
import binary from '@sparticuz/chromium'

const [base,change]=process.argv.slice(2)
assert(base&&change&&resolve(base)!==resolve(change),'Usage: node scripts/compare-lighting.mjs BASE CHANGE')
const crops={
  '73-right.png':[280,140,600,273],
  '73-saddle.png':[90,110,445,315],
  '34-neck.png':[530,10,703,231],
  '34-chamber.png':[80,0,378,285]
}
for(const name of ['routes.json','surfaces.json']){
  const data=async dir=>JSON.parse(await readFile(join(dir,name),'utf8'))
  const poses=await data(base)
  assert.deepEqual(poses.map(p=>p.file),Object.keys(crops))
  assert.deepEqual(await data(change),poses,'Cannot compare mismatched '+name)
}

// Use the same browser image decoder as the capture suite.
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await binary.executablePath()})
try{
  const page=await browser.newPage()
  for(const [file,box] of Object.entries(crops)){
    const measure=async dir=>page.evaluate(async({png,box})=>{
      const image=new Image()
      image.src='data:image/png;base64,'+png
      await image.decode()
      if(image.width!==1280||image.height!==720)throw new Error('Expected a 1280 × 720 capture')
      const canvas=document.createElement('canvas')
      canvas.width=image.width;canvas.height=image.height
      const ctx=canvas.getContext('2d')
      ctx.drawImage(image,0,0)
      const data=ctx.getImageData(0,0,image.width,image.height).data
      let nearWhite=0,sum=0,squares=0,count=0
      const [left,top,right,bottom]=box
      for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++){
        const i=(y*image.width+x)*4
        const r=data[i],g=data[i+1],b=data[i+2]
        if(Math.min(r,g,b)>=250)nearWhite++
        if(x<left||x>=right||y<top||y>=bottom)continue
        const luma=.299*r+.587*g+.114*b
        sum+=luma;squares+=luma*luma;count++
      }
      const mean=sum/count
      return {cropMean:+mean.toFixed(2),cropSD:+Math.sqrt(Math.max(0,squares/count-mean*mean)).toFixed(2),
        frameNearWhitePercent:+(100*nearWhite/(image.width*image.height)).toFixed(3)}
    },{png:await readFile(join(dir,file),'base64'),box})
    console.log(JSON.stringify({file,box,base:await measure(base),change:await measure(change)}))
  }
}finally{await browser.close()}
