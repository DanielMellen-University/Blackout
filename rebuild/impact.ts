import * as T from 'three'

// Shared billboards, animated from the instant of contact. No particles
// are spawned or integrated in the flight loop.
export function makeImpact(scene:T.Scene) {
  const group=new T.Group()
  group.visible=false
  scene.add(group)
  const age={value:0}, water={value:false}
  const camera=new T.PerspectiveCamera(57,1,.2,30000)
  function layer(count:number,kind:number){
    const geometry=new T.InstancedBufferGeometry()
    const quad=new T.PlaneGeometry(1,1)
    geometry.index=quad.index
    geometry.setAttribute('position',quad.attributes.position!)
    geometry.instanceCount=count
    const material=new T.ShaderMaterial({
      uniforms:{age,water},defines:{KIND:kind},transparent:true,depthWrite:false,

      vertexShader:`
        uniform float age;
        uniform bool water;
        varying vec2 q;
        varying float seed,life;
        float hash(float n){return fract(sin(n*77.3+11.)*4375.31);}
        void main(){
          float i=float(gl_InstanceID);
          seed=hash(i+2.);
          float a=i*2.39996;
          float t=max(0.,age-.13*seed);
          float h=hash(i+130.);
          float u=hash(i+190.);
          vec3 dir=vec3(cos(a),0.,sin(a));
          float spread=1.-exp(-3.8*t);
          vec3 pos;
          vec2 size;
          #if KIND==0
            // Billowing smoke or suspended mist
            pos=dir*(2.+10.*h)*spread;
            pos.y=(1.+(water?10.:15.)*u)*spread+t*(water?2.:6.);
            size=vec2((5.+8.*seed)*(.25+spread+t*.35));
            if(water){
              pos.y=1.+spread*(.3+u*2.);
              size*=vec2(.97,.46);
            }
            life=smoothstep(0.,.17,t)*(1.-smoothstep(1.,1.7,t));
          #elif KIND==1
            // Incandescent pockets, or the brief flash below the spray
            pos=dir*(1.+10.*h)*spread;
            pos.y=(1.+u*12.)*spread;
            if(water){
              float jet=spread*max(0.,1.-pow(t*.79,3.));
              pos=dir*(3.+h*7.)*spread;
              pos.y=(3.+u*8.)*jet;
              size=vec2(3.+seed*4.,(9.+u*20.)*jet);
              if(i>13.5){pos=vec3(0.,13.*jet,0.);size=vec2(8.,34.*jet);}
            }else{
              // The round flame size must not replace the tall water plume.
              size=vec2((5.+seed*9.)*(.18+spread));
            }
            life=1.-smoothstep(water?.64:.42,water?1.36:.84+u*.36,t);
          #else
            // Droplets and incandescent fragments follow diverging arcs.
            float band=mod(i,water?27.:64.);
            a=band*2.39996+.14*(u-.5);
            dir=vec3(cos(a),0.,sin(a));
            float v=(water?46.:32.)*(.24+.76*hash(band))*(.3+.7*h);
            float lateral=(water?24.:39.)*(.16+hash(band+51.))*(.4+.6*h);
            pos=dir*lateral*t;
            pos.y=.4+t*(v-22.*t);
            size=water?vec2(.23+.65*seed,.45+1.5*h):vec2(.19+.26*u,.55+2.8*h);
            life=(1.-smoothstep(.48,1.6,t))*smoothstep(-.1,.4,pos.y);
          #endif
          #if KIND==1
            size*=sqrt(life);
            #endif
            q=position.xy*2.;
          vec4 center=modelViewMatrix*vec4(pos,1.);
          vec2 offset=position.xy*size;
          #if KIND==1
            if(water)offset.x+=q.y*(mat3(modelViewMatrix)*pos).x*.48;
          #endif
          #if KIND==2
            vec2 along=normalize((mat3(modelViewMatrix)*(dir*lateral+vec3(0.,v-44.*t,0.))).xy+vec2(.001));
            offset=mat2(along.y,-along.x,along.x,along.y)*offset;
          #endif
          center.xy+=offset;
          gl_Position=projectionMatrix*center;
        }`,
      fragmentShader:`
        varying vec2 q;
        varying float seed,life;
        uniform bool water;
        uniform float age;
        void main(){
          float r=length(q);
          if(r>1.||life<=0.) discard;
          #if KIND==2
            // Tapered embers and white-tipped droplets.
            float width=water?length(vec2(q.x*(1.+.42*q.y),q.y)):abs(q.x)+abs(q.y);
            vec3 col=water?vec3(.32,.81,1.):vec3(1.,.31,.04);
            col=mix(col,water?vec3(1.):vec3(1.,.97,.51),1.-smoothstep(.46,.61,width-.35*q.y));
            gl_FragColor=vec4(col,life*(1.-smoothstep(.68,.95,width)));
          #else
            // Scalloped edges and offset highlights give each lobed puff
            // a drawn silhouette without a screen-space outline pass.
            float a=atan(q.y,q.x)+seed*12.+age*.7;
            float edge=r+.065*sin(a*5.+sin(a*3.))+.025*cos(a*9.);
            float shade=edge-.30*q.y+.16*q.x;
            #if KIND==1
              if(water){
                edge=length(vec2(q.x*(1.-.25*q.y),q.y))+.055*sin(5.*a);
                shade=edge-.5*q.y+.26*q.x;
              }
            #endif
            vec3 ink=water?vec3(.035,.29,.51):vec3(.13,.065,.12);
            #if KIND==0
              vec3 col=water?vec3(.08,.58,.83):vec3(.25,.21,.29);
              col=mix(col,water?vec3(.47,.88,.99):vec3(.43,.36,.43),1.-smoothstep(.57,.61,shade));
              col=mix(col,water?vec3(.93,1.,1.):vec3(.67,.52,.48),smoothstep(.47,.52,q.y-.1*q.x));
            #else
              vec3 col=water?vec3(.11,.65,.91):vec3(.92,.15,.035);
              col=mix(col,water?vec3(.58,.93,1.):vec3(1.,.49,.035),1.-smoothstep(.65,.69,shade));
              col=mix(col,water?vec3(1.):vec3(1.,.88,.18),1.-smoothstep(.41,.46,shade));
              col=mix(col,vec3(1.,1.,.9),1.-smoothstep(.15,.21,shade));
              ink=water?vec3(.055,.44,.7):vec3(.64,.065,.03);
            #endif
            col=mix(col,ink,smoothstep(.78,.82,edge));
            gl_FragColor=vec4(col,smoothstep(.0,.28,life)*(1.-smoothstep(.845,.88,edge)));
          #endif
        }`
    })
    const mesh=new T.Mesh(geometry,material)
    mesh.frustumCulled=false
    mesh.renderOrder=10+kind
    group.add(mesh)
  }
  layer(22,0)
  layer(15,1)
  layer(170,2)
  const ring=new T.Mesh(new T.RingGeometry(.62,1,128),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{age},
    vertexShader:`
      varying vec2 plane;
      void main(){
        plane=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 plane;
      uniform float age;
      void main(){
        float a=atan(plane.y,plane.x);
        float waves=sin(19.*a+age*3.)+.65*sin(47.*a)+.45*sin(95.*a-age*4.);
        float r=length(plane)+.014*waves;
        float crest=(1.-smoothstep(.023,.035,abs(r-.92)))+.38*exp(-abs(r-.76)*63.);
        float foam=.5+.5*sin(plane.x*450.+sin(plane.y*321.)*4.);
        gl_FragColor=vec4(.72,.94,1.,(crest+.17*foam*smoothstep(.66,.87,r)*(1.-smoothstep(.9,.97,r)))*exp(-age*1.55));
      }`
  }))
  ring.rotation.x=-Math.PI/2
  ring.position.y=.24
  group.add(ring)
  return {
    camera,
    begin(hit:{point:T.Vector3,water:boolean},direction:T.Vector3,ground:(x:number,z:number)=>number){
      group.position.copy(hit.point)
      group.visible=true
      water.value=ring.visible=hit.water
      age.value=0
      // Fixed impact shot only. Do not modify any of the flight rigs.
      camera.position.set(-direction.x,0,-direction.z)
      if(camera.position.lengthSq()<.001)camera.position.z=-1
      camera.position.setLength(hit.water?46:43).add(hit.point)
      camera.position.y=Math.max(hit.point.y+14,ground(camera.position.x,camera.position.z)+9)
      camera.lookAt(hit.point.x,hit.point.y+6,hit.point.z)
    },
    resize(aspect:number){
      if(camera.aspect===aspect)return
      camera.aspect=aspect
      camera.updateProjectionMatrix()
    },
    update(dt:number){
      age.value+=dt
      ring.scale.setScalar(2+age.value*25)
      return age.value>=1.65
    },
    clear(){ group.visible=false }
  }
}
