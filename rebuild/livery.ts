import { DoubleSide, ShaderMaterial, Vector3, Vector4 } from 'three'

import { collection } from './collection'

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
${collection}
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
        // Inset each layer from the same angled edges. The keyline stays
        // the same thickness around the shoulders and the aft point.
        float side=x-.61+.11*smoothstep(.1,1.6,z)+.21*max(-z-2.66,0.);
        float nose=(x+.26*(z-6.21))*.968;
        float aft=(1.08*x-z-4.14)*.68;
        float edge=max(side,max(nose,aft));
        float px=max(fwidth(edge),.001);
        paint=mix(paint,carbon,1.-smoothstep(.065-px,.065+px,edge));
        paint=mix(paint,amber,band(edge,.034));
        float arrow=z+2.04+1.24*x;
        vec3 core=mix(flare,carbon,band(arrow,.124));
        core=mix(core,amber,band(arrow+.29,.061));
        paint=mix(paint,core,1.-smoothstep(-.108-px,-.108+px,edge));
      }
      if(pattern==2){
        float division=p.x+.22*(z+1.89);
        float panel=max(x,abs(z+1.89)*.37);
        vec3 halves=mix(carbon,flare,smoothstep(-.02,.02,division));
        paint=mix(paint,halves,band(panel,.58));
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
      if(pattern==7){
        // A single flight feather with split vanes and a curved shaft.
        float along=(z+1.9)/1.49;
        float shaft=p.x-.36*along+.17*along*along;
        float vane=max(0.,1.-1.56*(along-.13)*(along-.13));
        float width=(shaft<0.?.32:.46)*vane;
        float barb=along-1.19*abs(shaft)+.21*shaft;
        float notch=min(abs(barb+.48),min(abs(barb+.22),abs(barb-.09)));
        float split=1.-band(notch,.18*abs(shaft));
        paint=mix(paint,carbon,band(shaft,width+.064*vane));
        paint=mix(paint,shaft<0.?slate:flare,band(shaft,width)*split);
        paint=mix(paint,flare,band(abs(shaft)-width,.022)*band(along-.13,.75)*split);
        paint=mix(paint,amber,band(shaft,.035)*band(along+.045,.891));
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
      if(pattern==10){
        float hex=max(x,.5*x+.866*abs(z+1.97));
        paint=mix(paint,carbon,band(hex,.68));
        paint=mix(paint,amber,band(hex-.55,.046));
        paint=mix(paint,flare,band(hex,.38));
      }
      if(pattern==11){
        // Stacked capacitor bars, broken by a single energized bus.
        float bus=abs(z+1.93);
        float frame=max(x+.21*max(0.,bus-.94),.38*bus);
        paint=mix(paint,carbon,band(frame,.57));
        float bars=band(mod(z+2.04,.32)-.16,.104)*band(x-.31,.155)*band(bus,1.14);
        paint=mix(paint,mix(flare,amber,smoothstep(.2,1.23,bus)),bars);
        paint=mix(paint,amber,band(x,.047)*band(bus,1.29));
      }
      if(pattern==12){
        vec2 moon=vec2(p.x,z+1.94);
        paint=mix(paint,carbon,band(length(moon),.79));
        paint=mix(paint,amber,band(length(moon)-.68,.037));
        paint=mix(paint,flare,band(length(moon),.56));
        paint=mix(paint,carbon,band(length(moon-vec2(.18,.12)),.39));
      }
      if(pattern>=13 && pattern!=21 && z<.13){
        vec2 badge=vec2(p.x,z+1.94);
        vec2 deck=badge/vec2(1.58,3.87)+.5;
        float edge=max(abs(deck.x-.5),abs(deck.y-.5)+.23*abs(deck.x-.5));
        vec3 graphic=collection(deck,badge/.68,true);
        paint=mix(paint,carbon,1.-smoothstep(.476,.49,edge));
        paint=mix(paint,graphic,1.-smoothstep(.442,.456,edge));
      }
      if(pattern==3 && z< -2.2+.57*x && z>=-4.3+.54*x)paint=carbon;
    }else if(region>1.5 && region<4.5){
      bool wing=region<2.5, fin=region>3.5;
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
        // The crossing on the spine opens into paired vortices.
        if(wing){
          float curl=length(vec2(x-3.65,z+1.48));
          float theta=atan(z+1.48,x-3.65);
          float spiral=sin(2.*theta-4.7*curl);
          float fade=1.-smoothstep(1.13,2.4,curl);
          paint=mix(carbon,slate,smoothstep(.38,1.8,curl));
          paint=mix(paint,flare,smoothstep(-.1,.04,spiral)*fade);
          paint=mix(paint,amber,band(spiral+.48,.11)*fade);
          paint=mix(paint,carbon,band(curl,.215));
        }else{
          paint=mix(carbon,slate,.42*v);
          if(!fin)paint=mix(paint,pearl,band(z+4.9+.2*(x-2.7)*(x-2.7),.13));
        }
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
        if(wing){
          float fan=cos(8.*atan(z+3.3,x-1.62));
          paint=mix(carbon,flare,smoothstep(-.14,.04,fan));
          paint=mix(paint,pearl,smoothstep(.54,.68,fan));
          paint=mix(paint,amber,band(fan+.75,.105));
          if(v<.14)paint=mix(paint,slate,.53);
        }else paint=mix(carbon,fin?amber:flare,smoothstep(.0,1.,v*v));
        if(v>.94)paint=carbon;
      }else if(pattern==7){
        // A swept leading edge breaks into individually notched primaries.
        float span=fin?(u-.38)/2.24:(wing?(x-1.92)/4.45:(x-1.23)/2.73);
        float arch=v-.58+.29*span-.22*sin(3.14159*span);
        if(wing){
          paint=mix(slate,pearl,smoothstep(.05,.78,v));
          paint=mix(paint,carbon,smoothstep(-.08,-.06,arch));
          paint=mix(paint,flare,band(arch-.08,.099));
          paint=mix(paint,amber,band(arch+.05,.015));
          float quill=(span+.40*v)*6.;
          float feather=abs(fract(quill)-.5);
          float notch=v-.43+.21*span+.49*feather;
          paint=mix(paint,carbon,1.-smoothstep(-.012,.012,notch));
          paint=mix(paint,flare,band(notch+.065,.027)*smoothstep(.08,.18,v));
        }else paint=mix(carbon,fin?amber:flare,band(arch,.12));
        if(span>.85+.10*v)paint=carbon;
      }else if(pattern==8){
        // Two slip lines split around a hollow swept blade.
        float span=fin?(u-.38)/2.24:(wing?(x-1.92)/4.45:(x-1.23)/2.73);
        float s=clamp(span,0.,1.);
        float bow=wing?.42*sin(3.14159*s):0.;
        float wake=v-.12-.67*s;
        float blade=wake-.36*bow;
        paint=mix(carbon,pearl,smoothstep(-.045,.045,wake));
        paint=mix(paint,slate,band(wake+.22*bow,.78*bow));
        paint=mix(paint,carbon,band(blade,.68*bow));
        paint=mix(paint,flare,band(blade,.52*bow));
        paint=mix(paint,carbon,band(blade+.09*bow,.25*bow));
        paint=mix(paint,amber,band(wake+.72*bow,.024));
        paint=mix(paint,pearl,band(wake+.88*bow+.08,.012));
      }else if(pattern>=9){
        float t=fin?(u-.38)/2.24:(wing?(x-1.92)/4.45:(x-1.23)/2.73);
        if(pattern==9){
          float wave=wing?v-.48-.21*sin(t*6.28-.65):v-.15-.35*t;
          paint=mix(carbon,pearl,smoothstep(-.1,.1,wave));
          paint=mix(paint,slate,band(wave+.13,.21));
          paint=mix(paint,flare,band(wave,.13));
          paint=mix(paint,amber,band(wave-.19,.019));
        }else if(pattern==10){
          if(wing){
            // A comb of cells dissolves out toward the tips.
            vec2 point=vec2(x,z)*1.42;
            vec2 unit=vec2(1.,1.732);
            vec2 a=mod(point,unit)-unit*.5;
            vec2 b=mod(point+unit*.5,unit)-unit*.5;
            vec2 offset=dot(a,a)<dot(b,b)?a:b;
            vec2 cell=abs(offset);
            float hex=max(cell.x,dot(cell,vec2(.5,.866)));
            float span=(point.x-offset.x)/1.42;
            float size=.425*(1.-smoothstep(4.24,6.4,span));
            vec3 tile=mix(slate,flare,smoothstep(2.,4.23,span));
            paint=mix(carbon,tile,band(hex,size));
            paint=mix(paint,amber,band(hex-.82*size,.054*size));
          }else paint=mix(carbon,fin?flare:slate,smoothstep(.43,.56,t+.3*v));
          if(v<.11||v>.92)paint=carbon;
        }else if(pattern==11){
          if(wing){
            // Offset lightning forks cut through a dark field. The fine
            // conductors follow the hard breaks of the broad main flash.
            float jolt=.47*clamp((t-.30)*9.,0.,1.)+.36*clamp((t-.67)*12.,0.,1.);
            float flash=v-.21-1.38*t+jolt;
            paint=mix(carbon,slate,smoothstep(.18,.81,abs(flash)));
            paint=mix(paint,pearl,band(flash+.144,.044));
            paint=mix(paint,flare,band(flash,.102));
            paint=mix(paint,amber,band(flash-.153,.017));
          }else paint=mix(carbon,slate,.54*v);
          float lead=t+.24*v;
          paint=mix(paint,carbon,band(lead-.27,.086)+band(lead-1.04,.086));
          paint=mix(paint,amber,band(lead-.27,.023)+band(lead-1.04,.023));
        }else if(pattern==12){
          // Eclipse: one crescent on the body inside an inclined orbit.
          paint=mix(carbon,slate,.45*v);
          if(wing){
            float orbit=v-.35-.48*t*t-.13;
            float halo=exp(-6.*abs(orbit));
            paint=mix(paint,flare,.46*halo);
            paint=mix(paint,flare,band(orbit,.048));
            paint=mix(paint,amber,band(orbit+.086,.011));
          }else if(fin){
            // Span and longitudinal distance keep the accent marks round on the swept fins.
            float dotRadius=length(vec2(u-1.66,z+4.65));
            paint=mix(paint,carbon,band(dotRadius,.44));
            paint=mix(paint,amber,band(dotRadius,.33));
          }
        }else{
          vec2 center=fin?vec2(t-.5,v-.5):(wing?vec2(x-4.,z+1.57):vec2(x-2.63,z+4.96));
          vec2 mark=center/(fin?.31:(wing?.94:.54));
          paint=collection(vec2(t,v),mark,false);
          if(v<.043 || v>.966)paint=mix(paint,carbon,.73);
        }
      }else{
        paint=wing?pearl:flare;
        if(wing && v<.28)paint=slate;
        if(wing && x>5.7)paint=carbon;
        if(!wing)paint=mix(flare,amber,smoothstep(.48,1.,v));
        if(wing)paint=mix(paint,amber,band(x-5.67,.05));
      }
    }
  }
  float light=.585+.178*N.y+.28*direct*max(0.,dot(N,key));
  vec3 c=mix(paint*light,horizon(R),gloss+.237*fres);
  c+=gleam*(.17*pow(sun,25.)+.43*pow(sun,192.))*direct;
  gl_FragColor=vec4(skyFill(c,direct)*shade*(1.-.34*seam)+emission,1.);
}`
