import * as T from 'three'
import { circumference, cylinderRadius } from './cylinderCoordinates'
import type { CylinderGrid } from './cylinderClipmap'

export function cylinderGrain(){
  const n=128,data=new Uint8Array(n*n)
  let s=0x5d811aaf
  for(let i=0;i<data.length;i++){
    s=(Math.imul(s,1664525)+1013904223)>>>0
    data[i]=s>>>24
  }
  const map=new T.DataTexture(data,n,n,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

export function createCylinderPaint(){
  const origin={value:new T.Vector3()}, clock={value:0},grain={value:cylinderGrain()}
  const tone={value:new T.Vector2()}
  const zenith={value:new T.Color(.32,.56,.85)}, haze={value:new T.Color(.67,.78,.90)}
  const sky=new T.Mesh(new T.SphereGeometry(105000,24,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{zenith,haze},
    vertexShader:`
      varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      uniform vec3 zenith,haze;
      varying vec3 ray;
      void main(){
        vec3 d=normalize(ray);
        float sky=mix(.15,1.,smoothstep(-.48,.79,d.y));
        float amber=pow(max(0.,dot(d,normalize(vec3(-.65,.25,.69)))),9.);
        gl_FragColor=vec4(mix(haze,zenith,sky)+vec3(.15,.069,.018)*amber,1.);
      }
    `
  }))
  sky.renderOrder=-20
  sky.frustumCulled=false

  const context=`
    uniform vec3 origin, haze, zenith;
    uniform sampler2D grain;
    uniform vec2 tone;
    uniform float clock;
    varying vec3 world;
    varying vec2 mark;
    varying float elevation,aridity;
    const float R=${cylinderRadius.toFixed(1)};
    vec3 radial(){return normalize(vec3(-world.x,R-origin.y-world.y,0.));}
    vec3 sun(){return normalize(vec3(-.48+.28*tone.x,.62,.57+.29*tone.y));}
    float fleck(vec2 t){return texture2D(grain,t).r-.5;}
    vec3 air(vec3 rgb){
      vec3 ray=world-cameraPosition;
      float d=length(ray);
      float aerial=1.-exp(-d*0.000011);
      float mist=smoothstep(3500.,42000.,d)*(1.-smoothstep(450.,5700.,elevation))*.22;
      float high=smoothstep(-.04,.74,normalize(ray).y);
      vec3 tint=mix(haze,mix(zenith,haze,.54),.48*high);
      rgb=mix(rgb,tint,min(.91,aerial*.82+mist));
      float outer=smoothstep(124000.,204000.,abs(world.z));
      vec3 sky=mix(haze,zenith,mix(.15,1.,smoothstep(-.48,.79,normalize(ray).y)));
      return mix(rgb,sky,outer);
    }
  `
  function surface(grid:CylinderGrid,water:boolean,far:boolean){
    const material=new T.ShaderMaterial({
      uniforms:{offset:{value:grid.offset},spacing:{value:grid.spacing},origin,clock,grain,tone,zenith,haze},
      defines:{...(water?{WATER:1}:{}),...(far?{WALL:1}:{})},
      side:T.DoubleSide,
      vertexShader:`
        attribute vec4 bed;
        uniform vec2 offset;
        uniform vec3 origin;
        uniform float spacing;
        varying vec3 world;
        varying vec2 mark;
        varying float elevation,aridity;
        const float R=${cylinderRadius.toFixed(1)}, C=${circumference.toFixed(6)};
        void main(){
          vec2 uv=offset+position.xz*spacing;
          // Keep detail fixed to the surface, including at the wrap.
          mark=vec2((uv.x+origin.x)/C,(uv.y+origin.z)/1024.);
          elevation=bed.x; aridity=bed.y;
          #ifdef WATER
            float r=R-bed.w;
          #else
            uv.x+=bed.z;
            float r=R-elevation;
          #endif
          float angle=uv.x/R;
          world=vec3(r*sin(angle),R-origin.y-r*cos(angle),uv.y);
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }
      `,
      fragmentShader:context+(water?`
        void main(){
          if(elevation>0.)discard;
          vec3 up=radial();
          vec3 look=normalize(cameraPosition-world);
          float view=1.-max(.0,dot(look,up));
          float depth=max(0.,-elevation);
          float wash=fleck(mark*vec2(540.,3.)+clock*vec2(.018,-.011));
          float lap=fleck(mark*vec2(2760.,15.)+clock*vec2(-.023,.04));
          float coast=1.-smoothstep(1.,62.+30.*wash,depth);
          vec3 sea=mix(vec3(.043,.149,.294),vec3(.071,.76,.75),coast);
          vec3 spec=vec3(.28,.49,.58)*pow(view,3.);
          float g=pow(max(.0,dot(reflect(-sun(),up),look)),94.);
          float reef=(1.-smoothstep(1.6,4.9,abs(depth-5.8+5.3*wash)))
            *smoothstep(-.29,.2,lap);
          float foam=(1.-smoothstep(.45,2.6,depth))*smoothstep(-.34,.17,wash+.4*lap);
          vec3 color=sea+spec*.35+vec3(.56,.43,.27)*g+vec3(.11,.18,.19)*wash;
          color=mix(color,vec3(.78,.94,.88),max(.64*reef,foam)*(.9-.27*view));
          gl_FragColor=vec4(air(color),1.);
        }
      `:`
        void main(){
          if(elevation<0.)discard;
          vec3 up=radial();
          vec3 face=normalize(cross(dFdx(world),dFdy(world)));
          if(dot(face,up)<0.)face=-face;
          float slope=1.-dot(face,up);
          float coarse=fleck(mark*vec2(144.,1.));
          float mottle=fleck(mark*vec2(880.,3.)+vec2(.21,.79));
          float grain=fleck(mark*vec2(4576.,11.));
          float warm=smoothstep(.48,.84,aridity+coarse*.16);
          vec3 soil=mix(vec3(.31,.50,.335),vec3(.72,.51,.28),warm);
          soil=mix(soil,mix(vec3(.185,.382,.294),vec3(.68,.68,.35),warm),smoothstep(-.40,.32,coarse+.18*mottle)*.79);
          vec3 stone=mix(vec3(.35,.39,.47),vec3(.60,.38,.28),warm);
          float layers=.5+.5*sin(elevation*.065+9.*coarse+4.*mottle);
          stone=mix(stone,stone*.76+vec3(.08,.047,.042),layers*.61);
          float cliffs=smoothstep(.09,.43,slope+.085*mottle);
          vec3 color=mix(soil,stone,cliffs);
          float sand=1.-smoothstep(5.,28.,elevation+13.*coarse);
          color=mix(color,vec3(.83,.70,.46)+vec3(.22,.16,.076)*mottle,sand);
          float snowline=mix(2670.,4910.,warm)+540.*coarse+290.*mottle;
          float snow=smoothstep(-130.,430.,elevation-snowline)*(1.-smoothstep(.22,.71,slope+.095*mottle));
          color=mix(color,mix(vec3(.70,.79,.85),vec3(.94,.92,.87),.38+.38*coarse),snow);
          float shines=dot(face,sun());
          float light=.69+.24*smoothstep(-.17,.17,shines)+.14*smoothstep(.48,.71,shines);
          color=color*light+vec3(.03,.052,.089)*(1.-smoothstep(-.16,.55,shines));
          #ifndef WALL
            color*=1.+grain*.11+mottle*.13;
          #endif
          gl_FragColor=vec4(air(color),1.);
        }
      `)
    })
    const mesh=new T.Mesh(grid.geometry,material)
    mesh.frustumCulled=false
    return mesh
  }
  function seed(next:number){
    tone.value.set(.8*Math.sin(next*.003569),.72*Math.cos(next*.004901))
    zenith.value.setRGB(.28+tone.value.y*.045,.51+tone.value.y*.035,.81+tone.value.x*.04)
    haze.value.setRGB(.70+tone.value.x*.039,.79+tone.value.y*.046,.91+tone.value.y*.025)
  }
  return {surface,sky,seed,clock,origin,dispose(){sky.geometry.dispose();sky.material.dispose();grain.value.dispose()}}
}
