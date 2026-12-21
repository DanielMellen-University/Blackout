import * as T from 'three'
import { cylinderColumns,cylinderStep } from './cylinderCoordinates'
import { wallKey } from './cylinderTubeLighting'
import { provinces } from './cylinderTubeLandscape'
import { habitatHorizon,habitatSky,habitatFarBlendStart } from './cylinderTubePaint'
import { tubePoint,type TubeVector } from './cylinderTubeProfile'
import type { TubeProfile,TubeSampler } from './cylinderTubeSurface'
import { tubeTileSpan } from './cylinderTubeTiles'
import { baselineZoneWidth,zoneSizeBands } from './habitat/zoneLayout'

/** World metres from the eye, not metres down the station chart. The exact
 * flight/contact window is not expanded. */
export const habitatFarHorizon=3*habitatHorizon
const proxyFloor=habitatFarBlendStart-140000
export const farTileSpan=4*tubeTileSpan
// Axial samples use the same global grid as the stock 24-row tube tiles.
export const farColumns=64,farRows=12
const rowStep=Math.round(farTileSpan/cylinderStep/farRows)
const largestRadius=zoneSizeBands.at(-1)!.max*baselineZoneWidth/2+16000
// A high bend can shift both the eye and the far wall along world Z,
// in opposite directions from their chart stations.
export const farWindowRadius=Math.ceil((habitatFarHorizon+2*largestRadius)/farTileSpan)
export const farTileAt=(station:number)=>Math.floor(station/farTileSpan)
const tau=2*Math.PI,max=Math.max,min=Math.min
const amount=(a:number,b:number,t:number)=>a+(b-a)*t
function smooth(a:number,b:number,v:number){
  const t=max(0,min(1,(v-a)/(b-a)))
  return t*t*(3-2*t)
}
const angles=Float64Array.from({length:farColumns},(_,i)=>tau*i/farColumns)
const cosines=angles.map(Math.cos),sines=angles.map(Math.sin)
const faces=new Uint16Array(farRows*farColumns*6)
for(let j=0,k=0;j<farRows;j++)for(let i=0;i<farColumns;i++){
  const a=j*farColumns+i,b=j*farColumns+(i+1)%farColumns,c=a+farColumns,d=b+farColumns
  faces.set([a,c,b,b,c,d],k);k+=6
}
const channels=(color:number)=>[color>>>16&255,color>>>8&255,color&255]
const palette=provinces.map(p=>({soil:channels(p.soil),stone:channels(p.stone),snow:p.snow}))
const lastProvince=palette.length-1
const sky=channels(habitatSky).map(n=>n/255).join(',')
const snowColor=[214,230,239],shoalColor=[47,145,150],deepColor=[24,66,105]
const key=new T.Vector3(...wallKey).normalize()

/** A visual proxy only: one opaque triangulated shell, with low-frequency
 * climate and shoreline color. Shared sample rings are global, including
 * the exterior neighbours used to light them. No collision or shadow data. */
export function buildFarTile(profile:TubeProfile,field:TubeSampler,id:number){
  const first=id*farRows*rowStep
  const c=profile.section((first+farRows*rowStep/2)*cylinderStep).center
  const origin:TubeVector=[Math.round(c[0]),Math.round(c[1]),Math.round(c[2])]
  const sections=Array.from({length:farRows+3},(_,j)=>profile.section((first+(j-1)*rowStep)*cylinderStep))
  const data=new Float32Array((farRows+3)*farColumns*3)
  const world=new Float64Array(data.length)
  for(let j=-1;j<=farRows+1;j++)for(let i=0;i<farColumns;i++){
    const v=((j+1)*farColumns+i)*3
    field.renderSample(i*cylinderColumns/farColumns,first+j*rowStep,data,v)
    const p=tubePoint(sections[j+1]!,angles[i]!,max(data[v]!,data[v+2]!))
    // Quantize before rebasing so vertices on independently resident tiles
    // coincide exactly; 1/8 metre is well below a pixel in this LOD.
    for(let axis=0;axis<3;axis++)world[v+axis]=Math.round(p[axis]!*8)/8
  }
  const positions=new Float32Array((farRows+1)*farColumns*3)
  const colors=new Uint8Array(positions.length)
  const normal=new T.Vector3(),across=new T.Vector3(),axial=new T.Vector3(),left=new T.Vector3(),right=new T.Vector3()
  const up=new T.Vector3(),sun=new T.Vector3()
  for(let j=0;j<=farRows;j++)for(let i=0;i<farColumns;i++){
    const row=j+1,v=(row*farColumns+i)*3,d=(j*farColumns+i)*3
    const section=sections[row]!,sin=sines[i]!,cos=cosines[i]!
    for(let axis=0;axis<3;axis++)positions[d+axis]=world[v+axis]!-origin[axis]!
    const index=(n:number)=>3*(row*farColumns+(n+farColumns)%farColumns)
    across.subVectors(right.fromArray(world,index(i+1)),left.fromArray(world,index(i-1)))
    axial.subVectors(right.fromArray(world,v+3*farColumns),left.fromArray(world,v-3*farColumns))
    normal.crossVectors(axial,across).normalize()
    up.fromArray(section.down).multiplyScalar(-cos)
      .addScaledVector(right.fromArray(section.right),-sin)
    if(normal.dot(up)<0)normal.negate()
    const slope=1-normal.dot(up)
    const h=data[v]!,wet=data[v+2]!-h,p=max(0,min(lastProvince,lastProvince*data[v+1]!))
    const k=Math.floor(p),next=palette[min(k+1,lastProvince)]!,prior=palette[k]!,t=p-k
    const stone=smooth(.03,.41,slope)
    const snow=smooth(.78,1.18,h/amount(prior.snow,next.snow,t))*(1-smooth(.19,.59,slope))
    sun.copy(up).multiplyScalar(key.y)
      .addScaledVector(right.fromArray(section.right).multiplyScalar(cos).addScaledVector(left.fromArray(section.down),-sin),key.x)
      .addScaledVector(right.fromArray(section.tangent),key.z)
    const light=.56+.47*max(0,normal.dot(sun))
    const water=smooth(-250,600,wet),deep=smooth(600,8500,wet)
    for(let axis=0;axis<3;axis++){
      const soil=amount(prior.soil[axis]!,next.soil[axis]!,t)
      const rock=amount(prior.stone[axis]!,next.stone[axis]!,t)
      const land=amount(amount(soil,rock,stone),snowColor[axis]!,snow)*light
      const sea=amount(shoalColor[axis]!,deepColor[axis]!,deep)
      colors[d+axis]=Math.round(max(0,min(255,amount(land,sea,water))))
    }
  }
  return {origin,positions,colors,indices:faces}
}

export function createTubeFarScenery(profile:TubeProfile,field:TubeSampler){
  const scene=new T.Scene(),frustum=new T.Frustum(),clip=new T.Matrix4(),placed=new T.Box3(),farthest=new T.Vector3()
  const material=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,
    vertexShader:`
      varying vec3 point,tint;
      void main(){
        tint=color;
        point=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 point,tint;
      void main(){
        vec3 sight=point-cameraPosition;
        float range2=dot(sight,sight);
        // Still present underneath the entire near/far handoff.
        if(range2<${proxyFloor**2}.||range2>${habitatFarHorizon**2}.)discard;
        float range=sqrt(range2);
        // Preserve far-wall contrast into the last band, then match clear
        // color at the exact distance limit instead of exposing a hard edge.
        float air=.39+.39*smoothstep(920000.,4040000.,range)
          +.22*smoothstep(4480000.,${habitatFarHorizon}.,range);
        gl_FragColor=vec4(mix(tint,vec3(${sky}),air),1.);
      }`})
  const entries=new Map<number,{mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>;origin:TubeVector}>()
  let owner=NaN,created=0,disposed=false,visible=0,buildMs=0
  function add(id:number){
    if(disposed||entries.has(id))return
    const t=performance.now(),tile=buildFarTile(profile,field,id)
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(tile.positions,3))
    geo.setAttribute('color',new T.BufferAttribute(tile.colors,3,true))
    geo.setIndex(new T.BufferAttribute(tile.indices,1))
    geo.computeBoundingBox()
    const mesh=new T.Mesh(geo,material)
    mesh.frustumCulled=false
    scene.add(mesh);entries.set(id,{mesh,origin:tile.origin})
    created++;buildMs=performance.now()-t
  }
  async function prepare(station:number,aborted:()=>boolean){
    owner=farTileAt(station)
    for(let n=0;n<=farWindowRadius;n++){
      await new Promise<void>(resolve=>setTimeout(resolve,0))
      if(aborted()||disposed)return
      add(owner+n);if(n)add(owner-n)
    }
  }
  function select(camera:T.PerspectiveCamera,station:number,origin:TubeVector,throughNeck?:(box:T.Box3)=>boolean){
    const next=farTileAt(station)
    if(next!==owner){
      owner=next
      for(const [id,{mesh}]of entries)if(Math.abs(id-owner)>farWindowRadius){
        scene.remove(mesh);mesh.geometry.dispose();entries.delete(id)
      }
      // Normal flight builds just a single small tile per coarse shift.
      for(let i=owner-farWindowRadius;i<=owner+farWindowRadius;i++)add(i)
    }
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const eye=camera.position
    visible=0
    for(const {mesh,origin:v}of entries.values()){
      mesh.position.set(v[0]-origin[0],v[1]-origin[1],v[2]-origin[2])
      placed.copy(mesh.geometry.boundingBox!).translate(mesh.position)
      farthest.set(
        max(Math.abs(placed.min.x-eye.x),Math.abs(placed.max.x-eye.x)),
        max(Math.abs(placed.min.y-eye.y),Math.abs(placed.max.y-eye.y)),
        max(Math.abs(placed.min.z-eye.z),Math.abs(placed.max.z-eye.z))
      )
      // No need to submit a tile completely inside the shader's near cutoff.
      mesh.visible=farthest.lengthSq()>proxyFloor**2&&placed.distanceToPoint(eye)<habitatFarHorizon&&frustum.intersectsBox(placed)
        &&(!throughNeck||throughNeck(placed))
      if(mesh.visible)visible++
    }
  }
  return {scene,prepare,select,stats:()=>({radius:habitatFarHorizon,resident:entries.size,created,visible,buildMs,
    trianglesPerTile:faces.length/3,verticesPerTile:(farRows+1)*farColumns}),
    dispose(){disposed=true;for(const {mesh}of entries.values())mesh.geometry.dispose()
      entries.clear();scene.clear();material.dispose()}}
}

// The proxy is distant scenery, not a second full-resolution terrain draw.
// Keep its depth and color separate so the foreground can crossfade by
// world distance without stipple, z-fighting, or transparent land sorting.
export function createFarBackdrop(){
  const buffer=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  const farBackdrop=new T.Uniform(buffer.texture),farViewport=new T.Uniform(new T.Vector2(1,1))
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{farBackdrop},
    vertexShader:`
      varying vec2 backdropUv;
      void main(){
        backdropUv=.5*(position.xy+1.);
        gl_Position=vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D farBackdrop;
      varying vec2 backdropUv;
      void main(){gl_FragColor=texture2D(farBackdrop,backdropUv);}
    `})
  const scene=new T.Scene(),lens=new T.Camera(),mesh=new T.Mesh(shape,material)
  mesh.frustumCulled=false;scene.add(mesh)
  function draw(renderer:T.WebGLRenderer,far:T.Scene,camera:T.PerspectiveCamera){
    const previous=renderer.getRenderTarget()
    const viewport=farViewport.value
    if(previous)viewport.set(previous.width,previous.height)
    else renderer.getDrawingBufferSize(viewport)
    buffer.setSize(max(1,Math.ceil(viewport.x/2)),max(1,Math.ceil(viewport.y/2)))
    let draws=0,triangles=0
    try{
      renderer.setRenderTarget(buffer);renderer.clear()
      renderer.render(far,camera)
      draws=renderer.info.render.calls;triangles=renderer.info.render.triangles
    }finally{renderer.setRenderTarget(previous)}
    renderer.clear(false,true,false)
    renderer.render(scene,lens)
    return {draws:draws+renderer.info.render.calls,triangles:triangles+renderer.info.render.triangles}
  }
  return {farBackdrop,farViewport,draw,size:()=>[buffer.width,buffer.height],
    dispose(){buffer.dispose();shape.dispose();material.dispose()}}
}
