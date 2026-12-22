import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {createServer} from 'vite'
import {Vector3,CatmullRomCurve3} from 'three'
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
try{
  const load=file=>server.ssrLoadModule('/rebuild/'+file+'.ts')
  const {buildForkMesh}=await load('rewriteForkMesh'),{indexForkSurface}=await load('rewriteContact')
  const {forkStations}=await load('rewriteFork')
  const output='artifacts/terrain/step2-geometry'
  await mkdir(output,{recursive:true})
  function signature(geometry){
    const pos=geometry.attributes.position.array,index=geometry.index.array,n=geometry.attributes.normal.array
    let sum=0,area=0,smallestNormal=Infinity
    const a=new Vector3(),b=new Vector3(),c=new Vector3()
    const bits=new Uint32Array(pos.buffer,pos.byteOffset,pos.length)
    const hash=i=>Math.imul(Math.imul(bits[3*i]^bits[3*i+1],16777619)^bits[3*i+2],16777619)>>>0
    for(let i=0;i<n.length;i+=3)smallestNormal=Math.min(smallestNormal,Math.hypot(n[i],n[i+1],n[i+2]))
    for(let i=0;i<index.length;i+=3){
      const ids=[index[i],index[i+1],index[i+2]]
      a.fromArray(pos,3*ids[0]);b.fromArray(pos,3*ids[1]);c.fromArray(pos,3*ids[2])
      area+=b.sub(a).cross(c.sub(a)).length()/2
      const h=ids.map(hash)
      const j=h.indexOf(Math.min(...h))
      sum=(sum+(Math.imul(Math.imul(h[j],16777619)^h[(j+1)%3],16777619)^h[(j+2)%3]))>>>0
    }
    return {sum,area,smallestNormal,bounds:[geometry.boundingBox.min.toArray(),geometry.boundingBox.max.toArray()]}
  }
  const representation=process.argv[2]??'shells'
  const reverse=process.argv.includes('--reverse')
  const built=buildForkMesh(representation,reverse)
  const {createForkDraw}=await load('rewriteDraw')
  const {MeshLambertMaterial}=await import('three')
  const drawing=createForkDraw(built.geometry,new MeshLambertMaterial())
  const start=performance.now(),surface=indexForkSurface(built.geometry,built.water)
  const indexMs=performance.now()-start
  const samples=[]
  for(const [passage,stations] of Object.entries(forkStations)){
    const curve=new CatmullRomCurve3(stations.map(([x,y,z])=>new Vector3(x,y,z)))
    for(const [i,p] of curve.getSpacedPoints(Math.ceil(curve.getLength()/64)).entries()){
      for(const direction of [[0,-1,0],[0,1,0],[-1,0,0],[1,0,0],[.6,-.8,0]]){
        const hit=surface.cast(p,new Vector3(...direction))
        assert(hit,'Open sky on '+passage+' at '+i)
        samples.push([passage,i,direction,hit.gap,hit.water])
      }
    }
  }
  const summary={...built.metrics,indexMs,peakRssKiB:process.resourceUsage().maxRSS,
    drawIndexBytes:drawing.indexBytes,parts:drawing.parts,faceMaterialBytes:built.water.byteLength,signature:signature(built.geometry),samples}
  console.log(JSON.stringify({...summary,samples:samples.length}))
  await writeFile(output+'/'+representation+(reverse?'-reverse':'')+'.json',JSON.stringify(summary))
}finally{await server.close()}
