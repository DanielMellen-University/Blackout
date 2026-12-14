import { BufferGeometry, DynamicDrawUsage, Float32BufferAttribute, Uint16BufferAttribute } from 'three'
import { cylinderBandRadius,cylinderBankSide,cylinderCrest,cylinderWallStride,splitCylinderWallIndices,type CylinderGrid } from './cylinderClipmap'
import { wrapArc } from './cylinderCoordinates'
import type { CylinderTerrain } from './cylinderTerrain'

// Only the complete wall needs adaptive banks. Sample the same surface
// lattice as the adjacent ring, halfway along potential shoreline edges.
// Two neighbours sharing an edge always use the same midpoint.
export function createCylinderBanks(wall:CylinderGrid){
  const base=wall.geometry,points=base.getAttribute('position'),source=base.getAttribute('bed') as Float32BufferAttribute
  const grade=base.getAttribute('grade'),faces=wall.topology!
  const width=-2*points.getX(0),length=-2*points.getZ(0)
  const twice=width*2,rows=length*2+1,margin=cylinderBandRadius
  const original=points.count,budget=8192,capacity=original+budget
  const geometry=new BufferGeometry(),waterGeometry=new BufferGeometry()
  const position=new Float32BufferAttribute(new Float32Array(capacity*3),3).setUsage(DynamicDrawUsage)
  const bed=new Float32BufferAttribute(new Float32Array(capacity*3),3).setUsage(DynamicDrawUsage)
  const slopes=new Float32BufferAttribute(new Float32Array(capacity*2),2).setUsage(DynamicDrawUsage)
  const data=bed.array as Float32Array
  position.array.set(points.array)
  for(const mesh of [geometry,waterGeometry]){
    mesh.setAttribute('position',position)
    mesh.setAttribute('bed',bed)
    mesh.setAttribute('grade',slopes)
    mesh.setDrawRange(0,0)
  }
  const triangles=new Uint16Array(faces.length+6*budget)
  const land=new Uint16BufferAttribute(new Uint16Array(triangles.length),1).setUsage(DynamicDrawUsage)
  const sea=new Uint16BufferAttribute(new Uint16Array(triangles.length),1).setUsage(DynamicDrawUsage)
  geometry.setIndex(land)
  waterGeometry.setIndex(sea)
  const relief={min:0,max:0}
  const grid:CylinderGrid={geometry,waterGeometry,offset:wall.offset,spacing:wall.spacing,
    indexBytes:land.array.byteLength+sea.array.byteLength,relief,update}
  const side=new Uint8Array(original),ids=new Uint16Array((twice+1)*rows)
  // A bounded, double-resolution row cache. A turn changes only the
  // chart origin, so previously exposed longitudes stay resident.
  const samples=new Float32Array(twice*rows*3)
  const rowKeys=new Float64Array(rows)
  let version=-1,firstX=0,firstZ=0,count=0,used=0,changed=0,overflow=false
  let rimOnly=false
  let previous:CylinderTerrain|undefined

  function midpoint(a:number,b:number,crest=false){
    if(!crest&&(side[a]!&side[b]!))return -1
    const x=points.getX(a)+points.getX(b),z=points.getZ(a)+points.getZ(b)
    // The axial extension keeps its regular chord; the final near ring
    // now follows the same coastal midpoints as the complete wall.
    if(Math.abs(z)===length||rimOnly&&Math.max(Math.abs(x),Math.abs(z))!==margin)return -1
    const key=(z+length)*(twice+1)+x+width
    if(ids[key])return ids[key]!
    if(count===capacity){overflow=true;return -1}
    const index=count++
    ids[key]=index
    const column=(firstX+x+twice)%twice,row=firstZ+z
    const line=(row%rows+rows)%rows
    if(rowKeys[line]!==row){
      rowKeys[line]=row
      samples.fill(NaN,3*twice*line,3*twice*(line+1))
    }
    const k=3*(line*twice+column)
    if(Number.isNaN(samples[k])){
      previous!.renderSample(column*cylinderWallStride/2,row*cylinderWallStride/2,samples,k)
      changed++
    }
    position.setXYZ(index,x*.5,0,z*.5)
    bed.setXYZ(index,samples[k]!,samples[k+1]!,samples[k+2]!)
    relief.min=Math.min(relief.min,samples[k]!,samples[k+2]!)
    relief.max=Math.max(relief.max,samples[k]!,samples[k+2]!)
    slopes.setXY(index,(grade.getX(a)+grade.getX(b))*.5,(grade.getY(a)+grade.getY(b))*.5)
    return index
  }
  function add(a:number,b:number,c:number){
    triangles[used++]=a
    triangles[used++]=b
    triangles[used++]=c
  }
  function two(a:number,b:number,c:number,ab:number,bc:number){
    add(a,ab,c);add(ab,b,bc);add(ab,bc,c)
  }
  function split(a:number,b:number,c:number){
    if(side[a]!&side[b]!&side[c]!){add(a,b,c);return}
    const ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a)
    if(ab>=0&&bc>=0&&ca>=0){
      add(a,ab,ca);add(ab,b,bc);add(ca,bc,c);add(ab,bc,ca)
    }else if(ab>=0&&bc>=0)two(a,b,c,ab,bc)
    else if(bc>=0&&ca>=0)two(b,c,a,bc,ca)
    else if(ca>=0&&ab>=0)two(c,a,b,ca,ab)
    else if(ab>=0){add(a,ab,c);add(ab,b,c)}
    else if(bc>=0){add(b,bc,a);add(bc,c,a)}
    else if(ca>=0){add(c,ca,b);add(ca,a,b)}
    else add(a,b,c)
  }
  function mark(attr:Float32BufferAttribute|Uint16BufferAttribute,start:number,end:number){
    attr.clearUpdateRanges()
    if(end>start){attr.addUpdateRange(start,end-start);attr.needsUpdate=true}
  }
  function triangulate(crests:boolean){
    ids.fill(0)
    count=original
    used=0
    overflow=false
    for(let i=0;i<faces.length&&!overflow;i+=6){
      const a=faces[i]!,b=faces[i+1]!,c=faces[i+2]!,d=faces[i+5]!
      if(crests&&cylinderCrest(data,a,b,c,d)){
        const m=midpoint(b,c,true)
        if(m>=0){
          add(a,b,m);add(a,m,c);add(c,m,d);add(m,b,d)
          continue
        }
      }
      split(a,b,c);split(c,b,d)
    }
  }
  function update(field:CylinderTerrain,u:number,z:number,reset:boolean){
    changed=0
    reset ||= field!==previous
    previous=field
    if(!reset&&version===source.version)return 0
    if(reset)rowKeys.fill(NaN)
    version=source.version
    firstX=Math.floor(wrapArc(u)/wall.spacing)*2
    firstZ=Math.floor(z/wall.spacing)*2
    data.set(source.array)
    slopes.array.set(grade.array)
    // At the bank's .048 grade, 75 m means about 1.56 km along
    // either side. Check those edges even when both ends are dry:
    // a narrow channel can fit entirely between two land samples.
    for(let i=0;i<original;i++)side[i]=cylinderBankSide(data[3*i]!,data[3*i+2]!)
    relief.min=wall.relief!.min;relief.max=wall.relief!.max
    rimOnly=false
    triangulate(true)
    // The existing budget is fixed. Give the shore first priority,
    // then preserve at least the 96 possible incoming ring edges.
    if(overflow)triangulate(false)
    if(overflow){
      rimOnly=true
      triangulate(false)
    }
    const sorted=splitCylinderWallIndices(triangles.subarray(0,used),data,land.array as Uint16Array,sea.array as Uint16Array)
    geometry.setDrawRange(0,sorted.landCount)
    waterGeometry.setDrawRange(0,sorted.waterCount)
    geometry.userData.wet=sorted.waterCount>0
    geometry.userData.dry=sorted.landCount>0
    mark(land,0,sorted.landCount)
    mark(sea,0,sorted.waterCount)
    mark(position,original*3,count*3)
    mark(bed,0,count*3)
    mark(slopes,0,count*2)
    return changed
  }
  const bytes=capacity*32+side.byteLength+ids.byteLength+samples.byteLength+rowKeys.byteLength+triangles.byteLength
  return {grid,update,stats:()=>({vertices:count,changed,bytes,indices:grid.indexBytes,
    triangles:(geometry.drawRange.count+waterGeometry.drawRange.count)/3}),dispose(){geometry.dispose();waterGeometry.dispose()}}
}
