import * as T from 'three'
import { circumference, cylinderRadius } from './cylinderCoordinates'
import { cylinderMaterials, climatePalette, terrainGrain } from './cylinderMaterials'
import { createCylinderSun, penumbraStart, penumbraEnd } from './cylinderSun'
import { cylinderGradePitch } from './cylinderGrades'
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
  const sunlight=createCylinderSun(wall)
  const daylight={value:new T.Vector3(-.48,.62,.57).normalize()}
  // opacity, penumbra, and horizontal nose direction in the jet's frame
  const jetShadow={value:new T.Vector4(0,0,0,1)}
  function shadeJet(clearance:number,x:number,z:number,key:T.Vector4){
    const sun=daylight.value
    // Altitude relative to the shell, not clearance above the terrain.
    // The title and Hangar use their original studio light.
    if(Number.isFinite(clearance))key.set(sun.x,sun.y,sun.z,sunlight.pilotVisibility(origin.value.y))
    else key.set(0,0,0,-1)
    const fade=1-T.MathUtils.smoothstep(clearance,15,96)
    if(fade<=0||clearance<0){jetShadow.value.x=0;return}
    const horizontal=Math.hypot(x,z),soft=.79+.061*clearance
    if(horizontal>.01)jetShadow.value.set(.37*fade,soft,x/horizontal,z/horizontal)
    else jetShadow.value.set(.37*fade,soft,jetShadow.value.z,jetShadow.value.w)
  }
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
      ${climatePalette}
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
        float altitude=${cylinderReliefCeiling.toFixed(1)}*cellPaint.r;
        Ground p=climate(cellPaint.g);
        vec3 land=mix(p.plain,p.stone,smoothstep(.11,.85,altitude/p.snow));
        float snow=.66*smoothstep(.98,1.53,altitude/p.snow);
        land=habitatLight(mix(land,vec3(.675,.770,.807),snow),cellPaint.a*2.-1.,1.);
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
        return 1.-penumbra.y*smoothstep(${penumbraStart}.,${penumbraEnd}.,penumbra.x);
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
          attribute vec2 parentGrade;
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
            if(spacing>=${(cylinderGradePitch-1).toFixed(1)}){
              vec2 slope=parentGrade/max(vec2(1./127.),1.-abs(parentGrade));
              gradeAt=mix(gradeAt,slope,morph);
            }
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
        // Use the same depth profile at the last ring and first wall
        // sample. Only the shallow silt, not the actual waterline, moves.
        vec3 basinTint(float depth,float wash,float clear){
          float dry=dryCoast(),lake=smoothstep(10.,120.,waterLevel);
          float sound=smoothstep(19.,130.,depth+24.*wash);
          float shore=1.-smoothstep(3.,28.,depth+8.*wash);
          vec3 trough=mix(vec3(.036,.163,.297),vec3(.032,.219,.276),dry);
          vec3 channel=mix(vec3(.036,.334,.482),vec3(.044,.416,.434),dry);
          vec3 edge=mix(vec3(.123,.610,.660),vec3(.193,.666,.538),dry);
          vec3 sea=mix(channel,trough,sound);
          sea=mix(sea,edge,shore*(.47+.53*clear));
          // Mineral tarns stay a colder jade even next to a dry plateau.
          return mix(sea,vec3(.046,.354,.398)+shore*vec3(.147,.252,.181),lake*.75);
        }
        void main(){
          if(elevation>waterLevel)discard;
          float depth=max(0.,waterLevel-elevation);
          // Reduced detail still needs the same analytic reflection.
          // Dropping it at the outer wall cuts a dark line across rivers.
          vec3 up=radial();
          vec3 look=normalize(cameraPosition-world);
          float view=1.-max(.0,dot(look,up));
          #ifdef WALL
            // The last inner ring has already faded out both wave scales.
            // No wave texture samples are needed on the outer shell.
            vec3 sea=basinTint(depth,0.,0.);
          #else
            float distanceToEye=length(world-cameraPosition);
            float clear=1.-smoothstep(3600.,21200.,distanceToEye);
            // Two cross-grain fields stay registered at both chart seams.
            // Broad moving sandbars; narrow glints crossing the wind chop.
            vec2 bar=vec2(97.*mark.x+.15625*mark.y,-34.*mark.x+.296875*mark.y);
            vec2 chop=vec2(831.*mark.x-.921875*mark.y,319.*mark.x+2.03125*mark.y);
            float wash=fleck(bar+clock*vec2(.004,-.006));
            float lap=fleck(chop+clock*vec2(-.019,.033));
            vec3 sea=basinTint(depth,wash*clear,clear);
          #endif
          // Sky bounce is strongest when grazing a surface. Keep the
          // deep-water colour underneath rather than a pale horizon.
          vec3 spec=vec3(.161,.277,.326)*(view*view*view);
          #ifdef WALL
            vec3 ripple=normalize(up);
          #else
            float close=1.-smoothstep(950.,5200.,distanceToEye);
            // Diagonal swells: the integer wrap/rebase periods keep the
            // highlight anchored when the jet crosses either chart seam.
            float wave=6.2831853*(dot(mark,vec2(2949.,2.34375))-.104*clock+1.63*lap+.93*wash);
            float swell=sin(wave);
            vec3 tangent=vec3(up.y,-up.x,0.);
            vec3 ripple=normalize(up+close*(tangent*.041*swell+vec3(0.,0.,.019*swell+.075*lap)));
          #endif
          float visibility=sunVisibility();
          float glint=max(.0,dot(reflect(-sun(up),ripple),look));
          float g=pow(glint,64.);
          vec3 color=sea*(.54+.46*visibility)+spec*(.13+.87*visibility)+vec3(.75,.66,.46)*g*visibility;
          #ifndef WALL
            // The wind breaks in short patches instead of drawing a
            // white contour around the entire coast. Filter subpixel waves.
            float breaker=1.-smoothstep(.56,2.38,abs(depth-4.2+7.*wash+2.9*lap));
            float lace=1.-smoothstep(.26,1.7,depth);
            float foam=max(lace,.65*breaker)*smoothstep(-.16,.19,lap+.41*wash);
            float sparkle=smoothstep(.83,.98,swell)*smoothstep(.09,.26,lap+.32*wash);
            float crest=sparkle*close*(1.-smoothstep(.50,2.,fwidth(wave)));
            color+=vec3(.068,.106,.130)*(wash+.18*lap)*clear;
            color+=vec3(.129,.179,.165)*crest*visibility;
            color=mix(color,vec3(.759,.933,.879),foam*clear*(.82-.19*view)*visibility);
          #endif
          gl_FragColor=vec4(air(color),1.);
        }
      `:`
        ${cylinderMaterials}
        void main(){
          if(elevation<waterLevel)discard;
          vec3 up=radial();
          #ifdef LEAN_WALL
            vec3 along=vec3(up.y,-up.x,0.);
            vec3 normal=normalize(up-along*gradeAt.x*R/(R-elevation)-vec3(0.,0.,gradeAt.y));
            float slope=1.-dot(normal,up);
            float lee=clamp(.63*dot(normal,along)+.77*normal.z,-.65,.65);
            float cliffs,snow;
            vec3 col=paintLand(slope,lee,smoothstep(13.,20.,wallSpan),
              length(world-cameraPosition),vec3(0.),cliffs,snow);
            float light=dot(normal,sun(up));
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
          // Use the continuous terrain grade for material masks; only light gets hard facets.
          float slope=1.-dot(normal,up);
          ${terrainGrain}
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
