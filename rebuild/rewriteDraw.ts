import {Box3,BufferAttribute,BufferGeometry,Group,Mesh,MeshLambertMaterial,Sphere,Vector3} from 'three'

/** Each draw references the immutable contact vertices. A long triangle is
 * culled by its complete bounds even when it spans several spatial cells. */
export function createForkDraw(geometry:BufferGeometry,material:MeshLambertMaterial){
  const points=geometry.attributes.position!,index=geometry.index!.array,size=512
  const groups=new Map<number,{indices:number[],bounds:Box3}>(),point=new Vector3()
  for(let i=0;i<index.length;i+=3){
    const a=index[i]!,b=index[i+1]!,c=index[i+2]!
    const x=Math.floor((points.getX(a)+points.getX(b)+points.getX(c))/(3*size))
    const y=Math.floor((points.getY(a)+points.getY(b)+points.getY(c))/(3*size))
    const z=Math.floor((points.getZ(a)+points.getZ(b)+points.getZ(c))/(3*size))
    const id=x+32*(y+16*z)
    let batch=groups.get(id)
    if(!batch){batch={indices:[],bounds:new Box3()};groups.set(id,batch)}
    batch.indices.push(a,b,c)
    for(const vertex of [a,b,c])batch.bounds.expandByPoint(point.fromBufferAttribute(points,vertex))
  }
  const group=new Group(),parts:BufferGeometry[]=[]
  // WebGL2 reserves 0xffff for primitive restart. Select the narrow index
  // type only when every shared vertex index is strictly below that value.
  const IndexArray = points.count <= 65535 ? Uint16Array : Uint32Array
  let indexBytes = 0
  for(const {indices,bounds} of groups.values()){
    const part=new BufferGeometry()
    for(const [name,value] of Object.entries(geometry.attributes))part.setAttribute(name,value)
    const elements = new IndexArray(indices)
    part.setIndex(new BufferAttribute(elements,1))
    indexBytes += elements.byteLength
    part.boundingBox=bounds
    // Compute the conservative sphere from this part, without scanning the
    // shared position attribute belonging to every other part.
    const mesh=new Mesh(part,material)
    part.boundingSphere=bounds.getBoundingSphere(new Sphere())
    group.add(mesh);parts.push(part)
  }
  return {group,parts:parts.length,indexBytes,dispose(){for(const part of parts)part.dispose()}}
}
