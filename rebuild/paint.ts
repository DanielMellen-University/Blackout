import type { ShaderMaterial } from 'three'

export const patterns=['Original','Center stripe','Split wings','Contrast tail','Vortex','Checkpoint','Sunburst','Kestrel','Slipstream','Tidal','Hive','Voltage','Eclipse',
  'Altitude','Argyle','Firebird','Compass','Manta','Deco','Relay','Tiger','Corsair','Sakura'] as const
// Body, dark trim, panels, racing graphic and pinstripe, in display space.
type Scheme = readonly [string,string,string,string,string]
export const schemes={
  'Ignition':['#d4e1f0','#090f1b','#3e4f64','#ff480e','#ffaf20'],
  'Admiral':['#203960','#081327','#506e90','#dbe9ff','#ffc352'],
  'Glacier':['#ecfbff','#071c37','#48759b','#00cbea','#1963ff'],
  'Ember':['#b71c31','#200d22','#632337','#ffad36','#ffefd2'],
  'Orchid':['#513396','#190f38','#8569bf','#ff64bc','#76fff6'],
  'Circuit':['#1a2831','#060d16','#51626c','#b5f530','#fffac7'],
  'Lagoon':['#037776','#061e33','#064458','#67ffce','#ffda75'],
  'Solar':['#ffc13b','#191527','#87512c','#f33823','#fff4dc'],
  'Royale':['#261439','#090922','#633c83','#ffbd53','#ff940f'],
  'Sorbet':['#fff0ce','#291633','#a54454','#ff5250','#14c4b6'],
  'Midnight':['#161d4c','#04081b','#43409c','#47edff','#fa68c0'],
  'Evergreen':['#17483e','#081b22','#427769','#fff3ca','#f28b43'],
  'Foundry':['#798b8e','#141d26','#3c555d','#cb5737','#f6d094'],
  'Seabird':['#a8f1da','#071c2f','#257389','#ff5146','#fff3bb'],
  'Gilded':['#22222b','#090812','#645443','#efb848','#fff3cd'],
  'Ube':['#dbc4ff','#200e41','#7953ac','#ce145c','#ffdd78'],
  'Porcelain':['#f9f6ed','#101833','#819bb7','#1953cf','#e59b37'],
  'Wasabi':['#c8ed42','#102821','#609648','#084836','#fffbcd'],
  'Magma':['#29252d','#100d17','#71372f','#ff4010','#ffdc45'],
  'Horizon':['#3e99ea','#09244e','#2450a4','#fff7e1','#ff602b'],
  'Peony':['#ffb7cc','#401232','#ae426b','#a90d47','#fff2d0'],
  'Patina':['#a64e2d','#241521','#713a30','#6bffcc','#ffdfa9'],
  'Infrared':['#3a1230','#12091f','#892865','#ff246a','#ffe753'],
  'Monochrome':['#d7dce2','#090b10','#717880','#454951','#ffffff'],
  'Ultraviolet':['#4221a6','#100a34','#7862dc','#bbff25','#e7ffab'],
  'Dune':['#e7be86','#251d20','#966237','#71391d','#fffbdd'],
  'Icebreaker':['#112d40','#03121a','#356785','#9ef4ff','#ff6323']
} as const satisfies Record<string,Scheme>
export type Finish={pattern:typeof patterns[number], scheme:keyof typeof schemes}
export const original:Finish={pattern:'Original',scheme:'Ignition'}
export const storageKey='blackout.paint.v1'
export const schemeNames=Object.keys(schemes) as Finish['scheme'][]
export const randomPattern='Random Pattern'
export const randomScheme='Random Color Scheme'
export type Preference={
  pattern:Finish['pattern']|typeof randomPattern
  scheme:Finish['scheme']|typeof randomScheme
}

export function readPaint():Preference{
  try{
    const stored=localStorage.getItem(storageKey)
    if(stored===null)return {pattern:randomPattern,scheme:randomScheme}
    const choice=JSON.parse(stored)
    if((choice?.pattern===randomPattern || patterns.includes(choice?.pattern)) &&
       (choice.scheme===randomScheme || (typeof choice.scheme==='string' && Object.hasOwn(schemes,choice.scheme))))
      return {pattern:choice.pattern,scheme:choice.scheme}
  }catch{ /* Storage may be unavailable. */ }
  return {...original}
}

// Sample only on a new flight. The picker and the renderer never draw lots.
export function resolvePaint(choice:Preference,random=Math.random):Finish{
  const pick=<T>(pool:readonly T[])=>pool[Math.floor(random()*pool.length)]!
  return {
    pattern:choice.pattern===randomPattern?pick(patterns):choice.pattern,
    scheme:choice.scheme===randomScheme?pick(schemeNames):choice.scheme
  }
}

export function applyPaint(material:ShaderMaterial,choice:Finish){
  const uniforms=material.uniforms
  uniforms.pattern!.value=patterns.indexOf(choice.pattern)
  const keys=['pearl','carbon','slate','flare','amber']
  schemes[choice.scheme].forEach((hex,i)=>{
    const pigment=uniforms[keys[i]!]! as {value:import("three").Vector3,stock?:import("three").Vector3}
    if(!pigment.stock)pigment.stock=pigment.value.clone()
    if(choice.scheme==='Ignition')pigment.value.copy(pigment.stock)
    else {
      const rgb=parseInt(hex.slice(1),16)
      pigment.value.set(rgb>>16,(rgb>>8)&255,rgb&255).divideScalar(255)
    }
  })
}
