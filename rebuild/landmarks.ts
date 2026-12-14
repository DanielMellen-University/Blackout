import * as T from 'three'
import {climate} from './inlet.ts'

type Ground=(x:number,z:number)=>number
type Block={x:number,z:number,base:number,top:number,width:number,depth:number,color:number}
const span=4000, radius=3
const tile=(x:number)=>Math.floor(x/span)

// Insets leave every part of the site inside one cell. Only consider
// sheltered ground, keeping the launch basin and navigable water clear.
export function site(i:number,j:number,seed:number,ground:Ground){
  let state=Math.imul(i,73856093)^Math.imul(j,19349663)^seed
  function roll(){
    state=(Math.imul(1664525,state)+1013904223)|0
    return (state>>>0)/4294967296
  }
  const blocks:Block[]=[]
  if((Math.imul(state^(state>>>16),1274126177)>>>0)<0x80000000)return blocks
  for(let attempt=0;attempt<4;attempt++){
    const x=(i+.16+.68*roll())*span,z=(j+.16+.68*roll())*span
    if(x*x+z*z<25000000)continue
    const y=ground(x,z)
    if(y<24||y>2200)continue
    const corners=[ground(x-130,z-110),ground(x+130,z-110),ground(x-130,z+110),ground(x+130,z+110),y]
    const low=Math.min(...corners),top=Math.max(...corners)+6
    if(low<9||top-low>46)continue
    const {dry,high}=climate(x,z,seed)
    const glass=0x26516a,ivory=0xdcd5c0,brass=0xe7a24c,slate=0x3d465a
    const tower=(dx:number,dz:number,width:number,depth:number)=>{
      let base=top
      return (height:number,color:number,scale=1)=>{
        blocks.push({x:x+dx,z:z+dz,base,top:base+height,width:width*scale,depth:depth*scale,color})
        base+=height
      }
    }
    blocks.push({x,z,base:low-120,top,width:270,depth:220,color:dry>.53?0xad7152:slate})
    if(dry>.53&&roll()>.22){
      // Sandstone terraces and paired entrance pylons.
      const hall=tower(0,24,192,156)
      const tiers=4+Math.floor(roll()*3)
      for(let n=0;n<tiers;n++){
        const scale=1-n*.75/tiers
        hall(16,0xcd8d5d,scale)
        hall(3,0x834731,scale)
      }
      hall(13,brass,.24)
      for(const side of [-1,1]){
        const pillar=tower(side*65,-82,25,25)
        pillar(52,0xe9bc85)
        pillar(7,brass,.8)
      }
    }else if(high>.42||dry>.53){
      // High country beacon and its two service halls.
      const beacon=tower(0,0,62,62)
      beacon(36,slate)
      for(let n=0;n<5;n++)beacon(24,n%2?0xd84526:ivory,.88-.08*n)
      beacon(17,glass,.55)
      beacon(8,brass,.55)
      beacon(23+44*roll(),ivory,.09)
      for(const side of [-1,1]){
        const hall=tower(81*side,8,78,138)
        hall(23,ivory)
        hall(7,slate,.91)
      }
    }else{
      // Staggered waterfront towers with inset crowns.
      for(let n=-1;n<=1;n++){
        const stack=tower(n*79,32*n,65,97)
        const floors=3+Math.floor(roll()*4)+(n===0?3:0)
        stack(12,ivory)
        for(let k=0;k<floors;k++){
          stack(20,glass,.95)
          stack(4,ivory,.95)
        }
        stack(12,slate,.66)
        stack(4,brass,.6)
      }
    }
    break
  }
  return blocks
}

export function landmarks(scene:T.Scene,seed:number,terrain:Ground){
  const cells=2*radius+1
  // One draw for all sites. Fade the distant silhouettes before the
  // outermost cell can retire, independently of the jet material.
  const material=new T.MeshLambertMaterial({fog:false})
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float range=length(vViewPosition);
      float fade=smoothstep(7500.,11800.,range);
      if(fade>fract(dot(floor(gl_FragCoord.xy),vec2(.75487766,.56984029))))discard;
      outgoingLight=mix(outgoingLight,vec3(.47,.52,.64),.64*smoothstep(500.,8300.,range));
      #include <opaque_fragment>
    `)
  }
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),material,cells*cells*54)
  mesh.frustumCulled=false
  mesh.count=0
  scene.add(mesh)
  const matrix=new T.Matrix4(),color=new T.Color()
  const cache=new Map<string,Block[]>()
  let cx=Infinity,cz=Infinity,near:Block[]=[]
  function update(x:number,z:number){
    const a=tile(x),b=tile(z)
    if(cx===a&&cz===b)return
    cx=a
    cz=b
    const active=new Set<string>()
    mesh.count=0
    for(let i=a-radius;i<=a+radius;i++)for(let j=b-radius;j<=b+radius;j++){
      const key=i+','+j
      active.add(key)
      let blocks=cache.get(key)
      if(!blocks){
        blocks=site(i,j,seed,terrain)
        cache.set(key,blocks)
      }
      if(i===a&&j===b)near=blocks
      for(const part of blocks){
        const {x,z,top,base,width,depth}=part
        matrix.makeScale(width,top-base,depth).setPosition(x,(base+top)/2,z)
        mesh.setMatrixAt(mesh.count,matrix)
        mesh.setColorAt(mesh.count++,color.setHex(part.color))
      }
    }
    for(const key of cache.keys())if(!active.has(key))cache.delete(key)
    mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
  function ground(x:number,z:number){
    const h=terrain(x,z),pad=near[0]
    if(!pad||Math.abs(x-pad.x)>pad.width/2||Math.abs(z-pad.z)>pad.depth/2)return h
    let roof=h
    for(const part of near){
      if(Math.abs(x-part.x)<=part.width/2&&Math.abs(z-part.z)<=part.depth/2)roof=Math.max(roof,part.top)
    }
    return roof
  }
  function reseed(next:number,nextGround:Ground){
    seed=next
    terrain=nextGround
    cache.clear()
    near=[]
    cx=cz=Infinity
    // Reuse the instance buffers, but never show or hit old structures.
    mesh.count=0
  }
  return {update,ground,reseed}
}
