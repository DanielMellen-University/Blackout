import {expect,it} from 'vitest'
import {BufferAttribute,BufferGeometry} from 'three'
import {horizonReady,streamHorizon} from '../rebuild/streamHorizon'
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

it('joins each horizon end to the detailed slab on the same contour', async () => {
  await horizonReady
  function contour(block:number, plane:number, horizon:boolean) {
    const geometry = horizon ? new BufferGeometry() : streamMesh(219,block,true,true).geometry
    if(horizon) {
      const shell=streamHorizon(219,block)
      geometry.setAttribute('position',new BufferAttribute(shell.position,3))
      geometry.setIndex(new BufferAttribute(shell.index,1))
    }
    const points = geometry.getAttribute('position'), index = geometry.index!
    const edges = new Set<string>()
    for (let face = 0; face < index.count; face += 3) {
      for (let side = 0; side < 3; side++) {
        const a = index.getX(face+side), b = index.getX(face+(side+1)%3)
        if (points.getZ(a) !== plane || points.getZ(b) !== plane) continue
        const endpoints = [a,b].map(v => [points.getX(v),points.getY(v)].join(','))
        if (endpoints[0] !== endpoints[1]) edges.add(endpoints.sort().join('/'))
      }
    }
    geometry.dispose()
    return edges
  }
  for (const [left,right] of [[false,true],[true,false]]) {
    const edge = contour(23,512,left!)
    expect(edge.size).toBeGreaterThan(400)
    expect(contour(24,0,right!)).toEqual(edge)
  }
},30000)
