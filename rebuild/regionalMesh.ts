import { regionLength } from './regionalOpening'
import { regionalField } from './regionalField'
import type { RegionalNetwork } from './regionalNetwork'
import { buildRegionalShells } from './rewriteForkMesh'

export function regionalMesh(world: RegionalNetwork, reverseBlocks=false) {
  // Loft disjoint approaches, keeping junctions, boundary planes and end turns volumetric.
  const windows = world.regions.flatMap(({region}) => {
    const z = region*regionLength
    return [[384,1440],[regionLength-1440,regionLength-384]].map(([lo,hi]) =>
      [32*Math.ceil((z+lo!)/32),32*Math.floor((z+hi!)/32)] as const)
  })
  const mesh = buildRegionalShells(regionalField(world),windows,reverseBlocks)
  return colorRegionalMesh(mesh)
}

export function colorRegionalMesh(mesh: ReturnType<typeof buildRegionalShells>, originZ = 0) {
  const points = mesh.geometry.attributes.position!, colors = mesh.geometry.attributes.color!
  for (let i=0; i<points.count; i++) {
    const x=points.getX(i), y=points.getY(i), z=points.getZ(i)+originZ
    const warm = Math.max(0,Math.min(1,.5+x/850))
    const layer = .86+.14*Math.sin(y*.037+z*.004+8*Math.sin(x*.002))
    colors.setXYZ(i,(.25+.35*warm)*layer,(.38-.04*warm)*layer,(.46-.26*warm)*layer)
  }
  return mesh
}
