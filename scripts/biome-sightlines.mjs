import {createServer} from 'vite'
import {readFile,writeFile} from 'node:fs/promises'
import {Matrix4, Vector3,Mesh,MeshBasicMaterial,DoubleSide,Raycaster} from 'three'

const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
const material=new MeshBasicMaterial({side:DoubleSide}),meshes=new Map()
try{
  const {streamMesh}=await server.ssrLoadModule('/rebuild/streamMesh.ts')
  const summaries=[]
  for(const mode of ['normal','orbit','cockpit']){
    const folder='artifacts/terrain/step5-flight/islands-'+mode
    const flight=JSON.parse(await readFile(folder+'/flight.json','utf8'))
    const tape=JSON.parse(await readFile('artifacts/terrain/step5-tapes/islands.json','utf8'))
    const brake=tape.tape.find(([,keys])=>keys.split(' ').includes('Space'))[0]
    for(const sample of flight.samples.filter(s=>s.mark&&s.frame<=brake)){
      const camera=new Vector3(...sample.lens.position)
      const vp=new Matrix4().fromArray(sample.lens.projection).multiply(new Matrix4().fromArray(sample.lens.view))
      const targets=[]
      for(const [label,x,y,z] of [['east stack',-1375,-75,10500],['west stack',-1865,-75,10580],['open slot',-1610,-75,10620]]){
        const target=new Vector3(x,y,z),ndc=target.clone().applyMatrix4(vp)
        const distance=target.distanceTo(camera),ray=new Raycaster(camera,target.clone().sub(camera).normalize(),0,distance)
        const slabs=[]
        for(let id=Math.floor(camera.z/512);id<=Math.floor(z/512);id++){
          if(!meshes.has(id)){
            const mesh=new Mesh(streamMesh(219,id,false,true).geometry,material)
            mesh.updateMatrixWorld();meshes.set(id,mesh)
          }
          slabs.push(meshes.get(id))
        }
        const hit=ray.intersectObjects(slabs,false)[0]
        targets.push({label,distance,projected:[(ndc.x+1)*480,(1-ndc.y)*270],inView:Math.abs(ndc.x)<1&&Math.abs(ndc.y)<1&&ndc.z<=1,
          firstHit:hit?.point.toArray()??null,unobstructedToTarget:!hit,hitDistance:hit?.distance??null})
      }
      summaries.push({mode,mark:sample.mark,secondsBeforeBrake:(brake-sample.frame)*.04,targets})
    }
  }
  await writeFile('artifacts/terrain/step5-flight/sightlines.json',JSON.stringify(summaries,null,2))
}finally{for(const m of meshes.values())m.geometry.dispose();material.dispose();await server.close()}
