import { fitRegionalApertures } from '../rebuild/regionalApertures'
import { regionalGates, traceCrossings } from '../rebuild/regionalCrossings'
import { arrivalKey, arrivalGraph } from '../rebuild/regionalArrivals'
import { expect, it } from 'vitest'
import { Vector3 } from 'three'
import { regionContract } from '../rebuild/regionalContract'
import { generateRegionalNetwork } from '../rebuild/regionalGeneration'
import { regionalMesh } from '../rebuild/regionalMesh'
import { indexForkSurface } from '../rebuild/rewriteContact'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('queries the rendered regional walls through junctions and reconnected collars', () => {
  const network = generateRegionalNetwork([regionContract(219,0)])
  const mesh = regionalMesh(network)
  const contacts = indexForkSurface(mesh.geometry,mesh.water)
  const positions=mesh.geometry.attributes.position!, index=mesh.geometry.index!
  const gates = regionalGates(network)
  fitRegionalApertures(gates,mesh.geometry)
  let outsideNominalDisc=0
  for(const gate of gates) for(const direction of [new Vector3(1,0,0),new Vector3(-1,0,0)]) {
    const wall=contacts.cast(gate.center,direction)!
    const inside=gate.center.clone().addScaledVector(direction,wall.gap-1)
    const outside=gate.center.clone().addScaledVector(direction,wall.gap+1)
    const step=new Vector3(0,0,1)
    const crosses=(p:Vector3)=>traceCrossings([gate],p.clone().sub(step),p.clone().add(step)).length
    expect(crosses(inside)).toBe(1)
    expect(crosses(outside)).toBe(0)
    if(wall.gap-1>gate.radius)outsideNominalDisc++
  }
  expect(outsideNominalDisc).toBeGreaterThan(0)
  expect(mesh.metrics.representation).toBe('shells')
  const edges=new Map<number,number>()
  for(let face=0;face<index.count;face+=3) for(let corner=0;corner<3;corner++){
    const a=index.getX(face+corner), b=index.getX(face+(corner+1)%3)
    const key=Math.min(a,b)*positions.count+Math.max(a,b)
    edges.set(key,(edges.get(key)??0)+(a<b?1:65536))
  }
  expect([...edges.values()].every(count=>count===65537)).toBe(true)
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

it('finds clear onward lines from every arrival after shuffled regional publication', () => {
  const ids=[1,-1,0], network=generateRegionalNetwork(ids.map(id=>regionContract(219,id)))
  const mesh=regionalMesh(network,true), surface=indexForkSurface(mesh.geometry,mesh.water)
  const graph=arrivalGraph(network)
  const arrivals=network.passages.flatMap(arm=>arm.ends.map(node=>({arm,node}))).reverse()
  let maneuvers=0
  for(const {arm,node} of arrivals) for(const next of graph.get(arrivalKey({passage:arm.id,node}))!) {
    const outgoing=network.passages.find(p=>p.id===next.passage)!
    const atStart=outgoing.ends[0]===node
    for(let i=0;i<=32;i++) {
      const center=outgoing.station(atStart?i/32:1-i/32).center
      expect(surface.clear(center,8)).toBe(true)
      expect(surface.below(center)?.gap).toBeGreaterThan(145)
    }
    maneuvers++
  }
  expect(arrivals.length).toBe(28)
  expect(maneuvers).toBe(40)
},45000)
