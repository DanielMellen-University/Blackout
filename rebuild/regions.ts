import { fbm, noise, ramp } from './terrainNoise'

// The numeric ids fit a nibble. The preview map and the renderer use this
// same order; colours here are display-space, not linear lighting values.
export const regionNames=[
  'Deep ocean','Shallows','Beach','Meadow','Forest','Jungle','Savanna',
  'Dunes','Badlands','Tundra','Taiga','Alpine','Glacier','Volcanic','Wetland'
] as const
export const regionTints=[
  0x174d85,0x27bfb9,0xf5dda3,0x92bf52,0x316d36,0x16a857,0xd7b456,0xefa65c,
  0xc05838,0xa7ad97,0x245754,0x7a8499,0xc4ecfd,0x483347,0x7da997
] as const
export const region={
  ocean:0,shoal:1,beach:2,meadow:3,forest:4,jungle:5,savanna:6,dunes:7,
  badlands:8,tundra:9,taiga:10,alpine:11,glacier:12,volcanic:13,wetland:14
} as const

// Temperature in Celsius at sea level; elevation cools the final sample.
export function seaTemperature(x:number,z:number,seed:number){
  return 13+38*fbm(x/120000,z/120000,seed+31)+4*noise(z/19200,x/19200,seed+34)
}
export function anomaly(x:number,z:number,seed:number){
  return noise(x/25000,z/25000,seed+35)+.32*noise(z/9900,x/9900,seed+36)
}
export function airTemperature(sea:number,height:number){
  return sea-.0065*Math.max(0,height)
}

// Climate centres. Relief includes both large-scale uplift and absolute
// height; a low saddle in a mountain range need not be covered by ice.
const profiles=[
  [region.meadow,  14,.48,.25],
  [region.forest,  13,.17,.45],
  [region.jungle,  28,.20,.41],
  [region.savanna, 26,.63,.26],
  [region.dunes,   28,.94,.17],
  [region.badlands,22,.86,.80],
  [region.tundra,  -5,.66,.30],
  [region.taiga,    0,.23,.35],
  [region.alpine,   5,.50,.93],
  [region.glacier, -9,.35,.97],
  [region.wetland, 18,.06,.04],
] as const

function potential(d:number){
  // Approximate exp(-d) using only basic arithmetic, bounded at zero.
  let p=Math.max(0,1-d/32)
  p*=p;p*=p;p*=p;p*=p
  return p*p
}

// Three 4-bit ids and two 6-bit weights fit exactly in one Float32. The
// last weight is the remainder. Never interpolate the packed value: unpack
// at the vertices, then blend the resulting colours across each triangle.
function single(id:number){return id+4096*63}
// A negative code tags a hot vent. The magnitude still contains the exact
// same climate, so a vent needs no extra channel in the streamed mesh.
export function regionMix(y:number,dry:number,high:number,sea:number,odd:number,hot=false){
  if(y<=-42)return single(region.ocean)
  if(y<=0)return single(region.shoal)
  if(y<=1)return single(region.beach)
  const t=airTemperature(sea,y)
  const ridge=.55*high+.45*ramp(100,1470,y)
  const volcanic=ramp(.43,.66,odd)*ramp(.18,.62,high)*ramp(18,250,y)
  // Between the surf and the lower hills, sand blends into the local
  // climate instead of changing material on a fixed height contour.
  const inland=ramp(1,18,y)
  let a:number=inland<1?region.beach:region.volcanic,b=0,c=0
  let wa=inland<1?1-inland:volcanic*1.36,wb=0,wc=0,fourth=0
  for(let i=0;i<profiles.length;i++){
    const [id,temp,arid,rugged]=profiles[i]!
    const dt=(t-temp)/9.5,dd=(dry-arid)/.25,dr=(ridge-rugged)/.34
    let w=potential(dt*dt+dd*dd+dr*dr)*inland
    if(id===region.glacier)w*=ramp(540,1430,y)
    if(id===region.alpine)w*=ramp(235,965,y)
    if(id===region.wetland)w*=1-ramp(110,420,y)
    if(w>wa){fourth=wc;c=b;wc=wb;b=a;wb=wa;a=id;wa=w}
    else if(w>wb){fourth=wc;c=b;wc=wb;b=id;wb=w}
    else if(w>wc){fourth=wc;c=id;wc=w}
    else if(w>fourth)fourth=w
  }
  // Fade out the third component as the fourth becomes equally likely.
  // This avoids a colour step when the nearest three regions change.
  const total=wa+wb+wc-3*fourth
  if(total<1e-15)return single(t<0?region.tundra:region.meadow)
  const w0=Math.round(63*(wa-fourth)/total)
  const w1=Math.min(63-w0,Math.round(63*(wb-fourth)/total))
  const code=a+16*b+256*c+4096*(w0+64*w1)
  return hot ? -code : code
}
export function primaryRegion(mix:number){return Math.abs(mix)&15}
export function unpackRegion(mix:number){
  mix=Math.abs(mix)
  const a=mix&15,b=(mix>>>4)&15,c=(mix>>>8)&15
  const wa=(mix>>>12)&63,wb=(mix>>>18)&63
  return {ids:[a,b,c],weights:[wa,wb,63-wa-wb]}
}
