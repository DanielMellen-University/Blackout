import type { ShaderMaterial } from 'three'
import { applyPaint, patterns, readPaint, schemes, storageKey } from './paint'

export function customize(material:ShaderMaterial){
  const dialog=document.querySelector<HTMLDialogElement>('#hangar')!
  const open=document.querySelector<HTMLButtonElement>('#customize')!
  let saved=readPaint(), draft={...saved}
  function refresh(){
    applyPaint(material,draft)
    dialog.querySelectorAll('button[data-choice]').forEach(button=>{
      const value=button.getAttribute('data-choice')
      button.setAttribute('aria-pressed',String(value===draft.pattern || value===draft.scheme))
    })
  }
  function option(group:string,label:string,select:()=>void){
    const button=document.createElement('button')
    button.textContent=label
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
    dialog.showModal()
    dialog.scrollTop=0
    dialog.querySelector<HTMLButtonElement>('#patterns [aria-pressed=true]')!.focus({preventScroll:true})
  }
  dialog.querySelector('#cancel')!.addEventListener('click',()=>dialog.close())
  dialog.querySelector('#equip')!.addEventListener('click',()=>{
    saved={...draft}
    try{localStorage.setItem(storageKey,JSON.stringify(saved))}
    catch{open.textContent='Customize · temporary'}
    dialog.close()
  })
  dialog.onclose=()=>{draft={...saved};refresh();open.focus()}
  return dialog
}
