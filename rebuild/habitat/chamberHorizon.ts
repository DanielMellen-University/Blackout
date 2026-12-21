// Silhouette only: the exact tile window handles contact, and the medium
// shell still owns the 4,680 km scenery range. Beyond it, a bent habitat
// should show its next wall rather than terminate in a flat-colored disc.
import * as T from 'three'
import {cylinderColumns,cylinderStep} from '../cylinderCoordinates'
import {tubePoint,type TubeVector} from '../cylinderTubeProfile'
import type {TubeProfile,TubeSampler} from '../cylinderTubeSurface'
import {provinces} from '../cylinderTubeLandscape'

export const horizonStep=49152*cylinderStep,horizonRings=38,horizonColumns=48
export const outlookHorizon=15_500_000
const rows=2*horizonRings+1,cols=horizonColumns,count=rows*cols
const normalize=(x:number)=>Math.max(0,Math.min(1,x))
export function createChamberHorizon(profile:TubeProfile,field:TubeSampler){
  const xyz=new Float32Array(count*3),rgb=new Uint8Array(count*3),ix=new Uint16Array((rows-1)*cols*6)
  for(let j=0,p=0;j<rows-1;j++)for(let i=0;i<cols;i++){
    const a=j*cols+i,b=j*cols+(i+1)%cols,c=a+cols,d=b+cols
    ix.set([a,c,b,b,c,d],p);p+=6
  }
  const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage),color=new T.BufferAttribute(rgb,3,true).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',pos);geo.setAttribute('color',color);geo.setIndex(new T.BufferAttribute(ix,1))
  const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,
    vertexShader:'varying vec3 tint,point;void main(){tint=color;point=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 tint,point;void main(){float d=distance(point,cameraPosition);
      if(d<4380000.||d>${outlookHorizon}.)discard;
      float haze=.41+.35*smoothstep(4500000.,13600000.,d)+.24*smoothstep(14000000.,${outlookHorizon}.,d);
      gl_FragColor=vec4(mix(tint,vec3(.702,.80,.859),haze),1.);}`})
  const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=-10
  const cache=new Map<number,{p:Float64Array;c:Uint8Array}>(),sample=new Float32Array(3)
  const asRgb=(hex:number,k:number)=>(hex>>>(16-8*k))&255
  function ring(id:number){
    const prior=cache.get(id);if(prior)return prior
    const p=new Float64Array(cols*3),c=new Uint8Array(cols*3)
    const row=id*49152,section=profile.section(row*cylinderStep)
    for(let i=0;i<cols;i++){
      field.renderSample(Math.round(i*cylinderColumns/cols),row,sample,0)
      const h=sample[0]!,wet=h<sample[2]!,cl=normalize(sample[1]!)*8
      const j=Math.floor(cl),a=provinces[j]!,b=provinces[Math.min(j+1,8)]!,f=cl-j
      const angle=2*Math.PI*i/cols,v=tubePoint(section,angle,Math.max(h,sample[2]!))
      const snow=normalize((h/((1-f)*a.snow+f*b.snow)-.83)*1.95)
      const crest=normalize(h/(section.radius*.32)),light=.80+.10*Math.sin(angle+.48)+.09*crest
      for(let k=0;k<3;k++){
        const rock=(1-f)*asRgb(a.stone,k)+f*asRgb(b.stone,k),soil=(1-f)*asRgb(a.soil,k)+f*asRgb(b.soil,k)
        const land=(soil*(1-.55*crest)+rock*.55*crest)*(1-snow)+asRgb(0xd1dfdf,k)*snow
        p[3*i+k]=v[k]!;c[3*i+k]=Math.round((wet?asRgb(0x407684,k):land)*light)
      }
    }
    const value={p,c};cache.set(id,value);return value
  }
  let last=Infinity,anchor:TubeVector=[0,0,0]
  function update(station:number,origin:TubeVector){
    const center=Math.floor(station/horizonStep)
    if(center!==last){
      last=center;anchor=profile.section(center*horizonStep).center
      for(const id of cache.keys())if(Math.abs(id-center)>horizonRings)cache.delete(id)
      for(let j=0;j<rows;j++){const r=ring(center+j-horizonRings)
        for(let i=0;i<cols*3;i++)xyz[j*cols*3+i]=r.p[i]!-anchor[i%3]!
        rgb.set(r.c,j*cols*3)
      }
      pos.needsUpdate=true;color.needsUpdate=true
    }
    mesh.position.set(anchor[0]-origin[0],anchor[1]-origin[1],anchor[2]-origin[2])
  }
  return {mesh,update,dispose(){cache.clear();geo.dispose();mat.dispose()}}
}
