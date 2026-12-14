import { BufferGeometry, DynamicDrawUsage, Float32BufferAttribute, Uint16BufferAttribute, Vector2 } from 'three'
import { cylinderColumns, cylinderRadius, cylinderStep, deltaArc, wrapArc } from './cylinderCoordinates'
import type { CylinderStream } from './cylinderStream'
import type { CylinderTerrain } from './cylinderTerrain'

const nearRadius=24
export const cylinderBands=[1,2,4,8,16,32,64,128,256] as const
const farStride=512
const farWidth=cylinderColumns/farStride/2
const farLength=46
const {floor,cos,sin,hypot,atan2,round}=Math

interface Grid {
  geometry:BufferGeometry
  offset:Vector2
  spacing:number
  indexBytes:number
  update(field:CylinderTerrain,u:number,z:number,reset:boolean,stream?:CylinderStream):number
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

// Stable lattice with a sliding window of cached samples. Uniforms
// rebase geometry to the pilot even when no data upload is needed.
function grid(stride:number,width:number,length:number,hole:number,far=false):Grid{
  const row=width*2+1,rows=length*2+1,count=row*rows,spacing=cylinderStep*stride
  const geometry=new BufferGeometry(),offset=new Vector2()
  const lattice=new Float32Array(3*count),surface=new Float32BufferAttribute(new Float32Array(4*count),4)
  const target=surface.array as Float32Array
  const gradients=new Float32BufferAttribute(new Float32Array(2*count),2)
  const slope=gradients.array as Float32Array
  const packed=[new Float32Array(2*count),new Float32Array(2*count)]
  let table=0
  let data=packed[0]!
  const meshes=Array.from({length:far||!hole?1:4},(_,i)=>indices(width,length,hole,i&1,(i>>>1)&1))
  let lastX=Infinity,lastZ=Infinity, mask=-1
  let wet=true,dry=true
  for(let j=0,k=0;j<rows;j++)for(let i=0;i<row;i++,k+=3){
    lattice[k]=i-width;lattice[k+2]=j-length
  }
  geometry.setAttribute('position',new Float32BufferAttribute(lattice,3))
  geometry.setAttribute('bed',surface.setUsage(DynamicDrawUsage))
  geometry.setAttribute('grade',gradients.setUsage(DynamicDrawUsage))
  const sn=sin(spacing/cylinderRadius),cs=cos(spacing/cylinderRadius)
  const indexBytes=meshes.reduce((bytes,index)=>bytes+index.array.byteLength,0)
  return {geometry,offset,spacing,indexBytes,update(field,u,z,reset,stream){
    const x=wrapArc(u)/spacing, v=z/spacing
    // Near blocks align to doubled cells. The outer shell's smaller
    // opening aligns to the last block at exactly the same lattice.
    const cx=far?floor(x):2*floor(x/2),cz=far?floor(v):2*floor(v/2)
    const d=far?0:(floor(x)-cx)+2*(floor(v)-cz)
    if(d!==mask){geometry.setIndex(meshes[meshes.length===1?0:d]!);mask=d}
    offset.set(deltaArc(cx*spacing,u),cz*spacing-z)
    if(!reset&&cx===lastX&&cz===lastZ)return 0
    let sx=cx-lastX
    const period=cylinderColumns/stride
    sx-=round(sx/period)*period
    const sz=cz-lastZ
    const delta=packed[table^1]!
    let changed=0
    wet=dry=false
    for(let j=0,k=0;j<rows;j++)for(let i=0;i<row;i++,k+=2){
      const priorX=i+sx,priorZ=j+sz
      if(!reset&&priorX>=0&&priorX<row&&priorZ>=0&&priorZ<rows){
        const prior=(priorZ*row+priorX)*2
        delta[k]=data[prior]!
        delta[k+1]=data[prior+1]!
      }else{
        const ux=(cx+i-width)*stride,wz=(cz+j-length)*stride
        if(!stream?.sample(ux,wz,stride,delta,k)){
          delta[k]=field.vertex(ux,wz)
          delta[k+1]=field.aridity(ux*cylinderStep,wz*cylinderStep)
        }
        changed++
      }
      if(delta[k]!<=0)wet=true
      else dry=true
    }
    data=delta
    table^=1
    lastX=cx;lastZ=cz
    // Odd samples along a near ring's outside edge lie on the
    // *chord* between its parent vertices. This joins both the rock
    // and the water shells even when the parent step is kilometres.
    for(let j=0,k=0;j<rows;j++)for(let i=0;i<row;i++,k++){
      let h=delta[2*k]!, hue=delta[2*k+1]!, tangential=0, water=0
      if(!far&&(j===0||j===rows-1)&&(i&1)){
        const ra=cylinderRadius-delta[2*(k-1)]!,rb=cylinderRadius-delta[2*(k+1)]!
        const a=(ra+rb)*cs*.5,b=(rb-ra)*sn*.5
        h=cylinderRadius-hypot(a,b)
        tangential=atan2(b,a)*cylinderRadius
        water=cylinderRadius*(1-cs)
        hue=(delta[2*k-1]!+delta[2*k+3]!)*.5
      }else if(!far&&(i===0||i===row-1)&&(j&1)){
        h=(delta[2*(k-row)]!+delta[2*(k+row)]!)*.5
        hue=(delta[2*(k-row)+1]!+delta[2*(k+row)+1]!)*.5
      }
      target[4*k]=h
      target[4*k+1]=hue
      target[4*k+2]=tangential
      target[4*k+3]=water
      const west=i>0?k-1:k,east=i<row-1?k+1:k,south=j>0?k-row:k,north=j<rows-1?k+row:k
      slope[2*k]=(delta[2*east]!-delta[2*west]!)/(spacing*(east-west))
      slope[2*k+1]=(delta[2*north]!-delta[2*south]!)/(spacing*(north-south)/row)
    }
    surface.needsUpdate=true
    gradients.needsUpdate=true
    geometry.userData.wet=wet
    geometry.userData.dry=dry
    return changed
  }}
}

export function createCylinderClipmap(){
  const rings=cylinderBands.map((stride,i)=>grid(stride,nearRadius,nearRadius,i?nearRadius/2:0))
  const wall=grid(farStride,farWidth,farLength,nearRadius/2,true)
  let sampleCount=0, ms=0
  function move(field:CylinderTerrain,u:number,z:number,reset:boolean,stream?:CylinderStream){
    const begin=performance.now()
    sampleCount=0
    for(const r of rings)sampleCount+=r.update(field,u,z,reset,stream)
    sampleCount+=wall.update(field,u,z,reset)
    ms=performance.now()-begin
  }
  const vertices=rings.reduce((a,r)=>a+r.geometry.getAttribute('position').count,0)+wall.geometry.getAttribute('position').count
  const indices=wall.indexBytes+rings.reduce((bytes,ring)=>bytes+ring.indexBytes,0)
  return {rings,wall,move,stats:()=>({vertices,sampled:sampleCount,ms,bytes:vertices*52,indices}),
    dispose(){for(const r of [...rings,wall])r.geometry.dispose()}}
}

export type CylinderGrid=Grid
