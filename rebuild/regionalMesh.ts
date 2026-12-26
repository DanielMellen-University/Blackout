import { regionalField } from './regionalField'
import type { RegionalNetwork } from './regionalNetwork'
import { buildRegionalVolume } from './rewriteForkMesh'

export function regionalMesh(world: RegionalNetwork, reverseBlocks=false) {
  const mesh = buildRegionalVolume(regionalField(world),reverseBlocks)
  const points = mesh.geometry.attributes.position!, colors = mesh.geometry.attributes.color!
  for (let i=0; i<points.count; i++) {
    const x=points.getX(i), y=points.getY(i), z=points.getZ(i)
    const warm = Math.max(0,Math.min(1,.5+x/850))
    const layer = .86+.14*Math.sin(y*.037+z*.004+8*Math.sin(x*.002))
    colors.setXYZ(i,(.25+.35*warm)*layer,(.38-.04*warm)*layer,(.46-.26*warm)*layer)
  }
  return mesh
}
