import { describe,expect,it } from 'vitest'
import { selectRebuildWorld, useRewriteFixture } from '../rebuild/worldSelection'

describe('Blackout Launch world',()=>{
  it('opens the variable cylinder at the ordinary root URL, including seed and existing flight links',()=>{
    for(const url of ['/','/?seed=616','/?flight','/?preview=variable-cylinder','/?quality=low']){
      const query=new URL(url,'https://blackout.invalid').searchParams
      expect(selectRebuildWorld(query.get('terrain'))).toBe('variable-cylinder')
    }
  })

  it('opens every public terrain link in the manual-flight cylinder',()=>{
    for(const terrain of ['constant','flat','v2','classic','rewrite'])expect(selectRebuildWorld(terrain)).toBe('variable-cylinder')
  })

  it('keeps the fixed-radius cylinder and the historical flat worlds for development',()=>{
    expect(selectRebuildWorld('constant',true)).toBe('constant-cylinder')
    expect(selectRebuildWorld('flat',true)).toBe('archipelago')
    expect(selectRebuildWorld('v2',true)).toBe('archipelago')
    expect(selectRebuildWorld('classic',true)).toBe('inlet')
  })

  it('opts into the rewrite only through its development terrain link',()=>{
    expect(useRewriteFixture(null,true)).toBe(false)
    expect(useRewriteFixture('rewrite',false)).toBe(false)
    expect(useRewriteFixture('rewrite',true)).toBe(true)
    expect(useRewriteFixture('rewrite',true,true)).toBe(false)
  })

  it('preserves the development camera and biome map entry points',()=>{
    expect(selectRebuildWorld(null,true,true)).toBe('archipelago')
    expect(selectRebuildWorld('classic',true,true)).toBe('inlet')
  })
})
