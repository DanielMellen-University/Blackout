import * as T from 'three'
import { radius, steps } from './inlet'
import { detailBand, detailIndex, nextDetail } from './terrainDetail'
import { paintVertex } from './regionPaint'
import type { TerrainField, TerrainSample } from './terrainField'

const {floor,abs}=Math
// Two samples of padding also cover a centred difference on the parent
// lattice, even at the very edge of a ring.
export const side=2*(radius+2)+1
const compactSide=2*(radius/2+2)+1
const rebase=16000

function wrap(cell:number,size:number){
  const x=cell%size
  return x<0 ? x+size : x
}
function page(count:number,size=side){
  // Keep bed, climate and the water table in one upload per page.
  const data=new Float32Array(count*size*size*3)
  const texture=new T.DataTexture(data,size,size*count,T.RGBFormat,T.FloatType)
  texture.internalFormat='RGB32F'
  texture.minFilter=texture.magFilter=T.NearestFilter
  texture.generateMipmaps=false
  return {data,texture,size}
}
function lattice(){
  const p=[]
  for(let z=-radius;z<=radius;z++)for(let x=-radius;x<=radius;x++)p.push(x,0,z)
  return new T.Float32BufferAttribute(p,3)
}

// Two active pages bound uploads and keep the fast inner levels from
// dragging seven slower rings along with them. All nine share one static
// lattice. New samples wrap around their own page row; retained data is
// neither copied nor shifted on the CPU.
export function createTerrainAtlas(){
  const near=page(2),small=page(2,compactSide),far=page(steps.length-2)
  let detail=0
  const cells=lattice()
  const origin=new T.Vector2(), eye=new T.Vector3()
  const layers=new Map<number,ReturnType<typeof uniforms>>()
  function uniforms(heightMap:T.DataTexture,offset:T.Vector4,row:number){
    return {heightMap:{value:heightMap},offset:{value:offset},atlasRow:{value:row},
      origin:{value:origin},eye:{value:eye},morphBand:{value:new T.Vector2(20,29)}}
  }
  function createGrid(step:number,initial:TerrainField){
    const index=steps.indexOf(step)
    if(index===-1||!initial.sample)throw new Error('Expected a sampled terrain level')
    const row=index<2?index:index-2
    const offset=new T.Vector4()
    const page=index<2?near:far
    const layer=uniforms(page.texture,offset,row*side)
    layers.set(step,layer)
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',cells)
    const point:TerrainSample={height:0,zone:0}
    let sample=initial.sample
    let lastX=Infinity,lastZ=Infinity
    function update(x:number,z:number){
      const cx=2*floor(x/(step*2)),cz=2*floor(z/(step*2))
      const dx=floor(x/step)-cx,dz=floor(z/step)-cz
      geo.setIndex(detailIndex(step,detail,dx,dz))
      detailBand(index,detail,layer.morphBand.value)
      const {texture,data,size}=index<2&&detail>=2?small:page
      const rowOffset=row*size,margin=(size-1)/2
      if(layer.heightMap.value!==texture){
        layer.heightMap.value=texture
        layer.atlasRow.value=rowOffset
        lastX=lastZ=Infinity
      }
      // A rebase can happen without a single sample moving on a coarse ring.
      offset.set(cx*step-origin.x,cz*step-origin.y,wrap(cx,size),wrap(cz,size))
      if(cx===lastX&&cz===lastZ)return 0
      const sx=cx-lastX,sz=cz-lastZ
      const refill=abs(sx)>=size||abs(sz)>=size
      lastX=cx
      lastZ=cz
      let count=0
      for(let row=0;row<size;row++){
        const full=refill||row+sz<0||row+sz>=size
        const start=full||sx<0 ? 0 : size-sx
        const end=full||sx>=0 ? size : -sx
        if(start===end)continue
        const j=cz-margin+row
        const base=(rowOffset+wrap(j,size))*size
        for(let col=start;col<end;col++){
          const i=cx-margin+col, dst=3*(base+wrap(i,size))
          point.water=0
          sample(i*step,j*step,point,step)
          data[dst]=point.height
          data[dst+1]=point.zone
          data[dst+2]=point.water
        }
        count+=end-start
      }
      let wet=false,dry=false
      const end=(rowOffset+size)*size*3
      for(let i=rowOffset*size*3;i<end&&!(wet&&dry);i+=3){
        if(data[i]!<=data[i+2]!)wet=true
        else dry=true
      }
      geo.userData.wet=wet
      geo.userData.dry=dry
      texture.needsUpdate=true
      return count
    }
    function reseed(_next:number,field:TerrainField){
      if(!field.sample)throw new Error('Expected a sampled terrain field')
      sample=field.sample
      lastX=lastZ=Infinity
    }
    return {geo,step,update,reseed}
  }
  // Only visual coordinates rebase. Sampling, physics, the HUD and the
  // optional site query continue to use double-precision world metres.
  function move(x:number,z:number,focus:T.Vector2){
    origin.set(floor(x/rebase)*rebase,floor(z/rebase)*rebase)
    focus.set(x-origin.x,z-origin.y)
  }
  function camera(position:T.Vector3){
    eye.set(position.x-origin.x,position.y,position.z-origin.y)
  }
  function adapt(speed:number,agl:number,dt:number){
    detail=nextDetail(detail,speed,agl,dt)
  }
  const bytes=near.data.byteLength+small.data.byteLength+far.data.byteLength
  return {createGrid,layers,move,camera,adapt,bytes}
}

export const atlasVertex=`
  varying vec3 world, relative;
  varying float elevation;
  #ifdef GRID
    uniform highp sampler2D heightMap;
    uniform vec4 offset;
    uniform vec2 origin, focus, morphBand;
    uniform vec3 eye;
    uniform int atlasRow;
    uniform float spacing;
    vec3 dataAt(ivec2 delta){
      int size=textureSize(heightMap,0).x;
      ivec2 texel=(ivec2(offset.zw)+delta+size)%size;
      texel.y+=atlasRow;
      return texelFetch(heightMap,texel,0).rgb;
    }
    #ifndef RIVER
      varying vec3 bedNormal;
      vec3 gradientAt(ivec2 p,int stepCells){
        ivec2 east=ivec2(stepCells,0),north=ivec2(0,stepCells);
        float dx=dataAt(p-east).x-dataAt(p+east).x;
        float dz=dataAt(p-north).x-dataAt(p+north).x;
        return normalize(vec3(dx,2.*spacing*float(stepCells),dz));
      }
    #endif
  #endif
  ${paintVertex}
  void main(){
    #ifdef GRID
      ivec2 here=ivec2(position.xz);
      ivec2 parent=here-(here&ivec2(1));
      vec2 p=offset.xy+position.xz*spacing;
      vec2 d=abs(p-focus);
      float blend=smoothstep(morphBand.x,morphBand.y,max(d.x,d.y)/spacing);
      vec2 local=mix(p,offset.xy+vec2(parent)*spacing,blend);
      vec3 a=dataAt(here), b=dataAt(parent);
      float bed=mix(a.x,b.x,blend),water=mix(a.z,b.z,blend);
      elevation=bed-water;
      #ifdef RIVER
        float y=water;
      #else
        float y=bed;
        // The material follows a wider slope than any single facet. Match
        // the exact neighbour spacing at both ends of a level transition.
        if(blend<=0.)bedNormal=gradientAt(here,1);
        else if(blend>=1.)bedNormal=gradientAt(parent,2);
        else bedNormal=mix(gradientAt(here,1),gradientAt(parent,2),blend);
        paintRegions(vec2(a.y,b.y),blend);
      #endif
      relative=vec3(local.x,y,local.y)-eye;
      world=vec3(local.x+origin.x,y,local.y+origin.y);
    #else
      relative=position;
      world=position+cameraPosition;
      elevation=world.y;
    #endif
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*relative,1.);
  }
`
