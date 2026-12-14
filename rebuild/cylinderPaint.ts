import * as T from 'three'
import { circumference, cylinderRadius } from './cylinderCoordinates'
import { createCylinderSun } from './cylinderSun'
import { hash } from './terrainNoise'
import { cylinderAxialFirstFade, cylinderAxialLastFade } from './cylinderAxial'
import { cylinderReliefCeiling } from './cylinderTerrain'
import { cylinderBandRadius, cylinderBlendStart, cylinderBlendEnd, type CylinderGrid } from './cylinderClipmap'

export function cylinderGrain(){
  const n=128,data=new Uint8Array(n*n)
  const blend=(x:number)=>x*x*(3-2*x)
  function band(x:number,y:number,count:number,seed:number){
    const px=x*count/n,py=y*count/n
    const a=Math.floor(px),b=Math.floor(py),u=blend(px-a),v=blend(py-b)
    const point=(u:number,v:number)=>(hash(u%count,v%count,seed)>>>24)/255
    const sw=point(a,b),se=point(a+1,b),nw=point(a,b+1),ne=point(a+1,b+1)
    return sw*(1-u)*(1-v)+se*u*(1-v)+nw*(1-u)*v+ne*u*v
  }
  for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
    data[i]=Math.round(255*(.63*band(x,y,8,57)+.26*band(x,y,23,61)+.11*band(x,y,56,92)))
  }
  const map=new T.DataTexture(data,n,n,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

const axialFadeStart=cylinderAxialFirstFade,axialFadeEnd=cylinderAxialLastFade
export function createCylinderShellAtlas(grid:CylinderGrid){
  const g=grid.geometry,position=g.getAttribute('position')
  const width=1-2*position.getX(0),height=1-2*position.getZ(0)
  const bed=g.getAttribute('bed') as T.BufferAttribute,grade=g.getAttribute('grade')
  const data=new Uint8Array(width*height*4),size=new T.Vector2(width,height)
  const texture=new T.DataTexture(data,width,height,T.RGBAFormat)
  texture.magFilter=texture.minFilter=T.LinearFilter
  let version=-1
  const encode=(n:number)=>Math.round(255*Math.min(1,Math.max(0,n)))
  function refresh(sun:T.Vector3){
    if(version===bed.version)return false
    version=bed.version
    for(let i=0;i<position.count;i++){
      const rock=bed.getX(i),depth=bed.getZ(i)-rock
      const x=grade.getX(i)*cylinderRadius/(cylinderRadius-rock),z=grade.getY(i)
      const light=(sun.y-x*sun.x-z*sun.z)/Math.sqrt(1+x*x+z*z)
      data[4*i]=encode(rock/cylinderReliefCeiling)
      data[4*i+1]=encode(bed.getY(i))
      data[4*i+2]=encode(.5+depth/550)
      data[4*i+3]=encode(.5+.5*light)
    }
    texture.needsUpdate=true
    return true
  }
  return {texture,size,refresh,bytes:data.byteLength,dispose:()=>texture.dispose()}
}

export function createCylinderPaint(wall:CylinderGrid,lowDetail=false){
  const origin={value:new T.Vector3()}, clock={value:0},grain={value:cylinderGrain()}
  // opacity, penumbra, and horizontal nose direction in the jet's frame
  const jetShadow={value:new T.Vector4(0,0,0,1)}
  function shadeJet(clearance:number,x:number,z:number){
    const fade=1-T.MathUtils.smoothstep(clearance,15,96)
    if(fade<=0||clearance<0){jetShadow.value.x=0;return}
    const horizontal=Math.hypot(x,z),soft=.79+.061*clearance
    if(horizontal>.01)jetShadow.value.set(.37*fade,soft,x/horizontal,z/horizontal)
    else jetShadow.value.set(.37*fade,soft,jetShadow.value.z,jetShadow.value.w)
  }
  const sunlight=createCylinderSun(wall)
  const daylight={value:new T.Vector3(-.48,.62,.57).normalize()}
  const zenith={value:new T.Color(.32,.56,.85)}, haze={value:new T.Color(.67,.78,.90)}
  const veil={value:new T.Vector2()}, shell=createCylinderShellAtlas(wall)
  // Never layer the wisps in front of the wall. Use the same directional
  // backdrop for clear sky and the terminal fog at the axial draw limit.
  const backdrop=`
    // The same diffuse response from the closest shelf to the far
    // wall. Keep cold skylight in the lee, with broad warm faces and a
    // narrower sunward highlight. Roll off pale snow without clipping.
    vec3 habitatLight(vec3 base,float direct,float visibility){
      float beam=visibility*(.68*smoothstep(-.13,.31,direct)+.32*smoothstep(.32,.86,direct));
      vec3 fill=vec3(.414,.506,.667),key=vec3(.757,.603,.365);
      vec3 lit=base*(fill+beam*key)+vec3(.038,.055,.086)*(1.-beam);
      return lit-.59*max(lit-.866,vec3(0.));
    }
    vec3 skyColor(vec3 d){
      float open=mix(.15,1.,smoothstep(-.48,.79,d.y));
      const vec3 warmDirection=normalize(vec3(-.65,.25,.69));
      float amber=pow(max(0.,dot(d,warmDirection)),9.);
      vec3 base=mix(haze,zenith,open)+vec3(.15,.069,.018)*amber;
      // Only a narrow cone parallel to the infinite axis misses the
      // habitat. Converge on daylight, not a blue disk or a solid cap.
      base=mix(vec3(.84,.909,.97),base,smoothstep(.005,.083,length(d.xy)));
      #ifndef CLEAR_SKY
        // Keep thin cloud light in the open axial distance, not overhead
        // where the opposite wall already supplies the sky silhouette.
        float axial=smoothstep(.62,.96,abs(d.z));
        float ribbon=smoothstep(.03,.22,d.y)*(1.-smoothstep(.55,.89,d.y));
        vec2 stretch=vec2(.49*d.x+.23*d.z,1.26*d.y+.21*d.z+.18*d.x);
        float brume=texture2D(grain,stretch+veil+clock*vec2(.0013,.0004)).r;
        float wisp=.069*axial*ribbon*smoothstep(.56,.72,brume);
        return mix(base,mix(vec3(.76,.82,.90),vec3(.99,.89,.76),amber*.5),wisp);
      #else
        return base;
      #endif
    }
    vec3 clearAir(vec3 rgb, vec3 d, float travel, float altitude){
      // Weak extinction across the habitat, a little more looking down
      // its axis. Neither covers the silhouette at 100 km.
      float axial=smoothstep(.57,.98,abs(d.z));
      // Put the first bit of blue between the opposing valley walls.
      // Keep most of the contrast across the entire habitat.
      float broad=smoothstep(3000.,38700.,travel)*.079;
      float low=smoothstep(15500.,154000.,travel)*(.077*axial+.026*(1.-smoothstep(380.,6600.,altitude)));
      float high=smoothstep(-.10,.74,d.y);
      vec3 tint=mix(haze,mix(zenith,vec3(.69,.78,.96),.57),.63*high);
      // A little more separation between successive axial layers, never
      // enough to obscure the distant outline of the whole cylinder.
      float remote=smoothstep(160000.,565000.,travel)*mix(.025,.091,axial);
      float distant=smoothstep(480000.,1780000.,travel)*.235;
      return mix(rgb,tint,broad+low+remote+distant);
    }
  `
  const skyDefinitions=lowDetail?{CLEAR_SKY:1}:{}
  const sky=new T.Mesh(new T.SphereGeometry(105000,24,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{zenith,haze,clock,grain,veil,origin,
      shellMap:{value:shell.texture},shellSize:{value:shell.size},
      shellOffset:{value:wall.offset},shellSpacing:{value:wall.spacing}},defines:skyDefinitions,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position.z=gl_Position.w;
      }
    `,
    fragmentShader:`
      uniform vec3 zenith,haze,origin;
      uniform float clock,shellSpacing;
      uniform sampler2D grain,shellMap;
      uniform vec2 veil,shellSize,shellOffset;
      varying vec3 ray;
      const float R=${cylinderRadius.toFixed(1)},C=${circumference.toFixed(6)};
      ${backdrop}
      vec3 backing(vec3 d,vec3 sky){
        // Fill a full wrapped cylinder behind both terrain passes using
        // the already sampled far field. No depth or doubled triangles.
        float a=dot(d.xy,d.xy);
        if(a<.00001)return sky;
        vec2 eye=cameraPosition.xy+vec2(0.,origin.y-R);
        float b=dot(eye,d.xy),c=dot(eye,eye)-R*R;
        float det=b*b-a*c;
        if(det<=0.)return sky;
        float travel=(-b+sqrt(det))/a;
        float axial=cameraPosition.z+d.z*travel;
        if(travel<=0.||abs(axial-shellOffset.y)>(shellSize.y-1.)*.5*shellSpacing)return sky;
        vec2 hit=eye+travel*d.xy;
        float chart=R*atan(hit.x,-hit.y)-shellOffset.x;
        float wrapped=mod(chart+.5*C,C)-.5*C;
        vec2 cell=vec2(wrapped,axial-shellOffset.y)/shellSpacing;
        vec4 cellPaint=texture2D(shellMap,.5+cell/shellSize);
        float warm=smoothstep(.37,.78,cellPaint.g),altitude=${cylinderReliefCeiling.toFixed(1)}*cellPaint.r;
        vec3 land=mix(vec3(.29,.46,.32),vec3(.64,.50,.29),warm);
        float high=smoothstep(550.,4100.,altitude);
        land=mix(land,mix(vec3(.27,.40,.43),vec3(.68,.48,.31),warm),high*.88);
        float snow=smoothstep(2560.+1840.*warm,4440.+2200.*warm,altitude);
        land=mix(land,vec3(.78,.83,.88),snow);
        land=habitatLight(land,cellPaint.a*2.-1.,1.);
        vec3 water=mix(vec3(.125,.392,.45),vec3(.063,.238,.338),smoothstep(.58,.92,cellPaint.b));
        float wetted=smoothstep(.46,.57,cellPaint.b);
        vec3 surface=mix(land,water,wetted);
        surface=clearAir(surface,d,travel,altitude);
        return mix(surface,sky,smoothstep(${axialFadeStart.toFixed(1)},${axialFadeEnd.toFixed(1)},abs(axial)));
      }
      void main(){
        vec3 d=normalize(ray);
        gl_FragColor=vec4(backing(d,skyColor(d)),1.);
      }
    `
  }))
  // Early depth rejection skips the backing where the far terrain
  // already shaded; the ordinary near scene is drawn above both.
  sky.renderOrder=1
  sky.frustumCulled=false

  const context=`
    uniform vec3 origin, haze, zenith;
    uniform sampler2D grain;
    uniform vec3 daylight;
    uniform float clock;
    uniform vec2 veil;
    uniform vec4 jetShadow;
    ${backdrop}
    varying vec3 world;
    varying vec2 mark,gradeAt;
    varying float elevation,aridity,waterLevel;
    #ifdef WALL
      varying float wallSpan;
    #else
      varying vec2 penumbra;
    #endif
    float sunVisibility(){
      #ifdef WALL
        return 1.;
      #else
        // Interpolate the incoming horizon *before* thresholding it.
        // Otherwise fine and coarse edges disagree on shadow strength.
        return 1.-penumbra.y*smoothstep(90.,1450.,penumbra.x);
      #endif
    }
    const float R=${cylinderRadius.toFixed(1)};
    vec3 radial(){return normalize(vec3(-world.x,R-origin.y-world.y,0.));}
    vec3 sun(vec3 up){
      // The light follows the local shell, not the pilot’s projection
      // tangent. A distant slope keeps its lighting across camera rebases.
      vec3 along=vec3(up.y,-up.x,0.);
      return daylight.x*along+daylight.y*up+vec3(0.,0.,daylight.z);
    }
    float fleck(vec2 t){return texture2D(grain,t).r-.5;}
    vec3 upland(vec3 soil,float warm,float altitude){
      vec3 high=mix(vec3(.237,.386,.349),vec3(.717,.515,.286),warm);
      return mix(soil,high,.77*smoothstep(630.,3780.,altitude));
    }
    float drySnowOffset(float dry,float slope,float altitude){
      // Broad dry uplands keep exposed soil and stone even when nearby
      // wet country at the same height holds snow. The tallest crests stay cold.
      return 1660.*smoothstep(.43,.69,dry)*(1.-smoothstep(.14,.44,slope))
        *(1.-smoothstep(6500.,10000.,altitude));
    }
    vec3 highStone(vec3 base,float warm,float altitude){
      vec3 high=mix(vec3(.369,.458,.565),vec3(.727,.485,.353),warm);
      return mix(base,high,.75*smoothstep(1050.,4300.,altitude));
    }
    float tarnEdge(){
      return smoothstep(60.,280.,waterLevel)*(1.-smoothstep(9.,59.,elevation-waterLevel));
    }
    float dryCoast(){
      return smoothstep(.56,.80,aridity)*(1.-smoothstep(10.,100.,waterLevel));
    }
    vec3 air(vec3 rgb){
      vec3 ray=world-cameraPosition;
      float d=length(ray);
      vec3 direction=ray/max(.001,d);
      rgb=clearAir(rgb,direction,d,elevation);
      float outer=smoothstep(${axialFadeStart.toFixed(1)},${axialFadeEnd.toFixed(1)},abs(world.z));
      return outer>0.?mix(rgb,skyColor(direction),outer):rgb;
    }
  `
  function surface(grid:CylinderGrid,water:boolean,far:boolean){
    const material=new T.ShaderMaterial({
      uniforms:{offset:{value:grid.offset},spacing:{value:grid.spacing},origin,clock,grain,daylight,zenith,haze,veil,jetShadow,
        ridgeMap:{value:sunlight.texture},ridgeOffset:{value:wall.offset},ridgeScale:{value:sunlight.scale}},
      defines:{...skyDefinitions,...(water?{WATER:1}:{}),...(far?{WALL:1,...(lowDetail?{LEAN_WALL:1}:{})}:{})},
      side:T.DoubleSide,
      vertexShader:`
        attribute vec3 bed;
        #ifndef WALL
          attribute vec4 coarseBed;
          uniform sampler2D ridgeMap;
          uniform vec2 ridgeOffset;
          uniform float ridgeScale;
          varying vec2 penumbra;
        #endif
        attribute vec2 grade;
        uniform vec2 offset;
        uniform vec3 origin;
        uniform float spacing;
        varying vec3 world;
        varying vec2 mark,gradeAt;
        varying float elevation,aridity,waterLevel;
        #ifdef WALL
          varying float wallSpan;
        #endif
        const float R=${cylinderRadius.toFixed(1)}, C=${circumference.toFixed(6)};
        void main(){
          vec2 uv=offset+position.xz*spacing;
          // Keep detail fixed to the surface, including at the wrap.
          mark=vec2((uv.x+origin.x)/C,(uv.y+origin.z)/1024.);
          elevation=bed.x; aridity=bed.y; gradeAt=grade; waterLevel=bed.z;
          #ifdef WALL
            // Fade the long-distance material by chart span rather than
            // eye distance: the wall always joins the inner relief at
            // 12 +/- 1 cells, even when the pilot is 30 km above it.
            wallSpan=max(abs(uv.x),abs(uv.y))/spacing;
            #ifdef WATER
              float r=R-waterLevel;
            #else
              float r=R-elevation;
            #endif
            float angle=uv.x/R;
            world=vec3(r*sin(angle),R-origin.y-r*cos(angle),uv.y);
          #else
            // End the blend before every possible edge, and leave the
            // exact contact patch (as well as the next ring's inner
            // opening) unchanged.
            float width=max(abs(uv.x),abs(uv.y))/spacing;
            float rim=step(${(cylinderBandRadius-.1).toFixed(1)},max(abs(position.x),abs(position.z)));
            float morph=max(rim,smoothstep(${cylinderBlendStart.toFixed(1)},${cylinderBlendEnd.toFixed(1)},width));
            vec4 parent=vec4(R-coarseBed.x,coarseBed.y,R-coarseBed.z,coarseBed.w);
            vec4 model=mix(vec4(R-elevation,0.,R-waterLevel,0.),parent,morph);
            elevation=mix(elevation,R-length(parent.xy),morph);
            waterLevel=mix(waterLevel,R-length(parent.zw),morph);
            #ifdef WATER
              vec2 radius=model.zw;
            #else
              vec2 radius=model.xy;
            #endif
            float angle=uv.x/R;
            float a=sin(angle),b=cos(angle);
            world=vec3(radius.x*a+radius.y*b,R-origin.y-radius.x*b+radius.y*a,uv.y);
            // One filtered read per vertex. Land and water share the
            // same shadow, and the outermost ring meets the lit wall.
            float horizon=texture2D(ridgeMap,.5+(uv-ridgeOffset)*ridgeScale).r*${cylinderReliefCeiling.toFixed(1)};
            #ifdef WATER
              penumbra.x=horizon-waterLevel;
            #else
              penumbra.x=horizon-elevation;
            #endif
            penumbra.y=.50*(1.-smoothstep(16500.,25000.,length(uv)));
          #endif
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }
      `,
      fragmentShader:context+(water?`
        void main(){
          if(elevation>waterLevel)discard;
          #ifdef LEAN_WALL
            float depth=max(0.,waterLevel-elevation);
            float shallows=1.-smoothstep(6.,280.,depth);
            vec3 sea=mix(vec3(.060,.227,.346),vec3(.128,.385,.466),shallows);
            sea=mix(sea,mix(vec3(.080,.271,.319),vec3(.155,.378,.407),shallows),dryCoast());
            sea=mix(sea,vec3(.08,.35,.38),smoothstep(10.,120.,waterLevel)*.65);
            gl_FragColor=vec4(air(sea),1.);
          #else
          vec3 up=radial();
          vec3 look=normalize(cameraPosition-world);
          float view=1.-max(.0,dot(look,up));
          float depth=max(0.,waterLevel-elevation);
          float wash=fleck(mark*vec2(166.,.28125)+clock*vec2(.014,-.011));
          #ifdef WALL
            // The far wall only reaches the outer edge of the
            // 22 km ripple fade. Keep the shelf tint and glint there.
            const float clear=0.;
          #else
            float lap=fleck(mark*vec2(890.,1.515625)+clock*vec2(-.023,.04));
            float distanceToEye=length(world-cameraPosition);
            float clear=1.-smoothstep(3200.,22000.,distanceToEye);
          #endif
          #ifdef WALL
            // A distant bank should read as a shallow shelf rather than a
            // one-pixel white outline. Keep the exact wet/dry boundary.
            float coast=1.-smoothstep(8.,132.+37.*wash,depth);
            float shelf=1.-smoothstep(42.,490.,depth+65.*wash);
          #else
            float coast=1.-smoothstep(1.,58.+29.*wash,depth);
            float shelf=1.-smoothstep(26.,260.,depth+28.*wash);
          #endif
          float dry=dryCoast();
          vec3 deep=mix(vec3(.060,.227,.346),vec3(.074,.242,.302),dry);
          vec3 shelfHue=mix(vec3(.063,.373,.47),vec3(.098,.337,.377),dry);
          #ifndef WALL
            vec3 edgeHue=mix(vec3(.056,.550,.544),vec3(.143,.470,.447),dry);
          #endif
          vec3 sea=mix(deep,shelfHue,shelf*.83);
          #ifdef WALL
            sea=mix(sea,mix(vec3(.128,.385,.466),vec3(.142,.363,.384),dry),coast);
          #else
            sea=mix(sea,mix(vec3(.19,.43,.52),edgeHue,clear),coast);
          #endif
          float lake=smoothstep(10.,120.,waterLevel);
          sea=mix(sea,vec3(.066,.34,.36)+vec3(.075,.274,.19)*coast,lake*.62);
          // Sky bounce is strongest when grazing a surface. Keep the
          // deep-water colour underneath rather than a pale horizon.
          vec3 spec=vec3(.161,.277,.326)*(view*view*view);
          #ifdef WALL
            vec3 ripple=normalize(up);
          #else
            float close=1.-smoothstep(950.,5200.,distanceToEye);
            // Diagonal swells: the integer wrap/rebase periods keep the
            // highlight anchored when the jet crosses either chart seam.
            float wave=6.2831853*(dot(mark,vec2(2949.,2.34375))-.104*clock+.65*lap);
            float swell=sin(wave);
            vec3 tangent=vec3(up.y,-up.x,0.);
            vec3 ripple=normalize(up+close*(tangent*.041*swell+vec3(0.,0.,.019*swell+.075*lap)));
          #endif
          float visibility=sunVisibility();
          float glint=max(.0,dot(reflect(-sun(up),ripple),look));
          float g=pow(glint,64.);
          vec3 color=sea*(.54+.46*visibility)+spec*(.13+.87*visibility)+vec3(.75,.66,.46)*g*visibility;
          #ifndef WALL
            float reef=(1.-smoothstep(1.5,5.8,abs(depth-7.8+20.3*wash)))
              *smoothstep(-.18,.11,lap+.22*wash)*clear;
            float foam=(1.-smoothstep(.28,3.7,depth))*smoothstep(-.23,.24,wash+.55*lap)*clear;
            float crest=smoothstep(.68,.98,swell)*smoothstep(-.13,.22,lap)*close*(1.-smoothstep(.38,1.92,fwidth(wave)));
            color+=vec3(.07,.14,.16)*(wash+.22*lap)*clear;
            color+=vec3(.031,.050,.058)*crest*(.55+.45*view);
            color=mix(color,vec3(.72,.87,.82),max(.58*reef,.91*foam)*(.9-.27*view));
          #endif
          gl_FragColor=vec4(air(color),1.);
          #endif
        }
      `:`
        void main(){
          if(elevation<waterLevel)discard;
          vec3 up=radial();
          #ifdef LEAN_WALL
            vec3 along=vec3(up.y,-up.x,0.);
            vec3 normal=normalize(up-along*gradeAt.x*R/(R-elevation)-vec3(0.,0.,gradeAt.y));
            float slope=1.-dot(normal,up),warm=smoothstep(.37,.78,aridity);
            vec3 soil=upland(mix(vec3(.26,.445,.315),vec3(.69,.56,.28),warm),warm,elevation);
            vec3 stone=highStone(mix(vec3(.37,.41,.48),vec3(.62,.42,.34),warm),warm,elevation);
            vec3 col=mix(soil,stone,smoothstep(.08,.44,slope));
            float coast=(1.-smoothstep(7.,128.,elevation-waterLevel))*(1.-smoothstep(10.,85.,waterLevel));
            vec3 sand=mix(vec3(.77,.68,.49),vec3(.67,.514,.314),dryCoast());
            col=mix(col,sand,coast*.39);
            col=mix(col,mix(vec3(.55,.55,.47),stone*.83,smoothstep(.07,.32,slope)),tarnEdge()*.64);
            float dist=length(world-cameraPosition),range=smoothstep(13.,20.,wallSpan);
            float snowline=mix(2980.,5280.,warm)+drySnowOffset(aridity,slope,elevation)
              +range*mix(2170.,3720.,warm);
            float snow=smoothstep(-600.,1640.,elevation-snowline)*(1.-smoothstep(.13,.47,slope));
            snow*=1.-.39*smoothstep(147000.,439000.,dist);
            col=mix(col,stone*.82,.66*range*smoothstep(2800.,8050.,elevation));
            float light=dot(normal,sun(up));
            // Blue shade on the sheltered side keeps far snow from
            // reading as a flat white sheet when viewed from above.
            vec3 powder=mix(vec3(.63,.74,.84),vec3(.91,.91,.86),smoothstep(-.38,.76,light));
            col=mix(col,powder,snow);
            col=habitatLight(col,light,1.);
            gl_FragColor=vec4(air(col),1.);
          #else
          vec3 face=normalize(cross(dFdx(world),dFdy(world)));
          if(dot(face,up)<0.)face=-face;
          vec3 along=vec3(up.y,-up.x,0.);
          vec3 normal=normalize(up-along*gradeAt.x*R/(R-elevation)-vec3(0.,0.,gradeAt.y));
          float dist=length(world-cameraPosition);
          float facet=mix(.31,.055,smoothstep(1150.,11000.,dist));
          face=normalize(mix(normal,face,facet));
          float slope=1.-dot(face,up);
          // The chart spans the full circumference but Z repeats in 1,024 m
          // units. Use equal physical wavelengths, and integer repeats
          // within each 65,536 m Z rebase. This avoids stretched bands.
          float coarse=fleck(mark*vec2(21.,.03125));
          float mottle=fleck(mark*vec2(102.,.171875)+vec2(.21,.79));
          float grit=fleck(mark*vec2(2180.,3.703125));
          float warm=smoothstep(.37,.78,aridity+coarse*.16);
          vec3 soil=mix(vec3(.33,.49,.304),vec3(.66,.48,.269),warm);
          soil=mix(soil,mix(vec3(.16,.36,.28),vec3(.76,.68,.32),warm),smoothstep(-.40,.32,coarse+.18*mottle)*.79);
          // A cool alpine step and a dry ochre upland at comparable
          // elevations. Shift the transition with the terrain grain
          // to avoid a continuous colour band around the wall.
          soil=upland(soil,warm,elevation+680.*coarse+440.*mottle);
          vec3 stone=highStone(mix(vec3(.35,.39,.47),vec3(.60,.38,.28),warm),warm,elevation+810.*coarse+540.*mottle);
          // Project weathered stone into the face as well as along the
          // floor. A vertical bluff should not stretch the grass grain.
          #ifdef WALL
            // At 2.36 km between samples, the old 30 m rock pattern
            // mipmapped to grey. Fold kilometre-scale exposed strata
            // over the adjoining mountains, using the same four reads.
            float seam=elevation/12100.;
            float fold=.41*coarse+.13*mottle;
            float cliffX=fleck(vec2(mark.y*.03125+.39*seam,seam+fold))
              +.42*fleck(vec2(mark.y*.09375+fold,elevation/5930.));
            float cliffZ=fleck(vec2(mark.x*10.-.32*seam,seam-.76*fold))
              +.42*fleck(vec2(mark.x*31.+fold,elevation/4880.));
          #else
            // Oblique large-scale weathering breaks long vertical bands
            // on steep inland peaks. The finer material remains visible
            // close up. Integer wrap periods keep both projections fixed.
            float seam=elevation/1080.;
            float fold=.68*coarse+.26*mottle;
            float cliffX=fleck(vec2(mark.y*.390625+.43*seam+fold,seam+.64*fold))
              +.34*fleck(vec2(mark.y*19.+fold,elevation/87.));
            float cliffZ=fleck(vec2(mark.x*237.-.34*seam+fold,seam-.39*fold))
              +.34*fleck(vec2(mark.x*6710.+fold,elevation/91.));
          #endif
          float exposure=abs(dot(face,along));
          float veins=mix(cliffZ,cliffX,smoothstep(.23,.84,exposure));
          #ifdef WALL
            float range=smoothstep(13.,20.,wallSpan);
            veins*=mix(.34,1.,range);
          #endif
          // Distant and edge-on rock was repeating into tight stripes.
          // Average out only the unresolved layers; retain close rock detail.
          float layerPhase=elevation*.027+9.*coarse+5.*veins;
          float layerDetail=clamp(1.22-.62*fwidth(layerPhase),0.,1.)*clamp(1.26-.000041*dist,.36,1.);
          float layers=.5+.5*layerDetail*sin(layerPhase);
          stone=mix(stone,stone*.76+vec3(.08,.047,.042),layers*.45);
          #ifdef WALL
            float alpine=range*smoothstep(2800.,8050.,elevation+2400.*coarse);
            stone=mix(stone,mix(vec3(.259,.346,.443),vec3(.554,.353,.261),warm),.72*alpine);
            stone*=1.+veins*.44+.11*mottle+.085*coarse;
            float cliffs=smoothstep(.09,.39,slope+.073*mottle+.19*veins);
            cliffs=mix(cliffs,1.,.76*alpine);
          #else
            // Keep crisp weathering beside the jet. From above, broader
            // folds should be more legible than the repeated fine bands.
            float closeRock=min(1.,3.5*facet);
            stone*=1.+veins*(.10+.28*closeRock)+.17*mottle+.24*coarse*(1.-closeRock);
            // A face grows exposed along folds and ledges, not along a hard
            // matching contour on each hill. Green ramps remain climbable.
            float scarp=smoothstep(.09,.48,slope+.12*mottle+.18*veins+.04*coarse);
            float strata=layers*(.42+.58*smoothstep(.11,.52,slope));
            vec3 rockCool=vec3(.055,.070,.087),rockWarm=vec3(.131,.079,.042);
            stone+=(mix(rockCool,rockWarm,warm))*strata;
            stone*=1.-.15*smoothstep(.04,.38,-veins-.14*mottle);
            float cliffs=scarp;
          #endif
          vec3 color=mix(soil,stone,cliffs);
          float dry=dryCoast();
          vec3 shore=mix(vec3(.83,.70,.46),vec3(.807,.662,.423),dry);
          #ifdef WALL
            float sand=.41*(1.-smoothstep(8.,137.,elevation-waterLevel+64.*coarse))*(1.-smoothstep(10.,85.,waterLevel));
            float damp=(1.-smoothstep(1.,17.,elevation-waterLevel+11.*coarse))*dry;
            shore=mix(shore,vec3(.527,.401,.261),damp*.72);
          #else
            // Dry sand gives way to a darker, narrow wet shore. Keep exposed
            // coastal cliffs rocky and give inland tarns their own treatment.
            float bank=elevation-waterLevel;
            float coastal=1.-smoothstep(10.,85.,waterLevel);
            float sand=(1.-smoothstep(6.,34.,bank+14.*coarse+7.*mottle))*coastal
              *(1.-.61*smoothstep(.15,.45,slope));
            float damp=(1.-smoothstep(1.2,14.6,bank+5.*mottle))*coastal;
            vec3 wetSand=mix(vec3(.470,.459,.33),vec3(.527,.401,.261),dry);
            shore=mix(shore,wetSand,damp*.69);
          #endif
          color=mix(color,shore+vec3(.22,.16,.076)*mottle,sand);
          vec3 wet=mix(vec3(.58,.57,.47)+vec3(.12,.11,.08)*mottle,stone*.79,cliffs);
          color=mix(color,wet,tarnEdge()*.68);
          const vec3 wind=normalize(vec3(.63,.02,.77));
          float lee=clamp(dot(face,wind.x*along+wind.y*up+vec3(0.,0.,wind.z)),-.65,.65);
          float snowline=mix(2990.,5280.,warm)+1230.*coarse+450.*mottle+610.*lee
            +drySnowOffset(aridity+.12*coarse,slope,elevation);
          float snow=smoothstep(-290.,540.,elevation-snowline+120.*veins)*(1.-smoothstep(.18,.51,slope+.15*veins));
          #ifdef WALL
            // Broad wind-sculpted tongues of snow, rather than a flat
            // white triangle when the central-difference grade of a
            // crest happens to be shallow. Let dry escarpments show.
            float scourLine=snowline+mix(2170.,3720.,warm)+3250.*veins
              +1460.*coarse+770.*lee;
            float powderCover=smoothstep(-840.,2180.,elevation-scourLine)
              *(1.-smoothstep(.085,.47,slope+.315*veins+.145*coarse-.083*lee));
            snow=mix(snow,powderCover*.93,range);
            snow*=1.-.39*smoothstep(147000.,439000.,dist);
          #endif
          float shines=dot(face,sun(up));
          // Separate sunlit powder from cold gullies without replacing
          // ridge shading or putting a bright outline on the snow line.
          float lift=smoothstep(-.38,.76,shines+.22*coarse+.18*mottle);
          vec3 powder=mix(vec3(.62,.736,.83),vec3(.94,.925,.88),lift);
          float scour=smoothstep(.14,.36,slope)*smoothstep(.01,.31,-.74*veins-.17*mottle);
          vec3 crust=mix(vec3(.51,.661,.766),vec3(.646,.699,.695),warm);
          powder=mix(powder,crust,.29*scour);
          color=mix(color,powder,snow);
          #ifdef WALL
            color+=range*(.075*veins+.039*coarse)*vec3(.91,.965,1.);
            color*=1.-.052*alpine;
          #else
            float exposed=cliffs*(1.-snow);
            // A close ground skim needs enough surface motion to read
            // speed. Use the existing band-limited grain, not new samples
            // or geometry; let it disappear well before the distant wall.
            float closeSoil=(1.-smoothstep(33.,570.,dist))*(1.-exposed)*(1.-snow);
            color*=1.+grit*(mix(.09,.24,exposed)+.38*closeSoil)+mottle*(.23+.096*closeSoil);
          #endif
          color=habitatLight(color,shines,sunVisibility());
          #ifndef WALL
            // Project a softened game-airframe outline in the same sun
            // direction as the terrain. The shadow lives only on close
            // land, not on the water, the far wall or the jet itself.
            if(jetShadow.x>0.&&dist<275.&&world.y<=0.&&world.y>-122.){
              vec2 projected=world.xz-world.y*daylight.xz/daylight.y;
              if(dot(projected,projected)<640.){
                vec2 head=jetShadow.zw;
                vec2 shape=vec2(dot(projected,vec2(head.y,-head.x)),dot(projected,head));
                vec2 body=(shape-vec2(0.,.45))/(vec2(1.75,6.36)+jetShadow.y);
                vec2 wing=(shape-vec2(0.,-2.16))/(vec2(5.96,1.87)+jetShadow.y);
                vec2 tail=(shape-vec2(0.,-4.82))/(vec2(3.41,.95)+jetShadow.y);
                float silhouette=min(dot(body,body),min(dot(wing,wing),dot(tail,tail)));
                color*=1.-jetShadow.x*(1.-smoothstep(.22,1.,silhouette));
              }
            }
          #endif
          gl_FragColor=vec4(air(color),1.);
          #endif
        }
      `)
    })
    const mesh=new T.Mesh((water?grid.waterGeometry:undefined)??grid.geometry,material)
    mesh.frustumCulled=false
    return mesh
  }
  function seed(next:number){
    const x=.8*Math.sin(next*.003569),z=.72*Math.cos(next*.004901)
    daylight.value.set(-.48+.28*x,.62,.57+.29*z).normalize()
    zenith.value.setRGB(.28+z*.045,.51+z*.035,.81+x*.04)
    haze.value.setRGB(.70+x*.039,.79+z*.046,.91+z*.025)
    veil.value.set(.43+x*.53,.37-z*.49)
  }
  function refreshWall(){
    if(!shell.refresh(daylight.value))return false
    sunlight.update(daylight.value)
    return true
  }
  return {surface,sky,seed,shadeJet,clock,origin,wallBytes:shell.bytes+sunlight.bytes,refreshWall,
    dispose(){sky.geometry.dispose();sky.material.dispose();grain.value.dispose();shell.dispose();sunlight.dispose()}}
}
