import { describe,expect,it } from 'vitest'
import { createTubeProfile } from '../rebuild/cylinderTubeProfile'
import { buildTubeTile } from '../rebuild/cylinderTubeTiles'
import { circularTubeRange,packTubeOffscreen } from '../rebuild/cylinderTubeDrawPackets'
import type { TubeSampler } from '../rebuild/cylinderTubeSurface'

const signs:TubeSampler={
  renderSample(i,j,out,k){
    out[k]=1400*Math.sin(i/2600)+700*Math.cos(j/6200)
    out[k+1]=.4
    out[k+2]=20+80*Math.sin(j/3800)
  }
}

describe('offscreen dense-tube packets',()=>{
  it('keeps a single exact indexed span around the angular wrap',()=>{
    const out={start:0,count:0}, offsets=new Uint32Array([0,3,9,9,18,30,36])
    const get=(mask:number[])=>({...circularTubeRange(offsets,new Uint8Array(mask),out)})
    expect(get([1,0,0,0,0,1])).toEqual({start:30,count:9})
    expect(get([0,1,1,1,0,0])).toEqual({start:3,count:15})
    expect(get([0,0,1,0,0,0])).toEqual({start:0,count:0})
    expect(get([1,1,1,1,1,1])).toEqual({start:0,count:36})
  })
  it('packs exactly the original directed triangles and never clips a marked block',()=>{
    function keys(s:ArrayLike<number>){
      const out:string[]=[]
      for(let i=0;i<s.length;i+=3)out.push(s[i]+','+s[i+1]+','+s[i+2])
      return out.sort()
    }
    for(const [id,stitch]of [[5,[true,false]],[7,[false,true]]]as const){
      const tile=buildTubeTile(createTubeProfile(616,'twist'),signs,id,true,stitch)
      const packed=packTubeOffscreen(tile.lattice,tile.shore)!
      for(const [base,found]of [[tile.shore.landFaces,packed.land],[tile.shore.waterFaces,packed.water]]as const){
        const n=base.length
        expect(found.length).toBe(3*n)
        expect(found.slice(0,n)).toEqual(Uint16Array.from(base))
        expect(keys(found.slice(n,2*n))).toEqual(keys(base))
        expect(found.slice(n,2*n)).toEqual(found.slice(2*n))
      }
      expect(packed.extraBytes).toBe((tile.shore.landFaces.length+tile.shore.waterFaces.length)*2)
      packed.setVisible(0,tile.lattice.rows,()=>true)
      expect(packed.range(false)).toEqual({start:tile.shore.landFaces.length,count:tile.shore.landFaces.length})
      expect(packed.range(true)).toEqual({start:tile.shore.waterFaces.length,count:tile.shore.waterFaces.length})
      packed.setVisible(0,tile.lattice.rows,()=>false)
      expect(packed.range(false).count).toBe(0)
      expect(packed.range(true).count).toBe(0)
    }
    // Multiple very different dry and wet layouts: every marked index
    // must survive the selected cycle, with nothing drawn twice.
    for(let seed=0;seed<80;seed++){
      const n=21,v=new Uint8Array(n),offsets=new Uint32Array(n+1)
      for(let i=0;i<n;i++){
        offsets[i+1]=offsets[i]!+3*((seed+i*i*17)%13)
        v[i]=Number(((i*31+seed*9)%19)<5)
      }
      const range=circularTubeRange(offsets,v,{start:0,count:0}),total=offsets[n]!
      expect(range.count).toBeLessThanOrEqual(total)
      for(let i=0;i<n;i++)if(v[i])for(let k=offsets[i]!;k<offsets[i+1]!;k++){
        expect((k-range.start+total)%total).toBeLessThan(range.count)
      }
    }
  })
})
