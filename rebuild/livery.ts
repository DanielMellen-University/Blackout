import { DoubleSide, ShaderMaterial, Vector3 } from 'three'

export const Region = { Hull:0, Glass:1, Wing:2, Tail:3, Fin:4, Rail:5, Collar:6 } as const
export type Region = typeof Region[keyof typeof Region]

// Display-space pigments. These uniforms can be changed independently
// of the vertex buffers, glass, metalwork and animated light.
export function racingFinish() {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      pearl: {value:new Vector3(.79,.848,.91)},
      carbon: {value:new Vector3(.035,.058,.105)},
      slate: {value:new Vector3(.21,.28,.39)},
      flare: {value:new Vector3(1.12,.318,.062)},
      amber: {value:new Vector3(1.14,.685,.124)}
    },
    vertexShader: `
      attribute float part;
      varying vec3 p, n, eye;
      varying vec2 st;
      varying float region;
      void main(){
        p=position;
        st=uv;
        region=part;
        vec4 world=modelMatrix*vec4(position,1.);
        eye=cameraPosition-world.xyz;
        n=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: finish
  })
}

// Paint in local coordinates. Use screen-space line widths to soften
// the fine panel joints as the camera pulls out into orbit.
const finish = `
uniform vec3 pearl, carbon, slate, flare, amber;
varying vec3 p, n, eye;
varying vec2 st;
varying float region;

float band(float d,float size){
  float px=max(fwidth(d),.001);
  return clamp((size-abs(d))/px+.5,0.,min(1.,2.*size/px));
}
float number07(vec2 q){
  q.x-=q.y*.18;
  vec2 zero=abs(q+vec2(.315,0.));
  float d=max(zero.x*1.65,zero.y);
  float ring=band(d-.388,.094);
  float seven=max(band(q.x-.325-q.y*.42,.089),band(q.y-.39,.09)*band(q.x-.32,.287));
  return max(ring,seven*band(q.y,.48)*band(q.x-.32,.315));
}

// Reflected sky, sun ribbon and broken sandstone ridgeline.
vec3 horizon(vec3 ray){
  float rim=.06+.09*sin(ray.x*8.+ray.z*5.)+.033*cos(ray.z*21.);
  vec3 sky=mix(vec3(1.,.69,.37),vec3(.09,.31,.59),smoothstep(.0,.64,ray.y));
  vec3 rock=mix(vec3(.036,.06,.128),vec3(.42,.21,.185),smoothstep(-.62,.12,ray.y));
  return mix(rock,sky,smoothstep(rim-.028,rim+.028,ray.y));
}

void main(){
  vec3 N=normalize(n), V=normalize(eye);
  if(dot(N,V)<0.) N=-N;
  vec3 R=reflect(-V,N);
  float fres=pow(1.-clamp(dot(N,V),0.,1.),3.);
  float sun=max(0.,dot(R,normalize(vec3(-.31,.135,.941))));
  float x=abs(p.x), z=p.z, y=p.y, u=st.x, v=st.y;
  vec3 paint=pearl, emission=vec3(0.);
  float seam=0., gloss=.116, shade=1.;
  if(region<${Region.Glass}.0-.5){
    // White crown over a graphite deck, widening near the shoulders.
    float brow=u-.365-.045*clamp(z+1.,0.,4.);
    paint=mix(pearl,slate,smoothstep(-.018,.012,brow));
    paint=mix(paint,carbon,smoothstep(.12,.22,brow));
    paint=mix(paint,flare,band(brow-.035,.038));
    float keel=x-.1*max(z-3.,0.);
    if(z<.15)paint=mix(paint,carbon,band(keel,.18-.022*z));
    if(z<-.28 && z> -3.73)paint=mix(paint,flare,band(keel,.061));
    if(v<.08){
      float inset=v+.39-.048*z;
      paint=mix(slate,carbon,smoothstep(.0,.28,inset));
      paint=mix(paint,pearl,.32*smoothstep(.72,.97,-v));
      paint=mix(paint,flare,band(inset,.029)*smoothstep(-3.8,-3.2,z));
      seam=max(band(u-.51,.008),band(z-1.28+.48*u,.016));
    }
    if(z>4.96)paint=mix(slate,carbon,.34+.46*max(0.,-v));
    if(z>4.91 && z<5.)paint=pearl;
    seam=max(seam,band(z-5.58,.019));
    if(z< -4.48+.44*u)paint=mix(slate,carbon,.52);
    if(z< -5.13)paint=carbon;
    seam=max(seam,band(z+4.48-.44*u,.019));
    seam=max(seam,max(band(z+5.1,.034),band(z+3.62-.68*u,.017)));
    if(z<0.)seam=max(seam,band(u-.29,.008));
    if(abs(z+1.69)<.39 && abs(x-.45)<.074)
      paint=mix(slate,carbon,band(fract((z+x*.35)*6.)-.5,.32));
    shade*=.68+.32*smoothstep(.34,.84,y);
  }else if(region<${Region.Wing}.0-.5){
    // Smoked wraparound glass with a copper horizon and cool rim.
    vec3 reflection=horizon(R);
    float arc=z-1.16+.42*(y-1.);
    if(v>.08 && abs(arc)>.047 && z>.36 && z<4.72){
      vec3 glass=mix(vec3(.016,.077,.158),vec3(.014,.10,.14),smoothstep(.28,.95,v));
      glass+=reflection*(.55+.36*fres);
      glass+=vec3(1.,.59,.22)*exp(-abs(R.y-.22)*6.)*.9;
      glass+=vec3(.43,.86,1.)*(.28*fres+.24*band(v-.145,.022));
      glass+=vec3(1.,.93,.73)*pow(sun,74.);
      gl_FragColor=vec4(glass,1.);
      return;
    }
    paint=carbon;
    if(z<.31)paint=slate;
    if(v<-.06)paint=mix(carbon,slate,.45);
    gloss=.21;
  }else if(region<${Region.Fin}.0-.5){
    bool wing=region<${Region.Tail}.0-.5;
    float sweep=wing?x+.4*z:x+.35*(z+4.);
    float edge=wing?3.87:2.44;
    float cut=sweep-edge;
    float tip=wing?6.09:3.77;
    paint=mix(pearl,slate,.08+.22*step(v,.211));
    if(cut>-.24)paint=carbon;
    if(cut>0.)paint=mix(flare,amber,smoothstep(.05,1.13,cut)*.7);
    if(cut>(wing ? .51 : .28))paint=carbon;
    paint=mix(paint,flare,band(cut+.365,.047));
    if(v>.884)paint=mix(paint,slate,.29);
    if(v>.966)paint=slate;
    if(v<.052)paint=carbon;
    if(wing && cut> .61 && v>.29 && v<.388){
      paint=mix(paint,slate,band(cut-1.12,.39));
      if(cut>.81 && cut<1.47)paint=mix(paint,pearl,band(fract(cut*6.)-.5,.19));
    }
    if(x>tip-.17)paint=flare;
    if(wing && x>5.983 && abs(v-.64)<.15)emission=vec3(.04,.63,.92);
    if(wing){
      vec2 q=vec2(3.02-x,z+1.16);
      if(p.x<0.)q.x=-q.x;
      paint=mix(paint,carbon,number07(q*.99));
    }
    seam=max(band(v-.211,.006),band(v-.884,.006));
    seam=max(seam,band(x-(wing?2.29:1.8)-.21*v,.014));
    seam=max(seam,band(x-tip+.46,.018));
    if(wing && v>.212 && v<.885){
      seam=max(seam,band(cut+.504,.009));
      seam=max(seam,band(v-.775,.004)*band(x-3.,.53));
    }
    if(v<.21)seam=max(seam,band(cut+.75,.025));
    shade=.66+.34*smoothstep(wing?1.78:1.24,wing?2.45:1.96,x);
  }else if(region<${Region.Rail}.0-.5){
    float mark=u-.78*v;
    paint=mix(carbon,slate,.65*smoothstep(.35,2.4,u));
    if(mark>1.11)paint=flare;
    if(mark>1.56)paint=amber;
    if(mark>1.647)paint=pearl;
    if(mark>1.82 || u>2.45)paint=carbon;
    paint=mix(paint,pearl,band(mark-.925,.034));
    seam=max(band(v-.239,.011),band(u-.76,.018));
    if(v<.239)shade=.74;
    if(u<.74)shade=.62;
  }else if(region<${Region.Collar}.0-.5){
    paint=mix(carbon,slate,.44+.48*v);
    paint=mix(paint,pearl,smoothstep(.52,.59,v));
    paint=mix(paint,flare,band(u-.33,.19));
    seam=max(band(z+3.46-.24*u,.023),band(z+.74+.28*u,.015));
    if(z< -4.67)paint=carbon;
    if(z< -5.1 && v>.32 && v<.74)emission=vec3(.98,.24,.04);
  }else{
    float rib=fract(atan(y,p.x)*3.8197186);
    paint=mix(vec3(.093,.1,.17),vec3(.58,.65,.71),rib);
    if(z> -5.86)paint=mix(carbon,slate,.61);
    if(z> -5.74)paint=slate;
    if(abs(z+5.91)<.026)paint=amber;
    if(z< -6.29)paint=carbon;
    seam=max(band(z+5.77,.04),band(z+5.546,.018));
    gloss=.31;
  }
  float light=.59+.21*N.y+.27*max(0.,dot(N,normalize(vec3(-.54,.65,.61))));
  vec3 c=mix(paint*light,horizon(R),gloss+.38*fres);
  c+=vec3(1.,.79,.54)*(.23*pow(sun,23.)+.85*pow(sun,182.));
  gl_FragColor=vec4(c*shade*(1.-.43*seam)+emission,1.);
}`
