import assert from 'node:assert/strict'

/** Compare captured RGB, not PNG encoding. Allow only isolated MSAA/depth ties. */
export async function compareTubePictures(page,a,b,label){
  if(a.equals(b))return {identical:true,changed:0,maxChannel:0}
  const stat=await page.evaluate(async urls=>{
    async function pixels(url){
      const img=new Image();img.src=url;await img.decode()
      const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height
      const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0)
      return {width:cv.width,height:cv.height,data:ctx.getImageData(0,0,cv.width,cv.height).data}
    }
    const a=await pixels(urls[0]),b=await pixels(urls[1])
    if(a.width!==b.width||a.height!==b.height)throw new Error('Mismatched screenshot size')
    let changed=0,maxChannel=0,adjacent=0
    const mask=new Uint8Array(a.width*a.height)
    for(let j=0;j<mask.length;j++){
      const i=j*4,delta=Math.max(Math.abs(a.data[i]-b.data[i]),Math.abs(a.data[i+1]-b.data[i+1]),Math.abs(a.data[i+2]-b.data[i+2]))
      if(delta>0){mask[j]=1;changed++;maxChannel=Math.max(maxChannel,delta)}
    }
    for(let i=0;i<mask.length;i++)if(mask[i]&&(mask[i-1]||mask[i+1]||mask[i-a.width]||mask[i+a.width]))adjacent++
    return {identical:changed===0,changed,maxChannel,adjacent}
  },[a,b].map(buf=>'data:image/png;base64,'+buf.toString('base64')))
  assert(stat.changed<=32&&stat.maxChannel<=8&&stat.adjacent<=6,label+' changed visible pixels: '+JSON.stringify(stat))
  return stat
}
