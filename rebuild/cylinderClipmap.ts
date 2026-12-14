import { BufferGeometry, DynamicDrawUsage, Float32BufferAttribute, Uint16BufferAttribute, Vector2 } from 'three'
import { cylinderColumns, cylinderRadius, cylinderStep, deltaArc, wrapArc } from './cylinderCoordinates'
import type { CylinderStream } from './cylinderStream'
import type { CylinderTerrain } from './cylinderTerrain'
import { createCylinderGrades } from './cylinderGrades'

export const cylinderBandRadius=24
export const cylinderBlendStart=14.5,cylinderBlendEnd=21.8
const nearRadius=cylinderBandRadius
export const cylinderBands=[1,2,4,8,16,32,64,128] as const
const bandCeilings=[6200,13200,24600] as const
const bandHysteresis=900
const bandPrepare=720
export const cylinderDetailFloor=bandCeilings[0]-bandHysteresis
export function cylinderRenderBand(agl:number,first:number){
  while(first<bandCeilings.length&&agl>=bandCeilings[first]!)first++
  while(first>0&&agl<bandCeilings[first-1]!-bandHysteresis)first--
  return first
}
export function cylinderPrepBand(agl:number,first:number){
  return first>0&&agl<bandCeilings[first-1]!-bandHysteresis+bandPrepare?first-1:-1
}
// Match the top local chord, then spend the saved ring on a finer
// complete wall. A 2.36 km geodesic grid softens distant shore steps.
export const cylinderWallStride=256
export const cylinderWallAxialCells=68
const farWidth=cylinderColumns/cylinderWallStride/2
const {floor,cos,sin,round}=Math

// One rule for the display wall and the clipmap that grows into it.
// Keep wet/dry crossings and lowland edges where a channel could fit.
export function cylinderBankSide(ground:number,water:number){
  const delta=ground-water
  return delta>75?1:delta< -75?2:0
}

// When the two diagonals predict centre heights more than half a wall
// cell apart, neither is trustworthy. Measure just that centre. Keep
// mixed cells on the dedicated, shared-edge shoreline rule.
export function cylinderCrest(data:Float32Array,a:number,b:number,c:number,d:number){
  const A=data[3*a]!,B=data[3*b]!,C=data[3*c]!,D=data[3*d]!
  return Math.abs(A+D-B-C)>cylinderWallStride*cylinderStep
    &&cylinderBankSide(A,data[3*a+2]!)===1&&cylinderBankSide(B,data[3*b+2]!)===1
    &&cylinderBankSide(C,data[3*c+2]!)===1&&cylinderBankSide(D,data[3*d+2]!)===1
}

interface Grid {
  geometry:BufferGeometry
  waterGeometry?:BufferGeometry
  offset:Vector2
  spacing:number
  indexBytes:number
  relief?:{min:number,max:number}
  topology?:Uint16Array
  update(field:CylinderTerrain,u:number,z:number,reset:boolean,stream?:CylinderStream,fill?:boolean):number
}

function indices(width:number,length:number,hole:number,dx:number,dz:number){
  const row=width*2+1, ix:number[]=[]
  for(let z=-length;z<length;z++)for(let u=-width;u<width;u++){
    if(hole&&u>=dx-hole&&u<dx+hole&&z>=dz-hole&&z<dz+hole)continue
    const a=(z+length)*row+u+width,b=a+1,c=a+row,d=c+1
    // Same B–C diagonal as the radial contact query.
    ix.push(a,c,b,b,c,d)
  }
  return new Uint16BufferAttribute(ix,1)
}

// Both wall shaders already discard wholly opposite triangles. Retain
// every mixed coast triangle in both lists; the guard leaves rounding at
// the shore to the original shaders.
export function splitCylinderWallIndices(triangles:Uint16Array,bed:Float32Array,land:Uint16Array,water:Uint16Array,parent?:Float32Array){
  let landCount=0,waterCount=0
  for(let i=0;i<triangles.length;i+=3){
    const a=triangles[i]!,b=triangles[i+1]!,c=triangles[i+2]!
    const ah=bed[3*a]!-bed[3*a+2]!,bh=bed[3*b]!-bed[3*b+2]!,ch=bed[3*c]!-bed[3*c+2]!
    let high=Math.max(ah,bh,ch),low=Math.min(ah,bh,ch)
    if(parent){
      const ap=parent[4*a]!-parent[4*a+2]!,bp=parent[4*b]!-parent[4*b+2]!,cp=parent[4*c]!-parent[4*c+2]!
      // On a smaller shell with tall ridges, the parent chord's
      // sideways component matters at the shore. Use the same radial
      // length tested by the material before culling either surface.
      const parentDelta=(i:number,radial:number)=>{
        const k=4*i,t=parent[k+1]!,w=parent[k+3]!
        if(t===0&&w===0)return radial
        const rock=cylinderRadius-parent[k]!,sea=cylinderRadius-parent[k+2]!
        return Math.sqrt(sea*sea+w*w)-Math.sqrt(rock*rock+t*t)
      }
      const am=parentDelta(a,ap),bm=parentDelta(b,bp),cm=parentDelta(c,cp)
      high=Math.max(high,am,bm,cm)
      low=Math.min(low,am,bm,cm)
    }
    // Multisample coverage can shade an edge pixel whose center is just
    // outside the triangle. Keep a small clearance proportional to the
    // gradient instead of removing near-water helper fragments.
    const guard=16+.12*(high-low)
    if(high>=-guard){land[landCount++]=a;land[landCount++]=b;land[landCount++]=c}
    if(low<=guard){water[waterCount++]=a;water[waterCount++]=b;water[waterCount++]=c}
  }
  return {landCount,waterCount}
}

// Stable lattice with a sliding window of cached samples. Uniforms
// rebase geometry to the pilot even when no data upload is needed.
function grid(stride:number,width:number,length:number,hole:number,far?:'render'|'samples',banks=false):Grid{
  const row=width*2+1,rows=length*2+1,count=row*rows,spacing=cylinderStep*stride
  const geometry=new BufferGeometry(),offset=new Vector2()
  const relief={min:0,max:0}
  const lattice=new Float32Array(3*count),surface=new Float32BufferAttribute(new Float32Array(3*count),3)
  const target=surface.array as Float32Array
  const coarse=new Float32BufferAttribute(new Float32Array(far?0:4*count),4)
  const chord=coarse.array as Float32Array
  const gradients=new Float32BufferAttribute(new Float32Array(2*count),2)
  const slope=gradients.array as Float32Array
  const delta=new Float32Array(3*count)
  const meshes=Array.from({length:far||!hole?1:4},(_,i)=>indices(width,length,hole,i&1,(i>>>1)&1))
  let lastX=Infinity,lastZ=Infinity, mask=-1
  let source:CylinderTerrain|undefined
  let filled:Uint16BufferAttribute|undefined
  let wet=true,dry=true
  for(let j=0,k=0;j<rows;j++)for(let i=0;i<row;i++,k+=3){
    lattice[k]=i-width;lattice[k+2]=j-length
  }
  geometry.setAttribute('position',new Float32BufferAttribute(lattice,3))
  geometry.setAttribute('bed',surface.setUsage(DynamicDrawUsage))
  geometry.setAttribute('grade',gradients.setUsage(DynamicDrawUsage))
  if(!far)geometry.setAttribute('coarseBed',coarse.setUsage(DynamicDrawUsage))
  // Broad rings change slowly enough that filtering mixed shore sectors
  // is cheaper than sending every land triangle through the water shader
  // (and vice versa). Keep the high-frequency inner rings shared.
  const splitNear=!far&&stride>=32
  // When the banks own the display mesh, this wall provides only its
  // sampled bed and regular topology. Do not split every face twice.
  const waterGeometry=far==='render'||splitNear?new BufferGeometry():undefined
  if(far==='samples')geometry.setDrawRange(0,0)
  let faces=meshes[0]!
  const capacity=far?faces.count:24*width*length
  const wallIndices=waterGeometry?{
    land:new Uint16BufferAttribute(new Uint16Array(capacity),1).setUsage(DynamicDrawUsage),
    water:new Uint16BufferAttribute(new Uint16Array(capacity),1).setUsage(DynamicDrawUsage)
  }:undefined
  if(waterGeometry&&wallIndices){
    for(const [name,attr] of Object.entries(geometry.attributes))waterGeometry.setAttribute(name,attr)
    geometry.setIndex(wallIndices.land)
    waterGeometry.setIndex(wallIndices.water)
    geometry.setDrawRange(0,0)
    waterGeometry.setDrawRange(0,0)
  }
  const sn=sin(spacing/cylinderRadius),cs=cos(spacing/cylinderRadius)
  const normalIndexBytes=meshes.reduce((bytes,index)=>bytes+index.array.byteLength,0)
    +(wallIndices?wallIndices.land.array.byteLength+wallIndices.water.array.byteLength:0)
  function applyFaceSplit(){
    if(!waterGeometry||!wallIndices)return
    // In a dry/wet-only local ring, keep the original shared topology
    // and avoid calculating or uploading a second set of indices.
    if(splitNear&&!(wet&&dry)){
      geometry.setIndex(faces)
      waterGeometry.setIndex(faces)
      geometry.setDrawRange(0,faces.count)
      waterGeometry.setDrawRange(0,faces.count)
      return
    }
    const {landCount,waterCount}=splitCylinderWallIndices(faces.array as Uint16Array,target,
      wallIndices.land.array as Uint16Array,wallIndices.water.array as Uint16Array,far?undefined:chord)
    geometry.setIndex(wallIndices.land)
    waterGeometry.setIndex(wallIndices.water)
    geometry.setDrawRange(0,landCount)
    waterGeometry.setDrawRange(0,waterCount)
    wallIndices.land.clearUpdateRanges()
    wallIndices.water.clearUpdateRanges()
    if(landCount){wallIndices.land.addUpdateRange(0,landCount);wallIndices.land.needsUpdate=true}
    if(waterCount){wallIndices.water.addUpdateRange(0,waterCount);wallIndices.water.needsUpdate=true}
    if(far){dry=landCount>0;wet=waterCount>0}
  }
  return {geometry,waterGeometry,offset,spacing,relief,topology:far?meshes[0]!.array as Uint16Array:undefined,
    get indexBytes(){return normalIndexBytes+(filled?.array.byteLength??0)},
    update(field,u,z,reset,stream,fill){
    reset ||= source!==field
    source=field
    const x=wrapArc(u)/spacing, v=z/spacing
    // Near blocks align to doubled cells. The outer shell's smaller
    // opening aligns to the last block at exactly the same lattice.
    const cx=far?floor(x):2*floor(x/2),cz=far?floor(v):2*floor(v/2)
    const d=fill&&hole?4:far?0:(floor(x)-cx)+2*(floor(v)-cz)
    const topologyChanged=d!==mask
    if(topologyChanged){
      faces=d===4?(filled??=indices(width,length,0,0,0)):meshes[meshes.length===1?0:d]!
      if(!waterGeometry)geometry.setIndex(faces)
      mask=d
    }
    offset.set(deltaArc(cx*spacing,u),cz*spacing-z)
    if(!reset&&cx===lastX&&cz===lastZ){
      if(topologyChanged&&splitNear)applyFaceSplit()
      return 0
    }
    let sx=cx-lastX
    const period=cylinderColumns/stride
    sx-=round(sx/period)*period
    const sz=cz-lastZ
    const overlap=!reset&&Math.abs(sx)<row&&Math.abs(sz)<rows
    const left=overlap?Math.max(0,-sx):0,right=overlap?Math.min(row,row-sx):0
    const bottom=overlap?Math.max(0,-sz):0,top=overlap?Math.min(rows,rows-sz):0
    if(overlap){
      // Move retained rows toward the newly exposed edge before writing
      // fresh samples. copyWithin handles overlap within a single row;
      // copy backward when the destination is after the source.
      const step=sz<0?-1:1
      const limit=sz<0?bottom-1:top
      for(let j=sz<0?top-1:bottom;j!==limit;j+=step){
        const dst=3*(j*row+left)
        const src=dst+3*(sz*row+sx)
        delta.copyWithin(dst,src,src+3*(right-left))
      }
    }
    let changed=0
    for(let j=0;j<rows;j++){
      const skip=j>=bottom&&j<top?left:row
      const wz=(cz+j-length)*stride
      for(let i=0;i<row;){
        if(i===skip){i=right;continue}
        const ux=(cx+i-width)*stride,k=3*(j*row+i++)
        if(!stream?.sample(ux,wz,stride,delta,k)){
          field.renderSample(ux,wz,delta,k)
        }
        changed++
      }
    }
    wet=dry=false
    let low=Infinity,high=-Infinity
    lastX=cx;lastZ=cz
    // Precompute each parent chord so the shader can blend before
    // the ring topology changes, with an exact join at the outer edge.
    for(let j=0,k=0;j<rows;j++)for(let i=0;i<row;i++,k++){
      const h=delta[3*k]!,water=delta[3*k+2]!
      low=Math.min(low,h,water)
      high=Math.max(high,h,water)
      if(h<=water)wet=true
      else dry=true
      let hue=delta[3*k+1]!
      if(!far&&(j===0||j===rows-1)&&(i&1)){
        hue=(delta[3*k-2]!+delta[3*k+4]!)*.5
      }else if(!far&&(i===0||i===row-1)&&(j&1)){
        hue=(delta[3*(k-row)+1]!+delta[3*(k+row)+1]!)*.5
      }
      target[3*k]=h
      target[3*k+1]=hue
      target[3*k+2]=water
      if(!far){
        // Parent mesh uses the B–C diagonal too. Store each parent
        // chord in the tangent of this vertex, independent of origin.
        // Heights relative to the nominal shell keep sub-millimetre
        // buffer precision at the coast instead of rounding the whole shell radius.
        let cr=h,ct=0,wr=water,wt=0
        const oddX=i&1,oddZ=j&1
        if((oddX||oddZ)&&Math.max(Math.abs(i-width),Math.abs(j-length))>=floor(cylinderBlendStart)-2){
          const half=oddX?1-(oddZ?row:0):row
          const a=(k-half)*3,b=(k+half)*3
          if(banks&&(!(cylinderBankSide(delta[a]!,delta[a+2]!)&cylinderBankSide(delta[b]!,delta[b+2]!))
              ||oddX&&oddZ&&cylinderCrest(delta,k-row-1,k+row-1,k-row+1,k+row+1))){
            // The refined wall has this real midpoint, not an averaged
            // parent chord. Retain its height, water level and colour.
            target[3*k+1]=delta[3*k+1]!
          }else{
            const c=oddX?cs:1,s=oddX?sn:0
            cr=cylinderRadius*(1-c)+(delta[a]!+delta[b]!)*.5*c
            ct=(delta[a]!-delta[b]!)*s*.5
            wr=cylinderRadius*(1-c)+(delta[a+2]!+delta[b+2]!)*.5*c
            wt=(delta[a+2]!-delta[b+2]!)*s*.5
          }
        }
        chord[4*k]=cr
        chord[4*k+1]=ct
        chord[4*k+2]=wr
        chord[4*k+3]=wt
      }
      const west=i>0?k-1:k,east=i<row-1?k+1:k,south=j>0?k-row:k,north=j<rows-1?k+row:k
      if(far&&(i===0||i===row-1)){
        // These two columns are one point on the same complete shell.
        // Sample across the duplicate edge rather than light it as two
        // unrelated one-sided slopes when the pilot looks overhead.
        const start=k-i
        slope[2*k]=(delta[3*(start+1)]!-delta[3*(start+row-2)]!)/(2*spacing)
      }else slope[2*k]=(delta[3*east]!-delta[3*west]!)/(spacing*(east-west))
      slope[2*k+1]=(delta[3*north]!-delta[3*south]!)/(spacing*(north-south)/row)
    }
    relief.min=low
    relief.max=high
    surface.needsUpdate=true
    gradients.needsUpdate=true
    if(!far)coarse.needsUpdate=true
    applyFaceSplit()
    geometry.userData.wet=wet
    geometry.userData.dry=dry
    return changed
  }}
}

export function createCylinderClipmap(wallMode:'render'|'samples'='render'){
  const rings=cylinderBands.map((stride,i)=>grid(stride,nearRadius,nearRadius,i?nearRadius/2:0,
    undefined,wallMode==='samples'&&stride*2===cylinderWallStride))
  const wall=grid(cylinderWallStride,farWidth,cylinderWallAxialCells,nearRadius/2,wallMode)
  let sampleCount=0, ms=0, dropped=0
  function move(field:CylinderTerrain,u:number,z:number,reset:boolean,stream?:CylinderStream,first=0,prepare=-1){
    const begin=performance.now()
    sampleCount=0
    dropped=first
    if(prepare>=0&&prepare<first)sampleCount+=rings[prepare]!.update(field,u,z,reset,stream)
    for(let i=first;i<rings.length;i++)sampleCount+=rings[i]!.update(field,u,z,reset,stream,i===first)
    sampleCount+=wall.update(field,u,z,reset)
    grades.refresh()
    ms=performance.now()-begin
  }
  const grades=createCylinderGrades(rings,wall)
  const vertices=rings.reduce((a,r)=>a+r.geometry.getAttribute('position').count,0)+wall.geometry.getAttribute('position').count
  // Lattice, bed, grade and one sliding sample cache per vertex.
  const bytes=vertices*44+16*rings.reduce((n,r)=>n+r.geometry.getAttribute('position').count,0)+grades.bytes
  return {rings,wall,move,stats:()=>({vertices,sampled:sampleCount,ms,bytes,dropped,
    farTriangles:(wall.geometry.drawRange.count+(wall.waterGeometry?.drawRange.count??0))/3,
    indices:wall.indexBytes+rings.reduce((n,r)=>n+r.indexBytes,0)}),
    dispose(){for(const r of [...rings,wall]){r.geometry.dispose();r.waterGeometry?.dispose()}}}
}

export type CylinderGrid=Grid
