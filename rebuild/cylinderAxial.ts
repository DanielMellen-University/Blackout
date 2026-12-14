import { BufferGeometry, DynamicDrawUsage, Float32BufferAttribute, Uint16BufferAttribute, Vector2 } from 'three'
import { cylinderColumns, cylinderRadius, cylinderStep, deltaArc, wrapArc } from './cylinderCoordinates'
import { cylinderWallAxialCells, cylinderWallStride, splitCylinderWallIndices, type CylinderGrid } from './cylinderClipmap'
import type { CylinderTerrain } from './cylinderTerrain'

const columns=cylinderColumns/cylinderWallStride,spacing=cylinderStep*cylinderWallStride
// Spend angular samples where a ridge still occupies several pixels. Each
// zone lands on the same absolute meridians and axial rows on every visit.
const zones=[
  {rows:6,stride:2,columns:64}, {rows:12,stride:4,columns:64},
  {rows:15,stride:8,columns:32}, {rows:10,stride:16,columns:32},
  {rows:10,stride:32,columns:16}, {rows:9,stride:64,columns:16}
] as const
export const cylinderAxialFirstFade=1320000,cylinderAxialLastFade=2650000
const widths=[columns,...zones.flatMap(zone=>Array<number>(zone.rows).fill(zone.columns))]
const rowStart:number[]=[],faces:number[]=[]
const regular:Array<{first:number,end:number,arc:number}>=[]
let vertices=0
for(const count of widths){rowStart.push(vertices);vertices+=count+1}
for(let j=0;j<widths.length-1;j++){
  const fine=widths[j]!,coarse=widths[j+1]!,jump=fine/coarse
  const src=rowStart[j]!,dst=rowStart[j+1]!
  // Keep the closest strip's stitching stable as the dense wall rolls
  // into the extension. Only the much longer faces need reorienting.
  if(jump===1&&j>=zones[0].rows)regular.push({first:faces.length,end:faces.length+coarse*6,arc:2*(1-Math.cos(2*Math.PI/coarse))})
  for(let i=0;i<coarse;i++){
    // A complete fan stitches two fine spans to one coarse span. No
    // skirts, open T-junctions or camera-facing disk at either end.
    const a=src+jump*i,b=dst+i
    for(let n=0;n<jump;n++)faces.push(a+n,b,a+n+1)
    faces.push(a+jump,b,b+1)
  }
}
const triangles=Uint16Array.from(faces)

// A fixed diagonal makes a steep oblique ridge look like a row of teeth
// when the samples are kilometres apart. Take the shorter surface chord
// between opposite corners. It follows the contour instead of crossing
// the cliff. The open ends and the transition fans remain unchanged.
function contourDiagonals(bed:Float32Array,result:Uint16Array){
  const dry=(k:number)=>bed[3*k]!>bed[3*k+2]!
  for(const {first,end,arc} of regular)for(let i=first;i<end;i+=6){
    const a=triangles[i]!,b=triangles[i+1]!,c=a+1,d=b+1
    const A=bed[3*a]!,B=bed[3*b]!,C=bed[3*c]!,D=bed[3*d]!
    const ad=(A-D)*(A-D)+arc*(cylinderRadius-A)*(cylinderRadius-D)
    const bc=(B-C)*(B-C)+arc*(cylinderRadius-B)*(cylinderRadius-C)
    const turn=ad<bc&&dry(a)&&dry(b)&&dry(c)&&dry(d)
    result[i+2]=turn?d:c
    result[i+3]=turn?a:c
    result[i+4]=turn?d:b
    result[i+5]=turn?c:d
  }
}

/** Two open-ended continuations of the existing 360° terrain mesh. */
export function createCylinderAxial(wall:CylinderGrid){
  const wallBed=wall.geometry.getAttribute('bed'),wallGrade=wall.geometry.getAttribute('grade')
  return [1,-1].map(direction=>{
    const geometry=new BufferGeometry(),waterGeometry=new BufferGeometry()
    const position=new Float32BufferAttribute(new Float32Array(vertices*3),3).setUsage(DynamicDrawUsage)
    const bed=new Float32BufferAttribute(new Float32Array(vertices*3),3).setUsage(DynamicDrawUsage)
    const grade=new Float32BufferAttribute(new Float32Array(vertices*2),2).setUsage(DynamicDrawUsage)
    for(const mesh of [geometry,waterGeometry]){
      mesh.setAttribute('position',position)
      mesh.setAttribute('bed',bed)
      mesh.setAttribute('grade',grade)
    }
    const land=new Uint16BufferAttribute(new Uint16Array(triangles.length),1).setUsage(DynamicDrawUsage)
    const sea=new Uint16BufferAttribute(new Uint16Array(triangles.length),1).setUsage(DynamicDrawUsage)
    const bedValues=bed.array as Float32Array
    const contours=triangles.slice()
    geometry.setIndex(land)
    waterGeometry.setIndex(sea)
    geometry.setDrawRange(0,0)
    waterGeometry.setDrawRange(0,0)
    const offset=new Vector2(),cells=new Float64Array(widths.length)
    let previous:CylinderTerrain|undefined,block=Infinity
    let cache=new Map<number,Float32Array>()
    let changed=0
    const grid:CylinderGrid={geometry,waterGeometry,offset,spacing,indexBytes:land.array.byteLength+sea.array.byteLength+contours.byteLength,update}
    function sampleRow(field:CylinderTerrain,row:number,count:number){
      const data=new Float32Array(count*3),stride=cylinderColumns/count
      for(let i=0;i<count;i++)field.renderSample(i*stride,row*cylinderWallStride,data,3*i)
      changed+=count
      return data
    }
    // Read the neighbouring row on this meridian, halfway between two
    // adjacent points when the next zone has half as many columns.
    function height(row:number,fraction:number){
      const x=fraction*widths[row]!,a=Math.floor(x),index=rowStart[row]!+a
      const value=bedValues[3*index]!
      return a===x?value:.5*(value+bedValues[3*(index+1)]!)
    }
    function update(field:CylinderTerrain,u:number,z:number,reset:boolean){
      const next=Math.floor(z/spacing)
      offset.set(deltaArc(0,u),next*spacing-z)
      reset ||= field!==previous
      previous=field
      changed=0
      if(!reset&&next===block)return 0
      if(reset)cache.clear()
      block=next
      // Copy the already sampled contact row, unrolling its moving
      // longitude. This also preserves its exact water and slope data.
      cells[0]=next+direction*cylinderWallAxialCells
      const first=Math.floor(wrapArc(u)/spacing)-columns/2
      const end=direction>0?2*cylinderWallAxialCells*(columns+1):0
      for(let i=0;i<=columns;i++){
        const src=end+(i-first+columns)%columns
        position.setXYZ(i,i,0,direction*cylinderWallAxialCells)
        bed.setXYZ(i,wallBed.getX(src),wallBed.getY(src),wallBed.getZ(src))
        grade.setXY(i,wallGrade.getX(src),wallGrade.getY(src))
      }
      // A turn only rebases the longitude. During travel, retain every
      // common row and sample only newly exposed rows on the same
      // terrain lattice as the close rings, AGL and collision.
      let j=1,last=direction*cells[0]!
      for(const zone of zones){
        const first=(Math.floor(last/zone.stride)+1)*zone.stride
        for(let i=0;i<zone.rows;i++)cells[j++]=direction*(first+i*zone.stride)
        last=first+(zone.rows-1)*zone.stride
      }
      const keep=new Map<number,Float32Array>()
      for(let row=1;row<widths.length;row++){
        const count=widths[row]!,rowCell=cells[row]!
        let samples=cache.get(rowCell)
        if(!samples||samples.length!==count*3)samples=sampleRow(field,rowCell,count)
        keep.set(rowCell,samples)
        const start=rowStart[row]!
        bedValues.set(samples,3*start)
        bedValues.set(samples.subarray(0,3),3*(start+count))
        for(let i=0;i<=count;i++)position.setXYZ(start+i,i*columns/count,0,rowCell-next)
      }
      cache=keep
      // Derive normals from the resident surface, not four extra terrain
      // queries per point. Respect the signed, nonuniform axial spacing.
      for(let row=1;row<widths.length;row++){
        const count=widths[row]!,start=rowStart[row]!,after=Math.min(row+1,widths.length-1)
        const dx=2*spacing*columns/count,dz=(cells[after]!-cells[row-1]!)*spacing
        for(let i=0;i<=count;i++){
          const left=start+(i?i-1:count-1),right=start+(i===count?1:i+1)
          grade.setXY(start+i,(bedValues[3*right]!-bedValues[3*left]!)/dx,
            (height(after,i/count)-height(row-1,i/count))/dz)
        }
      }
      contourDiagonals(bedValues,contours)
      const sorted=splitCylinderWallIndices(contours,bedValues,land.array as Uint16Array,sea.array as Uint16Array)
      geometry.setDrawRange(0,sorted.landCount)
      waterGeometry.setDrawRange(0,sorted.waterCount)
      for(const attribute of [position,bed,grade,land,sea])attribute.needsUpdate=true
      return changed
    }
    return {grid,direction,update,stats:()=>({changed,vertices,lowReach:cells[0]!*spacing,
      farReach:cells[cells.length-1]!*spacing,bytes:vertices*32+(vertices-widths.length-columns)*12,
      triangles:(geometry.drawRange.count+waterGeometry.drawRange.count)/3}),dispose(){
      cache.clear();geometry.dispose();waterGeometry.dispose()
    }}
  })
}
