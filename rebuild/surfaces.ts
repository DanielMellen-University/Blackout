export const inletAtmosphere=`
      const vec3 lightDir = vec3(-.31,.135,.941);
      void main(){
        vec3 ray=normalize(world-cameraPosition);
        float glow=max(dot(ray,lightDir),0.);
        float haze=1.-exp(-dot(world-cameraPosition,world-cameraPosition)*.00000025);
        vec3 horizon=vec3(1.,.706,.54)+vec3(.17,.21,.18)*pow(glow,18.);
        #ifdef GRID
          float dist=length(world-cameraPosition);
          float veil=.40*(1.-exp(-dist*.00011))+.32*smoothstep(5000.,60000.,dist)+.29*smoothstep(64000.,74500.,dist);
          vec3 skyColor=mix(horizon,vec3(.17,.37,.62),smoothstep(-.05,.52,ray.y));
          vec3 air=mix(vec3(.61,.71,.84),skyColor,smoothstep(3000.,15600.,dist));
          // Pool scattered light below the peaks. Leave the nearest shore
          // and the outer skyline blend unchanged on both land and water.
          float basin=1.-smoothstep(80.,1050.,world.y);
          float layer=smoothstep(450.,3800.,dist)*(1.-smoothstep(8500.,15600.,dist));
          veil=min(1.,veil+layer*(.04+.21*basin));
          air=mix(air,vec3(.51,.64,.84)+vec3(.34,.105,-.045)*glow*glow*glow*glow,layer*.74);
        #endif
`

// Inlet stone, snowfields and shallows share the same surface and edges.
export const rockShader=`
  vec3 n=normalize(slope);
  vec2 face=vec2(world.x*.79+world.z,world.y+.24*world.x);
  float wash=noiseAt(world.xz*.004)+.48*noiseAt(face*.014);
  float cleft=noiseAt(face*vec2(.037,.009)+wash*2.);
  float facet=noiseAt(world.xz*.043+world.y*.011+cleft);
  float fold=world.y+world.x*.31+wash*62.+cleft*18.;
  float seam=noiseAt(vec2(face.x*.023,fold*.071))+.48*noiseAt(face*.34);
  // Cross the main grain with a second vertical projection. Where one
  // runs edge-on to a cliff, the other still resolves the rock face.
  vec2 crossFace=vec2(world.x-.79*world.z,world.y-.24*world.z);
  float wall=1.-smoothstep(.47,.86,n.y);
  float grit=noiseAt(crossFace*vec2(.74,1.08))+.52*noiseAt(face*1.68);
  float fleck=noiseAt(crossFace*vec2(.16,.29)+vec2(cleft,seam));
  float sun=dot(n,normalize(vec3(-.72,.44,.53)))+.27*facet+.15*seam+.19*fleck;

  // Let snow collect on shelves and in clefts. Even above the snowline
  // the steepest faces retain exposed bands of stone.
  float fracture=noiseAt(vec2(world.x-.43*world.z,world.y+.26*world.z)*vec2(.026,.008)+wash);
  float deposit=n.y+.26*wash+.33*fracture+.18*cleft+.12*facet+.08*seam;
  float altitude=world.y+385.*wash+172.*cleft+95.*seam-115.*n.x;
  // A sheltered slate basin beyond the eastern ridge. Warp the margins
  // with the same folds as the rock so the transition follows the slopes.
  vec2 basinXZ=world.xz-vec2(-4300.,4600.);
  vec2 basinUV=vec2(basinXZ.x+.36*basinXZ.y,basinXZ.y-.18*basinXZ.x)/vec2(3300.,2500.);
  float slate=1.-smoothstep(.2,1.,dot(basinUV,basinUV)+.36*wash+.15*cleft);
  float inland=province.x, dry=province.y, high=province.z;
  altitude-=inland*mix(520.+550.*high,2400.,dry);
  float snow=smoothstep(792.,922.,altitude+360.*(deposit-.74)-260.*slate)
    *smoothstep(.625,.783,deposit+.06*smoothstep(900.,1650.,world.y));
  vec3 base=mix(vec3(.195,.206,.264),vec3(.616,.474,.375),clamp(.47+wash*.66+seam*.26+.34*cleft,0.,1.));
  base=mix(base,vec3(.59,.397,.227),smoothstep(.79,1.08,n.y+wash*.21));
  vec3 shale=mix(vec3(.095,.19,.235),vec3(.42,.51,.46),smoothstep(.56,1.,deposit));
  base=mix(base,shale+base*.14,slate);
  // Strata pick out mesa lips, while sheltered wet slopes carry
  // cooler green ground and broken stone beneath the snowline.
  float shelf=smoothstep(.48,.95,deposit);
  vec3 heath=mix(vec3(.23,.239,.254),vec3(.32,.43,.165)+wash*.19,shelf);
  vec3 granite=mix(vec3(.156,.183,.233),vec3(.4,.49,.53),shelf);
  float strata=.5+.5*sin(world.y*.052+wash*1.8+cleft);
  vec3 redrock=mix(vec3(.49,.163,.094),vec3(.82,.451,.216),.35*strata+.65*shelf);
  vec3 sand=mix(vec3(.53,.285,.153),vec3(.81,.609,.375),shelf);
  float dune=inland*dry*(1.-high);
  base=mix(base,mix(mix(heath,granite,high),mix(sand,redrock,high),dry),inland);
  base=mix(vec3(.8,.68,.49),base,smoothstep(1.,13.,world.y+wash*7.));
  vec3 shadow=base*vec3(.28,.39,.58)+vec3(.03,.051,.1);
  vec3 lit=base*vec3(1.54,1.19,.84)+vec3(.18,.092,.035);
  vec3 col=mix(shadow,lit,smoothstep(-.06,.74,sun));
  col*=.93+mix((.35+.16*wall)*grit+.25*seam+.19*cleft+(.19+.17*wall)*fleck+.22*fracture,.11*grit+.04*wash,dune);
  vec3 ice=mix(vec3(.39,.505,.69),vec3(1.,.94,.862),smoothstep(.01,.76,sun));
  col=mix(col,ice*(.974+.079*grit+.067*seam),snow);
  col*=.6+.4*smoothstep(0.,3.,world.y);
  gl_FragColor=vec4(mix(col,air,veil),1.);
`
export const waterShader=`
  if(elevation>0.)discard;
  vec2 flow=world.xz+vec2(clock*1.1,clock*.5);
  float curl=noiseAt(flow*.073);
  float waves=noiseAt(flow*vec2(.24,.9)+curl)+.48*noiseAt(flow*vec2(.61,1.9)-clock);
  float depth=-elevation;
  float shallow=1.-smoothstep(0.,22.,depth+1.2*curl);
  vec3 col=mix(vec3(.025,.185,.273),vec3(.19,.68,.61),shallow);
  col+=.09*waves+.09*curl;
  vec3 wave=normalize(vec3(.075*curl,1.,.16*waves));
  // Let tilted ripples catch the sunset across the channel. Keep the
  // shallow shelf visible through the reflected sky.
  vec3 reflected=reflect(ray,wave);
  float glint=max(dot(reflected,lightDir),0.);
  float grazing=1.-abs(dot(ray,wave));
  vec3 sky=mix(vec3(.32,.53,.74),horizon,smoothstep(.76,1.,glint));
  col=mix(col,sky,.65*grazing*grazing*(1.-.7*shallow));
  col+=vec3(1.,.72,.43)*pow(glint,128.)*(.74+waves);
  float foam=1.-smoothstep(.04,.82,depth+.64*waves+.46*curl);
  gl_FragColor=vec4(mix(mix(col,vec3(.95,1.,1.),foam),air,veil),1.);
`
