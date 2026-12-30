import {expect,it} from 'vitest'
import {streamMesh} from '../rebuild/streamMesh'

it('rebuilds identical normal and material values on both sides of the wet shore seam', () => {
  function read(block:number,z:number) {
    const mesh=streamMesh(219,block,true,true)
    const points=mesh.geometry.attributes.position!, normals=mesh.geometry.attributes.normal!, colors=mesh.geometry.attributes.color!
    const edge=new Map<string,number[]>()
    for(let i=0;i<points.count;i++)if(points.getZ(i)===z)
      edge.set([points.getX(i),points.getY(i)].join('/'),[normals.getX(i),normals.getY(i),normals.getZ(i),colors.getX(i),colors.getY(i),colors.getZ(i)])
    mesh.geometry.dispose()
    return edge
  }
  for(const left of [-2,26]) {
    const next=read(left+1,0),previous=read(left,512)
    expect(previous.size).toBeGreaterThan(400)
    expect(previous).toEqual(next)
  }
},30000)
