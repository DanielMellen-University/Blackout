// The foils use normalized span/chord for flowing graphics. Insignia use
// local distances instead, so circles and stars stay round on a swept wing.
export const collection = `
vec3 insignia(vec2 q,vec3 base){
  float r=length(q);
  float angle=atan(q.y,q.x);
  if(pattern==16){
    // Compass rose with a fine inner dial and alternating light facets.
    base=mix(base,carbon,band(r,1.05));
    base=mix(base,amber,band(r-.87,.032));
    base=mix(base,slate,band(r-.73,.069)*smoothstep(.48,.54,cos(angle*32.)));
    vec2 p=abs(q);
    float needle=max(p.x,p.y)+3.21*min(p.x,p.y);
    float diagonal=abs(p.x-p.y)*2.42+.707*(p.x+p.y);
    base=mix(base,pearl,band(diagonal,.63));
    vec3 facet=sin(4.*angle)>0.?flare:amber;
    base=mix(base,facet,band(needle,.98));
    return mix(base,carbon,band(r,.116));
  }
  if(pattern==21){
    // Star and bars.
    base=mix(base,carbon,band(r,1.07));
    base=mix(base,amber,band(r-.93,.044));
    float a=mod(angle-1.5708+.628319,1.256637)-.628319;
    float star=r*(cos(a)+3.078*abs(sin(a)));
    return mix(base,flare,band(star,.844));
  }
  // Five cherry blossom petals, each with a small cleft at the tip.
  float a=mod(angle-1.5708+.628319,1.256637)-.628319;
  vec2 petal=r*vec2(cos(a),sin(a));
  float d=length((petal-vec2(.53,0.))*vec2(1.,1.63))+.117*(1.-smoothstep(0.,.10,abs(petal.y)));
  base=mix(base,carbon,band(d,.54));
  base=mix(base,flare,band(d,.483));
  base=mix(base,amber,band(r,.157));
  return mix(base,amber,band(r-.251,.039)*smoothstep(.35,.51,sin(10.*angle)));
}

vec3 collection(vec2 uv,vec2 q,bool deck){
  float t=uv.x, v=uv.y;
  vec3 base=mix(pearl,slate,.26*(1.-v));
  if(pattern==13){
    // Altitude — closed contours wrap an offset summit.
    vec2 ridge=uv-vec2(.49,.49);
    ridge.y+=.14*sin(8.*t+.8)+.051*cos(14.*t-4.*v);
    float h=length(ridge*vec2(1.43,1.))+.031*sin(17.*v+3.*t);
    base=mix(carbon,slate,smoothstep(.06,.78,h));
    base=mix(base,flare,band(h-.246,.132));
    base=mix(base,pearl,band(fract(10.*h)-.5,.069));
    return mix(base,amber,band(h-.45,.018));
  }
  if(pattern==14){
    // Argyle — inlaid diamonds crossed by a fine diagonal stitch.
    vec2 grid=uv*(deck?vec2(1.,3.):vec2(3.,1.5));
    vec2 tile=abs(fract(grid)-.5);
    float d=tile.x+tile.y;
    base=mix(carbon,slate,band(d-.5,.47));
    base=mix(base,flare,band(d,.445));
    base=mix(base,pearl,band(1.-d,.445));
    return mix(base,amber,band(abs(tile.x-tile.y),.021));
  }
  if(pattern==15){
    // Firebird — three tongues of flame, each with its own hot core.
    base=mix(carbon,slate,.44*v);
    for(int i=0;i<3;i++){
      float f=float(i);
      float s=deck?1.-v:t;
      float axis=(deck?t:v)-.22-.27*f;
      float heat=1.-smoothstep(.0,.96-.13*abs(1.-f),s);
      float flame=axis-.101*sin(7.8*s+f)*sin(3.14159*s);
      base=mix(base,flare,band(flame,.186*heat));
      base=mix(base,amber,band(flame+.061*heat,.076*heat));
    }
    return base;
  }
  if(pattern==16){
    float line=deck?t-.5:v-.50;
    base=mix(base,carbon,band(line,.13));
    base=mix(base,amber,band(abs(line)-.092,.013));
    return insignia(q,base);
  }
  if(pattern==17){
    // Manta — a curved delta with twin swept tips in negative space.
    float s=deck?abs(2.*t-1.):t;
    float crest=v-.78+.39*s*s;
    float keel=v-.11-.88*s+.31*s*s;
    float cut=max(crest,-keel);
    base=mix(slate,carbon,smoothstep(.03,.32,abs(keel)));
    base=mix(base,pearl,band(crest,.145));
    base=mix(base,flare,1.-smoothstep(-.006,.006,cut));
    base=mix(base,carbon,band(keel-.12*(1.-s),.046*(1.-s)));
    return mix(base,amber,band(keel+.051,.016));
  }
  if(pattern==18){
    // Deco — stepped gilt ribs and a contrasting scalloped crown.
    vec2 p=vec2(deck?abs(t-.5)*2.:t,v);
    float column=p.x*(deck?3.:6.);
    float crown=p.y-.86+.093*floor(column);
    base=mix(carbon,flare,smoothstep(-.01,.01,crown));
    base=mix(base,amber,band(crown+.057,.013));
    float arch=length(vec2(fract(column)-.5,5.*max(0.,crown+.23)));
    base=mix(base,amber,band(arch-.334,.055));
    return mix(base,slate,band(arch,.19));
  }
  if(pattern==19){
    // Relay — a three-lane circuit routed between annular pads.
    base=mix(carbon,slate,.34*v);
    for(int i=0;i<3;i++){
      float lane=float(i)-1.;
      float s=(deck?v:t)+.061*lane;
      float h=(deck?t:v)-.34-.185*lane;
      float trace=h-clamp(1.3*(s-.34),0.,.32);
      float pad=min(length(vec2(s-.16,h)),length(vec2(s-.84,h-.32)));
      base=mix(base,flare,band(trace,.029)*band(s-.5,.34));
      base=mix(base,carbon,band(pad,.081));
      base=mix(base,amber,band(pad-.056,.016));
    }
    return base;
  }
  if(pattern==20){
    // Tiger — asymmetric claws alternate from opposite edges.
    float s=deck?v:t, h=deck?t:v;
    float stripe=s*5.+.43*sin(h*4.+s*3.)+.12*sin(13.*s);
    float wave=abs(fract(stripe)-.5);
    base=mix(flare,amber,smoothstep(.25,1.,h));
    base=mix(base,carbon,band(wave,.37*max(0.,h-.19)));
    base=mix(base,carbon,band(.5-wave,.43*max(0.,.77-h)));
    return mix(base,pearl,band(h-.084,.02));
  }
  if(pattern==21){
    float line=deck?t-.5:v-.5;
    base=mix(base,carbon,band(line,.186));
    base=mix(base,flare,band(line,.146));
    base=mix(base,amber,band(line,.037));
    return insignia(q,base);
  }
  // Sakura — bright flowers on a curved lacquer stem.
  float stem=(deck?t:v)-.5+.17*sin(6.28318*(deck?v:t));
  base=mix(carbon,slate,smoothstep(-.58,.42,stem));
  base=mix(base,amber,band(stem,.013));
  base=insignia(q*1.24,base);
  if(!deck)base=insignia((q-vec2(1.49,-.47))*2.6,base);
  return base;
}
`
