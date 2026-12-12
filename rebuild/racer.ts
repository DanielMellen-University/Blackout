import * as T from 'three'

// Section coordinates are in the camera rig's local frame, nose along +Z.
// One indexed skin keeps the painted panels and canopy in a single draw.
type Section = [number, number, number, number, number]
function skin() {
  const positions: number[] = [], indices: number[] = [], parts: number[] = []
  const steps = 40
  function loft(id: number, sections: Section[], side = 0, cant = 0) {
    const base = parts.length
    for (const [i, [station, offset, center, width, height]] of sections.entries()) {
      for (let j = 0; j < steps; j++) {
        const angle = j * Math.PI * 2 / steps
        const u = Math.sin(angle), v = Math.cos(angle)
        if (!side) {
          positions.push(offset + width * u, center + height * v, station)
        } else {
          const thickness = height * v * (1 + u * .38)
          positions.push(side * (station * Math.cos(cant) - thickness * Math.sin(cant) + offset),
            station * Math.sin(cant) + thickness * Math.cos(cant), center + width * u)
        }
        parts.push(id)
        if (!i) continue
        const a = base + (i - 1) * steps + j
        const b = j === steps - 1 ? a - j : a + 1
        if (side > 0) indices.push(a,b,a+steps,b,b+steps,a+steps)
        else indices.push(a,a+steps,b,b,a+steps,b+steps)
      }
    }
  }

  loft(0, [
    [-5.68,0,0,.74,.74],[-5.25,0,0,.88,.85],[-4.7,0,.02,1.06,.91],
    [-3.8,0,.04,1.34,.96],[-2.5,0,.07,1.63,.97],[-1,0,.08,1.81,.93],
    [.6,0,.06,1.79,.86],[1.9,0,.02,1.52,.77],[2.7,0,0,1.13,.72],
    [3.8,0,-.02,.86,.62],[4.9,0,-.08,.67,.48],[6.1,0,-.15,.41,.29],
    [7.42,0,-.28,0,0]
  ])
  // Raised wraparound glass with a dark coaming.
  for (const [id, lift] of [[1,0],[2,.085]] as const) {
    loft(id, [[-.65,0,.69,0,0],[.4,0,.74,.49,.31+lift],[1.38,0,.77,.66,.61+lift],
      [2.2,0,.72,.706,.77+lift],[2.88,0,.67,.667,.75+lift],
      [3.62,0,.56,.57,.57+lift],[4.45,0,.43,.31,.23+lift],[4.97,0,.32,0,0]])
  }
  for (const s of [-1,1]) {
    loft(3, [[.7,0,.13,3.7,.43],[1.68,0,-.12,3.12,.33],[2.4,0,-.51,2.52,.23],
      [4.85,0,-1.91,1.08,.103],[5.92,0,-2.65,.57,.065],[5.98,0,-2.66,.5,0]],s,.045)
    loft(4, [[.68,0,-4.06,1.46,.19],[1.72,0,-4.37,1.23,.123],
      [3.48,0,-5.24,.53,.055],[3.55,0,-5.24,.48,0]],s,-.075)
    loft(5, [[0,1.16,-3.2,1.79,.21],[.63,1.16,-3.53,1.43,.16],
      [2.43,1.16,-4.56,.69,.074],[2.52,1.16,-4.6,.62,0]],s,1.09)
    // Sculpted shoulders blend the wing roots into the spine.
    loft(6, [[-5.18,s*1.26,.06,0,0],[-4.1,s*1.38,.18,.32,.32],
      [-2.4,s*1.4,.19,.58,.56],[-.5,s*1.29,.22,.69,.57],
      [1.6,s*1.13,.14,.55,.49],[3.4,s*.81,.02,0,0]])
  }
  loft(7, [[-6.34,0,0,.655,.655],[-6,0,0,.765,.765],[-5.63,0,0,.79,.79],
    [-5.44,0,0,.825,.825]])
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('part',new T.Float32BufferAttribute(parts,1))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// Approximate the canyon sky and warm cliff reflections analytically so
// the finish changes with camera angle and bank without a cubemap pass.
const paint = `
varying vec3 p, n, eye;
varying float kind;
float stripe(float x,float width){
  float w=max(fwidth(x)*.6,.002);
  return 1.-smoothstep(width-w,width+w,abs(x));
}
void main(){
  vec3 N=normalize(n), V=normalize(eye);
  if(dot(N,V)<0.) N=-N;
  vec3 R=reflect(-V,N);
  float fres=pow(1.-clamp(dot(N,V),0.,1.),3.);
  vec3 sky=mix(vec3(.16,.23,.39),vec3(1.,.79,.58),exp(-abs(R.y)*5.));
  sky=mix(vec3(.32,.14,.13),sky,smoothstep(-.28,.01,R.y));
  vec3 sun=normalize(vec3(-.31,.135,.941));
  float glint=max(0.,dot(R,sun));
  float x=abs(p.x), z=p.z, y=p.y;
  vec3 silver=vec3(.81,.87,.92), navy=vec3(.046,.083,.146);
  vec3 orange=vec3(1.,.294,.047);
  vec3 c=silver;
  float spec=.18, seam=0.;
  if(kind<.5){
    float rail=x+.054*z;
    c=mix(c,navy,stripe(rail,.49));
    c=mix(c,orange,stripe(rail,.29));
    if(z>4.9)c=navy;
    if(z< -4.78)c=mix(navy,silver,.22);
    if(z< -5.26)c=mix(navy,silver,.45);
    if(x<.14 && z< -2.15 && z> -3.5)c*=.45+.36*step(.3,fract(z*6.));
    seam=max(stripe(z+4.49,.022),stripe(z+3.68+.45*x,.018));
    seam=max(seam,stripe(z-5.18,.023));
    seam=max(seam,stripe(z+5.22,.022));
    if(y<-.31)c*=.51;
  }else if(kind<1.5){
    c=navy;
  }else if(kind<2.5){
    c=vec3(.018,.084,.135);
    spec=.68;
    sky=mix(vec3(.04,.35,.57),vec3(1.,.63,.23),exp(-abs(R.y)*3.));
    if(z<.6||z>4.42||abs(z-1.29+.22*y)<.052||y<.69){c=navy;spec=.13;}
  }else if(kind<4.5){
    bool wing=kind<3.5;
    float t=wing?x-.27*z:x-.25*(z+4.);
    float band=wing?4.52:2.63;
    c=mix(silver,navy,smoothstep(band-.6,band-.56,t));
    c=mix(c,orange,stripe(t-band,.29));
    c=mix(c,silver,stripe(t-band-.42,.047));
    if(wing && x>5.74)c=orange;
    if(wing && x>5.82 && abs(z+2.87)<.124)c=vec3(.22,1.5,1.9);
    float joint=wing?z+2.49+.065*x:z+5.03+.123*x;
    seam=max(stripe(joint,.021),stripe(t-band+1.12,.014));
    if(joint<0.)c*=.73;
    if(wing && abs(z+1.12)<.48 && x>2.25 && x<3.45){
      // Stencilled 07, readable from the chase view.
      vec2 a=vec2(2.85-p.x,z+1.12);
      float box=max(abs(a.x+.30)*1.8,abs(a.y));
      if((box<.45&&box>.245)||(abs(a.x-.31-.33*a.y)<.094||
        (a.y>.257&&a.x>.031&&a.x<.56)))c=navy;
    }
  }else if(kind<5.5){
    c=navy;
    float sweep=y+.28*(z+4.);
    if(sweep>1.49)c=orange;
    if(sweep>1.93)c=silver;
    if(sweep>2.09)c=navy;
    c=mix(c,silver,stripe(sweep-1.29,.041));
    seam=stripe(z+4.45+.36*y,.023);
  }else if(kind<6.5){
    c=mix(navy,silver,.32+.39*smoothstep(.1,.65,y));
    c=mix(c,orange,stripe(x-.035*z-1.38,.106));
    seam=stripe(z+3.4,.03);
  }else{
    float rib=fract(atan(y,p.x)*3.81972);
    c=mix(vec3(.083,.094,.16),vec3(.54,.61,.69),rib);
    if(z> -5.7||z< -6.26)c=navy;
    if(abs(z+5.78)<.042)c=orange;
    spec=.34;
  }
  float light=.59+.21*N.y+.28*max(0.,dot(N,normalize(vec3(-.54,.65,.61))));
  vec3 color=mix(c*light,sky,spec+(.39*fres));
  color+=vec3(1.,.76,.5)*(.26*pow(glint,24.)+.82*pow(glint,210.));
  color*=1.-.41*seam;
  gl_FragColor=vec4(color,1.);
}`

export function createRacer(){
  const mesh=new T.Group()
  const shell=new T.Mesh(skin(),new T.ShaderMaterial({
    side:T.DoubleSide, fragmentShader:paint,
    vertexShader:`
      attribute float part;
      varying vec3 p, n, eye;
      varying float kind;
      void main(){
        p=position;
        kind=part;
        vec4 w=modelMatrix*vec4(position,1.);
        eye=cameraPosition-w.xyz;
        n=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`
  }))
  mesh.add(shell)
  const heat={value:0}
  const time={value:0}
  const glow=new T.Mesh(new T.CircleGeometry(.65,64),new T.ShaderMaterial({
    side:T.DoubleSide, uniforms:{heat,time},
    vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;uniform float heat,time;
      void main(){
        float d=length(q);
        float pulse=.95+.05*sin(time*29.+d*15.);
        vec3 c=mix(vec3(1.,.36,.055),vec3(1.,1.,.9),1.-smoothstep(.1,.83,d));
        c=mix(c,mix(vec3(.04,.36,.92),vec3(.78,.98,1.),1.-smoothstep(.12,.72,d)),heat);
        c+=.29*exp(-abs(d-.82)*43.);
        gl_FragColor=vec4(c*pulse*(1.-smoothstep(.88,1.,d)),1.);
      }`
  }))
  glow.position.z=-6.33
  mesh.add(glow)
  const trail=new T.Mesh(new T.CylinderGeometry(.59,.018,1,32,1,true).translate(0,-.5,0).rotateX(Math.PI/2),
    new T.ShaderMaterial({
      transparent:true, depthWrite:false, blending:T.AdditiveBlending, uniforms:{heat,time},
      vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 q;uniform float heat,time;
        void main(){
          float light=.32+.105*sin(q.y*28.+time*32.);
          vec3 c=mix(vec3(1.,.32,.04),vec3(.12,.56,1.),heat);
          gl_FragColor=vec4(c,light*q.y*q.y);
        }`
    }))
  trail.position.z=-6.34
  mesh.add(trail)
  return {
    mesh, position:mesh.position, displayPosition:mesh.position,
    orientation:mesh.quaternion, displayOrientation:mesh.quaternion,
    velocity:new T.Vector3(), status:'flying', engineState:{afterburnerActive:false},
    get speed(){return this.velocity.length()},
    animate(seconds:number){
      heat.value=T.MathUtils.clamp((this.speed-198)/84,0,1)
      time.value=seconds
      trail.scale.z=(.86+heat.value*2.25)*(.96+.04*Math.sin(seconds*37))
    }
  }
}
