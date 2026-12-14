import type { ShaderMaterial } from 'three'
import { applyPaint, patterns, readPaint, schemes, storageKey } from './paint'

export function customize(material:ShaderMaterial){
  const dialog=document.querySelector<HTMLDialogElement>('#hangar')!
  const open=document.querySelector<HTMLButtonElement>('#customize')!
  const preview=dialog.querySelector<HTMLElement>('#turntable')!
  const pose={yaw:-.48,elevation:.86}
  function reset(){pose.yaw=-.48;pose.elevation=.86}
  function rotate(dx:number,dy:number){
    pose.yaw-=dx
    pose.elevation=Math.max(-Math.PI/2,Math.min(Math.PI/2,pose.elevation+dy))
  }
  let pointer:number|null=null, x=0, y=0
  function dropDrag(){
    const id=pointer
    pointer=null
    if(id!==null){
      try{if(preview.hasPointerCapture(id))preview.releasePointerCapture(id)}
      catch{/* the pointer is already gone */}
    }
  }
  preview.onpointerdown=e=>{
    if(e.button!==0 || pointer!==null || e.target!==preview)return
    try{preview.setPointerCapture(e.pointerId)}
    catch{return}
    pointer=e.pointerId
    x=e.clientX
    y=e.clientY
  }
  preview.onpointermove=e=>{
    if(e.pointerId!==pointer)return
    if(!(e.buttons&1)){dropDrag();return}
    rotate((e.clientX-x)*Math.PI*2/preview.clientWidth,(e.clientY-y)*Math.PI/preview.clientHeight)
    x=e.clientX
    y=e.clientY
  }
  function releaseDrag(e:PointerEvent){
    if(e.pointerId===pointer)dropDrag()
  }
  preview.onpointerup=releaseDrag
  preview.onpointercancel=releaseDrag
  preview.onlostpointercapture=releaseDrag
  window.addEventListener('blur',dropDrag)
  dialog.querySelector('#resetPose')!.addEventListener('click',reset)
  dialog.onkeydown=e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return
    const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')
    const dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')
    if(dx||dy){
      e.preventDefault()
      rotate(dx*Math.PI/12,dy*Math.PI/12)
    }
  }
  let saved=readPaint(), draft={...saved}
  function refresh(){
    applyPaint(material,draft)
    dialog.querySelectorAll('button[data-choice]').forEach(button=>{
      const value=button.getAttribute('data-choice')
      button.setAttribute('aria-pressed',String(value===draft.pattern || value===draft.scheme))
    })
  }
  function restoreSaved(){
    draft={...saved}
    refresh()
  }
  function option(group:string,label:string,select:()=>void){
    const button=document.createElement('button')
    // Preserve the saved pattern ID from the first release.
    button.textContent=label==='Original'?'Racer 07':label
    button.dataset.choice=label
    button.onclick=()=>{select();refresh()}
    dialog.querySelector(group)!.append(button)
    return button
  }
  patterns.forEach(pattern=>option('#patterns',pattern,()=>draft.pattern=pattern))
  for(const scheme of Object.keys(schemes) as (keyof typeof schemes)[]){
    const button=option('#schemes',scheme,()=>draft.scheme=scheme)
    const strip=document.createElement('span')
    for(const color of schemes[scheme]){
      const chip=document.createElement('i')
      chip.style.backgroundColor=color
      strip.append(chip)
    }
    button.prepend(strip)
  }
  refresh()
  open.onclick=()=>{
    reset()
    dropDrag()
    // A prior dialog close event may still be queued on a quick reopen.
    restoreSaved()
    dialog.showModal()
    dialog.scrollTop=0
    const selected=dialog.querySelector<HTMLButtonElement>('#patterns [aria-pressed=true]')!
    selected.focus({preventScroll:true})
    // A saved pattern can open below the sticky action footer in short windows.
    selected.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  dialog.querySelector('#cancel')!.addEventListener('click',()=>dialog.close())
  dialog.querySelector('#equip')!.addEventListener('click',()=>{
    saved={...draft}
    try{localStorage.setItem(storageKey,JSON.stringify(saved))}
    catch{open.textContent='Customize · temporary'}
    dialog.close()
  })
  dialog.onclose=()=>{
    if(dialog.open)return
    dropDrag()
    restoreSaved()
    open.focus()
  }
  return {dialog,pose}
}
