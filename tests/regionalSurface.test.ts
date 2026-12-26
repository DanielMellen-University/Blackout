import { expect, it } from 'vitest'
import { Vector3 } from 'three'
import { regionContract } from '../rebuild/regionalContract'
import { generateRegionalNetwork } from '../rebuild/regionalGeneration'
import { regionalMesh } from '../rebuild/regionalMesh'
import { indexForkSurface } from '../rebuild/rewriteContact'

it('queries the rendered regional walls through junctions and reconnected collars', () => {
  const network = generateRegionalNetwork([regionContract(219,0)])
  const mesh = regionalMesh(network)
  const contacts = indexForkSurface(mesh.geometry,mesh.water)
  const positions=mesh.geometry.attributes.position!, index=mesh.geometry.index!
  for(const passage of network.passages) for(const t of [0,.35,.65,1]) {
    const {center,radius}=passage.station(t)
    expect(contacts.clear(center,8)).toBe(true)
    const hit=contacts.below(center)!
    expect(hit.gap).toBeGreaterThan(radius-12)
    const a=new Vector3().fromBufferAttribute(positions,index.getX(hit.face*3))
    const b=new Vector3().fromBufferAttribute(positions,index.getX(hit.face*3+1))
    const c=new Vector3().fromBufferAttribute(positions,index.getX(hit.face*3+2))
    const normal=b.sub(a).cross(c.sub(a)).normalize()
    const floor=center.clone().add(new Vector3(0,-hit.gap,0))
    expect(Math.abs(floor.sub(a).dot(normal))).toBeLessThan(1e-5)
  }
},30000)
