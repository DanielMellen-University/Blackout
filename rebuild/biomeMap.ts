// This module is imported only with ?terrain=v2&biomeMap=1 in development.
// The chart is an overhead field survey, not a map of rendered pixels.
import { createArchipelago } from './archipelago'
import { regionNames, regionTints } from './regions'

const size=200,metres=1000
type Field=ReturnType<typeof createArchipelago>
export function sampleMap(field:Field,cx:number,cz:number){
  const pixels=new Uint8ClampedArray(size*size*4)
  let i=0
  for(let j=0;j<size;j++)for(let k=0;k<size;k++){
    // From the starting chase camera +Z is forward and +X is to the left.
    const x=cx+(size/2-k-.5)*metres, z=cz+(size/2-j-.5)*metres
    const color=regionTints[field.inspect(x,z).region]!
    pixels[i++]=color>>>16
    pixels[i++]=(color>>>8)&255
    pixels[i++]=color&255
    pixels[i++]=255
  }
  return pixels
}

export function createBiomeMap(){
  const panel=document.createElement('aside')
  panel.id='biome-map'
  panel.style.cssText='position:fixed;z-index:10;right:12px;top:12px;padding:10px;background:#061022ed;color:#ebf8ff;font:11px/1.55 monospace;pointer-events:none'
  const header=document.createElement('div')
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  canvas.style.cssText='position:static;display:block;width:200px;height:200px;margin:4px 0;image-rendering:pixelated'
  const ctx=canvas.getContext('2d')!
  const note=document.createElement('div')
  const legend=document.createElement('div')
  legend.style.cssText='display:grid;grid-template-columns:1fr 1fr;column-gap:8px;margin-top:6px'
  for(const [i,name] of regionNames.entries()){
    const entry=document.createElement('span')
    entry.style.cssText='border-left:8px solid #'+regionTints[i]!.toString(16).padStart(6,'0')+';padding-left:5px;margin-bottom:1px'
    entry.textContent=name
    legend.append(entry)
  }
  panel.append(header,canvas,note,legend)
  document.body.append(panel)
  let seed=-1, cx=0, cz=0, last=-Infinity
  let field:Field, map:ImageData
  return (next:number,x:number,z:number)=>{
    const now=performance.now()
    if(next===seed&&now-last<150)return
    last=now
    if(next!==seed||Math.max(Math.abs(x-cx),Math.abs(z-cz))>84000){
      if(seed!==next)field=createArchipelago(next)
      seed=next
      cx=Math.round(x/metres)*metres
      cz=Math.round(z/metres)*metres
      map=new ImageData(sampleMap(field,cx,cz),size,size)
      header.textContent='SEED '+seed+'  /  200 km   +Z ↑'
    }
    ctx.putImageData(map,0,0)
    ctx.beginPath()
    ctx.arc(size/2+(cx-x)/metres,size/2+(cz-z)/metres,3.5,0,2*Math.PI)
    ctx.fillStyle='#fff'
    ctx.fill()
    ctx.strokeStyle='#071322'
    ctx.lineWidth=1.5
    ctx.stroke()
    const sample=field.inspect(x,z)
    note.textContent=regionNames[sample.region]+' / '+Math.round(sample.temperature)+' °C'
  }
}
