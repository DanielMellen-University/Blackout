import { DoubleSide, ShaderMaterial, Vector3, Vector4 } from 'three'

export const Region = { Hull:0, Glass:1, Wing:2, Tail:3, Fin:4, Fairing:5, Collar:6 } as const
export type Region = typeof Region[keyof typeof Region]

// Display-space pigments. These uniforms can be changed independently
// of the vertex buffers, glass, metalwork and animated light.
export function racingFinish() {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      // XYZ is the unit light direction. W is visibility, or negative
      // for the studio/flat-world finish.
      habitatKey: {value:new Vector4(0,0,0,-1)},
      pattern: {value:0},
      pearl: {value:new Vector3(.833,.884,.94)},
      carbon: {value:new Vector3(.035,.058,.105)},
      slate: {value:new Vector3(.245,.31,.393)},
      flare: {value:new Vector3(1.04,.283,.054)},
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
uniform int pattern;
uniform vec4 habitatKey;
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

// Broad reflections on satin paint, a sharper horizon on smoked glass.
vec3 horizon(vec3 ray){
  float rim=.055+.085*sin(ray.x*7.+ray.z*5.)+.036*cos(ray.z*19.);
  vec3 sky=mix(vec3(.98,.72,.51),vec3(.09,.27,.51),smoothstep(.0,.72,ray.y));
  vec3 rock=mix(vec3(.044,.068,.106),vec3(.27,.21,.24),smoothstep(-.52,.12,ray.y));
  return mix(rock,sky,smoothstep(rim-.024,rim+.024,ray.y));
}

// Retain cool fill on dark liveries as the direct light falls away.
// Painted tip lights and the exhaust stay emissive.
vec3 skyFill(vec3 color,float direct){
  return color+(1.-direct)*(vec3(.026,.045,.086)-color*vec3(.205,.117,.046));
}

void main(){
  vec3 N=normalize(n), V=normalize(eye);
  if(dot(N,V)<0.) N=-N;
  vec3 R=reflect(-V,N);
  float fres=pow(1.-clamp(dot(N,V),0.,1.),3.);
  bool studio=habitatKey.w<0.;
  float direct=studio?1.:habitatKey.w;
  vec3 key=studio?normalize(vec3(-.54,.65,.61)):habitatKey.xyz;
  float sun=max(0.,dot(R,studio?normalize(vec3(-.31,.135,.941)):key));
  vec3 gleam=vec3(1.,.79,.54);
  if(!studio){
    // The brightest open sky is along the cylinder's axis. Keep a
    // broad satin reflection there even when the sun is out of view.
    vec3 ribbon=normalize(vec3(.44*key.x,.22*key.y,1.));
    float bounce=.992*dot(vec3(R.xy,abs(R.z)),ribbon);
    // Pearl light at +Z and ice at the opposite end. Keep the warm
    // direct glint where it wins, without a hard colour boundary.
    vec3 skylight=mix(vec3(.64,.82,1.),vec3(1.,.905,.735),.5+.5*R.z);
    gleam=mix(gleam,skylight,smoothstep(0.,.12,bounce-sun));
    sun=max(sun,bounce);
  }
  float x=abs(p.x), z=p.z, y=p.y, u=st.x, v=st.y;
  vec3 paint=pearl, emission=vec3(0.);
  float seam=0., gloss=.082, shade=1.;
  if(region<${Region.Glass}.0-.5){
    float spine=x-.55+.073*max(z-1.,0.)-.042*max(-z-1.,0.);
    float hood=spine+.39*max(0.,z-3.76)+.63*max(0.,.689-z);
    if(y>.31 && z>-.5 && hood<.16)paint=carbon;
    if(pattern==0 && y>.31 && z>-.5)paint=mix(paint,flare,band(hood-.16,.033)*(1.-smoothstep(2.9,3.7,z)));
    if(v<0.){
      paint=mix(slate,pearl,.27+.36*smoothstep(.46,.95,-v));
      paint=mix(paint,slate,.85*(1.-smoothstep(.05,.34,-v)));
      seam=max(band(u-.349,.009),band(z-2.92+.72*x,.021));
      if(z<2.54 && z> -4.3)paint=mix(paint,slate,band(x,.26));
    }
    if(v>-.18 && z<4.89 && z>2.53){
      paint=mix(paint,carbon,band(v+.036,.067));
      paint=mix(paint,flare,band(v+.036,.023));
    }
    if(z>4.91-.36*x)paint=mix(pearl,slate,.14+.57*smoothstep(.0,.82,-v));
    if(z< -4.3+.54*x)paint=mix(pearl,slate,.7);
    if(z< -4.76+.57*x)paint=mix(carbon,slate,.47);
    if(z< -5.22+.43*x)paint=slate;
    if(z< -5.4)paint=carbon;
    seam=max(seam,max(band(z+4.3-.54*x,.021),band(z-4.91+.36*x,.017)));
    seam=max(seam,band(z+5.17-.47*x,.024));
    if(z<-.16 && y>.51){
      seam=max(seam,band(spine-.112,.016));
      seam=max(seam,band(z+2.954-.47*x,.014));
      if(pattern==0){
        if(abs(z+1.33)<.48 && abs(x-.393)<.102){
          paint=mix(slate,carbon,band(fract((z-.44*x)*6.)-.5,.329));
        }
        float dart=x+.109*max(0.,-z-1.87);
        paint=mix(paint,carbon,band(dart,.201));
        paint=mix(paint,flare,band(dart,.146));
      }
      if(spine>.121 && z< -2.42)paint=mix(paint,slate,.32);
      if(z< -2.94)seam=max(seam,band(x-.293,.009));
    }
    shade=.77+.23*smoothstep(.13,.97,y);
  }else if(region<${Region.Wing}.0-.5){
    float sill=v-.054-.732*max(0.,1.44-z)-.42*max(0.,z-3.65);
    float hoop=z-1.047+.37*(y-1.);
    if(sill>.05 && hoop>.064){
      vec3 reflection=horizon(R);
      vec3 glass=mix(vec3(.013,.033,.068),vec3(.049,.13,.198),smoothstep(.05,.95,v));
      glass+=reflection*(.487+.192*fres);
      glass+=vec3(.65,.34,.148)*exp(-abs(R.y-.19)*7.)*.53;
      glass+=vec3(.36,.65,.88)*(.195*fres+.135*band(sill-.132,.018));
      glass+=vec3(1.,.93,.73)*.72*pow(sun,86.)*direct;
      glass+=vec3(.22,.54,.75)*.24*band(sill-.074,.023);
      glass*=.56+.44*smoothstep(.05,.365,sill);
      gl_FragColor=vec4(skyFill(glass,direct),1.);
      return;
    }
    paint=carbon;
    if(hoop<-.021)paint=mix(carbon,slate,.38);
    if(sill<-.06)paint=mix(carbon,slate,.45);
    gloss=.145;
  }else if(region<${Region.Fin}.0-.5){
    bool wing=region<${Region.Tail}.0-.5;
    float stripe=wing?x-.43*z-5.68:x-.48*(z+4.)-4.27;
    float tip=wing?6.48:4.01;
    paint=mix(pearl,slate,.075+.185*step(v,.222));
    if(stripe>-.12)paint=carbon;
    if(stripe>.19 && stripe<(wing ? 1.015 : .385))paint=flare;
    if(wing && stripe>.98 && stripe<1.04)paint=amber;
    paint=mix(paint,slate,band(stripe+.24,.031));
    if(v>.911)paint=mix(paint,slate,.31);
    if(v>.976 || v<.041)paint=slate;
    if(wing && x>6.373 && abs(v-.66)<.18)emission=vec3(.13,.91,1.2);
    if(pattern==0 && wing && p.x>0.)paint=mix(paint,carbon,number07(vec2(3.58-x,z+1.285)*1.29));
    if(pattern==0 && wing && p.x<0.){
      float chevron=z+1.356+1.08*abs(x-3.58);
      float mask=band(x-3.61,.49);
      paint=mix(paint,carbon,mask*band(chevron-.32,.124));
      paint=mix(paint,flare,mask*band(chevron+.054,.094));
    }
    seam=max(band(v-.222,.006),band(v-.911,.006));
    seam=max(seam,band(x-tip+.658,.018));
    if(v>.265 && v<.871){
      seam=max(seam,band(stripe+.342,.011));
      if(wing && stripe>1.24 && stripe<1.73 && v>.33 && v<.434)
        paint=mix(paint,pearl,band(fract(stripe*9.)-.5,.196));
    }
    if(v<.222)seam=max(seam,band(x-(wing?3.82:2.61),.024));
    seam=max(seam,band(x+(wing ? .48 : .35)*v-(wing?2.97:2.28),.014));
    shade=.38+.62*smoothstep(wing?1.495:1.31,wing?2.792:2.36,x);
  }else if(region<${Region.Fairing}.0-.5){
    float mark=u-.42*v;
    paint=mix(carbon,slate,.48*smoothstep(.38,2.68,u));
    if(mark>1.659)paint=flare;
    if(mark>2.112)paint=amber;
    if(mark>2.17)paint=pearl;
    if(u>2.45)paint=slate;
    paint=mix(paint,pearl,band(mark-1.555,.025));
    seam=max(band(v-.232,.009),band(u-.78,.017));
    if(v<.232)shade=.81;
    shade*=.49+.51*smoothstep(.21,1.04,u);
  }else if(region<${Region.Collar}.0-.5){
    if(v>4.4){
      paint=vec3(.018,.028,.045);
      gloss=.02;
      shade=.45;
    }else{
      paint=mix(slate,pearl,smoothstep(-.16,.545,v));
      float flash=v-.52+.071*z;
      if(z>1.94+.34*v)paint=mix(pearl,slate,.126);
      float taper=clamp((-z-.39)*.83,0.,1.);
      paint=mix(paint,flare,band(flash,.102*taper));
      if(z< -4.97)paint=slate;
      if(z< -5.423)paint=carbon;
      seam=max(band(z+3.03-.37*u,.018),band(z-.42-.4*u,.014));
      seam=max(seam,band(z-1.94-.34*v,.016));
      if(v<.51)seam=max(seam,band(v+.563-.24*z,.027));
      shade=.7+.3*smoothstep(.0,.67,u);
      if(v>.55)shade*=1.-.55*smoothstep(1.55,2.62,-z)*band(u-.38,.236);
    }
  }else{
    float rib=fract(atan(y,p.x)*2.864789);
    paint=mix(vec3(.075,.096,.15),vec3(.475,.539,.614),rib);
    if(z> -5.94)paint=mix(carbon,slate,.55);
    if(z> -5.78)paint=slate;
    if(abs(z+5.966)<.019)paint=amber;
    if(z< -6.292)paint=carbon;
    seam=max(band(z+5.88,.04),band(z+5.61,.018));
    gloss=.25;
  }
  // New graphics use the same panel seams, reflections and tip lights.
  if(pattern!=0){
    if(region<.5 && y>.22 && z> -4.65 && z<(pattern==1?6.3:5.1)){
      float lane=x+.28*max(0.,z-3.7);
      if(pattern==1){
        // Taper the stripe to a point ahead of the canopy and aft of the deck.
        float width=.78-.17*smoothstep(.1,1.6,z)-.61*smoothstep(3.55,6.3,z)-.49*smoothstep(2.7,4.65,-z);
        // Close all three bands before the V-shaped deck seam.
        float across=max(x,width-z-4.19+1.08*x);
        float edge=across-width;
        if(edge<0.){
          paint=carbon;
          float stripe=across-.62*width;
          if(stripe<0.)paint=flare;
          paint=mix(paint,amber,band(across-.81*width,.045*width));
          if(z<.55 && stripe<0.){
            float arrow=z+1.34*abs(x);
            paint=mix(paint,carbon,band(arrow+2.1,.105));
            paint=mix(paint,amber,band(arrow+2.43,.065));
          }
        }
      }
      if(pattern==2){
        float split=abs(x-.32)+.21*abs(z+1.9);
        paint=mix(paint,p.x<0.?carbon:flare,band(split,.255));
      }
      if(pattern==4 && z<.35){
        float sweep=abs(z+1.9)-1.6*lane;
        paint=mix(paint,carbon,band(sweep,.68));
        paint=mix(paint,flare,band(sweep,.37));
      }
      if(pattern==5 && z<.42){
        // Wrap the pinstripe around the tapered end before the rear panel seam.
        float edge=max(x,(-z-3.64)*.58+.48*x);
        paint=mix(paint,carbon,band(edge,.53));
        paint=mix(paint,amber,band(edge-.42,.045));
      }
      if(pattern==6 && z<.3){
        // A solar disc with a separate orbit, clear of the rear panel.
        float r=length(vec2(x,z+1.99));
        paint=mix(paint,carbon,1.-smoothstep(.77,.82,r));
        paint=mix(paint,amber,band(r-.66,.038));
        paint=mix(paint,flare,1.-smoothstep(.49,.53,r));
        float horizonLines=band(z+2.04,.024)+band(z+2.18,.036)+band(z+2.33,.048);
        paint=mix(paint,carbon,horizonLines*band(r,.52));
      }
      if(pattern==7 && z<.3){
        float crest=abs(z+1.94+1.7*x)+.53*x;
        paint=mix(paint,carbon,band(crest,.68));
        paint=mix(paint,flare,band(crest,.44));
        paint=mix(paint,amber,band(crest,.1));
      }
      if(pattern==8){
        // A closed deck badge, clear of both the glass and the rear seam.
        float badge=x/.46+abs(z+1.92)/1.40;
        paint=mix(paint,carbon,1.-smoothstep(.93,1.,badge));
        paint=mix(paint,flare,1.-smoothstep(.68,.75,badge));
        paint=mix(paint,amber,band(badge-.84,.034));
        float chevron=z+1.91+.53*x;
        paint=mix(paint,carbon,band(chevron,.12)*band(badge,.67));
        paint=mix(paint,pearl,band(chevron+.204,.04)*band(badge,.69));
      }
      if(pattern==9){
        float wave=z+1.97-.31*sin(p.x*4.);
        float taper=1.-smoothstep(.31,.94,x);
        paint=mix(paint,carbon,band(wave,.63*taper));
        paint=mix(paint,flare,band(wave,.32*taper));
        paint=mix(paint,amber,band(wave+.48*taper,.042*taper));
      }
      if(pattern==10){
        float hex=max(x,.5*x+.866*abs(z+1.97));
        paint=mix(paint,carbon,band(hex,.68));
        paint=mix(paint,amber,band(hex-.55,.046));
        paint=mix(paint,flare,band(hex,.38));
      }
      if(pattern==11){
        float bolt=z+1.95;
        float offset=p.x-.58*bolt+clamp(3.*bolt,-.36,.36);
        float width=max(0.,1.-abs(bolt)*.85);
        paint=mix(paint,carbon,band(offset,.49*width));
        paint=mix(paint,flare,band(offset,.31*width));
      }
      if(pattern==12){
        vec2 moon=vec2(p.x,z+1.94);
        paint=mix(paint,carbon,band(length(moon),.79));
        paint=mix(paint,amber,band(length(moon)-.68,.037));
        paint=mix(paint,flare,band(length(moon),.56));
        paint=mix(paint,carbon,band(length(moon-vec2(.18,.12)),.39));
      }
      if(pattern==3 && z< -2.2+.57*x && z>=-4.3+.54*x)paint=carbon;
    }else if(region>1.5 && region<4.5){
      bool wing=region<2.5, fin=region>3.5;
      float d=fin?u-.35*v:(wing?x-.43*z-4.65:x-.48*(z+4.)-3.25);
      if(pattern==1){
        float sweep=fin?u-.48*v-1.5:(wing?x-.65*z-5.76:x-.63*(z+4.)-3.88);
        sweep/=wing?1.:.64;
        paint=sweep<-.63 && !fin?pearl:carbon;
        paint=mix(paint,flare,band(sweep,.31));
        paint=mix(paint,amber,band(sweep+.46,.041));
        paint=mix(paint,pearl,band(sweep-.57,.068));
        if(!fin && v<.2)paint=mix(paint,slate,.32);
      }else if(pattern==2){
        float split=fin?u-1.25:(wing?x+.48*z-2.64:x+.48*(z+4.)-2.42);
        paint=split<0.?pearl:carbon;
        paint=mix(paint,flare,band(split-.46,.39));
        paint=mix(paint,amber,band(split-1.02,.05));
        if(p.x<0.)paint=split<0.?carbon:flare;
        if(p.x<0.)paint=mix(paint,pearl,band(split-.43,.27));
      }else if(pattern==4){
        // Mirrored arcs sweep across both wings and repeat on the fins.
        float arc=fin?u-1.52+.46*v:(wing?z+1.8+.24*(x-3.45)*(x-3.45):z+4.9+.2*(x-2.7)*(x-2.7));
        float scale=wing?1.:.59;
        arc/=scale;
        paint=mix(carbon,slate,smoothstep(-1.6,1.6,arc));
        paint=mix(paint,pearl,band(arc,.88));
        paint=mix(paint,flare,band(arc-.17,.48));
        paint=mix(paint,amber,band(arc+.52,.061));
      }else if(pattern==5){
        float lane=fin?u-1.54:(wing?x-4.8:x-3.04);
        paint=lane<0.?pearl:carbon;
        paint=mix(paint,flare,band(lane,.48));
        paint=mix(paint,amber,band(lane+.58,.04));
        if(wing && abs(lane)<.48){
          float check=mod(floor((lane+.48)/.24)+floor((z+2.)/.24),2.);
          vec3 tile=dot(pearl,vec3(.21,.72,.07))<.45?amber:pearl;
          paint=mix(carbon,tile,check);
        }
      }else if(pattern==6){
        // Radial wedges open from the aft root toward the leading edge.
        vec2 ray=fin?vec2(u+.15,v+.25):(wing?vec2(x-1.62,z+3.3):vec2(x-.95,z+6.28));
        float phase=atan(ray.y,ray.x)*(wing?8.:5.);
        float fan=cos(phase);
        paint=mix(carbon,flare,smoothstep(-.14,.04,fan));
        paint=mix(paint,pearl,smoothstep(.54,.68,fan));
        paint=mix(paint,amber,band(fan+.75,.105));
        if(v<.14)paint=mix(paint,slate,.53);
        if(v>.94)paint=carbon;
      }else if(pattern==7){
        // Three overlapping, tapered flight feathers with contrasting tips.
        float span=fin?u-.64:(wing?x-2.14:x-1.33);
        float t=span/(fin?1.96:(wing?4.34:2.68));
        float sweep=v-.29*t;
        paint=mix(pearl,slate,smoothstep(.4,1.,t));
        for(int i=0;i<3;i++){
          float base=float(i)*.255;
          float plume=sweep-base;
          float width=.21*clamp(1.3-t*1.47+.12*float(i),0.,1.);
          if(plume>0. && plume<width){
            paint=carbon;
            if(plume<width*.67)paint=i==1?amber:flare;
          }
        }
        if(t>.76+.18*v)paint=carbon;
        paint=mix(paint,flare,band(t-.76-.18*v,.026));
      }else if(pattern==8){
        // One long, closed ribbon per foil. The pigment ends inboard
        // rather than being cut off by the shape of the wing or fin.
        float span=fin?(u-.38)/2.24:(wing?(x-1.92)/4.45:(x-1.23)/2.73);
        float t=clamp(span,0.,1.);
        float taper=smoothstep(.0,.21,t)*(1.-smoothstep(.71,1.,t));
        float sweep=v-.32-.345*t-.067*sin(3.141593*t);
        float width=(wing?.25:.209)*(1.-.28*t)*taper;
        paint=mix(pearl,slate,.17+.34*smoothstep(.27,1.,t));
        if(v<.126||v>.936)paint=mix(paint,carbon,.68);
        paint=mix(paint,carbon,band(sweep,width));
        paint=mix(paint,flare,band(sweep+.024,width*.54));
        paint=mix(paint,amber,band(sweep-width*.78,.018*taper));
      }else if(pattern>=9){
        float t=fin?(u-.38)/2.24:(wing?(x-1.92)/4.45:(x-1.23)/2.73);
        if(pattern==9){
          float wave=v-.48-.21*sin(t*6.28-.65);
          paint=mix(carbon,pearl,smoothstep(-.1,.1,wave));
          paint=mix(paint,slate,band(wave+.13,.21));
          paint=mix(paint,flare,band(wave,.13));
          paint=mix(paint,amber,band(wave-.19,.019));
        }else if(pattern==10){
          // Nearest cell in two interleaved grids of hexagons.
          vec2 point=fin?vec2(u,1.8*v):vec2(x,z);
          point*=wing?1.42:1.97;
          vec2 unit=vec2(1.,1.732);
          vec2 a=mod(point,unit)-unit*.5;
          vec2 b=mod(point+unit*.5,unit)-unit*.5;
          vec2 cell=abs(dot(a,a)<dot(b,b)?a:b);
          float hex=max(cell.x,dot(cell,vec2(.5,.866)));
          vec3 tile=mix(slate,flare,smoothstep(.12,.72,t));
          paint=mix(carbon,tile,band(hex,.426));
          paint=mix(paint,amber,band(hex-.355,.025)*smoothstep(.2,.68,t));
          if(v<.11||v>.92)paint=carbon;
        }else if(pattern==11){
          float bolt=v-.51-.99*(t-.5)+clamp(4.6*(t-.51),-.28,.28);
          paint=bolt<0.?carbon:pearl;
          paint=mix(paint,flare,band(bolt,.156));
          paint=mix(paint,amber,band(bolt+.21,.021));
        }else{
          // Concentric wing insignia, repeated on a smaller scale aft.
          vec2 center=fin?vec2(t-.5,v-.5):(wing?vec2(x-4.,z+1.57):vec2(x-2.63,z+4.96));
          float r=length(center)/(fin?.33:(wing?.88:.53));
          paint=mix(carbon,slate,smoothstep(.35,.92,v));
          paint=mix(paint,flare,band(v-.51,.084));
          paint=mix(paint,carbon,band(r,1.16));
          paint=mix(paint,pearl,band(r,1.));
          paint=mix(paint,carbon,band(r,.79));
          paint=mix(paint,amber,band(r-.61,.053));
          paint=mix(paint,flare,band(r,.43));
        }
      }else{
        paint=wing?pearl:flare;
        if(wing && v<.28)paint=slate;
        if(wing && x>5.7)paint=carbon;
        if(!wing && d>(fin?1.84:.88))paint=carbon;
        paint=mix(paint,amber,band(wing?x-5.67:d-(fin?1.79:.83),.05));
      }
    }
  }
  float light=.585+.178*N.y+.28*direct*max(0.,dot(N,key));
  vec3 c=mix(paint*light,horizon(R),gloss+.237*fres);
  c+=gleam*(.17*pow(sun,25.)+.43*pow(sun,192.))*direct;
  gl_FragColor=vec4(skyFill(c,direct)*shade*(1.-.34*seam)+emission,1.);
}`
