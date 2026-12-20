import { Box3, Plane, Ray, Triangle, Vector3 } from 'three'
import { circumference,cylinderColumns,cylinderRadius,cylinderStep } from './cylinderCoordinates'
import { tubePoint,type createTubeProfile,type TubeVector } from './cylinderTubeProfile'
import type { TubeShore } from './cylinderTubeShore'
import type { TerrainQuery } from './terrainQuery'

export type TubeProfile=ReturnType<typeof createTubeProfile>
export type TubeSampler={gridWeight?:(z:number)=>number;renderSample:(i:number,j:number,out:Float32Array,k:number)=>void}
type FaceWriter=(a:number,b:number,c:number)=>void
const signedBed=(bed:Float32Array)=>(i:number)=>bed[3*i]!-bed[3*i+2]!
function faceReader(span:number,rows:number,stitch:readonly [boolean,boolean]){
  return (j:number,i:number,write:FaceWriter)=>{
    const a=j*span+i,b=a+1,c=a+span
    // At a 2:1 transition the sparse neighbor owns the boundary. Only
    // even vertices participate there; these are canonical shared samples,
    // not fine vertices that merely approximate a coarse edge.
    if(j===0&&stitch[0]){
      if(i%2===0){write(a,c,c+1);write(a,c+1,a+2)}
      else{write(b,c,c+1);write(-1,-1,-1)}
    }else if(j===rows-2&&stitch[1]){
      if(i%2===0){write(a,c,b);write(b,c,c+2)}
      else{write(a,c+1,b);write(-1,-1,-1)}
    }else{write(a,c,b);write(b,c,c+1)}
  }
}

/** Static survey mesh. The browser and contact solver share these exact buffers. */
export function buildTubeLattice(profile:TubeProfile,field:TubeSampler,stations:readonly number[],
  columns:number,origin:TubeVector,originStation:number,quantum=0,stitch:readonly [boolean,boolean]=[false,false]){
  if(!Number.isInteger(columns)||columns<8||cylinderColumns%columns||stations.length<2
    ||stations.some((s,i)=>!Number.isInteger(s)||i>0&&s<=stations[i-1]!))throw new RangeError('Invalid tube survey lattice')
  const span=columns+1,rows=stations.length,n=span*rows
  const rock=new Float32Array(n*3),water=new Float32Array(n*3),bed=new Float32Array(n*3)
  const inward=new Float32Array(n*3),chart=new Float32Array(n*2)
  const landFaces:number[]=[],waterFaces:number[]=[]
  function put(dst:Float32Array,k:number,world:TubeVector){
    for(let i=0;i<3;i++){
      const v=world[i]!
      dst[k+i]=(quantum?Math.round(v/quantum)*quantum:v)-origin[i]!
    }
  }
  for(const [j,row]of stations.entries()){
    const station=row*cylinderStep,section=profile.section(station)
    for(let i=0;i<span;i++){
      const v=j*span+i,k=v*3,theta=2*Math.PI*(i%columns)/columns
      if(i===columns)bed.set(bed.subarray(j*span*3,j*span*3+3),k)
      else field.renderSample(i*cylinderColumns/columns,row,bed,k)
      put(rock,k,tubePoint(section,theta,bed[k]!))
      put(water,k,tubePoint(section,theta,bed[k+2]!))
      const s=Math.sin(theta),c=Math.cos(theta)
      for(let h=0;h<3;h++)inward[k+h]=-section.down[h]!*c-section.right[h]!*s
      chart[2*v]=i/columns;chart[2*v+1]=(station-originStation)/1000
    }
  }
  const signed=signedBed(bed),faces=faceReader(span,rows,stitch)
  function tri(a:number,b:number,c:number){
    if(a<0)return
    const x=signed(a),y=signed(b),z=signed(c)
    if(Math.max(x,y,z)>=0)landFaces.push(a,b,c)
    if(Math.min(x,y,z)<=0)waterFaces.push(a,b,c)
  }
  for(let j=0;j<rows-1;j++)for(let i=0;i<columns;i++)faces(j,i,tri)
  return {rock,water,bed,inward,chart,columns,rows,span,stations,origin,signed,faces,stitch,
    landFaces:Uint32Array.from(landFaces),waterFaces:Uint32Array.from(waterFaces)}
}
export type TubeLattice=ReturnType<typeof buildTubeLattice>
export type TubeLatticeData=Omit<TubeLattice,'signed'|'faces'>
export function restoreTubeLattice(data:TubeLatticeData):TubeLattice{
  return {...data,signed:signedBed(data.bed),faces:faceReader(data.span,data.rows,data.stitch)}
}

type Bounds={box:Box3;cells?:Box3[];x0:number;x1:number;z0:number;z1:number;children?:readonly [Bounds,Bounds]}
const vertex=(dst:Vector3,a:Float32Array,i:number)=>dst.set(a[3*i]!,a[3*i+1]!,a[3*i+2]!)
export function createTubeSurface(profile:TubeProfile,lattice:TubeLattice,shore?:TubeShore){
  const {span,rock,water,origin,signed}=lattice
  const scratch=new Vector3()
  function partition(x0:number,x1:number,z0:number,z1:number):Bounds{
    const box=new Box3(),n:Bounds={box,x0,x1,z0,z1},dx=x1-x0,dz=z1-z0
    if(dx*dz<=15){
      const fan=(z0===0&&lattice.stitch[0])||(z1===lattice.rows-1&&lattice.stitch[1])
      const upper=Math.min(lattice.columns,x1+(fan?1:0))
      for(let j=z0;j<=z1;j++)for(let i=x0;i<=upper;i++){
        const k=j*span+i;box.expandByPoint(vertex(scratch,rock,k));box.expandByPoint(vertex(scratch,water,k))
      }
    }else if(dx>=dz){
      const mid=(x0+x1)>>>1
      n.children=[partition(x0,mid,z0,z1),partition(mid,x1,z0,z1)]
    }else{
      const mid=(z0+z1)>>>1
      n.children=[partition(x0,x1,z0,mid),partition(x0,x1,mid,z1)]
    }
    if(n.children)box.union(n.children[0].box).union(n.children[1].box)
    // A quantized shore join can sit just outside its original edge.
    box.expandByScalar(shore?shore.rounding+.001:.00001)
    return n
  }
  const root=partition(0,lattice.columns,0,lattice.rows-1)
  const ray=new Ray(),A=new Vector3(),B=new Vector3(),C=new Vector3(),hit=new Vector3(),boxHit=new Vector3(),weights=new Vector3(),best=new Vector3(),probe=new Vector3()
  const candidate=new Triangle(A,B,C),closest=new Vector3(),plane=new Plane()
  let edgeRetry=false
  let nearest=0,wet=false,triangle:[number,number,number]=[0,0,0]
  let bary:TubeVector=[1,0,0]
  function test(i:number,j:number,k:number,a:Float32Array,sea:boolean,unclipped:boolean){
    const x=unclipped?0:signed(i),y=unclipped?0:signed(j),z=unclipped?0:signed(k)
    if(!unclipped&&(sea?Math.min(x,y,z)>0:Math.max(x,y,z)<0))return
    vertex(A,a,i);vertex(B,a,j);vertex(C,a,k)
    if(edgeRetry){
      if(!ray.intersectPlane(plane.setFromCoplanarPoints(A,B,C),hit))return
    }else if(!ray.intersectTriangle(A,B,C,false,hit))return
    const distance=hit.distanceToSquared(ray.origin)
    if(distance>=nearest)return
    if(!Triangle.getBarycoord(hit,A,B,C,weights))return
    if(edgeRetry&&Math.min(weights.x,weights.y,weights.z)<-1e-10)return
    const side=weights.x*x+weights.y*y+weights.z*z
    // Exactly the same interpolated wet/dry test as the material.
    if(!unclipped&&(sea?side>1e-7:side< -1e-7))return
    nearest=distance;wet=sea;best.copy(hit);triangle=[i,j,k];bary=[weights.x,weights.y,weights.z]
  }
  function joinedFace(i:number){
    const s=shore!
    for(let j=s.landAt[i]!;j<s.landAt[i+1]!;j+=3)test(s.landFaces[j]!,s.landFaces[j+1]!,s.landFaces[j+2]!,s.rock,false,true)
    for(let j=s.waterAt[i]!;j<s.waterAt[i+1]!;j+=3)test(s.waterFaces[j]!,s.waterFaces[j+1]!,s.waterFaces[j+2]!,s.water,true,true)
  }
  // A leaf spans several kilometres. Build tighter boxes only where
  // exact hull rays actually land. Keep original cell and triangle order.
  function cellBoxes(n:Bounds){
    if(n.cells)return n.cells
    const cells:Box3[]=[]
    const s=shore!
    for(let j=n.z0;j<n.z1;j++)for(let i=n.x0;i<n.x1;i++){
      const face=(j*lattice.columns+i)*2,box=new Box3()
      for(let k=s.landAt[face]!;k<s.landAt[face+2]!;k++)
        box.expandByPoint(vertex(scratch,s.rock,s.landFaces[k]!))
      for(let k=s.waterAt[face]!;k<s.waterAt[face+2]!;k++)
        box.expandByPoint(vertex(scratch,s.water,s.waterFaces[k]!))
      cells.push(box.expandByScalar(.06))
    }
    return n.cells=cells
  }
  function visit(n:Bounds,bare:boolean){
    if(!ray.intersectBox(n.box,boxHit))return
    if(!n.box.containsPoint(ray.origin)&&boxHit.distanceToSquared(ray.origin)>nearest)return
    if(n.children){visit(n.children[0],bare);visit(n.children[1],bare);return}
    const cells=shore&&!bare?cellBoxes(n):null
    let index=0
    for(let j=n.z0;j<n.z1;j++)for(let i=n.x0;i<n.x1;i++){
      if(cells){
        if(!ray.intersectsBox(cells[index++]!))continue
        const n=(j*lattice.columns+i)*2
        joinedFace(n);joinedFace(n+1);continue
      }
      lattice.faces(j,i,(a,b,c)=>{
        if(a<0)return
        test(a,b,c,rock,false,bare)
        if(!bare)test(a,b,c,water,true,false)
      })
    }
  }
  const min=lattice.stations[0]!*cylinderStep,max=lattice.stations.at(-1)!*cylinderStep
  function cast(u:number,z:number,bare=false,halo=0){
    if(z<min-halo||z>max+halo)return null
    const section=profile.section(z),theta=u/circumference*2*Math.PI,c=Math.cos(theta),s=Math.sin(theta)
    ray.origin.set(section.center[0]-origin[0],section.center[1]-origin[1],section.center[2]-origin[2])
    ray.direction.set(section.down[0]*c+section.right[0]*s,section.down[1]*c+section.right[1]*s,
      section.down[2]*c+section.right[2]*s).normalize()
    nearest=Infinity;visit(root,bare)
    // At an exactly coplanar station cut both adjacent triangles can
    // reject a shared edge by roundoff. Retry those same drawn faces
    // with a sub-millimetre barycentric tolerance, on the original ray.
    if(shore&&!Number.isFinite(nearest)){
      edgeRetry=true;visit(root,bare);edgeRetry=false
    }
    if(!Number.isFinite(nearest))return null
    return {height:section.radius-Math.sqrt(nearest),water:wet,point:best.toArray(),triangle,bary}
  }
  let lu=NaN,lz=NaN,last:NonNullable<ReturnType<typeof cast>>
  function ground(u:number,z:number){
    if(u!==lu||z!==lz){
      const result=cast(u,z)
      if(result===null)throw new RangeError('No drawn surface at this flight position.')
      lu=u;lz=z;last=result
    }
    return last
  }
  let possibleLeaf=false
  function nearFace(i:number,j:number,k:number,positions:Float32Array,reachSq:number){
    if(i<0)return false
    vertex(A,positions,i);vertex(B,positions,j);vertex(C,positions,k)
    candidate.closestPointToPoint(probe,closest)
    // A degenerate or non-finite result cannot prove clearance.
    return !(probe.distanceToSquared(closest)>reachSq)
  }
  function any(n:Bounds,reach:number,reachSq:number):boolean{
    if(n.box.distanceToPoint(probe)>reach)return false
    if(n.children)return any(n.children[0],reach,reachSq)||any(n.children[1],reach,reachSq)
    // An axial/angle leaf can span kilometres. Its box includes lower
    // neighboring slopes and even submerged bed, not a solid obstacle.
    // Only the exact submitted surface can veto this cheap sphere check.
    possibleLeaf=true
    const cells=shore?cellBoxes(n):null
    let index=0
    for(let j=n.z0;j<n.z1;j++)for(let i=n.x0;i<n.x1;i++){
      if(shore){
        if(cells![index++]!.distanceToPoint(probe)>reach)continue
        const face=(j*lattice.columns+i)*2,end=face+2
        const land=shore.landFaces,wet=shore.waterFaces
        for(let k=shore.landAt[face]!;k<shore.landAt[end]!;k+=3)
          if(nearFace(land[k]!,land[k+1]!,land[k+2]!,shore.rock,reachSq))return true
        for(let k=shore.waterAt[face]!;k<shore.waterAt[end]!;k+=3)
          if(nearFace(wet[k]!,wet[k+1]!,wet[k+2]!,shore.water,reachSq))return true
      }else{
        let close=false
        lattice.faces(j,i,(a,b,c)=>{
          if(a>=0&&!close)close=nearFace(a,b,c,rock,reachSq)||nearFace(a,b,c,water,reachSq)
        })
        if(close)return true
      }
    }
    return false
  }
  // A streamed surface owns its immutable mesh and its own certificate.
  // A smaller sphere strictly contained in air is also clear. Test the
  // actual projected centre each time, including through bends.
  const clearCenter=new Vector3()
  let clearRadius=0
  function clearSphere(u:number,h:number,z:number,radius:number){
    possibleLeaf=false
    if(any(root,radius,radius*radius))return false
    if(!possibleLeaf)return true
    const center=cast(u,z)
    return center!==null&&h>center.height+.02
  }
  const terrain:TerrainQuery={
    height(u,z){return cast(u,z,true)?.height??ground(u,z).height},
    surface:(u,z)=>ground(u,z).height,
    agl:(u,h,z)=>h-ground(u,z).height,
    isWater:(u,z)=>ground(u,z).water,
    sampleMany(pairs,output){
      if(pairs.length%2||pairs.length/2>output.length)throw new RangeError('Expected x,z pairs and enough output')
      for(let i=0;i<pairs.length;i+=2)output[i/2]=ground(pairs[i]!,pairs[i+1]!).height
    },
    clearsHull(u,h,z,reach){
      if(z-reach<min||z+reach>max||reach<0)return false
      const world=tubePoint(profile.section(z),u/cylinderRadius,h)
      probe.set(world[0]-origin[0],world[1]-origin[1],world[2]-origin[2])
      const padded=reach+.08
      if(shore&&padded<32){
        const spare=clearRadius-padded
        if(spare>0&&probe.distanceToSquared(clearCenter)<spare*spare)return true
        // Amortize the two-metre samples, never crossing a tile rim.
        // Failure of the larger test says nothing about the real hull.
        const radius=128
        if(z-radius>=min&&z+radius<=max&&clearSphere(u,h,z,radius)){
          clearCenter.copy(probe)
          clearRadius=radius
          return true
        }
      }
      return clearSphere(u,h,z,padded)
    }
  }
  return {cast,terrain}
}
