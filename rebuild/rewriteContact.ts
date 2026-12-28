import { BufferGeometry, Ray, Triangle, Vector3 } from 'three'

import { packStreamCells } from './streamCells'

const block=64
const key=(x:number,y:number,z:number)=>x+128*(y+64*z)
export function indexForkSurface(geometry:BufferGeometry, water:Uint8Array, packed = false){
  const points=geometry.attributes.position!, index=geometry.index!.array
  const table=new Map<number,number[]>(), triangle=new Triangle(), point=new Vector3(), closest=new Vector3()
  function readTriangle(i:number){
    triangle.a.fromBufferAttribute(points,index[i*3]!)
    triangle.b.fromBufferAttribute(points,index[i*3+1]!)
    triangle.c.fromBufferAttribute(points,index[i*3+2]!)
    return triangle
  }
  for(let i=0;i<water.length;i++){
    const {a,b,c}=readTriangle(i)
    for(let z=Math.floor(Math.min(a.z,b.z,c.z)/block);z<=Math.floor(Math.max(a.z,b.z,c.z)/block);z++)
      for(let y=Math.floor(Math.min(a.y,b.y,c.y)/block);y<=Math.floor(Math.max(a.y,b.y,c.y)/block);y++)
        for(let x=Math.floor(Math.min(a.x,b.x,c.x)/block);x<=Math.floor(Math.max(a.x,b.x,c.x)/block);x++){
          const id=key(x,y,z),list=table.get(id)
          if(list)list.push(i)
          else table.set(id,[i])
        }
  }
  const packedCells = packed ? packStreamCells(table) : undefined
  const cells = packedCells ?? table
  if (packedCells) table.clear()
  function candidates(p:Vector3,r:number,visit:(id:number)=>boolean){
    for(let z=Math.floor((p.z-r)/block);z<=Math.floor((p.z+r)/block);z++)
      for(let y=Math.floor((p.y-r)/block);y<=Math.floor((p.y+r)/block);y++)
        for(let x=Math.floor((p.x-r)/block);x<=Math.floor((p.x+r)/block);x++){
          const list=cells.get(key(x,y,z))
          if(list)for(const id of list)if(visit(id))return true
        }
    return false
  }
  function clear(p:Vector3,r:number){
    return !candidates(p,r,id=>readTriangle(id).closestPointToPoint(p,closest).distanceToSquared(p)<=r*r)
  }
  const ray=new Ray(),down=new Vector3(0,-1,0)
  const bounds=geometry.boundingBox??(geometry.computeBoundingBox(),geometry.boundingBox!)
  function cast(p:Vector3,direction:Vector3){
    ray.set(p,direction)
    const coords=[Math.floor(p.x/block),Math.floor(p.y/block),Math.floor(p.z/block)]
    const dirs=direction.toArray(),origin=p.toArray()
    const steps=dirs.map(Math.sign),stride=dirs.map(v=>v===0?Infinity:block/Math.abs(v))
    const next=dirs.map((v,i)=>v===0?Infinity:((coords[i]!+(v>0?1:0))*block-origin[i]!)/v)
    const limit=bounds.max.distanceTo(bounds.min)+block
    let entry=0
    while(entry<=limit){
      const boundary=Math.min(...next)
      let first=Infinity,material=0,face=-1
      for(const id of cells.get(key(coords[0]!,coords[1]!,coords[2]!))??[]){
        const {a,b,c}=readTriangle(id)
        if(ray.intersectTriangle(a,b,c,false,point)){
          const gap=point.distanceTo(p)
          if(gap<=boundary+1e-7&&gap<first){first=gap;material=water[id]!;face=id}
        }
      }
      if(first<Infinity)return {gap:first,water:Boolean(material),face}
      for(let i=0;i<3;i++)if(next[i]===boundary){
        coords[i]!+=steps[i]!;next[i]!+=stride[i]!
      }
      entry=boundary
    }
    return null
  }
  const below=(p:Vector3)=>cast(p,down)
  const midpoint=new Vector3(),current=new Vector3()
  function sweep(from:Vector3,to:Vector3,r:number){
    midpoint.lerpVectors(from,to,.5)
    const length=from.distanceTo(to),reach=length*.5+r
    let first=Infinity,hit:Vector3|null=null,wet=false,face=-1
    const initial=below(from)
    if(initial&&readTriangle(initial.face).getNormal(point).y<0){
      // An outward crossing below the centre places the start inside rock.
      return {fraction:0,point:from.clone().addScaledVector(down,initial.gap),water:initial.water,face:initial.face}
    }
    candidates(midpoint,reach,id=>{
      const tri=readTriangle(id)
      if(tri.closestPointToPoint(midpoint,closest).distanceToSquared(midpoint)>reach*reach)return false
      function distance(t:number){
        current.lerpVectors(from,to,t)
        return tri.closestPointToPoint(current,closest).distanceToSquared(current)
      }
      // Squared distance to a closed triangle is convex on a segment.
      // Find its minimum before bisecting the first sphere contact.
      let lo=0,hi=Math.min(first,1)
      for(let n=0;n<42;n++){
        const a=(2*lo+hi)/3,b=(lo+2*hi)/3
        if(distance(a)<distance(b))hi=b
        else lo=a
      }
      let t=(lo+hi)/2
      if(distance(t)>r*r){
        t=Math.min(first,1)
        if(distance(t)>r*r)return false
      }
      lo=0;hi=t
      for(let n=0;n<32;n++){
        const m=(lo+hi)/2
        if(distance(m)<=r*r)hi=m
        else lo=m
      }
      if(hi<first){first=hi;distance(hi);hit=closest.clone();wet=Boolean(water[id]);face=id}
      return false
    })
    return hit?{fraction:first,point:hit as Vector3,water:wet,face}:null
  }
  return {below,cast,clear,sweep,cellBytes:packedCells?.bytes ?? 0}
}
