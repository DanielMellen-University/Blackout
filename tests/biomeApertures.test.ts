import { MeshLambertMaterial } from 'three'
import { expect, it } from 'vitest'
import { streamMesh } from '../rebuild/streamMesh'
import { packStreamMesh } from '../rebuild/streamPacket'
import { streamSurface } from '../rebuild/streamSurface'
import { traceCrossings } from '../rebuild/regionalCrossings'

it('retains each lane identity across a joined basin opening in either direction', () => {
  const material = new MeshLambertMaterial()
  try {
    for (const seed of [57,219]) for (const block of [0,2,25,46]) {
      const packet = packStreamMesh({seed,block,revision:3,epoch:0,serial:1},streamMesh(seed,block,true,true))
      const surface=streamSurface(packet,material)
      try {
        for (const gate of surface.gates.filter(g=>!g.axis)) {
          const a=gate.center.clone(),b=gate.center.clone()
          a.z--; b.z++
          for (const [from,to] of [[a,b],[b,a]] as const) {
            expect(traceCrossings(surface.gates,from,to).map(e=>e.id)).toEqual([gate.id])
          }
        }
      } finally { surface.dispose() }
    }
  } finally { material.dispose() }
},30000)
