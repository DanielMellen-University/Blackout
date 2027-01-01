import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { joinForkCollars } from './rewriteSweep'
import { createForkField } from './rewriteFork'

export type ForkRepresentation = 'blocks' | 'shells'
type TerrainField = {
  sample(x:number,y:number,z:number):number
  water(x:number,y:number,z:number):number
  bins: ReadonlyArray<readonly [number,number,number]>
  binSize:number
}
type SweepWindows = ReadonlyArray<readonly [number,number]>
const cell = 16
const corners = [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]] as const
const tetrahedra = [[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6],[0,5,1,6]] as const
const vertexKey=(x:number,y:number,z:number)=> x+2048*(y+1024*z)
// Keep local volumes at the wet arch, forks, cavern joins, hairpin apex,
// terminal caps and steep parts of the broad return. Elsewhere loft rings.
const sweepWindows=[[-1024,-512],[640,1536],[2688,3328],[4352,4864],[6464,6848]] as const
const sweepLength=96
/** Both candidates use the same lattice diagonals at volume boundaries.
 * The plain cylinder can be swept directly between its two extracted rings. */
export function buildForkMesh(representation:ForkRepresentation,reverseBlockOrder=false) {
  return buildTerrainMesh(createForkField(),representation,cell,reverseBlockOrder,sweepWindows)
}

export function buildRegionalShells(field:TerrainField,windows:SweepWindows,reverseBlockOrder=false, spacing=32, axialSpacing=spacing) {
  return buildTerrainMesh(field,'shells',spacing,reverseBlockOrder,windows,axialSpacing,true)
}

function buildTerrainMesh(field:TerrainField,representation:ForkRepresentation,cell:number,reverseBlockOrder:boolean,sweepWindows:SweepWindows,axialSpacing=cell, regionalColors=false) {
  const swept=new Set<number>(),planes=new Set<number>()
  for(const [lo,hi] of sweepWindows)for(let z=lo;z+sweepLength<=hi;z+=sweepLength+cell){
    for(let s=z;s<z+sweepLength;s+=cell)swept.add(s)
    planes.add(z);planes.add(z+sweepLength)
  }
  const start=performance.now()
  const values=new Map<number,number>()
  const positions:number[]=[], colors:number[]=[], indices:number[]=[], materials:number[]=[]
  const vertices=new Map<string,number>(), rings=new Map<number,Map<number,number>>()
  const rock=[.39,.30,.24], sea=[.04,.31,.43]
  function vertex(p:Vector3){
    const key=p.toArray().map(n=>Math.round(n*1e5)).join(',')
    const known=vertices.get(key)
    if(known!==undefined)return known
    const id=positions.length/3
    vertices.set(key,id);positions.push(p.x,p.y,p.z)
    // Regional material assignment writes every RGB triple after extraction.
    if(regionalColors)return id
    const wet=field.water(p.x,p.y,p.z)<field.sample(p.x,p.y,p.z)
    const tint=wet?sea:rock
    const strata=.84+.12*Math.sin(p.y*.07+p.z*.008)+.09*Math.sin(p.x*.055+p.z*.017)
    colors.push(tint[0]!*strata,tint[1]!*strata,tint[2]!*strata)
    return id
  }
  const cross=new Vector3(),side=new Vector3(),inward=new Vector3()
  function face(a:number,b:number,c:number){
    if(a===b||b===c||a===c)return
    indices.push(a,b,c)
    const x=(positions[a*3]!+positions[b*3]!+positions[c*3]!)/3
    const y=(positions[a*3+1]!+positions[b*3+1]!+positions[c*3+1]!)/3
    const z=(positions[a*3+2]!+positions[b*3+2]!+positions[c*3+2]!)/3
    materials.push(Number(field.water(x,y,z)<field.sample(x,y,z)))
    if(representation==='shells'){
      for(const [i,j] of [[a,b],[b,c],[c,a]] as const){
        const plane=positions[i*3+2]!
        if(plane!==positions[j*3+2]||!planes.has(plane))continue
        let ring=rings.get(plane)
        if(!ring){ring=new Map();rings.set(plane,ring)}
        ring.set(i,j)
      }
    }
  }
  const ps=corners.map(()=>new Vector3()), ds=new Float64Array(8)
  const cuts=Array.from({length:4},()=>new Vector3())
  function polygonize(){
    for(const tet of tetrahedra){
      const air=tet.filter(i=>ds[i]!>0),rock=tet.filter(i=>ds[i]!<=0)
      if(!air.length||!rock.length)continue
      const [one,other]=air.length<=rock.length?[air,rock]:[rock,air]
      inward.subVectors(ps[air[0]!]!,ps[rock[0]!]!)
      let n=0
      for(const a of one)for(const b of other){
        cuts[n++]!.lerpVectors(ps[a]!,ps[b]!,ds[a]!/(ds[a]!-ds[b]!))
      }
      function oriented(i:number,j:number,k:number){
        const a=cuts[i]!,b=cuts[j]!,c=cuts[k]!
        const flip=cross.crossVectors(side.subVectors(b,a),normalEdge.subVectors(c,a)).dot(inward)<0
        face(vertex(a),vertex(flip?c:b),vertex(flip?b:c))
      }
      oriented(0,1,2)
      if(n===4)oriented(1,3,2)
    }
  }
  const normalEdge=new Vector3()
  function value(x:number,y:number,z:number){
    const id=vertexKey(x/cell,y/cell,z/cell),cached=values.get(id)
    if(cached!==undefined)return cached
    const d=Math.min(field.sample(x,y,z),field.water(x,y,z))
    values.set(id,d)
    return d
  }
  for(const [bx,by,bz] of reverseBlockOrder?[...field.bins].reverse():field.bins){
    values.clear()
    for(let z=bz;z<bz+field.binSize;z+=axialSpacing){
      if(representation==='shells'&&swept.has(z))continue
      for(let y=by;y<by+field.binSize;y+=cell)
        for(let x=bx;x<bx+field.binSize;x+=cell){
          const first=value(x,y,z)
          // Routes widen or narrow by less than one metre per metre.
          // Deep solid and clear cells cannot straddle their boundary.
          if(Math.abs(first)>Math.max(cell,axialSpacing)*3.4)continue
          let positive=0
          for(let i=0;i<8;i++){
            const c=corners[i]!,p=ps[i]!.set(x+c[0]*cell,y+c[1]*cell,z+c[2]*axialSpacing)
            ds[i]=value(p.x,p.y,p.z)
            if(ds[i]!>0)positive++
          }
          if(positive&&positive<8)polygonize()
        }
    }
  }
  if(representation==='shells'){
    for(const [lo,hi] of sweepWindows)for(let z=lo;z+sweepLength<=hi;z+=sweepLength+cell){
      joinForkCollars(rings.get(z)!,rings.get(z+sweepLength)!,positions,face)
    }
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new Float32BufferAttribute(regionalColors?positions.length:colors,3))
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingBox()
  const bytes=Object.values(geometry.attributes).reduce((n,a)=>n+a.array.byteLength,geometry.index!.array.byteLength)
  return {geometry,water:new Uint8Array(materials),metrics:{representation,triangles:materials.length,bufferBytes:bytes,buildMs:performance.now()-start}}
}
