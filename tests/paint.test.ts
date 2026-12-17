import { expect,it,vi } from 'vitest'
import { racingFinish } from '../rebuild/livery'
import { applyPaint, patterns, schemes, readPaint, original, randomPattern, randomScheme, resolvePaint } from '../rebuild/paint'

it('mixes every pattern with every five-pigment scheme and restores factory paint exactly',()=>{
  const m=racingFinish()
  const colors=()=>['pearl','carbon','slate','flare','amber'].map(k=>m.uniforms[k]!.value.toArray())
  const stock=colors()
  for(const scheme of Object.keys(schemes) as (keyof typeof schemes)[]){
    applyPaint(m,{pattern:'Original',scheme})
    const expected=colors()
    expect(new Set(expected.map(c=>String(c))).size).toBe(5)
    patterns.forEach((pattern,i)=>{
      applyPaint(m,{pattern,scheme})
      expect(m.uniforms.pattern!.value).toBe(i)
      expect(colors()).toEqual(expected)
    })
  }
  applyPaint(m,original)
  expect(colors()).toEqual(stock)
  m.dispose()
})
it('rejects corrupt or unknown saved choices',()=>{
  try{
    for(const text of ['bad','null','{"pattern":"Original","scheme":"constructor"}','{"pattern":"unknown","scheme":"Circuit"}']){
      vi.stubGlobal('localStorage',{getItem:()=>text})
      expect(readPaint()).toEqual(original)
    }
  }finally{vi.unstubAllGlobals()}
})

it('preserves existing paint IDs and loads the additional finishes',()=>{
  expect(patterns.length+1).toBe(2*12)
  expect(new Set(patterns).size).toBe(patterns.length)
  expect(patterns.slice(0,13)).toEqual(['Original','Center stripe','Split wings','Contrast tail','Vortex','Checkpoint','Sunburst','Kestrel','Slipstream','Tidal','Hive','Voltage','Eclipse'])
  expect(Object.keys(schemes)).toEqual(['Ignition','Admiral','Glacier','Ember','Orchid','Circuit','Lagoon','Solar','Royale','Sorbet','Midnight','Evergreen','Foundry','Seabird','Gilded','Ube',
    'Porcelain','Wasabi','Magma','Horizon','Peony','Patina','Infrared','Monochrome','Ultraviolet','Dune','Icebreaker'])
  try{
    for(const choice of [original,{pattern:'Sunburst',scheme:'Sorbet'},{pattern:'Kestrel',scheme:'Midnight'},{pattern:'Slipstream',scheme:'Foundry'},
      {pattern:'Tidal',scheme:'Seabird'},{pattern:'Hive',scheme:'Gilded'},
      {pattern:'Voltage',scheme:'Ube'},{pattern:'Eclipse',scheme:'Icebreaker'}]){
      vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify(choice)})
      expect(readPaint()).toEqual(choice)
    }
  }finally{vi.unstubAllGlobals()}
})

it('defaults only absent preferences to random and preserves either saved random field',()=>{
  try{
    vi.stubGlobal('localStorage',{getItem:()=>null})
    expect(readPaint()).toEqual({pattern:randomPattern,scheme:randomScheme})
    for(const saved of [{pattern:randomPattern,scheme:'Solar'},{pattern:'Voltage',scheme:randomScheme},
                        {pattern:randomPattern,scheme:randomScheme}]){
      vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify(saved)})
      expect(readPaint()).toEqual(saved)
    }
  }finally{vi.unstubAllGlobals()}
})

it('samples only random fields, independently and from concrete paints',()=>{
  const draw=vi.fn().mockReturnValueOnce(0).mockReturnValueOnce(.999999).mockReturnValue(.999999)
  expect(resolvePaint(original,draw)).toEqual(original)
  expect(draw).not.toHaveBeenCalled()
  const last=Object.keys(schemes).at(-1)
  expect(resolvePaint({pattern:randomPattern,scheme:randomScheme},draw)).toEqual({pattern:'Original',scheme:last})
  expect(resolvePaint({pattern:randomPattern,scheme:'Solar'},draw)).toEqual({pattern:patterns.at(-1),scheme:'Solar'})
  expect(resolvePaint({pattern:'Kestrel',scheme:randomScheme},draw)).toEqual({pattern:'Kestrel',scheme:last})
  expect(draw).toHaveBeenCalledTimes(4)
})
