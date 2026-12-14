import { Vector2, Vector3 } from 'three'
export { createArchipelago } from './archipelago'
export { createTerrainStream } from './terrainStream'
export { paintFragment, paintUniforms } from './regionPaint'
export { atlasVertex, createTerrainAtlas } from './terrainAtlas'

// All of the surfaces use display-space colours, including the existing
// livery. Pick the light once per seed, not on a frame or camera change.
export function daylight(seed:number){
  const drift={value:new Vector2()}
  const lightDir={value:new Vector3()}
  const zenith={value:new Vector3()}
  const skyline={value:new Vector3()}
  const sunlight={value:new Vector3()}
  function reset(next:number){
    const h=Math.imul(next^(next>>>16),0x9e3779b1)>>>0
    const warm=(h>>>28)/15
    drift.value.set((h>>>8)&255,(h>>>16)&255)
    lightDir.value.set((h&1?-1:1)*(.65+.18*warm),1.08-.345*warm,.51).normalize()
    zenith.value.set(.123+.09*warm,.407+.046*warm,.839-.077*warm)
    skyline.value.set(.763+.155*warm,.896-.054*warm,.987-.15*warm)
    sunlight.value.set(1.15,1.055-.069*warm,.928-.135*warm)
  }
  reset(seed)
  return {uniforms:{drift,lightDir,zenith,skyline,sunlight},reset}
}

// Keep the far silhouette long. Blue air settles between lower ridges;
// summits remain legible above it. The final fade meets the sky before
// the last clipmap edge or the extended vertical clip plane.
export const atmosphere=`
  uniform vec2 drift;
  uniform vec3 lightDir, zenith, skyline, sunlight;
  varying vec3 relative;
  #ifdef GRID
    varying float sunlit;
  #endif
  #if defined(GRID) && !defined(RIVER)
  varying vec3 bedNormal;
  uniform sampler2D reliefMap;
  // Project onto the broad slope, not the view. XY are signed tangents
  // stored around .5 so filtering cancels sub-pixel roughness naturally.
  vec4 reliefAt(vec3 p,vec3 w){
    vec4 x=texture2D(reliefMap,p.zy,-.57)-.5;
    vec4 y=texture2D(reliefMap,p.xz,-.57)-.5;
    vec4 z=texture2D(reliefMap,p.xy,-.57)-.5;
    vec3 gradient=w.x*vec3(0.,x.y,x.x)+w.y*vec3(y.x,0.,y.y)+w.z*vec3(z.x,z.y,0.);
    vec2 relief=w.x*x.zw+w.y*y.zw+w.z*z.zw;
    return vec4(gradient,relief.x+.56*relief.y);
  }
  #endif
  void main(){
    vec3 ray=normalize(relative);
    float glow=clamp(dot(ray,lightDir),0.,1.);
    vec3 horizon=mix(skyline,vec3(1.,.954,.855),.54*pow(glow,6.));
    vec3 skyColor=mix(horizon,zenith,1.-exp(-3.3*max(0.,ray.y+.014)));
    skyColor+=vec3(.17,.145,.095)*pow(glow,15.);
    #ifdef GRID
      float dist=length(relative);
      // The page edge is horizontal. Use the thinner vertical column
      // for high views instead of losing an entire mountain to its height.
      float horizontal=length(relative.xz);
      float path=length(vec2(horizontal,min(26400.,.215*abs(relative.y))));
      float valley=1.-smoothstep(880.,9800.,world.y);
      float pool=smoothstep(160.,6400.,path)*(1.-smoothstep(12600.,29800.,path));
      float veil=.426*(1.-exp(-.000069*path))+.198*smoothstep(8300.,51000.,path)
        +.122*valley*pool;
      veil=mix(veil,1.,max(smoothstep(39700.,73500.,horizontal),smoothstep(210000.,248000.,dist)));
      vec3 mist=mix(vec3(.354,.542,.729),horizon,.13+.48*pow(glow,5.));
      vec3 air=mix(mist,skyColor,smoothstep(3800.,37500.,dist));
    #endif
`
export const skyShader=`
  // Broken banks of high cloud, well above the horizon fade.
  vec2 uv=ray.xz/max(.085,ray.y+.082);
  vec2 breeze=mat2(.86,.51,-.51,.86)*uv*vec2(1.65,3.6)+drift+clock*.002;
  float billow=noiseAt(breeze)+.45*noiseAt(2.4*breeze)+.21*noiseAt(5.1*breeze);
  float cloud=smoothstep(.134,.52,billow)*smoothstep(.02,.19,ray.y);
  vec3 vapour=mix(vec3(.852,.900,.972),vec3(1.,.992,.935),smoothstep(.1,.48,billow));
  vec3 col=mix(skyColor,vapour,.51*cloud)+vec3(.69,.58,.37)*pow(glow,195.);
  gl_FragColor=vec4(mix(col,vec3(1.,.993,.908),smoothstep(.99946,.99958,glow)),1.);
`

export const rockShader=`
  // Keep faceted sunlight, but let a wider slope choose the material.
  // Otherwise every other triangle along a sharp ridge can switch between
  // snow and bare rock, or between a grassy shelf and a dark wall.
  vec3 face=normalize(cross(dFdx(relative),dFdy(relative)));
  if(face.y<0.)face=-face;
  vec3 bed=normalize(mix(normalize(bedNormal),face,.105));
  float shelf=smoothstep(.64,.96,bed.y);

  // Paint cliffs in their own plane. A top-down wash alone turns into
  // vertical smears on the side of a steep range. These weights belong to
  // the ground slope, so they don't change with the viewing angle.
  vec2 p=mat2(.8,.6,-.6,.8)*world.xz;
  vec2 wallX=world.zy*vec2(.91,1.37);
  vec2 wallZ=world.xy*vec2(.91,1.37);
  vec3 weights=bed*bed;
  weights*=weights*bed*bed;
  weights/=dot(weights,vec3(1.));
  float wash=dot(weights,vec3(noiseAt(wallX/368.),noiseAt(p/510.),noiseAt(wallZ/368.)));
  wash+=.49*noiseAt(world.xz/148.+world.y*.0018);
  float fleck=noiseAt((p+vec2(.4,-.6)*world.y)/51.+wash);
  // Project the same weathered stone at successively finer metre scales.
  // Bend the coordinates with the larger folds to avoid a tiled repeat.
  vec3 grainPos=world*vec3(1.,1.83,1.);
  vec3 warp=vec3(.74*wash,.65*fleck,.41*wash-.32*fleck);
  vec4 crag=reliefAt(grainPos/2430.+world.y*.000068+.018*warp,weights);
  vec4 chips=reliefAt(grainPos.yzx/571.+.055*warp.yzx,weights.yzx).zxyw;
  vec4 gritFine=reliefAt(grainPos.zxy/126.+.068*warp.zxy,weights.zxy).yzxw;
  vec4 gritNear=reliefAt(world*vec3(1.08,1.4,1.61)/23.7+.14*warp,weights);
  float brush=crag.w;
  float grit=gritFine.w+.62*chips.w+.86*gritNear.w;
  float rockiness=1.-shelf;
  float roughness=mix(.32,1.24,rockiness)*(1.-.45*rockMix.x);
  vec3 bump=crag.xyz+.84*chips.xyz+.73*gritFine.xyz+.65*gritNear.xyz;
  vec3 n=normalize(mix(face,bed,.81)+roughness*1.15*(bump-bed*dot(bump,bed)));
  float exposure=dot(n,lightDir);
  float tone=.07+.93*smoothstep(-.18,.82,exposure);
  float tint=smoothstep(-.39,.41,wash+.38*fleck+.315*brush);
  // Irregular bedding planes, not evenly spaced contour lines. Only
  // coherent bands survive the pixel footprint at a distance.
  float fold=noiseAt(p/1450.+vec2(.04,-.23)*world.y/220.);
  float plate=(world.y+.237*world.x-.129*world.z+283.*fold+72.*wash+9.*fleck+9.*brush)/97.;
  float stripe=noiseAt(vec2(.89*plate,.62*fold+.17*wash))+.52*noiseAt(vec2(plate*2.85,.8*wash+.5));
  float bedding=smoothstep(.09,.25,stripe+.11*fleck)*smoothstep(-.32,.21,fold+.64*wash)
    *(1.-smoothstep(.06,.38,fwidth(plate)));
  float stone=smoothstep(-.75,.61,wash+.45*fleck+.59*brush);
  vec3 granite=mix(vec3(.133,.163,.207),vec3(.567,.526,.48),.08+.63*stone+.29*shelf);
  granite*=1.-.31*bedding;
  granite+=vec3(.108,.103,.089)*smoothstep(.2,.31,-stripe)*rockiness;
  float dune=rockMix.x, red=rockMix.y, mountain=rockMix.z, ice=rockMix.w;
  float basalt=ecoMix.x, marsh=ecoMix.y, canopy=ecoMix.z;
  // A 90 m sediment scale, with different pigments and widths on each
  // bed. Texture filtering suppresses the finest seams in the distance.
  float layer=(world.y+.034*world.x+.021*world.z+87.*fold+19.*wash+8.*fleck)/90.;
  float bands=.5+noiseAt(vec2(layer,38.25+.34*wash));
  float vein=1.-smoothstep(.06,.265,abs(fract(layer+.72*bands)-.5));
  vein*=smoothstep(.55,.84,bands)*(1.-smoothstep(.08,.48,fwidth(layer)));
  float grove=smoothstep(-.128,.236,fleck+.23*wash+.32*grit);
  tint=clamp(tint+.31*grit+.33*brush,0.,1.);
  vec3 plants=mix(lowTint,highTint,mix(tint,.54*tint+.46*grove,canopy));
  plants=mix(plants,vec3(.366,.399,.59),marsh*.27*(1.-grove));
  float wind=(.914*world.x-.406*world.z)/8.7+3.2*wash+1.25*fleck;
  float ripple=sin(wind*6.2831853)*(1.-smoothstep(.10,.48,fwidth(wind)));
  plants*=1.+.026*ripple*dune*(1.-smoothstep(115.,495.,dist));
  float rake=dot(n.xz,normalize(lightDir.xz));
  tone=mix(tone,.42+.57*smoothstep(-.23,.19,rake),dune*.78);
  vec3 redStone=mix(vec3(.607,.246,.16),vec3(.96,.594,.325),.57*tint+.32*bands+.11*stone);
  redStone=mix(redStone,vec3(.957,.754,.512),.4*vein);
  vec3 shale=mix(granite,redStone,red);
  shale=mix(shale,vec3(.608,.368,.221),.83*dune);
  shale=mix(shale,mix(vec3(.13,.127,.164),vec3(.348,.305,.318),stone),basalt);
  float highRock=smoothstep(360.,1450.,world.y+280.*wash)*mountain;
  // Thin soil clings to the ledges, interrupted by tongues of scree
  // rather than a single fuzzy green band at one slope.
  float soil=smoothstep(.695,.936,bed.y+.20*brush+.110*grit+.110*wash);
  vec3 base=mix(shale,plants,soil*(1.-highRock));
  float beach=(1.-smoothstep(.5,10.,elevation+4.*wash+2.*fleck))*smoothstep(.61,.95,bed.y);
  base=mix(base,vec3(.965,.872,.649)*(.98+.075*wash+.046*fleck),beach);
  // Broad skylight still models the faces in a deep mountain shadow.
  tone*=mix(.27,1.,sunlit);
  vec3 shade=base*vec3(.365,.447,.59)+vec3(.036,.055,.092);
  vec3 col=mix(shade,base*sunlight+vec3(.033,.031,.025),tone);
  // Ice catches blue skylight on broken shelves, even in deep shade.
  float snowHeight=world.y+389.*wash+108.*fleck-168.*bed.x+417.*(bed.y-.73)+320.*brush+148.*grit;
  float snow=smoothstep(-42.,127.,snowHeight-ecoMix.w)
    *smoothstep(.56-.17*ice,.82-.11*ice,bed.y+.22*wash+.42*brush+.23*grit+.16*bump.y);
  vec3 frost=mix(vec3(.396,.53,.741),vec3(1.,.993,.979),tone);
  vec3 blueIce=mix(vec3(.309,.511,.714),vec3(.878,.967,.998),.69*tone+.31*stone);
  // A blue fracture and a paler lip across the low, snow-covered ice.
  // Suppress lines thinner than the sampling footprint at long range.
  float fault=noiseAt(p*vec2(.0026,.0083)+vec2(wash,.6*fold))+.35*wash+.13*fleck;
  float seams=ice*shelf*smoothstep(-.18,.17,fold+.65*wash)
    *(1.-smoothstep(.023,.115,fwidth(fault)));
  float groove=(1.-smoothstep(.005,.043,abs(fault)))*seams;
  float lip=(1.-smoothstep(.005,.039,abs(fault-.047)))*seams;
  blueIce=mix(blueIce,vec3(.13,.43,.68),.60*groove)+.11*lip;
  col=mix(col,mix(frost,blueIce,ice*.78),snow);
  // The caldera floor is fractured, glowing basalt, not another water
  // surface. Keep the glow local to the vent at coarse viewing distances.
  float ember=vent*(1.-smoothstep(4500.,13000.,dist));
  float magma=smoothstep(.41,.89,ember+.19*wash+.12*fleck)*smoothstep(.38,.92,bed.y);
  float crack=1.-smoothstep(.01,.084,abs(fleck+.19*brush+.30*wash+.18*grit));
  vec3 crust=mix(vec3(.16,.066,.078),vec3(.96,.163,.017),.11+.89*tint);
  vec3 molten=mix(crust,vec3(1.29,.825,.225),crack);
  col=mix(col,molten,magma);
  col+=vec3(.36,.074,.009)*ember*ember;
  float edge=pow(max(0.,1.-abs(dot(n,ray))),4.);
  col+=edge*.075*sunlight*max(.0,exposure);
  float micro=clamp(.31*brush+.40*chips.w+.38*gritFine.w+.48*gritNear.w,-.49,.43);
  col*=.97+.115*fleck+.107*wash+micro*mix(.87,1.42,rockiness)*(1.-.61*snow);
  gl_FragColor=vec4(mix(col,air,veil),1.);
`

export const waterShader=`
  float depth=-elevation;
  float width=min(2.,.6*fwidth(depth));
  if(depth<0.)discard;
  vec2 sea=world.xz+drift*47.+clock*vec2(.9,.31);
  float swell=noiseAt(sea/53.);
  float wave=noiseAt(sea*vec2(.075,.23)+swell+clock*.17);
  float shelf=1.-smoothstep(1.,43.,depth+4.*swell);
  vec3 deep=mix(vec3(.044,.359,.581),vec3(.024,.189,.401),smoothstep(22.,152.,depth));
  vec3 col=mix(deep,vec3(.133,.790,.747),shelf);
  col+=vec3(.03,.056,.059)*(swell+.4*wave);
  vec3 normal=normalize(vec3(.061*swell,1.,.102*wave));
  float grazing=1.-clamp(-dot(ray,normal),0.,1.);
  col=mix(col,horizon,.33*pow(grazing,4.)*(1.-.72*shelf));
  float spec=clamp(dot(reflect(ray,normal),lightDir),0.,1.);
  col*=mix(vec3(.298,.444,.555),vec3(1.),sunlit);
  col+=sunlight*sunlit*(.23*pow(spec,48.)+.95*pow(spec,438.));
  float wavelet=noiseAt(sea*vec2(.067,.159)+vec2(.52*wave,1.3*swell));
  float sparkle=smoothstep(.29,.47,wavelet+.20*wave);
  col+=vec3(.093,.149,.153)*sparkle*(1.-smoothstep(500.,2500.,dist));
  float edge=depth+.93*swell+.72*wave;
  float foam=1.-smoothstep(.36-width,1.34+width,edge);
  foam+=.30*(1.-smoothstep(.20+width,1.24+width,abs(edge-3.-1.42*wavelet)))*smoothstep(-.01,.38,swell);
  col=mix(col,mix(vec3(.35,.595,.732),vec3(.925,.993,1.),sunlit),min(foam,1.));
  gl_FragColor=vec4(mix(col,air,veil),1.);
`
