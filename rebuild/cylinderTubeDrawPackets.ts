import { Box3,Vector3 } from 'three'
import type { TubeLattice } from './cylinderTubeSurface'
import type { TubeShore } from './cylinderTubeShore'

type Range={start:number;count:number}

/** Smallest weighted circular range covering all visible nonempty blocks. */
export function circularTubeRange(offsets:Uint32Array,seen:Uint8Array,out:Range){
  const total=offsets[offsets.length-1]!
  let first=-1,last=0,gap=0,afterGap=0
  for(let i=0;i<seen.length;i++){
    if(!seen[i])continue
    const a=offsets[i]!,b=offsets[i+1]!
    if(a===b)continue
    if(first<0)first=a
    else if(a-last>gap){gap=a-last;afterGap=a}
    last=b
  }
  if(first<0){out.start=0;out.count=0;return out}
  const wrap=total-last+first
  out.start=wrap>=gap?first:afterGap
  out.count=total-Math.max(gap,wrap)
  return out
}

export function packTubeOffscreen(lattice:TubeLattice,shore:TubeShore){
  // The 16-bit packed buffer is [normal order, sector order, sector order].
  // Every selected span is single-draw even if it crosses the angular seam.
  // The normal prefix preserves stock submission when it is already cheaper.
  if(shore.baseCount+shore.joins.length>65536)return null
  const arc=8,axial=6,blocks=Math.ceil(lattice.columns/arc)*Math.ceil((lattice.rows-1)/axial)
  function layer(faces:Uint32Array,at:Uint32Array,positions:Float32Array){
    const indices=new Uint16Array(faces.length*3),offsets=new Uint32Array(blocks+1)
    indices.set(faces)
    return {indices,offsets,faces,at,positions,next:0,range:{start:0,count:0}}
  }
  const land=layer(shore.landFaces,shore.landAt,shore.rock),water=layer(shore.waterFaces,shore.waterAt,shore.water)
  const layers=[land,water] as const,parts:{box:Box3;first:number;last:number}[]=[]
  const p=new Vector3()
  for(let x=0;x<lattice.columns;x+=arc)for(let y=0;y<lattice.rows-1;y+=axial){
    const box=new Box3()
    const first=y,last=Math.min(lattice.rows-1,y+axial),end=Math.min(lattice.columns,x+arc)
    for(const s of layers)s.offsets[parts.length]=s.next
    for(let j=first;j<last;j++)for(let i=x;i<end;i++){
      const f=(j*lattice.columns+i)*2
      for(const s of layers){
        for(let k=s.at[f]!;k<s.at[f+2]!;k++){
          const ix=s.faces[k]!
          s.indices[s.faces.length+s.next++]=ix
          box.expandByPoint(p.fromArray(s.positions,3*ix))
        }
      }
    }
    parts.push({box:box.expandByScalar(.08),first,last})
  }
  for(const s of layers){
    if(s.next!==s.faces.length)throw new Error('Tube draw packet counts do not match the original faces.')
    s.offsets[parts.length]=s.next
    s.indices.copyWithin(2*s.next,s.next,2*s.next)
  }
  const seen=new Uint8Array(parts.length)
  function setVisible(first:number,last:number,visible:(box:Box3)=>boolean){
    for(let i=0;i<parts.length;i++){
      const part=parts[i]!
      seen[i]=Number(part.first<last&&part.last>first&&!part.box.isEmpty()&&visible(part.box))
    }
  }
  function range(water:boolean){
    const s=water?layers[1]:layers[0],result=circularTubeRange(s.offsets,seen,s.range)
    result.start+=s.faces.length
    return result
  }
  return {parts,seen,setVisible,range,land:land.indices,water:water.indices,
    extraBytes:land.indices.byteLength+water.indices.byteLength-land.faces.byteLength-water.faces.byteLength}
}
