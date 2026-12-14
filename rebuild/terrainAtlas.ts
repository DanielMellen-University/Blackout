import * as T from 'three'
import { clipIndex, radius, steps } from './inlet'
import { paintVertex } from './regionPaint'
import type { TerrainField, TerrainSample } from './terrainField'

const {floor,abs}=Math
// Two samples of padding also cover a centred difference on the parent
// lattice, even at the very edge of a ring.
const margin=radius+2
export const side=2*margin+1
const rebase=16000

function wrap(cell:number){
  const x=cell%side
  return x<0 ? x+side : x
}
function page(count:number){
  const data=new Float32Array(count*side*side*2)
  const texture=new T.DataTexture(data,side,side*count,T.RGFormat,T.FloatType)
  texture.minFilter=texture.magFilter=T.NearestFilter
  texture.generateMipmaps=false
  return {data,texture}
}
function lattice(){
  const p=[]
  for(let z=-radius;z<=radius;z++)for(let x=-radius;x<=radius;x++)p.push(x,0,z)
  return new T.Float32BufferAttribute(p,3)
}

// Two pages bound the upload count and keep the fast inner levels from
// dragging seven slower rings along with them. All nine share one static
// lattice. New samples wrap around their own page row; retained data is
// neither copied nor shifted on the CPU.
export function createTerrainAtlas(){
  const near=page(2),far=page(steps.length-2)
  const cells=lattice()
  const origin=new T.Vector2(), eye=new T.Vector3()
  const layers=new Map<number,ReturnType<typeof uniforms>>()
  function uniforms(heightMap:T.DataTexture,offset:T.Vector4,row:number){
    return {heightMap:{value:heightMap},offset:{value:offset},atlasRow:{value:row},
      origin:{value:origin},eye:{value:eye}}
  }
  function createGrid(step:number,initial:TerrainField){
    const index=steps.indexOf(step)
    if(index===-1||!initial.sample)throw new Error('Expected a sampled terrain level')
    const {texture,data}=index<2?near:far
    const rowOffset=(index<2?index:index-2)*side
    const offset=new T.Vector4()
    layers.set(step,uniforms(texture,offset,rowOffset))
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',cells)
    const point:TerrainSample={height:0,zone:0}
    let sample=initial.sample
    let lastX=Infinity,lastZ=Infinity
    function update(x:number,z:number){
      const cx=2*floor(x/(step*2)),cz=2*floor(z/(step*2))
      const dx=floor(x/step)-cx,dz=floor(z/step)-cz
      geo.setIndex(clipIndex(step,dx,dz))
      // A rebase can happen without a single sample moving on a coarse ring.
      offset.set(cx*step-origin.x,cz*step-origin.y,wrap(cx),wrap(cz))
      if(cx===lastX&&cz===lastZ)return 0
      const sx=cx-lastX,sz=cz-lastZ
      const refill=abs(sx)>=side||abs(sz)>=side
      lastX=cx
      lastZ=cz
      let count=0
      for(let row=0;row<side;row++){
        const full=refill||row+sz<0||row+sz>=side
        const start=full||sx<0 ? 0 : side-sx
        const end=full||sx>=0 ? side : -sx
        if(start===end)continue
        const j=cz-margin+row
        const base=(rowOffset+wrap(j))*side
        for(let col=start;col<end;col++){
          const i=cx-margin+col, dst=2*(base+wrap(i))
          sample(i*step,j*step,point,step)
          data[dst]=point.height
          data[dst+1]=point.zone
        }
        count+=end-start
      }
      let wet=false,dry=false
      const end=(rowOffset+side)*side*2
      for(let i=rowOffset*side*2;i<end&&!(wet&&dry);i+=2){
        if(data[i]!<=0)wet=true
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
  return {createGrid,layers,move,camera,bytes:near.data.byteLength+far.data.byteLength}
}

export const atlasVertex=`
  varying vec3 world, relative;
  varying float elevation;
  #ifdef GRID
    uniform highp sampler2D heightMap;
    uniform vec4 offset;
    uniform vec2 origin, focus;
    uniform vec3 eye;
    uniform int atlasRow;
    uniform float spacing;
    vec2 dataAt(ivec2 delta){
      ivec2 texel=(ivec2(offset.zw)+delta+${side})%${side};
      texel.y+=atlasRow;
      return texelFetch(heightMap,texel,0).rg;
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
      float blend=smoothstep(20.,29.,max(d.x,d.y)/spacing);
      vec2 local=mix(p,offset.xy+vec2(parent)*spacing,blend);
      vec2 a=dataAt(here), b=dataAt(parent);
      elevation=mix(a.x,b.x,blend);
      #ifdef RIVER
        float y=0.;
      #else
        float y=elevation;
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
