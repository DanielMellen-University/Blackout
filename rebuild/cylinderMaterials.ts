/**
 * One art direction across the terrain rings, reduced detail wall and sky
 * backing. RGB here is the game's painted (display) color before lighting,
 * not a physical base color. The six centers align with the climate field;
 * traversing a boundary blends both the substrate and its snow line.
 */
export const landClimates=[
  //                     plain      bedrock   perennial snow at low slope (m)
  {name:'tundra',   soil:0x678e80,stone:0x405267,snow: 4250},
  {name:'maritime', soil:0x38795b,stone:0x394858,snow: 6370},
  {name:'prairie',  soil:0x83a558,stone:0x555963,snow: 8300},
  {name:'steppe',   soil:0xc3a157,stone:0x8c5f4a,snow:11100},
  {name:'badlands', soil:0xc2794c,stone:0x8e4939,snow:13500},
  {name:'dunes',    soil:0xdbb777,stone:0xb17858,snow:16700}
] as const

// Emit constants once, not another lookup texture, attribute or CPU pass.
const rgb=(hex:number)=>`vec3(${[16,8,0].map(bits=>(((hex>>bits)&255)/255).toFixed(5)).join(',')})`
export const climatePalette=`
  struct Ground {vec3 plain; vec3 stone; float snow;};
  Ground climate(float dry){
    Ground p;
    ${landClimates.map(({soil,stone,snow},i)=>{
      const value=`vec4(${rgb(soil)},${snow}.)`
      if(i===0)return `vec4 layer=${value}; p.stone=${rgb(stone)};`
      const edge=(x:number)=>((i+x)/landClimates.length).toFixed(6)
      return `
        float t${i}=smoothstep(${edge(-.43)},${edge(.43)},dry);
        layer=mix(layer,${value},t${i});
        p.stone=mix(p.stone,${rgb(stone)},t${i});`
    }).join('\n')}
    p.plain=layer.rgb; p.snow=layer.a;
    return p;
  }
`

export const cylinderMaterials=climatePalette+`
  // All masks are evaluated on the same physical surface. A bank is
  // relative to local water, not the shell, and steep rock sheds snow.
  vec3 paintLand(float slope,float lee,float range,float dist,vec3 weather,
      out float cliffs,out float snow){
    float broad=weather.x,fold=weather.y,vein=weather.z;
    Ground p=climate(aridity+.055*broad);
    float dry=smoothstep(.36,.80,aridity);
    float bank=elevation-waterLevel;
    #ifdef REGIONAL_TUBE
      // Room for woodland, high grass and exposed scree below the
      // glaciers on the newly higher relief. Wet faces chill sooner.
      p.snow*=mix(2.64,2.20,dry);
      p.stone=mix(p.stone,mix(vec3(.34,.40,.47),vec3(.54,.30,.19),dry),.32);
    #endif
    float shoulder=smoothstep(.16,.90,(elevation+1060.*broad+510.*fold)/p.snow);

    // Broad meadow patches run down into a cooler alluvial ribbon.
    // No contour lines around every hill and no saturated grass at altitude.
    float shelf=smoothstep(-.058,.083,broad+.46*fold+.15*vein);
    vec3 plain=p.plain+mix(vec3(-.039,-.042,-.018),vec3(.038,.035,.012),shelf);
    #ifdef REGIONAL_TUBE
      float forest=(1.-dry)*(1.-smoothstep(.30,.68,shoulder))
        *smoothstep(-.14,.15,broad+.55*fold+.11*vein);
      vec3 meadow=mix(vec3(.38,.58,.31),vec3(.70,.53,.28),dry);
      plain=mix(plain,meadow,.32*(1.-shoulder));
      plain=mix(plain,mix(vec3(.159,.308,.236),vec3(.235,.395,.274),
        smoothstep(-.12,.13,fold+.21*vein)),forest*.63);
    #endif
    float flood=(1.-smoothstep(25.,198.,bank+74.*broad+27.*fold))
      *(1.-smoothstep(.022,.15,slope))*(1.-smoothstep(.05,.75,shoulder));
    vec3 rush=mix(vec3(.175,.390,.303),vec3(.533,.526,.223),dry);
    plain=mix(plain,rush,flood*mix(.51,.72,dry));
    plain=mix(plain,mix(vec3(.265,.370,.376),vec3(.685,.403,.238),dry),.63*shoulder);

    // Exposed faces and broken scree at their base. Bands follow
    // mineral folds rather than a sine repeated at a fixed altitude.
    float split=vein+.38*fold+.18*broad;
    float ledge=smoothstep(-.057,.081,split);
    vec3 stone=p.stone*mix(.925,1.045,ledge);
    #ifdef REGIONAL_TUBE
      vec3 banding=mix(vec3(.048,.048,.043),vec3(.080,.052,.029),dry);
      stone+=banding*(smoothstep(-.066,.081,vein+.54*fold)-.44);
    #endif
    stone+=mix(vec3(.026,.036,.041),vec3(.072,.044,.035),dry)
      *smoothstep(.057,.21,fold-.39*vein);
    float faceSlope=slope+.058*fold+.090*vein-.023*broad;
    // A steep lip on a river fan is still deposited soil. Delay rock
    // exposure there, but let genuine cliff faces meet the water.
    float fan=1.-smoothstep(46.,410.,bank);
    float scarp=smoothstep(.046+.176*fan,.284+.169*fan,faceSlope);
    float bare=smoothstep(.40,.97,shoulder+.11*fold+.11*vein);
    cliffs=mix(scarp,1.,bare);
    float scree=4.*scarp*(1.-scarp)*(1.-bare);
    vec3 color=mix(plain,stone,cliffs);
    color=mix(color,.75*stone+.25*plain+vec3(.061,.055,.043),scree*.64);

    // Wet gravel first, then a narrow sun-dried bank. Flooded uplands
    // retain a stone lip; walls that enter water are not sand beaches.
    float gravel=smoothstep(22.,295.,waterLevel);
    float sand=(1.-smoothstep(3.,21.+range*42.,bank+6.*broad+5.*fold))
      *(1.-smoothstep(.012,.149,slope))*(1.-.62*range);
    float wet=1.-smoothstep(1.,7.+9.*range,bank+2.*vein);
    vec3 beach=mix(vec3(.767,.693,.475),vec3(.870,.698,.425),dry);
    beach=mix(beach,mix(stone,vec3(.618,.615,.531),.62),gravel);
    color=mix(color,beach*(1.-wet*.34),sand);

    // Snow is retained in lee pockets, with a darker, colder layer of ice
    // on the margins. The same wind and weather break up far triangulation.
    float weatherLine=p.snow*(1.+.32*broad+.21*fold+.15*lee)+1180.*vein;
    float cold=(elevation-weatherLine)/p.snow;
    float pack=smoothstep(-.077,.159+.08*range,cold);
    float hold=1.-smoothstep(.087,.408,faceSlope+.072*lee+.103*vein);
    float scoured=smoothstep(-.065,.102,broad-.36*fold-.52*vein+.17*lee);
    snow=pack*hold*(.95-.32*scoured)*(1.-.37*smoothstep(158000.,466000.,dist));
    vec3 powder=mix(vec3(.479,.642,.726),vec3(.811,.864,.879),
      smoothstep(-.08,.35,cold-.49*faceSlope-.22*vein-.09*lee));
    return mix(color,powder,snow);
  }
`

export const terrainLayers=`
  // Grain stays registered at the longitude seam and 65,536 m axial
  // rebases: integer turns around x and multiples of 1/64 in y. Skew
  // the projections through height so vertical cliffs do not smear.
  float broadHeight=elevation/62200.;
  float coarse=fleck(vec2(7.*mark.x+.015625*mark.y,-3.*mark.x+.03125*mark.y)
    +vec2(.63,-1.)*broadHeight);
  float mottle=fleck(vec2(39.*mark.x-.046875*mark.y,13.*mark.x+.140625*mark.y)
    +vec2(.17,-.29)*(elevation/8920.)+vec2(.21,.12)*coarse);
  // Project the mineral cuts onto the dominant wall planes. Do not
  // project the same planar noise up a steep face: it forms long spikes.
  float stratum=elevation/3280.+.21*coarse+.11*mottle;
  float cutX=fleck(vec2(mark.y*.234375+.19*stratum,stratum-.03125*mark.y));
  float cutZ=fleck(vec2(mark.x*81.-.13*stratum,.91*stratum+13.*mark.x));
  float veins=mix(cutZ,cutX,smoothstep(.16,.80,abs(dot(normal,along))));
`

export const terrainGrain=`
  ${terrainLayers}
  #ifdef WALL
    float range=smoothstep(13.,20.,wallSpan);
    float alpine=range*smoothstep(2800.,8050.,elevation+2400.*coarse);
    // Keep the broad rock cuts legible when fine layers mip to grey.
    veins=mix(veins,.39*mottle+.18*coarse,.61*range);
  #else
    const float range=0.;
    float grit=fleck(vec2(1237.*mark.x+1.25*mark.y,384.*mark.x-4.1875*mark.y)
      +vec2(.43,.86)*(elevation/207.));
  #endif
  float lee=clamp(.63*dot(normal,along)+.77*normal.z,-.65,.65);
  float cliffs,snow;
  vec3 color=paintLand(slope,lee,range,dist,vec3(coarse,mottle,veins),cliffs,snow);
  float shines=dot(face,sun(up));
`
