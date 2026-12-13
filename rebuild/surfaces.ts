// Inlet stone, snowfields and shallows share the same surface and edges.
export const rockShader=`
  vec3 n=normalize(slope);
  vec2 face=vec2(world.x*.79+world.z,world.y+.24*world.x);
  float grainy=noiseAt(face*.75)+.54*noiseAt(world.xz*1.68);
  float wash=noiseAt(world.xz*.006)+.5*noiseAt(face*.023);
  float fold=world.y+42.*sin(world.x*.004+world.z*.002)+wash*19.;
  float seam=noiseAt(vec2(face.x*.013,fold*.13))+.5*noiseAt(face*.32);
  float cracks=noiseAt(face*vec2(.083,.023)+wash*2.);
  float sun=dot(n,normalize(vec3(-.72,.44,.53)))+.18*cracks+.14*seam;
  float fissure=abs(noiseAt(face*vec2(.29,.087)+cracks*1.4)+.23*grainy);
  float fleck=noiseAt(world.xz*.37+vec2(world.y*.8,0.));
  sun+=.23*fleck+.18*grainy;
  float snow=smoothstep(840.,996.,world.y+318.*wash+220.*(n.y-.68)+65.*seam);
  vec3 base=mix(vec3(.22,.24,.3),vec3(.62,.46,.35),.55+wash*.59+seam*.39);
  base=mix(base,vec3(.59,.39,.19),smoothstep(.72,.96,n.y+wash*.2));
  base=mix(base,vec3(.89,.93,1.),snow);
  base=mix(vec3(.8,.68,.49),base,smoothstep(1.,13.,world.y+wash*7.));
  vec3 shadow=base*vec3(.28,.39,.58)+vec3(.03,.051,.1);
  vec3 lit=base*vec3(1.54,1.19,.84)+vec3(.18,.092,.035);
  vec3 col=mix(shadow,lit,smoothstep(-.06,.74,sun));
  col*=.95+.33*grainy+.34*seam+.33*cracks+.21*fleck;
  col*=.8+.2*smoothstep(.015,.09,fissure);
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
  col+=.135*waves+.13*curl;
  col=mix(col,vec3(.54,.71,.83),.56*pow(1.-abs(ray.y),3.));
  vec3 wave=normalize(vec3(.075*curl,1.,.16*waves));
  float glint=max(dot(reflect(ray,wave),lightDir),0.);
  col+=vec3(1.,.72,.43)*pow(glint,128.)*(.74+waves);
  float foam=1.-smoothstep(.04,.82,depth+.64*waves+.46*curl);
  gl_FragColor=vec4(mix(mix(col,vec3(.95,1.,1.),foam),air,veil),1.);
`
