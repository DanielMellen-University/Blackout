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
  void province(float climate){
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
    float light=max(line(cell.x*.25,.003),line(cell.y*.125,.003));
    vec3 white=mix(vec3(.74,.84,.92),vec3(.99,1.,1.),.5+.5*cos(6.283185*cell.x*.25));
    vec3 panel=mix(white,vec3(.26,.39,.52),joint);
    panel=mix(panel,vec3(.035,.13,.22),max(rail,hoop));
    return mix(panel,vec3(.14,.96,1.),light);
  }
  void main(){
    vec3 up=normalize(upDraft),n=normalize(rockNormal);
    if(dot(n,up)<0.) n=-n;
    vec3 view=cameraPosition-point;
    float dist=length(view);
    view/=max(.01,dist);
    vec3 east=normalize(vec3(up.y,-up.x,0.));
    vec3 sun=normalize(.92*up+.82*east+vec3(0.,0.,.46));
    float altitude=data.x,bank=altitude-data.z;
    // Integer angular turns and whole periods at every axial rebase.
    vec2 uv=vec2(station.x,station.y/65.536);
    #ifndef WATER
    if(connector>.999){
      vec3 panel=gridDeck(uv);
      gl_FragColor=vec4(mix(panel,${rgb(habitatSky)},smoothstep(120000.,620000.,dist)),1.);
      return;
    }
    #endif
    float cloud=fleck(vec2(uv.x*5.+uv.y,uv.y*2.-uv.x*3.)+altitude*0.000014);
    float vein=fleck(vec2(29.*uv.x-uv.y*4.,8.*uv.y+uv.x*11.)
      +vec2(.14,-.21)*cloud+altitude*vec2(.000027,-.000042));
    #ifdef WATER
      float shallow=1.-smoothstep(0.,5300.,-bank+380.*cloud);
      vec3 color=mix(vec3(.032,.16,.28),vec3(.04,.74,.71),shallow*.82+.13*cloud);
      float fresnel=pow(1.-clamp(dot(view,n),0.,1.),4.);
      float shine=pow(max(0.,dot(view,reflect(-sun,n))),48.);
      color=mix(color,vec3(.60,.86,.96),.46*fresnel);
      color+=vec3(1.,.92,.71)*shine*(.45+.6*vein)+.039*vein;
      color+=vec3(.4,.51,.44)*(1.-smoothstep(0.,150.,abs(bank+vein*160.)));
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
      ground=mix(ground,vec3(.89,.79,.59),.78*beach);
      float snow=smoothstep(.82,1.14,altitude/soil.a+.33*cloud+.25*vein+.18*fractures)
        *(1.-smoothstep(.19,.59,slope+.14*fractures));
      vec3 color=mix(mix(ground,stone,exposed),vec3(.86,.95,.99)+.09*vein,snow);
      float direct=max(0.,dot(n,sun));
      float ambient=.72+.28*smoothstep(0.,21000.,altitude);
      color*=vec3(.38,.45,.57)*ambient+vec3(.86,.77,.59)*direct;
      color+=vec3(.075,.10,.13)*pow(1.-abs(dot(n,view)),3.);
      // Recessed longitudinal mirrors, framed by two rails. Their
      // cross members repeat exactly at the chart's 65.536 km rebase.
      float panel=abs(fract(3.*(uv.x-windowOrigin))-.5);
      float aa=max(.00001,fwidth(panel));
      float frame=1.-smoothstep(.040-aa,.040+aa,panel);
      float pane=1.-smoothstep(.035-aa,.035+aa,panel);
      float brace=abs(fract(uv.y+.5)-.5);
      float rib=smoothstep(.019,.019+max(.001,fwidth(uv.y)),brace);
      vec3 glass=mix(vec3(.81,.94,1.),vec3(1.,.976,.79),.5+.5*cloud);
      vec3 deck=mix(vec3(.14,.22,.29),glass,pane*(.36+.64*rib));
      color=mix(color,deck,frame);
      color+=vec3(.32,.24,.12)*(1.-smoothstep(.035,.083,panel));
    #endif
    // Cool air separates close ridges. The far wall picks up progressively
    // warmer scattered light toward the vanishing point.
    float air=1.-exp(-dist*distanceScale*.0000037);
    vec3 haze=mix(vec3(.46,.68,.85),${rgb(habitatSky)},smoothstep(270000.,890000.,dist*distanceScale));
    color=mix(color,haze,.81*air);
    #ifndef WATER
    if(connector>0.)color=mix(color,mix(gridDeck(uv),${rgb(habitatSky)},smoothstep(120000.,620000.,dist)),connector);
    #endif
    gl_FragColor=vec4(mix(color,${rgb(habitatSky)},smoothstep(mix(950000.,620000.,distanceScale),${habitatHorizon}.,dist)),1.);
  }
`
