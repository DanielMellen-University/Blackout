import * as T from 'three'
import { cylinderMaterials,terrainLayers } from './cylinderMaterials'
import { cylinderGrain } from './cylinderPaint'
import type { TubeLattice } from './cylinderTubeSurface'

export function createTubeScenery(lattice:TubeLattice){
  const scene=new T.Scene(),grain=cylinderGrain()
  const inward=new T.BufferAttribute(lattice.inward,3),bed=new T.BufferAttribute(lattice.bed,3),chart=new T.BufferAttribute(lattice.chart,2)
  const make=(sea:boolean)=>{
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(sea?lattice.water:lattice.rock,3))
    geometry.setAttribute('inward',inward);geometry.setAttribute('bed',bed);geometry.setAttribute('chart',chart)
    geometry.setIndex(new T.BufferAttribute(sea?lattice.waterFaces:lattice.landFaces,1))
    geometry.computeVertexNormals()
    const n=geometry.getAttribute('normal'),average=new T.Vector3()
    for(let row=0;row<lattice.rows;row++){
      const a=row*lattice.span,b=a+lattice.columns
      average.set(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize()
      n.setXYZ(a,average.x,average.y,average.z);n.setXYZ(b,average.x,average.y,average.z)
    }
    const shader=new T.ShaderMaterial({
      side:T.DoubleSide,uniforms:{grain:{value:grain}},defines:sea?{WATER:1}:{},
      vertexShader:`
        attribute vec3 bed,inward;
        attribute vec2 chart;
        varying vec3 point,rockNormal,upDraft,data;
        varying vec2 station;
        void main(){
          point=position;rockNormal=normal;upDraft=inward;data=bed;station=chart;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform sampler2D grain;
        varying vec3 point,rockNormal,upDraft,data;
        varying vec2 station;
        float elevation,aridity,waterLevel;
        float fleck(vec2 uv){return texture2D(grain,uv).r-.5;}
        ${cylinderMaterials}
        void main(){
          elevation=data.x;aridity=data.y;waterLevel=data.z;
          float bank=elevation-waterLevel;
          #ifdef WATER
            if(bank>0.)discard;
          #else
            if(bank<0.)discard;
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
    const mesh=new T.Mesh(geometry,shader)
    mesh.frustumCulled=false;scene.add(mesh)
    return mesh
  }
  const land=make(false),water=make(true)
  return {scene,dispose(){
    for(const m of [land,water]){m.geometry.dispose();m.material.dispose()}
    grain.dispose()
  }}
}
