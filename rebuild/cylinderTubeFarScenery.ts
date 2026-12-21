import { createChamberHorizon } from './habitat/chamberHorizon'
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
export const farColumns=64,farRows=24
const sectorCount=8,sectorCols=farColumns/sectorCount,sectorFaces=farRows*sectorCols*6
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
for(let sector=0;sector<sectorCount;sector++)for(let j=0;j<farRows;j++)for(let i=0;i<sectorCols;i++){
  const col=sector*sectorCols+i
  const a=j*farColumns+col,b=j*farColumns+(col+1)%farColumns,c=a+farColumns,d=b+farColumns
  faces.set((j+col)%2?[a,c,d,a,d,b]:[a,c,b,b,c,d],(sector*farRows*sectorCols+j*sectorCols+i)*6)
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
    // The coarse mesh retains real terrain and collision-independent vertex
    // positions, but subpixel coast/snow cover is an area average, not a
    // point sample broadcast as a giant, bright triangle across the wall.
    const height=(at:number)=>data[at]!
    const h=(4*height(v)+2*(height(index(i-1))+height(index(i+1))+height(v-3*farColumns)+height(v+3*farColumns))
      +height(index(i-1)-3*farColumns)+height(index(i+1)-3*farColumns)
      +height(index(i-1)+3*farColumns)+height(index(i+1)+3*farColumns))/16
    const wet=data[v+2]!-h,p=max(0,min(lastProvince,lastProvince*data[v+1]!))
    const k=Math.floor(p),next=palette[min(k+1,lastProvince)]!,prior=palette[k]!,t=p-k
    const stone=smooth(.03,.41,slope)
    const snow=smooth(.86,1.55,h/amount(prior.snow,next.snow,t))*(1-smooth(.16,.63,slope))
    sun.copy(up).multiplyScalar(key.y)
      .addScaledVector(right.fromArray(section.right).multiplyScalar(cos).addScaledVector(left.fromArray(section.down),-sin),key.x)
      .addScaledVector(right.fromArray(section.tangent),key.z)
    const light=.67+.35*max(0,normal.dot(sun))
    // Subpixel banks on the distant shell should grade into the near coast.
    const shoreBand=2000+section.radius*.009
    const water=smooth(-shoreBand,shoreBand,wet),deep=smooth(600,8500,wet)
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
  const horizon='byId' in profile?createChamberHorizon(profile,field):null
  if(horizon)scene.add(horizon.mesh)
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
        float air=.26+.22*smoothstep(920000.,4040000.,range)
          +${horizon?'0.0':'.52'}*smoothstep(4480000.,${habitatFarHorizon}.,range);
        gl_FragColor=vec4(mix(tint,vec3(${sky}),air),1.);
      }`})
  const cap=2*farWindowRadius+1,vertices=(farRows+1)*farColumns,packetCount=cap*sectorCount
  const positions=new T.BufferAttribute(new Float32Array(cap*vertices*3),3).setUsage(T.DynamicDrawUsage)
  const colors=new T.BufferAttribute(new Uint8Array(cap*vertices*3),3,true).setUsage(T.DynamicDrawUsage)
  // Keep both axial-first and angular-first arrangements. A lateral
  // view can cover one sector over many stations, so the latter can
  // preserve compact draws without uploading new indices.
  const indices=new T.BufferAttribute(new Uint16Array(5*packetCount*sectorFaces),1)
  for(let slot=0;slot<cap;slot++)for(let sector=0;sector<sectorCount;sector++){
    const axial=slot*sectorCount+sector,angular=sector*cap+slot
    for(let k=0;k<sectorFaces;k++){
      const vertex=slot*vertices+faces[sector*sectorFaces+k]!
      indices.array[axial*sectorFaces+k]=vertex
      indices.array[(2*packetCount-1-axial)*sectorFaces+k]=vertex
      indices.array[(2*packetCount+angular)*sectorFaces+k]=vertex
      indices.array[(4*packetCount-1-angular)*sectorFaces+k]=vertex
    }
  }
  // The across-wall fallback matches the unbatched preview's row order
  // and nearest-first tiles, without needing separate uploaded meshes.
  for(let slot=0,k=4*packetCount*sectorFaces;slot<cap;slot++)for(let j=0;j<farRows;j++)for(let i=0;i<farColumns;i++){
    const base=slot*vertices+j*farColumns,a=base+i,b=base+(i+1)%farColumns,c=a+farColumns,d=b+farColumns
    indices.array.set((j+i)%2?[a,c,d,a,d,b]:[a,c,b,b,c,d],k);k+=6
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',positions);geometry.setAttribute('color',colors)
  geometry.setIndex(indices);geometry.boundingSphere=new T.Sphere()
  const mesh=new T.Mesh(geometry,[material])
  mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh)
  type Entry={slot:number;tile:ReturnType<typeof buildFarTile>;bounds:T.Box3;sectors:T.Box3[]}
  const entries=new Map<number,Entry>()
  const current:number[]=[]
  type Span={first:number;last:number}
  const tileSlots:number[]=[]
  const mapped:number[]=[]
  const occupied=new Uint8Array(cap)
  const projectedDepth=new Float64Array(cap),depthOrder:number[]=[]
  const center=new T.Vector3()
  function spanList(order:readonly number[]){
    const out:Span[]=[]
    for(const packet of order){
      const last=out.at(-1)
      if(last&&packet===last.last+1)last.last=packet
      else out.push({first:packet,last:packet})
    }
    return out
  }
  function compact(out:Span[],limit:number,angular:boolean){
    // Filling a gap is safe only inside tiles selected by the original
    // coarse tests. Never draw a tile previously hidden by the neck.
    while(out.length>limit){
      let at=-1,best=Infinity
      for(let j=0;j<out.length-1;j++){
        const end=out[j]!.last,start=out[j+1]!.first
        if(start-end>=best)continue
        let legal=true
        for(let k=end+1;legal&&k<start;k++)legal=occupied[angular?k%cap:Math.floor(k/sectorCount)]!==0
        if(legal){at=j;best=start-end}
      }
      if(at<0)return null
      out[at]!.last=out[at+1]!.last;out.splice(at+1,1)
    }
    return out
  }
  const count=(list:readonly Span[])=>list.reduce((sum,run)=>sum+run.last-run.first+1,0)
  const selected:number[]=[]
  const visibleBounds=new T.Box3(),offset=new T.Vector3(),direction=new T.Vector3(),point=new T.Vector3()
  const sectorBox=new T.Box3()
  let anchor:TubeVector=[0,0,0],anchorId=NaN,owner=NaN,created=0,disposed=false,visible=0,buildMs=0,batchUpdates=0,drawnSectors=0,descending=false,packing='tiles'
  function place(entry:Entry){
    const {slot,tile}=entry
    const start=slot*vertices*3
    const x=tile.origin[0]-anchor[0],y=tile.origin[1]-anchor[1],z=tile.origin[2]-anchor[2]
    for(let i=0;i<tile.positions.length;i+=3){
      positions.array[start+i]=tile.positions[i]!+x
      positions.array[start+i+1]=tile.positions[i+1]!+y
      positions.array[start+i+2]=tile.positions[i+2]!+z
    }
    positions.addUpdateRange(start,vertices*3);positions.needsUpdate=true
  }
  function setAnchor(id:number){
    // Keep the batch origin stable across ordinary precise-world rebases.
    // Even at this limit float spacing is only metres in this visual LOD.
    if(Number.isFinite(anchorId)&&Math.abs(id-anchorId)<16)return
    const c=profile.section((id+.5)*farTileSpan).center
    anchor=[Math.round(c[0]),Math.round(c[1]),Math.round(c[2])];anchorId=id
    for(const entry of entries.values())place(entry)
  }
  function add(id:number){
    if(disposed||entries.has(id))return
    const t=performance.now(),tile=buildFarTile(profile,field,id)
    const slot=((id%cap)+cap)%cap,start=slot*vertices*3
    const sectors=Array.from({length:sectorCount},(_,sector)=>{
      const bounds=new T.Box3()
      for(let j=0;j<=farRows;j++)for(let i=0;i<=sectorCols;i++){
        const k=3*(j*farColumns+(sector*sectorCols+i)%farColumns)
        bounds.expandByPoint(point.fromArray(tile.positions,k))
      }
      // Account for the metre-scale numeric precision of a rebased far batch.
      return bounds.expandByScalar(4)
    })
    const entry={slot,tile,sectors,bounds:new T.Box3().setFromArray(tile.positions).expandByScalar(4)}
    entries.set(id,entry);place(entry)
    colors.array.set(tile.colors,start);colors.addUpdateRange(start,vertices*3);colors.needsUpdate=true
    created++;buildMs=performance.now()-t
  }
  async function prepare(station:number,aborted:()=>boolean){
    owner=farTileAt(station);setAnchor(owner)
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
      for(const id of entries.keys())if(Math.abs(id-owner)>farWindowRadius)entries.delete(id)
      setAnchor(owner)
      for(let i=owner-farWindowRadius;i<=owner+farWindowRadius;i++)add(i)
    }
    mesh.position.set(anchor[0]-origin[0],anchor[1]-origin[1],anchor[2]-origin[2])
    camera.updateMatrixWorld()
    horizon?.update(station,origin)
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const eye=camera.position
    current.length=0;tileSlots.length=0;occupied.fill(0);visibleBounds.makeEmpty();visible=0
    for(const {slot,bounds,tile,sectors}of entries.values()){
      offset.set(tile.origin[0]-origin[0],tile.origin[1]-origin[1],tile.origin[2]-origin[2])
      placed.copy(bounds).translate(offset)
      farthest.set(
        max(Math.abs(placed.min.x-eye.x),Math.abs(placed.max.x-eye.x)),
        max(Math.abs(placed.min.y-eye.y),Math.abs(placed.max.y-eye.y)),
        max(Math.abs(placed.min.z-eye.z),Math.abs(placed.max.z-eye.z))
      )
      const distance=placed.distanceToPoint(eye)
      if(farthest.lengthSq()>proxyFloor**2&&distance<habitatFarHorizon&&frustum.intersectsBox(placed)
        &&(!throughNeck||throughNeck(placed))){
        const before=current.length
        for(const [sector,box]of sectors.entries()){
          sectorBox.copy(box).translate(offset)
          // Sector boxes contain every submitted triangle. This rejects
          // only points already entirely clipped or beyond the range.
          if(sectorBox.distanceToPoint(eye)<habitatFarHorizon&&frustum.intersectsBox(sectorBox))
            current.push(slot*sectorCount+sector)
        }
        if(current.length>before){
          visible++;tileSlots.push(slot);occupied[slot]=1;visibleBounds.union(placed)
          projectedDepth[slot]=placed.getCenter(center).applyMatrix4(clip).z
        }
      }
    }
    current.sort((a,b)=>a-b)
    const packets=current.length
    mesh.visible=packets>0
    if(visible){
      visibleBounds.getBoundingSphere(geometry.boundingSphere!)
      geometry.boundingSphere!.center.sub(mesh.position)
    }
    camera.getWorldDirection(direction)
    const lookingAcross=Math.abs(direction.z)<(packing==='depth order'?.64:.54)
    if(lookingAcross){
      // Looking up or across a large chamber, global axial order can
      // shade walls behind the true closest wall. Restore the original
      // projected near-to-far order for this view.
      tileSlots.sort((a,b)=>projectedDepth[a]!-projectedDepth[b]!||a-b)
      if(packing!=='depth order'||tileSlots.length!==depthOrder.length||tileSlots.some((slot,i)=>depthOrder[i]!==slot)){
        geometry.clearGroups();depthOrder.length=0
        for(const slot of tileSlots){
          depthOrder.push(slot)
          geometry.addGroup(4*packetCount*sectorFaces+slot*faces.length,faces.length,0)
        }
        packing='depth order';drawnSectors=tileSlots.length*sectorCount;batchUpdates++
      }
      return
    }
    const reverse=direction.z<-.1||direction.z<=.1&&descending
    if(packing==='depth order'||reverse!==descending||packets!==selected.length||current.some((slot,i)=>slot!==selected[i])){
      descending=reverse
      selected.length=packets
      for(const [i,packet]of current.entries())selected[i]=packet
      tileSlots.sort((a,b)=>a-b)
      const whole=spanList(tileSlots).map(({first,last})=>({first:first*sectorCount,last:(last+1)*sectorCount-1}))
      let chosen=whole,chart=0
      drawnSectors=count(whole);packing='tiles'
      const score=(n:number,groups:number)=>n+groups*4
      mapped.length=0
      for(const packet of current)mapped.push(packet%sectorCount*cap+Math.floor(packet/sectorCount))
      mapped.sort((a,b)=>a-b)
      for(const [angular,order]of [current,mapped].entries()){
        const option=compact(spanList(order),whole.length,angular===1)
        if(!option)continue
        const size=count(option)
        // Never pay more draws or triangles than the ordinary tile batch.
        if(size<=drawnSectors&&score(size,option.length)<score(drawnSectors,chosen.length)){
          chosen=option;chart=angular*2*packetCount;drawnSectors=size
          packing=angular?'angular sectors':'axial sectors'
        }
      }
      geometry.clearGroups()
      if(descending)chosen.reverse()
      for(const {first,last}of chosen){
        const from=chart+(descending?2*packetCount-1-last:first)
        geometry.addGroup(from*sectorFaces,(last-first+1)*sectorFaces,0)
      }
      batchUpdates++
    }
  }
  return {scene,prepare,select,stats:()=>({radius:habitatFarHorizon,resident:entries.size,created,visible,buildMs,batchUpdates,drawnSectors,packing,
    trianglesPerTile:faces.length/3,verticesPerTile:vertices}),
    dispose(){disposed=true;entries.clear();horizon?.dispose();scene.clear();geometry.dispose();material.dispose()}}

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
  const mesh=new T.Mesh(shape,material)
  mesh.frustumCulled=false;mesh.renderOrder=-1000
  function draw(renderer:T.WebGLRenderer,far:T.Scene,camera:T.PerspectiveCamera,precise:T.Scene){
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
    if(mesh.parent!==precise)precise.add(mesh)
    // A depth-free fullscreen triangle runs first in the ordinary
    // backdrop pass, so there is no separate scene traversal.
    return {draws:draws+1,triangles:triangles+1}
  }
  return {farBackdrop,farViewport,draw,size:()=>[buffer.width,buffer.height],
    dispose(){mesh.removeFromParent();buffer.dispose();shape.dispose();material.dispose()}}
}
