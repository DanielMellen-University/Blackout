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

// Signed distance and winding parity for a traced livery contour.
void flameEdge(vec2 point,vec2 a,vec2 b,inout vec2 contour){
  vec2 edge=b-a, offset=point-a;
  vec2 nearest=offset-edge*clamp(dot(offset,edge)/dot(edge,edge),0.,1.);
  contour.x=min(contour.x,dot(nearest,nearest));
  if((a.y>point.y)!=(b.y>point.y)){
    if(point.x<a.x+(b.x-a.x)*(point.y-a.y)/(b.y-a.y))contour.y=-contour.y;
  }
}
float flameCoverage(vec2 contour){
  return 1.-smoothstep(-.65,.65,sqrt(contour.x)*contour.y);
}


vec3 collection(vec2 uv,vec2 q,bool deck){
  float t=uv.x, v=uv.y;
  vec3 base=mix(pearl,slate,.26*(1.-v));
  bool wing=region>1.5 && region<2.5, fin=region>3.5;
  if(pattern==13){
    // Outrun — a sunset over two ridgelines, with the road below the canopy.
    if(deck){
      float road=abs(t-.5)-.049-.48*(.81-v);
      base=mix(carbon,slate,1.-smoothstep(-.01,.01,road));
      base=mix(base,flare,band(road,.023));
      base=mix(base,amber,band(t-.5,.029)*band(v-.29,.102));
      return mix(base,amber,band(t-.5,.014)*band(v-.59,.051));
    }
    if(!wing){
      float beam=v-.16-.62*t;
      base=mix(carbon,slate,.56*v);
      return mix(base,fin?amber:flare,band(beam,.09*(1.-t)));
    }
    base=mix(flare,pearl,smoothstep(.34,.86,v));
    float ridge=max(.79-1.19*abs(t-.21),.65-.94*abs(t-.73));
    ridge+=.048*sin(25.*t+sign(p.x))+.023*cos(47.*t);
    base=mix(base,slate,1.-smoothstep(-.007,.007,v-ridge));
    float valley=.30+.55*abs(t-.46)+.054*sin(13.*t+2.*sign(p.x));
    base=mix(base,carbon,1.-smoothstep(-.008,.008,v-valley));
    return mix(base,flare,band(v-.13,.017));
  }
  if(pattern==14){
    // Shark — jaws narrow into the wingtips. Gill cuts behind the cockpit.
    if(deck){
      float gill=v-.44-.33*abs(t-.5);
      base=mix(pearl,slate,.5*v);
      float cuts=min(abs(gill),min(abs(gill-.146),abs(gill+.146)));
      base=mix(base,carbon,band(cuts,.062*(1.-abs(t-.5))));
      return mix(base,flare,band(cuts,.027));
    }
    if(!wing){
      float edge=t-.61-.25*v;
      base=mix(slate,carbon,smoothstep(-.02,.02,edge));
      return mix(base,flare,band(edge,.044));
    }
    float jaw=v-.40-.25*(t-.54)*(t-.54);
    float width=.215*max(0.,1.-4.*(t-.47)*(t-.47));
    base=mix(slate,pearl,smoothstep(.48,.80,v));
    base=mix(base,flare,band(jaw,1.18*width));
    base=mix(base,carbon,band(jaw,width));
    float row=abs(fract(7.*t+.48*step(jaw,0.))-.5);
    float teeth=band(jaw,width)*smoothstep(-.04,.04,abs(jaw)/max(.01,width)-.13-2.*row);
    base=mix(base,mix(amber,vec3(1.),.81),teeth);
    float eye=v-.76+.36*(t-.29);
    base=mix(base,carbon,band(abs(eye)+.49*abs(t-.29),.084));
    return mix(base,amber,band(length(vec2(2.*(t-.29),eye)),.047));
  }
  if(pattern==15){
    // Firebird — three tongues of flame, each with its own hot core.
    base=mix(carbon,slate,.44*v);
    if(deck){
      // The reference flame is traced in the deck panel's own coordinates.
      vec2 point=vec2(62.5-60.*t,166.-160.*v);
      if(point.x<5. || point.x>63. || point.y<12. || point.y>158.)return base;
      vec2 flame=vec2(1e6,1.);
      flameEdge(point,vec2(36.0,14.0),vec2(39.0,25.0),flame);
      flameEdge(point,vec2(39.0,25.0),vec2(43.0,39.0),flame);
      flameEdge(point,vec2(43.0,39.0),vec2(46.0,54.0),flame);
      flameEdge(point,vec2(46.0,54.0),vec2(48.0,69.0),flame);
      flameEdge(point,vec2(48.0,69.0),vec2(49.0,81.0),flame);
      flameEdge(point,vec2(49.0,81.0),vec2(52.0,72.0),flame);
      flameEdge(point,vec2(52.0,72.0),vec2(54.0,59.0),flame);
      flameEdge(point,vec2(54.0,59.0),vec2(55.0,43.0),flame);
      flameEdge(point,vec2(55.0,43.0),vec2(58.0,52.0),flame);
      flameEdge(point,vec2(58.0,52.0),vec2(60.0,67.0),flame);
      flameEdge(point,vec2(60.0,67.0),vec2(61.0,85.0),flame);
      flameEdge(point,vec2(61.0,85.0),vec2(60.0,100.0),flame);
      flameEdge(point,vec2(60.0,100.0),vec2(57.0,111.0),flame);
      flameEdge(point,vec2(57.0,111.0),vec2(52.0,123.0),flame);
      flameEdge(point,vec2(52.0,123.0),vec2(45.0,133.0),flame);
      flameEdge(point,vec2(45.0,133.0),vec2(37.0,142.0),flame);
      flameEdge(point,vec2(37.0,142.0),vec2(32.0,149.0),flame);
      flameEdge(point,vec2(32.0,149.0),vec2(29.0,156.0),flame);
      flameEdge(point,vec2(29.0,156.0),vec2(24.0,149.0),flame);
      flameEdge(point,vec2(24.0,149.0),vec2(19.0,142.0),flame);
      flameEdge(point,vec2(19.0,142.0),vec2(14.0,132.0),flame);
      flameEdge(point,vec2(14.0,132.0),vec2(10.0,122.0),flame);
      flameEdge(point,vec2(10.0,122.0),vec2(7.0,110.0),flame);
      flameEdge(point,vec2(7.0,110.0),vec2(6.0,98.0),flame);
      flameEdge(point,vec2(6.0,98.0),vec2(6.0,88.0),flame);
      flameEdge(point,vec2(6.0,88.0),vec2(8.0,75.0),flame);
      flameEdge(point,vec2(8.0,75.0),vec2(12.0,63.0),flame);
      flameEdge(point,vec2(12.0,63.0),vec2(14.0,54.0),flame);
      flameEdge(point,vec2(14.0,54.0),vec2(15.0,47.0),flame);
      flameEdge(point,vec2(15.0,47.0),vec2(17.0,60.0),flame);
      flameEdge(point,vec2(17.0,60.0),vec2(18.0,71.0),flame);
      flameEdge(point,vec2(18.0,71.0),vec2(19.0,80.0),flame);
      flameEdge(point,vec2(19.0,80.0),vec2(24.0,70.0),flame);
      flameEdge(point,vec2(24.0,70.0),vec2(29.0,59.0),flame);
      flameEdge(point,vec2(29.0,59.0),vec2(33.0,49.0),flame);
      flameEdge(point,vec2(33.0,49.0),vec2(36.0,39.0),flame);
      flameEdge(point,vec2(36.0,39.0),vec2(37.0,29.0),flame);
      flameEdge(point,vec2(37.0,29.0),vec2(36.0,14.0),flame);
      vec2 centerHeat=vec2(1e6,1.);
      flameEdge(point,vec2(40.0,43.0),vec2(41.0,55.0),centerHeat);
      flameEdge(point,vec2(41.0,55.0),vec2(42.0,68.0),centerHeat);
      flameEdge(point,vec2(42.0,68.0),vec2(41.0,82.0),centerHeat);
      flameEdge(point,vec2(41.0,82.0),vec2(39.0,96.0),centerHeat);
      flameEdge(point,vec2(39.0,96.0),vec2(36.0,110.0),centerHeat);
      flameEdge(point,vec2(36.0,110.0),vec2(34.0,123.0),centerHeat);
      flameEdge(point,vec2(34.0,123.0),vec2(33.0,135.0),centerHeat);
      flameEdge(point,vec2(33.0,135.0),vec2(31.0,146.0),centerHeat);
      flameEdge(point,vec2(31.0,146.0),vec2(29.0,155.0),centerHeat);
      flameEdge(point,vec2(29.0,155.0),vec2(25.0,149.0),centerHeat);
      flameEdge(point,vec2(25.0,149.0),vec2(21.0,142.0),centerHeat);
      flameEdge(point,vec2(21.0,142.0),vec2(19.0,132.0),centerHeat);
      flameEdge(point,vec2(19.0,132.0),vec2(18.0,124.0),centerHeat);
      flameEdge(point,vec2(18.0,124.0),vec2(20.0,113.0),centerHeat);
      flameEdge(point,vec2(20.0,113.0),vec2(23.0,103.0),centerHeat);
      flameEdge(point,vec2(23.0,103.0),vec2(27.0,92.0),centerHeat);
      flameEdge(point,vec2(27.0,92.0),vec2(31.0,81.0),centerHeat);
      flameEdge(point,vec2(31.0,81.0),vec2(35.0,69.0),centerHeat);
      flameEdge(point,vec2(35.0,69.0),vec2(38.0,57.0),centerHeat);
      flameEdge(point,vec2(38.0,57.0),vec2(40.0,43.0),centerHeat);
      vec2 leftHeat=vec2(1e6,1.);
      flameEdge(point,vec2(13.0,71.0),vec2(13.0,80.0),leftHeat);
      flameEdge(point,vec2(13.0,80.0),vec2(12.0,90.0),leftHeat);
      flameEdge(point,vec2(12.0,90.0),vec2(12.0,103.0),leftHeat);
      flameEdge(point,vec2(12.0,103.0),vec2(13.0,113.0),leftHeat);
      flameEdge(point,vec2(13.0,113.0),vec2(16.0,124.0),leftHeat);
      flameEdge(point,vec2(16.0,124.0),vec2(19.0,134.0),leftHeat);
      flameEdge(point,vec2(19.0,134.0),vec2(15.0,128.0),leftHeat);
      flameEdge(point,vec2(15.0,128.0),vec2(11.0,121.0),leftHeat);
      flameEdge(point,vec2(11.0,121.0),vec2(8.0,111.0),leftHeat);
      flameEdge(point,vec2(8.0,111.0),vec2(7.0,100.0),leftHeat);
      flameEdge(point,vec2(7.0,100.0),vec2(8.0,90.0),leftHeat);
      flameEdge(point,vec2(8.0,90.0),vec2(10.0,81.0),leftHeat);
      flameEdge(point,vec2(10.0,81.0),vec2(13.0,71.0),leftHeat);
      vec2 rightHeat=vec2(1e6,1.);
      flameEdge(point,vec2(56.0,66.0),vec2(58.0,78.0),rightHeat);
      flameEdge(point,vec2(58.0,78.0),vec2(58.0,92.0),rightHeat);
      flameEdge(point,vec2(58.0,92.0),vec2(56.0,105.0),rightHeat);
      flameEdge(point,vec2(56.0,105.0),vec2(53.0,117.0),rightHeat);
      flameEdge(point,vec2(53.0,117.0),vec2(47.0,127.0),rightHeat);
      flameEdge(point,vec2(47.0,127.0),vec2(40.0,135.0),rightHeat);
      flameEdge(point,vec2(40.0,135.0),vec2(35.0,143.0),rightHeat);
      flameEdge(point,vec2(35.0,143.0),vec2(32.0,150.0),rightHeat);
      flameEdge(point,vec2(32.0,150.0),vec2(33.0,137.0),rightHeat);
      flameEdge(point,vec2(33.0,137.0),vec2(37.0,125.0),rightHeat);
      flameEdge(point,vec2(37.0,125.0),vec2(42.0,113.0),rightHeat);
      flameEdge(point,vec2(42.0,113.0),vec2(47.0,101.0),rightHeat);
      flameEdge(point,vec2(47.0,101.0),vec2(51.0,88.0),rightHeat);
      flameEdge(point,vec2(51.0,88.0),vec2(54.0,75.0),rightHeat);
      flameEdge(point,vec2(54.0,75.0),vec2(56.0,66.0),rightHeat);
      float mask=flameCoverage(flame);
      float heat=max(flameCoverage(centerHeat),max(flameCoverage(leftHeat),flameCoverage(rightHeat)));
      base=mix(base,flare,mask);
      return mix(base,amber,heat*mask);
    }
    if(!wing)return mix(base,fin?amber:flare,smoothstep(.59,.97,t+.21*v));
    for(int i=0;i<3;i++){
      float f=float(i);
      float axis=v-.22-.27*f;
      float heat=1.-smoothstep(.0,.96-.13*abs(1.-f),t);
      float flame=axis-.101*sin(7.8*t+f)*sin(3.14159*t);
      base=mix(base,flare,band(flame,.186*heat));
      base=mix(base,amber,band(flame+.061*heat,.076*heat));
    }
    return base;
  }
  if(pattern==16){
    // One compass rose on the spine. The wings carry the bearing scale.
    if(deck){
      base=mix(base,carbon,band(t-.5,.13));
      base=mix(base,amber,band(abs(t-.5)-.092,.013));
      return insignia(q,base);
    }
    if(!wing){
      float cap=t+.22*v;
      base=mix(pearl,carbon,smoothstep(.78,.80,cap));
      return mix(base,amber,band(cap-.78,.018));
    }
    float scale=v-.42+.17*(t-.5);
    float graduation=abs(fract(12.*t+.5)-.5);
    float tick=.048+.058*band(fract(4.*t+.5)-.5,.085);
    base=mix(base,carbon,band(scale,.18));
    base=mix(base,amber,band(scale+.106,.012));
    base=mix(base,amber,band(graduation,.067)*band(scale+.08-.5*tick,.5*tick));
    float needle=clamp(.91-t,0.,1.)*.113;
    return mix(base,flare,band(scale-.115,needle)*band(t-.475,.435));
  }
  if(pattern==17){
    // A single ray silhouette with swept horns and a tapering whip tail.
    if(deck){
      float tail=t-.5+.16*sin(9.*v)*max(0.,1.-2.*v);
      float spread=abs(t-.5);
      float back=v-.74+.32*spread-.10*smoothstep(.17,.39,spread);
      float belly=v-.38-1.24*spread+1.13*spread*spread;
      float ray=max(back,-belly);
      base=mix(carbon,slate,.54*v);
      base=mix(base,flare,band(tail,.009+.082*v)*band(v-.215,.24));
      base=mix(base,flare,1.-smoothstep(-.01,.01,ray));
      return mix(base,amber,band(length(vec2(spread-.125,2.45*(v-.63))),.035));
    }
    if(!wing)return mix(carbon,slate,.38*v);
    float horn=v-.91+.41*sin(2.64*t);
    float belly=v-.10-.59*t*t*t;
    float ray=max(horn,-belly);
    base=mix(pearl,slate,.35*(1.-v));
    base=mix(base,carbon,1.-smoothstep(-.01,.01,ray));
    base=mix(base,flare,band(horn+.085,.087)*smoothstep(.0,.19,belly));
    vec2 spots=q-vec2(-.26,-.52);
    float d=min(length(spots),length(spots-vec2(-.46,.10))*1.48);
    d=min(d,length(spots-vec2(.33,.0))*1.8);
    return mix(base,amber,band(d,.124));
  }
  if(pattern==18){
    // Sabre — a curved, bevelled blade and a wrapped hilt.
    if(deck){
      float grip=abs(t-.5);
      base=mix(carbon,flare,band(grip,.127)*band(v-.302,.204));
      base=mix(base,carbon,band(v+.51*t-.465,.034)*band(grip,.129));
      base=mix(base,carbon,band(v+.51*t-.620,.034)*band(grip,.129));
      base=mix(base,amber,band(v-.53,.028)*band(grip,.34));
      return mix(base,slate,band(grip,.106)*step(.56,v));
    }
    if(!wing){
      float slash=v-.26-.56*t;
      return mix(carbon,fin?pearl:amber,band(slash,.18*max(0.,1.-t)));
    }
    float spine=v-.22-.41*t*t;
    float bevel=.425*max(0.,1.-t*t);
    base=mix(carbon,slate,.60*v);
    base=mix(base,flare,band(spine-.50*bevel,.50*bevel));
    base=mix(base,mix(pearl,flare,.47),band(spine-.83*bevel,.17*bevel));
    base=mix(base,carbon,band(spine-.64*bevel,.022));
    return mix(base,amber,band(spine+.068,.022)*band(t-.405,.363));
  }
  if(pattern==19){
    // Relay — conductors feed a single central microchip.
    base=mix(carbon,slate,.34*v);
    if(deck){
      vec2 chip=abs(uv-.5);
      float pin=band(fract(12.*v)-.5,.24)*band(v-.5,.167);
      base=mix(base,amber,pin*band(chip.x-.32,.074));
      base=mix(base,flare,band(chip.x,.28)*band(chip.y,.177));
      base=mix(base,carbon,band(chip.x,.236)*band(chip.y,.154));
      return mix(base,amber,band(length(q-vec2(.29,.64)),.065));
    }
    if(!wing){
      float pad=band(v-.48,.135)*band(t-.65,.21);
      return mix(base,fin?slate:flare,pad);
    }
    for(int i=0;i<3;i++){
      float lane=float(i)-1.;
      float s=t+.061*lane;
      float h=v-.34-.185*lane;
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
    if(deck){
      // Three curved claw marks with staggered tips.
      base=mix(carbon,slate,.38*v);
      for(int i=0;i<3;i++){
        float lane=float(i)-1.;
        float along=(v-.51+.066*lane)*(1.+.23*abs(lane));
        float cut=t-.49-.218*lane-.42*along+.32*along*along;
        float width=.076*max(0.,1.-6.25*along*along);
        base=mix(base,amber,band(cut,width));
        base=mix(base,flare,band(cut+.23*width,.72*width));
      }
      return base;
    }
    if(!wing){
      float claw=t-.6+.2*sin(3.*v);
      return mix(carbon,fin?amber:flare,band(claw,.29*v));
    }
    float s=t, h=v;
    float stripe=s*5.+.43*sin(h*4.+s*3.)+.12*sin(13.*s);
    float wave=abs(fract(stripe)-.5);
    base=mix(flare,amber,smoothstep(.25,1.,h));
    base=mix(base,carbon,band(wave,.37*max(0.,h-.19)));
    base=mix(base,carbon,band(.5-wave,.43*max(0.,.77-h)));
    return mix(base,pearl,band(h-.084,.02));
  }
  if(pattern==21){
    // The wing coordinates use absolute span, so both badges mirror.
    if(!wing){
      if(!fin)return pearl;
      // The upright fins get the same roundel, without the wing's bars.
      vec2 roundel=vec2(p.z+4.65,st.x-1.66)/.43;
      return insignia(roundel,mix(pearl,slate,.18*(1.-v)));
    }
    base=mix(base,carbon,band(v-.5,.186)*band(t-.49,.405));
    base=mix(base,flare,band(v-.5,.128)*band(t-.49,.388));
    base=mix(base,amber,band(v-.5,.037)*band(t-.49,.388));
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
