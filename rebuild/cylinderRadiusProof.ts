/** Separate fixed-camera geometry and material proof; not loaded by Launch. */
import * as T from 'three'
import { circumference,cylinderColumns,cylinderStep } from './cylinderCoordinates'
import { createCylinderTerrain } from './cylinderTerrain'
import { cylinderMaterials,terrainLayers } from './cylinderMaterials'
import { cylinderGrain } from './cylinderPaint'
import { createTubeProfile,tubePoint,type TubeMode,type TubeVector } from './cylinderTubeProfile'

const seed=616,terrain=createCylinderTerrain(seed),width=128,tau=Math.PI*2
const profile=createTubeProfile(seed),bay=profile.chamber(0),clearance=18000
const angle=terrain.launchArc/circumference*tau,ca=Math.cos(angle),sa=Math.sin(angle)
type Stage='radius'|'bend'|'twist'
const modes:Record<Stage,readonly [TubeMode,TubeMode]>={radius:['fixed','radius'],bend:['radius','bend'],twist:['bend','twist']}
const labels:Record<TubeMode,string>={fixed:'Constant diameter',radius:'Variable diameter',bend:'Radius + bending centreline',twist:'Bend + twisting terrain'}
const get=<E extends Element=HTMLElement>(id:string)=>document.getElementById(id)! as unknown as E
const canvas=get<HTMLCanvasElement>('scene')
const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
renderer.setPixelRatio(1);renderer.autoClear=false;renderer.setClearColor(0xcbdced,1)
const camera=new T.PerspectiveCamera(64,1,115,4_200_000)
camera.lookAt(.08,.095,-1)
const grain=cylinderGrain(),probe={value:0}

const vertex=`
attribute vec3 bed,inward;
attribute vec2 chart;
varying vec3 point,rockNormal,upDraft,data;
varying vec2 station;
void main(){
  point=position;rockNormal=normal;upDraft=inward;data=bed;station=chart;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragment=`
uniform sampler2D grain;
uniform float probe;
varying vec3 point,rockNormal,upDraft,data;
varying vec2 station;
float elevation,aridity,waterLevel;
float fleck(vec2 uv){return texture2D(grain,uv).r-.5;}
${cylinderMaterials}
void main(){
  elevation=data.x;aridity=data.y;waterLevel=data.z;
  float bank=elevation-waterLevel;
  #ifdef WATER
    if(bank>0.)discard;
  #else
    if(bank<0.)discard;
  #endif
  if(probe>0.){
    float z=station.y;
    float band=z>=95.&&z<=105.?1.:z>=285.&&z<=315.?2.:z>=480.&&z<=520.?3.:z>=950.&&z<=1050.?4.:0.;
    gl_FragColor=vec4((band+1.)/255.,(floor(fract(station.x)*8.)+1.)/255.,211./255.,1.);
    return;
  }
  vec3 up=normalize(upDraft),normal=normalize(rockNormal);
  if(dot(normal,up)<0.)normal=-normal;
  vec3 along=normalize(vec3(up.y,-up.x,.0001));
  float slope=1.-dot(normal,up),dist=length(point);
  vec2 mark=vec2(station.x,station.y/1.024);
  ${terrainLayers}
  #ifdef WATER
    float depth=max(0.,-bank);
    vec3 shoal=mix(vec3(.09,.44,.51),vec3(.044,.225,.375),smoothstep(0.,245.,depth));
    vec3 color=shoal+vec3(.11,.17,.18)*(mottle*.45+veins*.22);
    color=mix(color,vec3(.52,.73,.78),.14*pow(1.-clamp(dot(normalize(-point),up),0.,1.),4.));
  #else
    float cliffs,snow;
    float lee=clamp(.63*dot(normal,along)+.77*normal.z,-.65,.65);
    vec3 color=paintLand(slope,lee,.70,dist,vec3(coarse,mottle,veins),cliffs,snow);
    vec3 sun=normalize(up*.83+along*.43+vec3(0.,0.,-.49));
    color*=.57+.47*max(0.,dot(normal,sun));
  #endif
  vec3 clear=mix(color,vec3(.64,.76,.88),.13*smoothstep(20000.,535000.,dist));
  gl_FragColor=vec4(mix(clear,vec3(.79608,.86275,.92941),smoothstep(1390000.,3250000.,dist)),1.);
}`
const material=(water:boolean)=>new T.ShaderMaterial({side:T.DoubleSide,
  defines:water?{WATER:1}:{},uniforms:{grain:{value:grain},probe},vertexShader:vertex,fragmentShader:fragment})

const dot=(a:TubeVector,b:TubeVector)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const delta=(a:TubeVector,b:TubeVector):TubeVector=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const blend=(a:TubeVector,b:TubeVector,x:number,y:number):TubeVector=>[x*a[0]+y*b[0],x*a[1]+y*b[1],x*a[2]+y*b[2]]

function sample(station:number){
  const center=Math.floor(station/cylinderStep),rows=[0]
  let offset=0
  for(const [n,step] of [[38,128],[30,512],[54,1024],[75,4096]] as const){
    for(let i=0;i<n;i++){offset+=step;rows.push(offset)}
  }
  const stations=[...rows.slice(1).reverse().map(r=>center-r),...rows.map(r=>center+r)]
  const span=width+1,n=span*stations.length,bed=new Float32Array(n*3),chart=new Float32Array(n*2)
  const dry:number[]=[],wet:number[]=[],step=cylinderColumns/width
  for(const [j,row] of stations.entries())for(let i=0;i<span;i++){
    const k=j*span+i
    if(i!==width)terrain.renderSample(i*step,row,bed,3*k)
    else bed.set(bed.subarray(3*j*span,3*j*span+3),3*k)
    chart[2*k]=i/width;chart[2*k+1]=(row*cylinderStep-station)/1000
  }
  const height=(i:number)=>bed[3*i]!-bed[3*i+2]!
  function tri(a:number,b:number,c:number){
    const x=height(a),y=height(b),z=height(c)
    if(Math.max(x,y,z)>=0)dry.push(a,b,c)
    if(Math.min(x,y,z)<=0)wet.push(a,b,c)
  }
  for(let j=0;j<stations.length-1;j++)for(let i=0;i<width;i++){
    const a=j*span+i,b=a+1,c=a+span
    tri(a,c,b);tri(b,c,c+1)
  }
  return {bed:new T.BufferAttribute(bed,3),chart:new T.BufferAttribute(chart,2),
    dry:new T.Uint32BufferAttribute(dry,1),wet:new T.Uint32BufferAttribute(wet,1),stations,span,n}
}
type Sampling=ReturnType<typeof sample>

function plate(station:number,shape:TubeMode,data:Sampling,height:number){
  const p=createTubeProfile(seed,shape),eyeSection=p.section(station),eye=tubePoint(eyeSection,angle,height)
  const up=blend(eyeSection.down,eyeSection.right,-ca,-sa)
  const right=blend(eyeSection.down,eyeSection.right,-sa,ca),forward=eyeSection.tangent
  const rock=new Float32Array(data.n*3),water=new Float32Array(data.n*3),toward=new Float32Array(data.n*3)
  function put(a:Float32Array,k:number,v:TubeVector){
    a[k]=dot(v,right);a[k+1]=dot(v,up);a[k+2]=-dot(v,forward)
  }
  for(const [j,row] of data.stations.entries()){
    const section=p.section(row*cylinderStep)
    for(let i=0;i<data.span;i++){
      const t=tau*(i%width)/width,k=j*data.span+i
      put(rock,3*k,delta(tubePoint(section,t,data.bed.getX(k)),eye))
      put(water,3*k,delta(tubePoint(section,t,data.bed.getZ(k)),eye))
      put(toward,3*k,blend(section.down,section.right,-Math.cos(t),-Math.sin(t)))
    }
  }
  const inward=new T.BufferAttribute(toward,3),scene=new T.Scene()
  const make=(pos:Float32Array,ocean:boolean)=>{
    const g=new T.BufferGeometry()
    g.setIndex(ocean?data.wet:data.dry);g.setAttribute('position',new T.BufferAttribute(pos,3))
    g.setAttribute('inward',inward);g.setAttribute('bed',data.bed);g.setAttribute('chart',data.chart)
    g.computeVertexNormals()
    const norm=g.getAttribute('normal'),mix=new T.Vector3()
    for(let j=0;j<data.stations.length;j++){
      const a=j*data.span,b=a+width
      mix.set(norm.getX(a)+norm.getX(b),norm.getY(a)+norm.getY(b),norm.getZ(a)+norm.getZ(b)).normalize()
      norm.setXYZ(a,mix.x,mix.y,mix.z);norm.setXYZ(b,mix.x,mix.y,mix.z)
    }
    const mesh=new T.Mesh(g,material(ocean));mesh.frustumCulled=false;scene.add(mesh)
    return mesh
  }
  const land=make(rock,false),sea=make(water,true)
  return {scene,shape,radius:eyeSection.radius,eye,up,forward,
    dispose(){for(const m of [land,sea]){m.geometry.dispose();m.material.dispose()}}}
}
let views:ReturnType<typeof plate>[]=[]
let stage:Stage='radius',wide=false,data:Sampling|undefined,station=NaN,height=NaN
function render(){
  const w=Math.max(2,Math.round(canvas.clientWidth)),h=Math.max(1,Math.round(canvas.clientHeight))
  if(w!==canvas.width||h!==canvas.height)renderer.setSize(w,h,false)
  const span=Math.floor((w-8)/2)
  renderer.setScissorTest(false);renderer.clear()
  camera.aspect=span/h;camera.updateProjectionMatrix()
  renderer.setScissorTest(true)
  for(const [i,view]of views.entries()){
    const x=i*(span+8)
    renderer.setScissor(x,0,span,h);renderer.setViewport(x,0,span,h);renderer.render(view.scene,camera)
  }
  renderer.setScissorTest(false)
  return {w,h,span}
}
function sketch(){
  let path=''
  for(let i=0;i<=144;i++){
    const x=13+974*i/144,r=profile.radiusAt(bay.start+bay.length*i/144)
    path+=(i?'L':'M')+x+','+(67-(r-48000)/144000*47)
  }
  const x=13+974*(station-bay.start)/bay.length
  get<SVGElement>('chart').innerHTML=`<path d="M13 67h974 M13 42h974 M13 20h974" stroke="#2f4554" stroke-dasharray="4 4"/>
    <path d="${path}" fill="none" stroke="#7dd8cb" stroke-width="2" vector-effect="non-scaling-stroke"/>
    <path d="M${x} 11v61" stroke="#ffcb86" vector-effect="non-scaling-stroke"/>
    <text x="13" y="84" fill="#a7c0cf" font-size="12">Neck · 96 km</text>
    <text x="${x+8}" y="13" fill="#ffcb86" font-size="12">Camera station</text>
    <text x="987" y="84" fill="#a7c0cf" text-anchor="end" font-size="12">Next neck · ${Math.round(bay.length/1000)} km along the axis</text>`
}
function select(next:Stage,inside:boolean){
  const z=bay.start+bay.length*(inside?.5:.27)
  if(!data||z!==station){station=z;data=sample(station);height=terrain.terrain.surface(terrain.launchArc,station)+clearance}
  for(const view of views)view.dispose()
  stage=next;wide=inside
  views=modes[stage].map(mode=>plate(station,mode,data!,height))
  const a=views[0]!,b=views[1]!
  get('left').textContent=labels[a.shape];get('right').textContent=labels[b.shape]
  get('leftWidth').textContent=(a.radius*2/1000).toFixed(1)+' km at camera'
  get('rightWidth').textContent=(b.radius*2/1000).toFixed(1)+' km at camera'
  const bend=createTubeProfile(seed,'bend'),twist=createTubeProfile(seed,'twist')
  const turns=(s:number)=>{
    const f=bend.section(s),t=twist.section(s)
    return Math.atan2(dot(f.right,t.down),dot(f.down,t.down))
  }
  const degree=(r:number)=>(r*180/Math.PI).toFixed(1)+'°'
  const change=Math.abs(turns(station+500000)-turns(station))
  get('caption').textContent=stage==='radius'?'The same ridges and rivers span a different physical cross-section.':
    stage==='bend'?'The right-hand centreline turns '+degree(Math.acos(Math.min(1,dot(bend.section(station).tangent,bend.section(station+500000).tangent))))+' over 500 km.':
    'Terrain rotates '+degree(change)+' relative to its own frame over the next 500 km.'
  for(const button of document.querySelectorAll<HTMLButtonElement>('[data-stage]'))button.setAttribute('aria-pressed',String(button.dataset.stage===stage))
  get('pose').textContent=inside?'Look toward the widening chamber':'Look from the widest chamber'
  get('pose').setAttribute('aria-pressed',String(inside))
  sketch();render()
}
function measure(){
  probe.value=1
  const {w,h,span}=render(),gl=renderer.getContext(),pixels=new Uint8Array(w*h*4)
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
  const results=views.map((v,i)=>{
    const counts=Array.from({length:4},()=>new Array<number>(8).fill(0))
    let visibleTerrain=0
    for(let y=0;y<h;y++)for(let x=i*(span+8);x<i*(span+8)+span;x++){
      const p=4*(w*y+x),b=pixels[p]!-2,s=pixels[p+1]!-1
      if(pixels[p+2]!==211||s<0||s>=8)continue
      visibleTerrain++
      if(b>=0&&b<4)counts[b]![s]!++
    }
    return {mode:v.shape,diameter:v.radius*2,eye:v.eye,forward:v.forward,visibleTerrain,
      bands:counts.map((sectors,i)=>({kilometres:[100,300,500,1000][i],sectors}))}
  })
  probe.value=0;render()
  return {seed,stage,station,wide,height,clearance,fov:camera.fov,samples:data!.n,
    triangles:(data!.dry.count+data!.wet.count)/3,viewSize:[span,h],results}
}
for(const b of document.querySelectorAll<HTMLButtonElement>('[data-stage]'))b.onclick=()=>select(b.dataset.stage as Stage,wide)
get('pose').onclick=()=>select(stage,!wide)
window.addEventListener('resize',render)
select('radius',false)
declare global {interface Window {variableTubeProof:{measure:typeof measure;select:typeof select}}}
window.variableTubeProof={measure,select}
