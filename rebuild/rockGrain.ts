import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three'
import { hash, ramp } from './terrainNoise'

// One small, seamless relief tile. Build it once for V2, not per world or
// frame. The colour ramps are independent of this achromatic surface detail.
const size=256
const {floor,abs,min,max,round}=Math
function grain(x:number,y:number,cells:number,salt:number){
  const u=x*cells,v=y*cells
  const i=floor(u),j=floor(v)
  const a=ramp(0,1,u-i),b=ramp(0,1,v-j)
  const mask=cells-1
  return ((1-b)*((1-a)*hash(i&mask,j&mask,salt)+a*hash((i+1)&mask,j&mask,salt))
    +b*((1-a)*hash(i&mask,(j+1)&mask,salt)+a*hash((i+1)&mask,(j+1)&mask,salt)))/2147483648-1
}

function ridge(x:number,y:number){
  // Compress the cross-grain, cut it with faults at a different angle and
  // run smaller fractures along the broad folds. Integer shear and octaves
  // preserve periodicity through the warp.
  const a=grain(x,y,4,911), b=grain(y,x,8,917)
  const u=x+.046*a+.009*b, v=y-.031*b+.026*a
  const fold=grain(u+v,u-v,8,919)
  const chip=grain(2*u-v,u+v,16,929)
  const seam=grain(u,v,32,937)
  const grit=grain(u+v,v,64,941)
  const vein=1-ramp(.005,.13,abs(fold+.19*chip+.08*seam))
  const crack=1-ramp(.008,.19,abs(chip+.23*seam+.14*grit))
  return .52+.16*a+.1*b+.18*fold+.145*chip+.08*seam+.04*grit
    +.026*grain(x,y,128,953)-.16*vein-.09*crack
}

export function reliefTile(){
  const data=new Uint8Array(size*size*4)
  const h=new Float32Array(size*size)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++)h[j*size+i]=ridge(i/size,j/size)
  const read=(x:number,y:number)=>h[(y&(size-1))*size+(x&(size-1))]!
  const byte=(v:number)=>round(min(1,max(0,v))*255)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const n=4*(j*size+i),c=read(i,j)
    const l=read(i-1,j),r=read(i+1,j),b=read(i,j-1),t=read(i,j+1)
    // XY are tangent-space slopes. B holds the material pattern, A the
    // recessed edges. Both remain useful after the normals mip away.
    data[n]=byte(.5+2.5*(l-r))
    data[n+1]=byte(.5+2.5*(b-t))
    data[n+2]=byte(c)
    data[n+3]=byte(.5+5.*(c-.25*(l+r+b+t)))
  }
  const map=new DataTexture(data,size,size)
  map.wrapS=map.wrapT=RepeatWrapping
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}
