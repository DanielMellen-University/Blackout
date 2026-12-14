// Integer-lattice noise shared by terrain and climate. Keep these functions
// to deterministic arithmetic so workers and the flight query agree.
const {floor,abs,imul,min,max}=Math
export function hash(i:number,j:number,seed:number){
  let h=imul(i,0x1b873593)^imul(j,0x85ebca6b)^seed
  h=imul(h^(h>>>16),0x7feb352d)
  h=imul(h^(h>>>15),0x846ca68b)
  return (h^(h>>>16))>>>0
}
function gradient(i:number,j:number,seed:number,u:number,v:number){
  const h=hash(i,j,seed)
  const x=(h&1)?u:-u, z=(h&2)?v:-v
  return (h&4)?(x+z)*.7071067811865476:(h&8)?x:z
}
function fade(t:number){ return t*t*t*(t*(t*6-15)+10) }
export function ramp(lo:number,hi:number,value:number){
  const t=max(0,min(1,(value-lo)/(hi-lo)))
  return t*t*(3-2*t)
}
export function noise(x:number,z:number,seed:number){
  const i=floor(x), j=floor(z), u=x-i, v=z-j
  const a=fade(u), b=fade(v)
  return 1.4142135623730951*((1-b)*((1-a)*gradient(i,j,seed,u,v)+a*gradient(i+1,j,seed,u-1,v))
    +b*((1-a)*gradient(i,j+1,seed,u,v-1)+a*gradient(i+1,j+1,seed,u-1,v-1)))
}

// Rotate each octave away from the lattice. Broad folds feed the next
// octave's strength, leaving the valleys quieter than the dorsal ridges.
export function ridges(x:number,z:number,seed:number){
  let total=0, weight=1, amplitude=.52
  for(let i=0;i<5;i++){
    const crest=max(0,1-abs(noise(x,z,seed+i)))
    const signal=crest*crest
    total+=amplitude*signal*weight
    weight=.25+.75*signal
    amplitude*=.48
    const u=1.68*x+1.26*z
    z=1.68*z-1.26*x
    x=u
  }
  return total
}

// Three signed, rotated octaves for climate-scale fields.
export function fbm(x:number,z:number,seed:number){
  const u=1.64*x+1.23*z, v=1.64*z-1.23*x
  return noise(x,z,seed)+.43*noise(u,v,seed+1)+.185*noise(1.64*u+1.23*v,1.64*v-1.23*u,seed+2)
}

export function warp(x:number,z:number,seed:number){
  return {
    u:x+1750*noise(x/7900,z/7900,seed)+320*noise(x/1600,z/1600,seed+1),
    v:z+1750*noise(x/7900,z/7900,seed+2)+320*noise(x/1600,z/1600,seed+3)
  }
}

// A single repeatable feature centre per cell. Jitter stays inside the
// central half-cell, so checking the immediate neighbours always finds
// the nearest centre. Use squared distance for round craters and karst.
export function cell(x:number,z:number,seed:number){
  const a=floor(x), b=floor(z)
  let r2=Infinity, dx=0, dz=0, id=0
  for(let j=b-1;j<=b+1;j++)for(let i=a-1;i<=a+1;i++){
    const h=hash(i,j,seed)
    const u=x-i-.25-(h&65535)/131072, v=z-j-.25-(h>>>16)/131072
    const d=u*u+v*v
    if(d<r2){r2=d;dx=u;dz=v;id=h}
  }
  return {r2,dx,dz,id}
}
