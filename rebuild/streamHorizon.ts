import { MeshoptSimplifier } from 'meshoptimizer/simplifier'
import { streamMesh } from './streamMesh'
import { streamBlockLength } from './streamBlock'

export const horizonReady = MeshoptSimplifier.ready

/** Preserve the detailed cross section at both ends of the distant shell.
 * Interior simplification retains source vertices, lighting and materials. */
export function streamHorizon(seed:number, block:number) {
  const {geometry}=streamMesh(seed,block,true,true,true)
  try {
    const {position,normal,color}=geometry.attributes
    const points=position!.array as Float32Array, colors=color!.array as Float32Array
    const indices=Uint32Array.from(geometry.index!.array)
    const features=new Float32Array(4*position!.count)
    for(let i=0;i<position!.count;i++){
      features.set(colors.subarray(3*i,3*i+3),4*i)
      const z=points[3*i+2]
      // A border flag prevents interior vertices collapsing into a coplanar face.
      features[4*i+3]=z===0 || z===streamBlockLength ? 1 : 0
    }
    const target=3*Math.ceil(indices.length*.16/3)
    const [reduced]=MeshoptSimplifier.simplifyWithAttributes(indices,points,3,features,4,
      [.04,.04,.04,1],null,target,.001,['LockBorder'])
    const [remap,count]=MeshoptSimplifier.compactMesh(reduced)
    const vertices=new Float32Array(3*count), tints=new Float32Array(3*count), normals=new Int16Array(3*count)
    for(let i=0;i<remap.length;i++){
      const to=remap[i]!
      if(to===0xffffffff)continue
      for(let c=0;c<3;c++){
        const src=3*i+c, dst=3*to+c
        vertices[dst]=points[src]!
        tints[dst]=colors[src]!
        normals[dst]=Math.round(Math.max(-1,Math.min(1,normal!.array[src]!))*32767)
      }
    }
    return {block,position:vertices,normal:normals,color:tints,index:count<=65535?Uint16Array.from(reduced):reduced}
  } finally { geometry.dispose() }
}
