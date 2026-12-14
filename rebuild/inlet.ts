import * as T from 'three'
import type { TerrainField, TerrainSample } from './terrainField'

const {sin,cos,abs,floor,max,min} = Math
function ramp(t:number){
  t=max(0,min(1,t))
  return t*t*(3-2*t)
}

// Smooth seeded relief in world coordinates. Every grid level and the
// contact sampler see the same folds, even when revisiting a ridge.
function corner(i:number,j:number){
  let h=Math.imul(i,374761393)+Math.imul(j,668265263)+73
  h=Math.imul(h^(h>>>13),1274126177)
  return (h^(h>>>16))/2147483648
}
function relief(x:number,z:number){
  const i=floor(x),j=floor(z)
  const a=ramp(x-i),b=ramp(z-j)
  return (1-b)*((1-a)*corner(i,j)+a*corner(i+1,j))
    +b*((1-a)*corner(i,j+1)+a*corner(i+1,j+1))
}

// One immutable seed per world. Keep the launch basin familiar, then
// blend into seeded climate fields that continue past the inlet.
export function climate(x:number,z:number,seed:number){
  const a=x/12600+(seed&65535), b=z/12600+(seed>>>16)
  const warp=.19*relief(a*1.8,b*1.8)
  const dry=ramp(.5+1.55*relief(a+warp,b+17))
  const high=ramp(.5+1.68*relief(b-warp,a-23))
  return {dry,high}
}

export function fjord(x:number,z:number,seed=73){
  const axis=-304+360*sin(z/920)+154*sin(z/421)+690*sin(z/2850)
  const shelf=3400*ramp((abs(z)-38500)/8500)+abs(x-axis)-562-156*cos(z/602)-104*sin(z/233+x/301)
  // Retain the inlet's existing tidal shelf.
  let shore=38
  if(shelf<400){
    const a=x+185*sin(z/473)+68*sin((x+z)/226)
    const b=z+306*cos(x/732)+62*sin(a/143)
    const rock=sin(a/92+b/127)*44+cos(b/62-a/77)*25+sin(x/29+z/37)*9
      +sin(b/18+x/27)*4+cos(x/11-z/17)*2
    const beach=-48+86*ramp((shelf+160+rock*.64)/290)
    if(shelf<=-22)return beach
    const oldFold=1-abs(sin(a/532+b/811+.41*sin(b/389)))
    const oldMass=.5+.23*cos(a/1061+b/1498)+.27*sin(b/818-a/698)
    shore=beach+ramp((shelf+22)/740)*(128+oldFold*275+rock*1.6)
      +ramp(shelf/2500)*(oldMass*(1250+880*oldFold)+rock)
    if(shelf<=155)return shore
  }

  // Warp broad ranges first. Smaller spurs follow their orientation,
  // but rotate the last two scales to avoid a regular diamond pattern.
  const u=.81*x+.586*z+386*relief(x/1283+17,z/1370)
  const v=.81*z-.586*x+352*relief(z/972,x/1183-37)
  const mass=relief(u/2630+6,v/2410+19)
  const fold=relief(u/1640-9,v/1090+4)
  const ridge=1-Math.sqrt(.0625+fold*fold)
  const spur=relief((u+v*.43)/588,(v-u*.43)/419)
  const gullies=relief(u/245+12,v/158)+.42*relief(x/86,z/73)
  const foothill=235+111*spur+52*gullies+10*relief(v/32,u/41)
  const summit=618+615*mass+834*ridge+154*spur
  let heights=38+ramp(shelf/816)*foothill+ramp(shelf/2950)*max(0,summit)
  // Cross low and high relief with wet and dry climates.
  const inland=ramp((x*x+z*z-16000000)/65000000)
  if(inland>0){
    const {dry,high}=climate(x,z,seed)
    // Kilometre-scale landforms first. Keep small rock folds off the
    // valley floors, where the player needs long, level sightlines.
    const a=.81*x+.586*z+seed%8192, b=.81*z-.586*x+(seed>>>16)
    const range=relief(a/8400+81,b/6800-24)
    const basin=relief(a/4870+31,b/5420+4)
    const spine=relief((a+285*fold)/4850,(b+195*mass)/3590+32)
    const rolling=ramp((basin+.16)*2)
    const alpine=2040+2470*range+2020*spine+468*mass+192*ridge+69*spur
    const bench=.47+.46*basin+.24*spine+.04*fold
    const mesa=192+175*range+620*ramp((bench-.28)*5)+890*ramp((bench-.68)*6)+42*ridge
    const dunes=106+72*range+rolling*(62+86*mass+34*sin(a/396+spine*3))
    const plain=52+49*range+rolling*(262+207*mass+55*ridge+16*spur)
    const lowland=plain+(dunes-plain)*dry
    const upland=alpine+(mesa-alpine)*dry
    let land=lowland+(upland-lowland)*high
    // One meandering contour widens into lakes in the wetter basins.
    // Its shoulders flatten well before the channel reaches sea level.
    const flow=abs(relief((x+382*mass+83*fold)/6400+13,(z+231*spine)/5830+seed%32768))
    const lake=(1-dry)*ramp((-basin-.16)*3)
    const channel=flow-.022-.27*lake
    const valley=ramp((channel+.018)/(.15+.29*high))
    land=land*valley-36*(1-ramp((channel+.025)/.055))
    const bank=ramp(shelf/2950)
    const local=38+(land-38)*bank
    heights+=inland*(local-heights)
  }
  return shelf>=400 ? heights : shore+(heights-shore)*ramp((shelf-155)/245)
}

// Generated fields share the same rendering and contact triangulation.
export function inletField(seed:number):TerrainField{
  return {height:(x:number,z:number)=>fjord(x,z,seed),climate:(x:number,z:number)=>climate(x,z,seed)}
}

// Reuse lattice corners across the hull probes and successive 2 m
// substeps. Exact world keys prevent aliasing when crossing the origin.
export function createGround(seed:number,field=inletField(seed)){
  const cacheX=new Float64Array(256).fill(NaN),cacheZ=new Float64Array(256)
  const bed=new Float64Array(256),water=new Float32Array(256)
  const point:TerrainSample={height:0,zone:0}
  function corner(x:number,z:number){
    const k=(x/10&15)+16*(z/10&15)
    if(cacheX[k]!==x||cacheZ[k]!==z){
      cacheX[k]=x
      cacheZ[k]=z
      if(field.sample){
        point.water=0
        field.sample(x,z,point,10)
        bed[k]=point.height
        water[k]=point.water
      }else bed[k]=field.height(x,z)
    }
    return k
  }

  // Interpolate both planes first. Taking the maximum at each corner
  // instead would build an invisible ramp above the actual shoreline.
  let lastX=NaN,lastZ=NaN,y=0,line=0
  function query(x:number,z:number){
    if(x===lastX&&z===lastZ)return
    lastX=x;lastZ=z
    const i=floor(x/10)*10,j=floor(z/10)*10,u=(x-i)/10,v=(z-j)/10
    const a=corner(i,j),b=corner(i+10,j+10),c=u>v?corner(i+10,j):corner(i,j+10)
    const s=1-max(u,v),t=min(u,v),r=abs(u-v)
    y=s*bed[a]!+t*bed[b]!+r*bed[c]!
    line=s*water[a]!+t*water[b]!+r*water[c]!
  }
  function ground(x:number,z:number){query(x,z);return y}
  ground.water=(x:number,z:number)=>{query(x,z);return line}
  return ground
}

export const steps=[10,20,40,80,160,320,640,1280,2560]
export const radius=32
const width=radius*2+1
// The finer square can sit one coarse cell ahead on either axis.
export function ringIndex(outer:number,hole:number,dx:number,dz:number){
  const ids:number[]=[]
  for(let z=-outer;z<outer;z++)for(let x=-outer;x<outer;x++){
    if(x>=dx-hole && x<dx+hole && z>=dz-hole && z<dz+hole)continue
    const a=(z+radius)*width+x+radius
    ids.push(a,a+width,a+width+1,a,a+width+1,a+1)
  }
  return new T.Uint16BufferAttribute(ids,1)
}
const indices=[0,1,2,3].map(i=>ringIndex(radius,radius/2,i&1,i>>1))
indices.push(ringIndex(radius,0,0,0))

export function clipIndex(step:number,dx:number,dz:number){
  return indices[step===steps[0]?4:dx+2*dz]!
}

export function level(step:number,seed=73,field=inletField(seed),faceted=false){
  const geo=new T.BufferGeometry()
  // A faceted surface shades from the actual triangles. Skip the four
  // extra height probes and their four resident floats on that path.
  const stride=faceted ? 8 : 12
  const vertices=new T.InterleavedBuffer(new Float32Array(width*width*stride),stride).setUsage(T.DynamicDrawUsage)
  const pos=new T.InterleavedBufferAttribute(vertices,3,0)
  const target=new T.InterleavedBufferAttribute(vertices,3,3)
  const slopes=faceted ? null : new T.InterleavedBufferAttribute(vertices,4,6)
  const zones=new T.InterleavedBufferAttribute(vertices,2,stride-2)
  geo.setAttribute('zones',zones)
  geo.setAttribute('position',pos)
  geo.setAttribute('coarse',target)
  if(slopes)geo.setAttribute('slopes',slopes)
  // Moves are always by an even number of cells. That preserves the phase
  // of the coarse targets, so retained vertices can move as whole records.
  // copyWithin handles the overlapping copy; the entering columns replace
  // any entries that wrapped across a row boundary.
  const point:TerrainSample={height:0,zone:0}
  const data=vertices.array
  let lastX=Infinity,lastZ=Infinity
  function update(x:number,z:number){
    const cx=2*floor(x/(step*2)),cz=2*floor(z/(step*2))
    const dx=floor(x/step)-cx,dz=floor(z/step)-cz
    geo.setIndex(clipIndex(step,dx,dz))
    if(cx===lastX&&cz===lastZ)return 0
    const shiftX=cx-lastX, shiftZ=cz-lastZ
    const overlap=abs(shiftX)<width&&abs(shiftZ)<width
    if(overlap){
      const offset=(shiftZ*width+shiftX)*stride
      data.copyWithin(max(0,-offset),max(0,offset))
    }
    lastX=cx
    lastZ=cz
    let count=0
    for(let row=0;row<width;row++){
      const fillRow=!overlap||row+shiftZ<0||row+shiftZ>=width
      const begin=fillRow||shiftX<0 ? 0 : width-shiftX
      const end=fillRow||shiftX>=0 ? width : -shiftX
      const v=(cz-radius+row)*step
      for(let col=begin;col<end;col++){
        const i=row*width+col, u=(cx-radius+col)*step
        if(field.sample){
          field.sample(u,v,point)
          pos.setXYZ(i,u,point.height,v)
          zones.setX(i,point.zone)
        }else{
          const {dry,high}=field.climate(u,v)
          pos.setXYZ(i,u,field.height(u,v),v)
          zones.setX(i,Math.round(dry*255)+256*Math.round(high*255))
        }
        // Preceding even rows and columns are already current.
        const m=i-(col&1)-(row&1)*width
        target.setXYZ(i,pos.getX(m),pos.getY(m),pos.getZ(m))
        zones.setY(i,zones.getX(m))
        if(slopes){
          slopes.setXY(i,field.height(u-8,v)-field.height(u+8,v),field.height(u,v-8)-field.height(u,v+8))
          slopes.setZ(i,slopes.getX(m))
          slopes.setW(i,slopes.getY(m))
        }
      }
      count+=end-begin
    }
    let wet=false,dry=false
    for(let i=1;i<data.length&&!(wet&&dry);i+=stride){
      if(data[i]!<=0)wet=true
      else dry=true
    }
    geo.userData.wet=wet
    geo.userData.dry=dry
    vertices.needsUpdate=true
    return count
  }
  function reseed(next:number,nextField=inletField(next)){
    field=nextField
    // Force a full refill even when the new world launches in the same cell.
    lastX=lastZ=Infinity
  }
  return {step,geo,update,reseed}
}
