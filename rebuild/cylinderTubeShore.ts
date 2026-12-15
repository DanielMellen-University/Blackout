import type { TubeLattice } from './cylinderTubeSurface'

/** Explicit common shoreline for the streamed survey's unusually coarse cells. */
export function joinTubeShore(lattice:TubeLattice,quantum:number){
  const {columns,rows,span,origin,signed}=lattice
  const baseCount=lattice.bed.length/3,joins:{a:number;b:number;t:number}[]=[]
  const byEdge=new Map<number,number>(),land:number[]=[],water:number[]=[]
  const count=(rows-1)*columns*2,landAt=new Uint32Array(count+1),waterAt=new Uint32Array(count+1)
  function join(a:number,b:number){
    if(a>b)[a,b]=[b,a]
    const key=a*baseCount+b,old=byEdge.get(key)
    if(old!==undefined)return old
    const x=signed(a),y=signed(b),id=baseCount+joins.length
    joins.push({a,b,t:x/(x-y)});byEdge.set(key,id)
    return id
  }
  function cut(v:readonly number[],sea:boolean,dst:number[]){
    const polygon:number[]=[]
    for(let k=0;k<3;k++){
      const i=v[k]!,j=v[(k+1)%3]!,s=signed(i),e=signed(j)
      if(sea?s<=0:s>=0)polygon.push(i)
      if(s*e<0)polygon.push(join(i,j))
    }
    for(let k=2;k<polygon.length;k++)dst.push(polygon[0]!,polygon[k-1]!,polygon[k]!)
  }
  let f=0
  function face(a:number,b:number,c:number){
    const x=signed(a),y=signed(b),z=signed(c)
    landAt[f]=land.length;waterAt[f]=water.length;f++
    if(Math.min(x,y,z)>=0)land.push(a,b,c)
    else if(Math.max(x,y,z)<=0)water.push(a,b,c)
    else{
      const vertices=[a,b,c]
      cut(vertices,false,land);cut(vertices,true,water)
    }
  }
  for(let j=0;j<rows-1;j++)for(let i=0;i<columns;i++){
    const a=j*span+i,b=a+1,c=a+span
    face(a,c,b);face(b,c,c+1)
  }
  landAt[f]=land.length;waterAt[f]=water.length
  const size=baseCount+joins.length
  function extended(input:Float32Array,width:number){
    const dst=new Float32Array(size*width)
    dst.set(input)
    return dst
  }
  const rock=extended(lattice.rock,3),wet=extended(lattice.water,3),bed=extended(lattice.bed,3)
  const inward=extended(lattice.inward,3),chart=extended(lattice.chart,2)
  for(const [i,{a,b,t}]of joins.entries()){
    const k=(i+baseCount)*3
    const mix=(array:Float32Array,width:number,axis:number)=>array[a*width+axis]!*(1-t)+array[b*width+axis]!*t
    for(let axis=0;axis<3;axis++){
      // One position on the actual water chord, shared by both surfaces.
      // Quantize in absolute space so neighboring tiles agree exactly.
      const p=origin[axis]!,source=lattice.water
      const world=(source[a*3+axis]!+p)*(1-t)+(source[b*3+axis]!+p)*t
      rock[k+axis]=wet[k+axis]=Math.round(world/quantum)*quantum-p
      inward[k+axis]=mix(lattice.inward,3,axis)
    }
    bed[k]=bed[k+2]=mix(lattice.bed,3,2);bed[k+1]=mix(lattice.bed,3,1)
    for(let axis=0;axis<2;axis++)chart[(i+baseCount)*2+axis]=mix(lattice.chart,2,axis)
  }
  return {rock,water:wet,bed,inward,chart,joins,baseCount,landAt,waterAt,
    landFaces:Uint32Array.from(land),waterFaces:Uint32Array.from(water)}
}
export type TubeShore=ReturnType<typeof joinTubeShore>
