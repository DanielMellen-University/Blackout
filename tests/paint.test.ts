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
  expect(Object.keys(schemes).length+1).toBe(3*12)
  expect(Object.keys(schemes).slice(0,26)).toEqual(['Ignition','Admiral','Glacier','Ember','Orchid','Circuit','Lagoon','Solar','Royale','Sorbet','Midnight','Evergreen','Foundry','Seabird','Gilded','Ube',
    'Porcelain','Wasabi','Magma','Horizon','Peony','Infrared','Monochrome','Ultraviolet','Dune','Icebreaker'])
  try{
    for(const choice of [original,{pattern:'Sunburst',scheme:'Sorbet'},{pattern:'Kestrel',scheme:'Midnight'},{pattern:'Slipstream',scheme:'Foundry'},
      {pattern:'Tidal',scheme:'Seabird'},{pattern:'Hive',scheme:'Gilded'},
      {pattern:'Voltage',scheme:'Ube'},{pattern:'Eclipse',scheme:'Icebreaker'}]){
      vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify(choice)})
      expect(readPaint()).toEqual(choice)
    }
  }finally{vi.unstubAllGlobals()}
})

it('maps retired patterns to their original slots and preserves the scheme',()=>{
  const setItem=vi.fn()
  try{
    for(const [old,pattern,id] of [['Altitude','Outrun',13],['Argyle','Shark',14],['Deco','Sabre',18]] as const){
      expect(patterns[id]).toBe(pattern)
      expect(patterns).not.toContain(old)
      for(const scheme of ['Icebreaker',randomScheme,'Patina']){
        vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify({pattern:old,scheme}),setItem})
        const saved={pattern,scheme:scheme==='Patina'?'Lagoon':scheme}
        expect(readPaint()).toEqual(saved)
        expect(setItem).toHaveBeenLastCalledWith('blackout.paint.v1',JSON.stringify(saved))
      }
    }
    setItem.mockImplementation(()=>{throw Error('blocked')})
    vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify({pattern:'Deco',scheme:'Solar'}),setItem})
    expect(readPaint()).toEqual({pattern:'Sabre',scheme:'Solar'})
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

it('replaces only Patina, even when storage is read only',()=>{
  const setItem=vi.fn()
  try{
    expect(schemes).not.toHaveProperty('Patina')
    for(const scheme of Object.keys(schemes)){
      const choice={pattern:'Slipstream',scheme}
      vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify(choice),setItem})
      expect(readPaint()).toEqual(choice)
    }
    expect(setItem).not.toHaveBeenCalled()
    vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify({pattern:'Slipstream',scheme:'Patina'}),setItem})
    const expected={pattern:'Slipstream',scheme:'Lagoon'}
    expect(readPaint()).toEqual(expected)
    expect(setItem).toHaveBeenCalledWith('blackout.paint.v1',JSON.stringify(expected))
    setItem.mockImplementation(()=>{throw Error('blocked')})
    expect(readPaint()).toEqual(expected)
  }finally{vi.unstubAllGlobals()}
})

it('keeps page three additions legible against both bodywork and dark trim',()=>{
  function luminance(hex:string){
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
    const [r,g,b]=rgb.map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
    return .2126*r+.7152*g+.0722*b+.05
  }
  for(const colors of Object.values(schemes).slice(26)){
    const [body,trim,,graphic,accent]=colors.map(luminance)
    expect(Math.max(body/graphic,graphic/body)).toBeGreaterThan(4)
    expect(graphic/trim).toBeGreaterThan(3)
    expect(accent/trim).toBeGreaterThan(5)
  }
})

it('uses the red Icebreaker pinstripe on the shared flight material',()=>{
  expect(schemes.Icebreaker).toEqual(['#112d40','#03121a','#356785','#9ef4ff','#ff2537'])
  const m=racingFinish()
  applyPaint(m,{pattern:'Kestrel',scheme:'Icebreaker'})
  expect(m.uniforms.amber!.value.toArray().map((c:number)=>Math.round(c*255))).toEqual([255,37,55])
  m.dispose()
})
