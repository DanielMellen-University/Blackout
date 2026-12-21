import { wallKey } from './cylinderTubeLighting'
import { provinces } from './cylinderTubeLandscape'

// Stretch all distance-based terrain transitions together. Keep the
// actual terrain samples and the texture coordinates unchanged.
export const detailRange=3
export const habitatHorizon=detailRange*1_560_000
export const habitatFarBlendStart=detailRange*1_090_000
export const habitatFarBlendEnd=detailRange*1_540_000
export const habitatSky=0xb3ccdb
const rgb=(hex:number)=>'vec3('+[16,8,0].map(i=>(((hex>>i)&255)/255).toFixed(5)).join(',')+')'

// Interpolate the broad soil and mineral palette per vertex. Keep deposits,
// exposed ledges, ice and shallow water attached to the interpolated surface.
export const habitatVertex=`
  attribute float gridWeight;
  varying float connector;
  varying vec4 soil;
  varying vec3 mineral;
  attribute vec4 lighting;
  varying vec3 along;
  varying vec2 horizons;
  void province(float climate){
    vec2 xy=(lighting.xy*255.-128.)/127.;
    along=vec3(xy,sqrt(max(0.,1.-dot(xy,xy))));
    horizons=lighting.zw;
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
  uniform float distanceScale;
  varying vec3 point,rockNormal,upDraft,data;
  varying vec2 station;
  varying vec4 soil;
  varying vec3 mineral;
  varying vec3 along;
  varying vec2 horizons;
  #ifdef WATER
    uniform float seaTime;
    uniform bool reduced;
  #endif
  #ifdef FAR_SHELL
    uniform sampler2D farBackdrop;
    uniform vec2 farViewport;
    vec3 proxyColor(){return texture2D(farBackdrop,gl_FragCoord.xy/farViewport).rgb;}
  #endif
  vec4 horizonOutput(vec3 color,float dist,float nearer){
    float fade=smoothstep(nearer*${detailRange}.,${habitatHorizon}.,dist);
    vec3 nearColor=mix(color,${rgb(habitatSky)},fade);
    #ifdef FAR_SHELL
      if(dist>${habitatFarBlendStart}.){
        float blend=smoothstep(${habitatFarBlendStart}.,${habitatFarBlendEnd}.,dist);
        // The proxy already carries distance haze. Fading the near surface
        // to sky first creates a pale false horizon at the handoff.
        return vec4(mix(color,proxyColor(),blend),1.);
      }
    #endif
    return vec4(nearColor,1.);
  }
  float fleck(vec2 uv){return texture2D(grain,uv).r-.5;}
  vec3 galleryLight(vec2 uv,vec3 n,vec3 up,vec3 sun,float height){
    // Recess markers and reflected light on the actual broad wall ribs.
    // No grid, longitudinal strip, or added draw calls.
    float facet=1.-clamp(dot(n,up),0.,1.);
    float key=max(0.,dot(n,sun));
    float crest=smoothstep(9400.,31000.,height);
    // Whole angular and axial periods agree at the tile and chart seams.
    float wear=fleck(vec2(25.*uv.x+7.*uv.y,13.*uv.x-19.*uv.y)+height*.000021);
    float broad=.5+.5*cos(6.283185*(2.*uv.x+uv.y));
    float broken=smoothstep(.15,.69,cos(6.283185*(5.*uv.x-2.*uv.y))+.33*wear);
    float access=smoothstep(.83,.99,broad)*broken*crest*facet;
    float trim=smoothstep(.28,.69,facet+.26*wear);
    vec3 base=mix(vec3(.19,.27,.30),vec3(.36,.50,.54),.49*crest+.33*trim+.11*broad);
    vec3 light=base*(.54+.58*key+.38*wear)+vec3(.14,.19,.25)*facet;
    return mix(light,vec3(.72,.53,.28),access*.46);
  }
  void main(){
    vec3 view=cameraPosition-point;
    float dist=length(view);
    #ifdef FAR_SHELL
      if(dist>=${habitatFarBlendEnd}.){gl_FragColor=vec4(proxyColor(),1.);return;}
    #endif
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
    view/=max(.01,dist);
    vec3 east=normalize(cross(up,along));
    vec3 sun=normalize(${wallKey[1]}*up+${wallKey[0]}*east+${wallKey[2]}*cross(east,up));
    float altitude=data.x,bank=altitude-data.z;
    // Integer angular turns and whole periods at every axial rebase.
    vec2 uv=vec2(station.x,station.y/65.536);
    #ifndef WATER
    if(connector>.999){
      vec3 panel=galleryLight(uv,n,up,sun,altitude);
      gl_FragColor=horizonOutput(panel,dist,1100000.);
      return;
    }
    #endif
    // Match the axial period to broad features around the shell. Only
    // use integer turns so tile rebases and the angular wrap stay exact.
    float detailDistance=dist/${detailRange}.;
    float nearDetail=1.-smoothstep(54000.,380000.,detailDistance);
    // Two oblique scales with integral periods meet across the wrap.
    float province=fleck(vec2(7.*uv.x-uv.y,5.*uv.x+2.*uv.y)+altitude*.000003);
    float cloud=.57*fleck(vec2(uv.x*29.+uv.y,uv.y-uv.x*19.)+
      vec2(.38,-.27)*province+altitude*.000006)+.43*province;
    float vein=fleck(vec2(92.*uv.x-uv.y*3.,4.*uv.y+uv.x*57.)
      +vec2(.14,-.21)*cloud+altitude*vec2(.000012,-.000016))*(.38+.62*nearDetail);
    #ifdef WATER
      float depth=max(0.,-bank);
      float openSea=smoothstep(4200.,9900.,depth);
      float ice=1.-smoothstep(.01,.20,data.y);
      float shoal=1.-smoothstep(20.,5100.,depth+330.*cloud);
      float nearby=1.-smoothstep(31000.,165000.,detailDistance);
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
      // A broad sky lobe follows the local vertical, with a darker
      // horizon where the terrain blocks the sky.
      float glint=smoothstep(.12,.94,dot(ray,up))*(1.-.8*shelter);
      vec3 reflected=mix(vec3(.45,.70,.87),mineral*.65+.20,shelter);
      reflected+=vec3(.27,.21,.13)*glint;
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
      float layer=altitude/8600.+.54*cloud+.21*vein;
      float fractures=(.26+.74*nearDetail)*fleck(vec2(uv.x*69.+uv.y*10.+layer*.11,layer-uv.y*2.+uv.x*7.));
      float grit=nearDetail*fleck(vec2(uv.x*194.-uv.y*17.,uv.y*37.+uv.x*81.)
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
      // Leave the geometric normal for slope, sky access and rims.
      float relief=mix(.18,.54,exposed)*(1.-.78*snow);
      vec3 detail=east*(vein-.6*grit)+along*(fractures+.55*grit);
      vec3 litNormal=normalize(n+relief*(detail-n*dot(n,detail)));
      float direct=max(0.,dot(litNormal,sun));
      float sky=.40+.60*max(0.,dot(n,up));
      float open=smoothstep(0.,26000.,altitude);
      vec3 fill=vec3(.19,.23,.30)+vec3(.22,.27,.31)*sky;
      // The lateral projection of the key rises .92 per .82 east.
      // Compare it to the east horizon (packed slope / 2). A broad
      // source and a pixel-wide penumbra soften the moving terminator.
      float pitch=${.5*wallKey[1]/wallKey[0]};
      float penumbra=.17+min(.16,fwidth(horizons.y));
      float shadow=smoothstep(pitch-penumbra,pitch+penumbra,horizons.y);
      vec3 key=vec3(.98,.86,.70)*direct*(1.-.62*shadow);
      // Soft bounce makes steep faces legible on the shaded wall.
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
      // Roll off snow and salt highlights without changing their hue.
      float peak=max(color.r,max(color.g,color.b));
      float excess=max(0.,peak-.80);
      color*=1.-(excess/max(.8,peak))*(excess/(excess+.20));
      // Restore midtone separation near the floor.
      float floorWeight=1.-smoothstep(1300.,6400.,altitude);
      float luma=dot(color,vec3(.299,.587,.114));
      color*=1.+.86*floorWeight*(1.-luma)*(luma-.50);

    #endif
    // Keep opposite slopes legible, even high above a large chamber.
    // Use the geometric wall frame on both sides of a shoreline. The
    // shallow sightline through a valley picks up cooler scattered light.
    float path=detailDistance*distanceScale;
    float acrossWall=smoothstep(.18,.88,abs(dot(view,up)));
    float air=1.-exp(-path*.0000027);
    float middle=smoothstep(32000.,195000.,path)*(1.-smoothstep(260000.,580000.,path));
    vec3 scatter=mix(vec3(.43,.66,.84),vec3(.66,.76,.82),acrossWall);
    vec3 haze=mix(scatter,${rgb(habitatSky)},smoothstep(290000.,860000.,path));
    color=mix(color,haze,air*(.27-.09*middle*acrossWall));
    #ifndef WATER
    if(connector>0.)color=mix(color,galleryLight(uv,n,up,sun,altitude),connector);
    #endif
    gl_FragColor=horizonOutput(color,dist,mix(1240000.,990000.,distanceScale));
  }
`
