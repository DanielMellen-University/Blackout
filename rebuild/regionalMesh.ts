import { crystalFraction } from './biomeProvince'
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

export function colorRegionalMesh(mesh: ReturnType<typeof buildRegionalShells>, originZ = 0, seed?: number,
  seamWater?: (x:number,y:number,z:number) => boolean | undefined) {
  const points = mesh.geometry.attributes.position!, colors = mesh.geometry.attributes.color!
  for (let i=0; i<points.count; i++) {
    const x=points.getX(i), y=points.getY(i), z=points.getZ(i)+originZ
    const warm = Math.max(0,Math.min(1,.5+x/850))
    const layer = .86+.14*Math.sin(y*.037+z*.004+8*Math.sin(x*.002))
    const crystal = seed === undefined ? 0 : crystalFraction(seed, z)
    const red = (.25+.35*warm)*(1-crystal) + .19*crystal
    const green = (.38-.04*warm)*(1-crystal) + .48*crystal
    const blue = (.46-.26*warm)*(1-crystal) + .64*crystal
    if (seed === undefined) {
      colors.setXYZ(i,red*layer,green*layer,blue*layer)
      continue
    }
    // Bedding and exposed pale caps cut across the entire ridge, including
    // its west flank. World coordinates keep a bed continuous across slabs.
    const bed = .5+.5*Math.sin(y*.032+.002*z+2*Math.sin(x*.003))
    const cap = Math.min(1,Math.max(0,(y-170+45*Math.sin(x*.008+z*.002))/160))
    colors.setXYZ(i,
      red*layer + (1-crystal)*(.20*bed+.18*cap),
      green*layer + .10*cap - .09*(1-crystal)*(1-bed),
      blue*layer + .14*cap - .13*(1-crystal)*bed)
    if (seamWater?.(x,y,z)) colors.setXYZ(i,.036,.27,.36)
  }
  const faces = mesh.geometry.getIndex()!
  for (let face = 0; face < mesh.water.length; face++) {
    if (!mesh.water[face]) continue
    for (let corner = 0; corner < 3; corner++) {
      const i=faces.getX(face*3+corner)
      // A boundary vertex has only this slab's incident faces. Both owners
      // instead classify its water material at the shared world coordinate.
      if (seamWater?.(points.getX(i),points.getY(i),points.getZ(i)+originZ) === undefined)
        colors.setXYZ(i,.036,.27,.36)
    }
  }
  return mesh
}
