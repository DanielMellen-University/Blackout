import { describe,expect,it } from 'vitest'
import { selectRebuildWorld } from '../rebuild/worldSelection'

describe('Blackout Launch world',()=>{
  it('opens the variable cylinder at the ordinary root URL, including seed and existing flight links',()=>{
    for(const url of ['/','/?seed=616','/?flight','/?preview=variable-cylinder','/?quality=low']){
      const query=new URL(url,'https://blackout.invalid').searchParams
      expect(selectRebuildWorld(query.get('terrain'))).toBe('variable-cylinder')
    }
  })

  it('leaves the fixed-radius cylinder and the historical flat worlds individually available',()=>{
    expect(selectRebuildWorld('constant')).toBe('constant-cylinder')
    expect(selectRebuildWorld('flat')).toBe('archipelago')
    expect(selectRebuildWorld('v2')).toBe('archipelago')
    expect(selectRebuildWorld('classic')).toBe('inlet')
  })

  it('preserves the development camera and biome map entry points',()=>{
    expect(selectRebuildWorld(null,true)).toBe('archipelago')
    expect(selectRebuildWorld('classic',true)).toBe('inlet')
  })
})
