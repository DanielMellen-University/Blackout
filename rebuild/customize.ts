import type { ShaderMaterial } from 'three'
import { applyPaint, original, patterns, randomPattern, randomScheme, readPaint, resolvePaint, schemeNames, schemes, storageKey } from './paint'

// Compact, palette-aware marks for the pattern picker.
const marks:Record<typeof patterns[number]|typeof randomPattern,string>={
  [randomPattern]:'M10 6H27Q41 6 54 24Q59 29 66 29H74V22L90 32L74 42V35H66Q55 35 46 24Q33 12 27 12H10Z M10 29H27Q31 29 38 23L43 28Q35 35 27 35H10Z M50 12Q58 6 66 6H74V0L90 9L74 19V12H66Q60 12 55 17Z',
  Original:'M5 33 25 7H39L19 33Z M51 33 70 7H76L57 33Z M64 33 83 7H95L76 33Z',
  'Center stripe':'M40 0H60V40H40Z M32 0H35V40H32Z M65 0H68V40H65Z',
  'Split wings':'M0 0H49L15 40H0Z M85 0H100V40H51Z',
  'Contrast tail':'M0 0H14L36 40H0Z M86 0H100V40H64Z',
  Vortex:'M25 21C10 4 59 -9 70 10C44 -1 28 13 41 23C55 34 72 21 64 15C85 26 58 46 32 35C8 24 36 8 48 13C31 14 30 22 45 27Q29 28 25 21Z',
  Checkpoint:'M0 0H20V20H0Z M20 20H40V40H20Z M40 0H60V20H40Z M60 20H80V40H60Z M80 0H100V20H80Z',
  Sunburst:'M50 40 0 24V7Z M50 40 14 0H34Z M50 40 43 0H57Z M50 40 66 0H86Z M50 40 100 7V24Z',
  Kestrel:'M0 5Q25 0 50 22Q75 0 100 5L82 25L83 15L67 32L68 21L50 40L32 21L33 32L17 15L18 25Z',
  Slipstream:'M0 37Q28 0 100 3Q45 8 0 37Z M6 39Q61 30 100 7Q73 35 6 39Z M41 20L50 15L59 20L50 25Z',
  Tidal:'M0 16C40 -23 58 52 100 10V24C58 66 40 -9 0 30Z',
  Hive:'M8 20 17 5H34L43 20 34 35H17Z M57 20 66 5H83L92 20 83 35H66Z M36 0H64L57 12H43Z M36 40H64L57 28H43Z',
  Voltage:'M0 32L39 1L33 22L74 0L68 19L100 6L55 40L61 19L19 40L25 20Z',
  Outrun:'M32 16A18 18 0 0 1 68 16Z M32 19H68L67 23H33Z M34 26H66L64 29H36Z M0 38L23 15L44 33H56L80 11L100 38Z',
  Shark:'M1 5Q51 23 99 4L83 24L81 13L68 30L65 17L51 36L47 18L33 30L30 16L16 24Z M5 17Q40 46 96 17Q44 60 5 17Z',
  Firebird:'M4 39Q1 20 24 6Q19 26 35 20L65 0Q53 23 72 16L97 5Q86 30 55 31L64 22Q36 41 4 39Z',
  Compass:'M50 0L55 13L68 5L60 17L94 20L60 23L68 35L55 27L50 40L45 27L32 35L40 23L6 20L40 17L32 5L45 13Z',
  Manta:'M0 8Q32 7 50 0Q68 7 100 8Q68 12 50 40Q32 12 0 8Z M24 9L50 22L76 9L50 16Z',
  Sabre:'M2 34L24 17L98 2L77 15Z M29 29L83 19L64 29L13 39Z',
  Relay:'M0 9H32L50 27H71V22H83V34H71V31H48L30 13H0Z M100 7H67V3H55V15H67V11H100Z M0 31H18V35H30V23H18V27H0Z',
  Tiger:'M0 0H18L38 36Z M25 0H46L55 26Z M55 0H70L71 34Z M82 0H99L83 37Z M29 40L6 23L13 40Z M64 40L48 25L50 40Z',
  Corsair:'M0 11H26V29H0Z M74 11H100V29H74Z M50 0L55 14H70L58 23L63 38L50 29L37 38L42 23L30 14H45Z',
  Sakura:'M50 17C30 -5 70 -5 50 17M53 19C67 -4 84 24 53 19M52 22C80 27 54 52 52 22M48 22C46 52 20 27 48 22M47 19C16 24 33 -4 47 19 M22 18Q8 18 4 5Q19 7 22 18 M78 18Q92 18 96 5Q81 7 78 18',
  Eclipse:'M68 20A18 18 0 1 1 50 2A14 14 0 1 0 68 20Z M28 16Q-12 30 31 24L32 28Q-24 33 28 13Z M67 11Q124 5 71 27V24Q110 9 67 15Z'
}
const display=(label:string)=>label==='Original'?'Racer 07':label===randomScheme?'Random':label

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
    if(e.pointerType!=='mouse' || e.button<0 || e.button>2 || pointer!==null || e.target!==preview)return
    e.preventDefault()
    try{preview.setPointerCapture(e.pointerId)}
    catch{return}
    pointer=e.pointerId
    x=e.clientX
    y=e.clientY
  }
  preview.onpointermove=e=>{
    if(e.pointerId!==pointer)return
    if(!(e.buttons&7)){dropDrag();return}
    rotate((x-e.clientX)*Math.PI*2/preview.clientWidth,(e.clientY-y)*Math.PI/preview.clientHeight)
    x=e.clientX
    y=e.clientY
  }
  function releaseDrag(e:PointerEvent){
    if(e.pointerId===pointer)dropDrag()
  }
  preview.oncontextmenu=e=>{if(e.target===preview)e.preventDefault()}
  preview.onauxclick=e=>{if(e.target===preview && e.button===1)e.preventDefault()}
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
  // Preview random fields with their most recent flight colors, or the factory finish.
  let lastFlight=original
  function startFlight(){
    lastFlight=resolvePaint(saved)
    applyPaint(material,lastFlight)
  }
  function picker(id:string,group:string){
    const row=dialog.querySelector<HTMLElement>(group)!
    const buttons=Array.from(row.querySelectorAll('button'))
    const count=dialog.querySelector('#'+id+'Count')!
    const pageSize=12,total=Math.ceil(buttons.length/pageSize)
    let page=0
    function show(index:number){
      page=(index+total)%total
      buttons.forEach((button,i)=>button.hidden=Math.floor(i/pageSize)!==page)
      count.textContent=(page+1)+' / '+total
    }
    for(const direction of [-1,1]){
      const arrow=dialog.querySelector<HTMLButtonElement>('#'+id+(direction<0?'Prev':'Next'))!
      arrow.onclick=()=>show(page+direction)
    }
    return ()=>show(Math.floor(buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')/pageSize))
  }
  function refresh(){
    const scheme=draft.scheme===randomScheme?lastFlight.scheme:draft.scheme
    const pattern=draft.pattern===randomPattern?lastFlight.pattern:draft.pattern
    applyPaint(material,{pattern,scheme})
    dialog.querySelectorAll('button[data-choice]').forEach(button=>{
      const value=button.getAttribute('data-choice')
      button.setAttribute('aria-pressed',String(value===draft.pattern || value===draft.scheme))
    })
    dialog.style.setProperty('--graphic',schemes[scheme][3])
    dialog.style.setProperty('--trim',schemes[scheme][1])
    dialog.querySelector('#finishName')!.textContent=display(draft.pattern)+'  /  '+display(draft.scheme)
  }
  function restoreSaved(){
    draft={...saved}
    refresh()
    revealPattern()
    revealScheme()
  }
  function option(group:string,label:string,select:()=>void){
    const button=document.createElement('button')
    // Preserve the saved pattern ID from the first release.
    button.textContent=display(label)
    button.dataset.choice=label
    button.onclick=()=>{select();refresh()}
    dialog.querySelector(group)!.append(button)
    return button
  }
  for(const pattern of [randomPattern,...patterns] as const){
    const button=option('#patterns',pattern,()=>draft.pattern=pattern)
    button.insertAdjacentHTML('afterbegin',`<svg aria-hidden="true" viewBox="0 0 100 40"><path fill-rule="evenodd" d="${marks[pattern]}"/></svg>`)
  }
  for(const scheme of [randomScheme,...schemeNames] as const){
    const button=option('#schemes',scheme,()=>draft.scheme=scheme)
    const strip=document.createElement('span')
    const colors=scheme===randomScheme?['#ff5678','#ffc352','#b5f530','#47edff','#8569bf']:schemes[scheme]
    for(const color of colors){
      const chip=document.createElement('i')
      chip.style.backgroundColor=color
      strip.append(chip)
    }
    button.prepend(strip)
  }
  const revealPattern=picker('pt','#patterns')
  const revealScheme=picker('ct','#schemes')
  restoreSaved()
  open.onclick=()=>{
    reset()
    dropDrag()
    // A prior dialog close event may still be queued on a quick reopen.
    dialog.showModal()
    restoreSaved()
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
  return {dialog,pose,startFlight}
}
