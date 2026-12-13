import * as T from 'three'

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

export function fjord(x:number,z:number){
  const axis=-304+360*sin(z/920)+154*sin(z/421)+690*sin(z/2850)
  const shelf=abs(x-axis)-562-156*cos(z/602)-104*sin(z/233+x/301)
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
  const heights=38+ramp(shelf/816)*foothill+ramp(shelf/2950)*max(0,summit)
  return shelf>=400 ? heights : shore+(heights-shore)*ramp((shelf-155)/245)
}

// Contact on the same diagonal and 10 m lattice as the finest mesh.
export function ground(x:number,z:number){
  const i=floor(x/10)*10,j=floor(z/10)*10,u=(x-i)/10,v=(z-j)/10
  return (1-max(u,v))*fjord(i,j)+min(u,v)*fjord(i+10,j+10)
    +(u>v?(u-v)*fjord(i+10,j):(v-u)*fjord(i,j+10))
}

export const steps=[10,20,40,80,160,320,640]
const radius=32, width=radius*2+1
// The finer square can sit one coarse cell ahead on either axis.
function topology(dx:number,dz:number,solid=false){
  const ids:number[]=[]
  for(let z=-radius;z<radius;z++)for(let x=-radius;x<radius;x++){
    if(!solid && x>=dx-16 && x<dx+16 && z>=dz-16 && z<dz+16)continue
    const a=(z+radius)*width+x+radius
    ids.push(a,a+width,a+width+1,a,a+width+1,a+1)
  }
  return new T.Uint16BufferAttribute(ids,1)
}
const indices=[topology(0,0),topology(1,0),topology(0,1),topology(1,1),topology(0,0,true)]

export function level(step:number){
  const geo=new T.BufferGeometry()
  // Both resolutions move together. Upload one record per vertex and
  // reconstruct the constant vertical component of each slope in the shader.
  const vertices=new T.InterleavedBuffer(new Float32Array(width*width*10),10).setUsage(T.DynamicDrawUsage)
  const pos=new T.InterleavedBufferAttribute(vertices,3,0)
  const target=new T.InterleavedBufferAttribute(vertices,3,3)
  const slopes=new T.InterleavedBufferAttribute(vertices,4,6)
  geo.setAttribute('position',pos)
  geo.setAttribute('coarse',target)
  geo.setAttribute('slopes',slopes)
  // Wrap the sample cache, never the world coordinates. On a two-cell
  // move only the entering strips need fresh height and slope probes.
  const size=width*width
  const xs=new Float64Array(size).fill(NaN),zs=new Float64Array(size)
  const heights=new Float32Array(size),normals=new Float32Array(size*2)
  function slot(x:number,z:number){
    return ((z%width+width)%width)*width+(x%width+width)%width
  }
  let lastX=Infinity,lastZ=Infinity
  function update(x:number,z:number){
    const cx=2*floor(x/(step*2)),cz=2*floor(z/(step*2))
    const dx=floor(x/step)-cx,dz=floor(z/step)-cz
    geo.setIndex(indices[step===steps[0]?4:dx+2*dz]!)
    if(cx===lastX&&cz===lastZ)return 0
    lastX=cx
    lastZ=cz
    let count=0,i=0
    for(let b=cz-radius;b<=cz+radius;b++)for(let a=cx-radius;a<=cx+radius;a++,i++){
      const k=slot(a,b),u=a*step,v=b*step
      if(xs[k]!==a||zs[k]!==b){
        count++
        xs[k]=a
        zs[k]=b
        heights[k]=fjord(u,v)
        normals[k*2]=fjord(u-8,v)-fjord(u+8,v)
        normals[k*2+1]=fjord(u,v-8)-fjord(u,v+8)
      }
      pos.setXYZ(i,u,heights[k]!,v)
      // Even rows and columns already exist in this traversal.
      const pa=a-(a&1),pb=b-(b&1),m=slot(pa,pb)
      target.setXYZ(i,pa*step,heights[m]!,pb*step)
      slopes.setXYZW(i,normals[k*2]!,normals[k*2+1]!,normals[m*2]!,normals[m*2+1]!)
    }
    vertices.needsUpdate=true
    return count
  }
  return {geo,update}
}
