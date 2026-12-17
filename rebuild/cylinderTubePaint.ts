import { wallKey } from './cylinderTubeLighting'
import { provinces } from './cylinderTubeLandscape'

// At this distance the shell is completely lost in the same light as the
// open axis. Use the identical cutoff for CPU culling and the final fade.
export const habitatHorizon=1_180_000
export const habitatSky=0xfff0cf
const rgb=(hex:number)=>'vec3('+[16,8,0].map(i=>(((hex>>i)&255)/255).toFixed(5)).join(',')+')'

// Interpolate the broad soil and mineral palette per vertex. Keep deposits,
// exposed ledges, ice and shallow water attached to the interpolated surface.
export const habitatVertex=`
  attribute float gridWeight;
  varying float connector;
  varying vec4 soil;
  varying vec3 mineral;
  uniform float windowOrigin;
  attribute vec4 lighting;
  varying vec2 ring;
  varying vec3 along;
  varying vec2 horizons;
  void province(float climate){
    // Angular offset to the first of three equal skylights. Interpolate
    // the unit circle so the fill stays continuous across the chart cut.
    float angle=6.28318530718*(windowOrigin+1./6.-chart.x);
    vec2 xy=(lighting.xy*255.-128.)/127.;
    along=vec3(xy,sqrt(max(0.,1.-dot(xy,xy))));
    horizons=lighting.zw;
    ring=vec2(cos(angle),sin(angle));
    float p=climate*${provinces.length-1}.;
    ${provinces.map(({soil,stone,snow},i)=>{
      const base=`vec4(${rgb(soil)},${snow}.)`
      return i===0?`soil=${base};mineral=${rgb(stone)};`:
        `float t${i}=smoothstep(${i-.9},${i-.1},p);
         soil=mix(soil,${base},t${i});mineral=mix(mineral,${rgb(stone)},t${i});`
    }).join('\n')}
  }
`

export const habitatFragment=`
  varying float connector;
  uniform sampler2D grain;
  uniform float windowOrigin,distanceScale;
  varying vec3 point,rockNormal,upDraft,data;
  varying vec2 station;
  varying vec4 soil;
  varying vec3 mineral;
  varying vec2 ring;
  varying vec3 along;
  varying vec2 horizons;
  #ifdef WATER
    uniform float seaTime;
    uniform bool reduced;
  #else
    // Project each strip onto the local wall normal and tangent. The
    // chord to the strip is (1-cos(a), sin(a)) in this basis. Weighting
    // by its opening angle cancels the normalization and fades a strip
    // as it becomes edge-on, without a singularity directly on the deck.
    float skyFill(vec2 surface){
      const mat2 third=mat2(-.5,.8660254,-.8660254,-.5);
      vec2 a=normalize(ring),b=third*a,c=third*b;
      vec3 light=surface.x*(1.-vec3(a.x,b.x,c.x))+surface.y*vec3(a.y,b.y,c.y);
      return dot(max(light,vec3(0.)),vec3(1./3.));
    }
    // Integral of a periodic strip. Filtering the unwrapped coordinate
    // preserves the mean light when a pixel spans several frames.
    float covered(float x,float width){
      return floor(x)*width+min(fract(x),width);
    }
    float strip(float x,float halfWidth){
      float span=max(.00001,fwidth(x));
      float lo=x+halfWidth-.5*span;
      return clamp((covered(lo+span,2.*halfWidth)-covered(lo,2.*halfWidth))/span,0.,1.);
    }
  #endif
  float fleck(vec2 uv){return texture2D(grain,uv).r-.5;}
  float line(float q,float width){
    float px=max(.00001,fwidth(q));
    float d=abs(fract(q+.5)-.5);
    return (1.-smoothstep(width-px*.5,width+px*.5,d))*(1.-smoothstep(.22,.6,px));
  }
  vec3 gridDeck(vec2 uv){
    // Both periods divide the full circumference and the axial rebase.
    vec2 cell=uv*vec2(32.,16.);
    float joint=max(line(cell.x,.014),line(cell.y,.014));
    float rail=line(cell.x*.25,.012);
    float hoop=line(cell.y*.125,.012);
    float white=.95+.05*cos(6.283185*cell.x*.25);
    return vec3(white*(1.-max(joint,max(rail,hoop))));
  }
  void main(){
    vec3 up=normalize(upDraft);
    #ifdef WATER
      vec3 n=normalize(rockNormal);
      if(dot(n,up)<0.) n=-n;
    #else
      // Steep faces can have mixed winding in the interpolated normal
      // field. Keep the tangent component continuous through vertical.
      vec3 n=rockNormal;
      n-=2.*min(dot(n,up),0.)*up;
      n=normalize(n+up*.0001);
    #endif
    vec3 view=cameraPosition-point;
    float dist=length(view);
    view/=max(.01,dist);
    vec3 east=normalize(cross(up,along));
    vec3 sun=normalize(${wallKey[1]}*up+${wallKey[0]}*east+${wallKey[2]}*cross(east,up));
    float altitude=data.x,bank=altitude-data.z;
    // Integer angular turns and whole periods at every axial rebase.
    vec2 uv=vec2(station.x,station.y/65.536);
    #ifndef WATER
    if(connector>.999){
      vec3 panel=gridDeck(uv);
      gl_FragColor=vec4(mix(panel,vec3(1.),smoothstep(120000.,620000.,dist)),1.);
      return;
    }
    #endif
    float cloud=fleck(vec2(uv.x*5.+uv.y,uv.y*2.-uv.x*3.)+altitude*0.000014);
    float vein=fleck(vec2(29.*uv.x-uv.y*4.,8.*uv.y+uv.x*11.)
      +vec2(.14,-.21)*cloud+altitude*vec2(.000027,-.000042));
    #ifdef WATER
      float depth=max(0.,-bank);
      float openSea=smoothstep(4200.,9900.,depth);
      float ice=1.-smoothstep(.01,.20,data.y);
      float shoal=1.-smoothstep(20.,5100.,depth+330.*cloud);
      float nearby=1.-smoothstep(31000.,165000.,dist);
      float shelter=clamp(horizons.x+horizons.y,0.,1.);
      // Integer turns in both axes keep the moving wave field continuous
      // across the shell cut and all 65.536 km tile rebases.
      vec2 swell=vec2(49.*uv.x+uv.y,2.*uv.y-11.*uv.x);
      vec2 wind=vec2(81.*uv.x-uv.y,3.*uv.y+29.*uv.x);
      float a=fleck(swell+vec2(.027,-.071)*seaTime+cloud*.24);
      float b=fleck(wind-vec2(.044,.105)*seaTime+.31*a);
      float chop=0.;
      if(!reduced){
        vec2 ripple=vec2(297.*uv.x+3.*uv.y,11.*uv.y-177.*uv.x);
        chop=nearby*fleck(ripple+vec2(.08,-.23)*seaTime+.43*b);
      }
      float energy=(.23+.32*openSea+.14*shoal)*(1.-.6*shelter)*(.60+.40*nearby);
      vec3 wave=normalize(n+energy*(east*(a+.42*chop)+along*(1.2*b-.45*a+.6*chop)));
      vec3 ray=reflect(-view,wave);
      float fresnel=pow(1.-clamp(dot(view,wave),0.,1.),3.);
      // The reflected chord hits a second point on this same ring.
      // Double its angle to locate that point relative to the skylights.
      vec2 chord=vec2(dot(ray,up),dot(ray,east));
      float spread=dot(chord,chord);
      vec2 hit=vec2(1.,0.)+2.*chord.x*vec2(-chord.x,chord.y)/max(.001,spread);
      float cosine=clamp(dot(hit,normalize(ring)),-1.,1.);
      float strips=cosine*(4.*cosine*cosine-3.);
      // Widen and dim unresolved highlights instead of tracing a
      // high-contrast outline around each ripple at boost speed.
      float clarity=1.-smoothstep(.22,1.35,fwidth(strips));
      float glint=smoothstep(reduced?.05:.26,1.,strips)*smoothstep(.03,.26,spread)
        *(.28+.72*clarity)*(.52+.48*nearby)
        *smoothstep(0.,.18,chord.x)*(1.-.8*shelter);
      vec3 reflected=mix(vec3(.47,.70,.85),mineral*.65+.22,shelter);
      reflected+=vec3(.30,.24,.14)*glint;
      vec3 bottom=mix(soil.rgb,mineral,.43)+.18*vein;
      vec3 shelf=mix(vec3(.045,.67,.60),vec3(.40,.81,.86),ice);
      shelf=mix(shelf,bottom,.58*(1.-smoothstep(0.,1400.,depth)));
      vec3 deep=mix(vec3(.027,.29,.39),vec3(.014,.105,.255),openSea);
      vec3 color=mix(deep,shelf,shoal)+vec3(.03,.10,.11)*(a+.7*b+.4*chop);
      color=mix(color,reflected,.10+.49*fresnel);
      float specular=pow(max(0.,dot(ray,sun)),reduced?16.:42.);
      color+=vec3(1.,.93,.76)*(.14*glint+.38*specular)*(1.-.55*shelter);
      // Breakers occur in exposed shallows, with no change to the
      // actual contact surface. Avoid outlining the entire coastline.
      float foam=(1.-smoothstep(40.,660.,depth))*smoothstep(-.09,.29,a+b+chop+.21*vein);
      color=mix(color,vec3(.82,.96,.95),foam*(1.-shelter)*nearby*(reduced?.31:.76));
    #else
      float slope=clamp(1.-dot(n,up),0.,1.);
      float layer=altitude/5700.+.54*cloud+.21*vein;
      float fractures=fleck(vec2(uv.x*69.+uv.y*10.+layer*.11,layer-uv.y*2.+uv.x*7.));
      float grit=fleck(vec2(uv.x*194.-uv.y*17.,uv.y*37.+uv.x*81.)
        +vec2(.23,.16)*vein+altitude*vec2(.00016,-.00028));
      float dry=smoothstep(.52,.81,data.y);
      float exposed=smoothstep(.06,.42,slope+.15*vein+.15*fractures+.08*cloud);
      float strata=sin(6.283185*layer);
      vec3 stone=mineral*(.94+.58*fractures+.28*vein+.26*cloud+.41*grit+
         (.045+.066*dry)*strata*(1.-smoothstep(.12,.52,fwidth(layer))));
      vec3 ground=soil.rgb*(.90+.58*cloud+.37*vein+.26*fractures+.47*grit);
      float beach=1.-smoothstep(60.,520.,bank+vein*330.);
      vec3 sand=mix(vec3(.87,.75,.55),vec3(.70,.88,.94),1.-smoothstep(.0,.17,data.y));
      ground=mix(ground,sand,beach*(.46+.37*dry));
      stone*=1.-.28*beach;
      float snow=smoothstep(.82,1.14,altitude/soil.a+.33*cloud+.25*vein+.18*fractures)
        *(1.-smoothstep(.19,.59,slope+.14*fractures));
      vec3 color=mix(mix(ground,stone,exposed),vec3(.86,.95,.99)+.09*vein,snow);
      // Light fractures and grain in the same wall frame as the broad
      // ridges. The existing mipmapped samples lose amplitude at distance.
      // Leave the geometric normal for slope, skylight access and rims.
      float relief=mix(.18,.54,exposed)*(1.-.78*snow);
      vec3 detail=east*(vein-.6*grit)+along*(fractures+.55*grit);
      vec3 litNormal=normalize(n+relief*(detail-n*dot(n,detail)));
      float direct=max(0.,dot(litNormal,sun));
      float sky=skyFill(vec2(dot(n,up),dot(n,east)));
      float open=smoothstep(0.,26000.,altitude);
      vec3 fill=vec3(.20,.25,.34)+vec3(.20,.25,.29)*sky;
      // The lateral projection of the key rises .92 per .82 east.
      // Compare it to the east horizon (packed slope / 2). A broad
      // source and a pixel-wide penumbra soften the moving terminator.
      float pitch=${.5*wallKey[1]/wallKey[0]};
      float penumbra=.17+min(.16,fwidth(horizons.y));
      float shadow=smoothstep(pitch-penumbra,pitch+penumbra,horizons.y);
      vec3 key=vec3(.98,.82,.60)*direct*(1.-.56*shadow);
      // Broad, low floors already see all three strips. Keep the extra
      // bounce on tilted faces so small rises still read in a tight neck.
      float wall=smoothstep(.025,.4,slope);
      float access=1.-.22*(horizons.x+horizons.y);
      color*=fill*(.60+.22*wall+.18*open)*access+key;
      color+=vec3(.10,.16,.22)*sky*(1.-direct)*wall*access;
      // Keep rim light on exposed crests. The lee face below a crest
      // should stay darker than the lip, even at grazing incidence.
      float grazing=1.-clamp(abs(dot(n,view)),0.,1.);
      float rim=grazing*grazing*(.45+.55*grazing);
      float crest=open*access*(1.-shadow)*smoothstep(.12,.53,slope);
      color+=mix(vec3(.04,.07,.11),vec3(.38,.32,.22),crest)*rim;
      color+=vec3(.085,.104,.12)*crest*(.5+.5*direct);
      // Recessed longitudinal mirrors, framed by two rails. Their
      // cross members repeat exactly at the chart's 65.536 km rebase.
      float across=3.*(uv.x-windowOrigin)-.5;
      float panel=abs(fract(across+.5)-.5);
      float frame=strip(across,.040),pane=strip(across,.035);
      float rib=1.-strip(uv.y,.019);
      // Keep a bright core and cooler edges. Apply reflected light to
      // the adjacent ground only, so it cannot blow out the panel ribs.
      float core=1.-smoothstep(.003,.036,panel);
      vec3 glass=mix(vec3(.64,.83,.92),vec3(.99,.96,.82),core)+.045*cloud;
      vec3 rail=vec3(.22,.32,.37)+.18*sky;
      vec3 deck=mix(rail,glass,.40+.60*rib);
      color+=vec3(.18,.15,.10)*(1.-smoothstep(.040,.094,panel));
      // Roll off snow and salt highlights before compositing emissive
      // glass. Scale by the peak channel to preserve the mineral hue.
      float peak=max(color.r,max(color.g,color.b));
      float excess=max(0.,peak-.80);
      color*=1.-(excess/max(.8,peak))*(excess/(excess+.20));
      // Broad fill can flatten the last few kilometres of relief at
      // wall level. Restore midtone separation without moving either
      // endpoint, shifting the hue or affecting the emissive strips.
      float floorWeight=1.-smoothstep(1300.,6400.,altitude);
      float luma=dot(color,vec3(.299,.587,.114));
      color*=1.+.86*floorWeight*(1.-luma)*(luma-.50);
      color=mix(color,rail,frame)+(deck-rail)*min(pane,frame);
    #endif
    // Keep opposite slopes legible, even high above a large chamber.
    // Use the geometric wall frame on both sides of a shoreline. The
    // shallow sightline through a valley picks up cooler scattered light.
    float path=dist*distanceScale;
    float acrossWall=smoothstep(.18,.88,abs(dot(view,up)));
    float air=1.-exp(-path*.0000034);
    float middle=smoothstep(32000.,195000.,path)*(1.-smoothstep(260000.,580000.,path));
    vec3 scatter=mix(vec3(.43,.66,.84),vec3(.66,.76,.82),acrossWall);
    vec3 haze=mix(scatter,${rgb(habitatSky)},smoothstep(290000.,860000.,path));
    color=mix(color,haze,air*(.78-.17*middle*acrossWall));
    #ifndef WATER
    if(connector>0.)color=mix(color,mix(gridDeck(uv),vec3(1.),smoothstep(120000.,620000.,dist)),connector);
    #endif
    gl_FragColor=vec4(mix(color,${rgb(habitatSky)},smoothstep(mix(950000.,620000.,distanceScale),${habitatHorizon}.,dist)),1.);
  }
`
