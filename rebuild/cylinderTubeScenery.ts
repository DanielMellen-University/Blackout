import * as T from 'three'
import { cylinderMaterials,terrainLayers } from './cylinderMaterials'
import { habitatHorizon,habitatVertex,habitatFragment } from './cylinderTubePaint'
import { cylinderGrain } from './cylinderPaint'
import { cylinderStep } from './cylinderCoordinates'
import type { TubeLattice } from './cylinderTubeSurface'
import type { TubeShore } from './cylinderTubeShore'
import { landLighting } from './cylinderTubeLighting'
import { packTubeOffscreen } from './cylinderTubeDrawPackets'

type TubeSceneryOptions={seaTime?:T.Uniform<number>;reduced?:T.Uniform<boolean>;gridWeight?:(z:number)=>number;translated?:boolean;grain?:T.Texture;shore?:TubeShore;offscreen?:boolean;regional?:boolean;distanceScale?:T.Uniform<number>;directHorizon?:T.Uniform<number>;
  landEdges?:readonly [Float32Array,Float32Array];waterEdges?:readonly [Float32Array,Float32Array]}
export function createTubeScenery(lattice:TubeLattice,options:TubeSceneryOptions={}){
  const scene=new T.Scene(),grain=options.grain??cylinderGrain()
  const {shore}=options,data=shore??lattice
  const chartStart=lattice.stations[0]!*cylinderStep-lattice.chart[1]!*1000
  const observerStation=new T.Uniform(0)
  const packets=options.offscreen&&shore?packTubeOffscreen(lattice,shore):null
  const inward=new T.BufferAttribute(data.inward,3),bed=new T.BufferAttribute(data.bed,3),chart=new T.BufferAttribute(data.chart,2)
  // One normalized byte per vertex. Shore intersections can only occur
  // beyond the dry transition, so appended shore vertices stay at zero.
  const grid=options.regional?new T.BufferAttribute(new Uint8Array(bed.count),1,true):null
  if(grid&&options.gridWeight){
    for(const [j,row] of lattice.stations.entries()){
      const value=Math.round(255*options.gridWeight(row*cylinderStep))
      grid.array.fill(value,j*lattice.span,(j+1)*lattice.span)
    }
  }
  // A box covers the actual warped vertices of each complete axial strip.
  // No assumptions about tube direction, radius, camera, or what's land.
  const boxPoint=new T.Vector3(),view=new T.Frustum(),clip=new T.Matrix4(),placed=new T.Box3()
  const bounds=Array.from({length:lattice.rows-1},(_,row)=>{
    const box=new T.Box3()
    for(const data of [lattice.rock,lattice.water])for(let k=row*lattice.span;k<(row+2)*lattice.span;k++){
      box.expandByPoint(boxPoint.fromArray(data,3*k))
    }
    return box.expandByScalar(shore?.08:.05)
  })
  function offsets(faces:Uint32Array){
    const index=new Uint32Array(lattice.rows)
    let i=0
    for(let row=0;row<index.length;row++){
      while(i<faces.length&&Math.min(faces[i]!,faces[i+1]!,faces[i+2]!)<row*lattice.span)i+=3
      index[row]=i
    }
    return index
  }
  const lighting=options.regional?new T.BufferAttribute(landLighting(lattice,shore),4,true):null
  const make=(sea:boolean)=>{
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(sea?data.water:data.rock,3))
    geometry.setAttribute('inward',inward);geometry.setAttribute('bed',bed);geometry.setAttribute('chart',chart)
    if(grid)geometry.setAttribute('gridWeight',grid)
    geometry.setIndex(new T.BufferAttribute(sea?data.waterFaces:data.landFaces,1))
    if(lighting)geometry.setAttribute('lighting',lighting)
    geometry.computeVertexNormals()
    const n=geometry.getAttribute('normal') as T.BufferAttribute,average=new T.Vector3()
    for(let row=0;row<lattice.rows;row++){
      const a=row*lattice.span,b=a+lattice.columns
      average.set(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize()
      n.setXYZ(a,average.x,average.y,average.z);n.setXYZ(b,average.x,average.y,average.z)
    }
    const edges=sea?options.waterEdges:options.landEdges
    if(edges){
      const last=(lattice.rows-1)*lattice.span
      n.set(edges[0]);n.set(edges[1],3*last)
      if(shore)for(const [i,{a,b,t}]of shore.joins.entries()){
        if(b>=lattice.span&&a<last)continue
        average.set(
          n.getX(a)*(1-t)+n.getX(b)*t,
          n.getY(a)*(1-t)+n.getY(b)*t,
          n.getZ(a)*(1-t)+n.getZ(b)*t
        ).normalize()
        n.setXYZ(shore.baseCount+i,average.x,average.y,average.z)
      }
    }
    const shader=new T.ShaderMaterial({
      side:T.DoubleSide,uniforms:{grain:{value:grain},
        seaTime:options.seaTime??{value:0},reduced:options.reduced??{value:false},
        distanceScale:options.distanceScale??{value:1},
        directHorizon:options.directHorizon??{value:habitatHorizon},observerStation},
      defines:{...(sea?{WATER:1}:{}),...(shore?{JOINED_SHORE:1}:{})},
      vertexShader:`
        attribute vec3 bed,inward;
        attribute vec2 chart;
        varying vec3 point,rockNormal,upDraft,data;
        varying vec2 station;
        ${options.regional?habitatVertex:''}
        void main(){
          ${options.regional?'province(bed.y);connector=gridWeight;':''}
          point=${options.translated?'(modelMatrix*vec4(position,1.)).xyz':'position'};
          rockNormal=normal;upDraft=inward;data=bed;station=chart;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:options.regional?habitatFragment:`
        uniform sampler2D grain;
        varying vec3 point,rockNormal,upDraft,data;
        varying vec2 station;
        float elevation,aridity,waterLevel;
        float fleck(vec2 uv){return texture2D(grain,uv).r-.5;}
        ${cylinderMaterials}
        void main(){
          elevation=data.x;aridity=data.y;waterLevel=data.z;
          float bank=elevation-waterLevel;
          #ifndef JOINED_SHORE
            #ifdef WATER
              if(bank>0.)discard;
            #else
              if(bank<0.)discard;
            #endif
          #endif
          vec3 up=normalize(upDraft),normal=normalize(rockNormal),toEye=cameraPosition-point;
          if(dot(normal,up)<0.)normal=-normal;
          vec3 along=normalize(vec3(up.y,-up.x,.0001));
          float slope=1.-dot(normal,up),dist=length(toEye);
          vec2 mark=vec2(station.x,station.y/1.024);
          ${terrainLayers}
          #ifdef WATER
            float depth=max(0.,-bank);
            vec3 color=mix(vec3(.09,.44,.51),vec3(.044,.225,.375),smoothstep(0.,245.,depth));
            color+=vec3(.11,.17,.18)*(mottle*.45+veins*.22);
            color=mix(color,vec3(.52,.73,.78),.14*pow(1.-clamp(dot(normalize(toEye),up),0.,1.),4.));
          #else
            float cliffs,snow;
            float lee=clamp(.63*dot(normal,along)+.77*normal.z,-.65,.65);
            vec3 color=paintLand(slope,lee,.70,dist,vec3(coarse,mottle,veins),cliffs,snow);
            color*=.57+.47*max(0.,dot(normal,normalize(up*.83+along*.43+vec3(0.,0.,.49))));
          #endif
          vec3 clear=mix(color,vec3(.64,.76,.88),.13*smoothstep(20000.,535000.,dist));
          gl_FragColor=vec4(mix(clear,vec3(.79608,.86275,.92941),smoothstep(1390000.,3250000.,dist)),1.);
        }`
    })
    // Keep the exact stock normal accumulation order. The packed buffer is
    // used only for submission, after normals and material data are final.
    if(packets)geometry.setIndex(new T.BufferAttribute(sea?packets.water:packets.land,1))
    const mesh=new T.Mesh(geometry,shader)
    mesh.frustumCulled=false;scene.add(mesh)
    return mesh
  }
  const land=make(false),water=make(true)
  const byRow=(faces:Uint32Array,perFace?:Uint32Array)=>perFace
    ?Uint32Array.from({length:lattice.rows},(_,row)=>perFace[row*lattice.columns*2]!)
    :offsets(faces)
  const ranges=[
    {mesh:land,rows:byRow(data.landFaces,shore?.landAt),wet:false},
    {mesh:water,rows:byRow(data.waterFaces,shore?.waterAt),wet:true}
  ]
  function select(camera:T.PerspectiveCamera,limited=true,sharedView?:T.Frustum,throughNeck?:(box:T.Box3)=>boolean,station=0){
    observerStation.value=(station-chartStart)/1000
    let first=0,end=bounds.length
    if(limited){
      if(!sharedView){
        camera.updateMatrixWorld()
        view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      }
      const frustum=sharedView??view
      const visible=(box:T.Box3)=>{
        if(!options.translated)return frustum.intersectsBox(box)
        placed.copy(box).translate(scene.position)
        return placed.distanceToPoint(camera.position)<(options.regional?(options.directHorizon?.value??habitatHorizon):3_255_000)&&frustum.intersectsBox(placed)
          &&(!throughNeck||throughNeck(placed))
      }
      while(first<end&&!visible(bounds[first]!))first++
      while(end>first&&!visible(bounds[end-1]!))end--
      if(first<end)packets?.setVisible(first,end,visible)
    }
    for(const {mesh,rows,wet}of ranges){
      let start=rows[first]!,count=rows[end]!-start
      if(limited&&packets&&count>0){
        const alt=packets.range(wet)
        if(alt.count<count){start=alt.start;count=alt.count}
      }
      mesh.visible=count>0;mesh.geometry.setDrawRange(start,count)
    }
  }
  return {scene,select,indexExtraBytes:packets?.extraBytes??0,dispose(){
    for(const m of [land,water]){m.geometry.dispose();m.material.dispose()}
    if(!options.grain)grain.dispose()
  }}
}
