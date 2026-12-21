const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./cylinderWorld-B2iT-g96.js","./three-CQu1dQYe.js","./ground-DX4PaTWp.js","./cylinderCoordinates-BLbq_Y8l.js","./cylinderPaint-OhjFWBey.js","./terrainNoise-CZzsFrrY.js","./terrainQuery-CDYE8erL.js","./flightWorld-NUs23kmZ.js","./inlet-mQDIDlLn.js","./archipelagoArt-B32yYUE1.js"])))=>i.map(i=>d[i]);
import{A as e,B as t,C as n,D as r,J as i,L as a,M as o,N as s,R as c,T as l,U as u,V as d,Y as f,_ as p,a as m,c as ee,d as h,f as te,g as ne,l as re,m as ie,o as ae,q as oe,r as se,t as ce,v as le,w as ue,z as de}from"./three-CQu1dQYe.js";import{n as fe,r as pe,t as me}from"./ground-DX4PaTWp.js";import{C as he,S as ge,T as _e,_ as ve,b as ye,c as be,l as xe,m as Se,s as Ce,v as we,w as Te,x as Ee,y as De}from"./cylinderCoordinates-BLbq_Y8l.js";(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var Oe=[`Original`,`Center stripe`,`Split wings`,`Contrast tail`,`Vortex`,`Checkpoint`,`Sunburst`,`Kestrel`,`Slipstream`,`Tidal`,`Hive`,`Voltage`,`Eclipse`,`Outrun`,`Shark`,`Firebird`,`Compass`,`Manta`,`Sabre`,`Relay`,`Tiger`,`Corsair`,`Sakura`],g={Ignition:[`#d4e1f0`,`#090f1b`,`#3e4f64`,`#ff480e`,`#ffaf20`],Admiral:[`#203960`,`#081327`,`#506e90`,`#dbe9ff`,`#ffc352`],Glacier:[`#ecfbff`,`#071c37`,`#48759b`,`#00cbea`,`#1963ff`],Ember:[`#b71c31`,`#200d22`,`#632337`,`#ffad36`,`#ffefd2`],Orchid:[`#513396`,`#190f38`,`#8569bf`,`#ff64bc`,`#76fff6`],Circuit:[`#1a2831`,`#060d16`,`#51626c`,`#b5f530`,`#fffac7`],Lagoon:[`#037776`,`#061e33`,`#064458`,`#67ffce`,`#ffda75`],Solar:[`#ffc13b`,`#191527`,`#87512c`,`#f33823`,`#fff4dc`],Royale:[`#261439`,`#090922`,`#633c83`,`#ffbd53`,`#ff940f`],Sorbet:[`#fff0ce`,`#291633`,`#a54454`,`#ff5250`,`#14c4b6`],Midnight:[`#161d4c`,`#04081b`,`#43409c`,`#47edff`,`#fa68c0`],Evergreen:[`#17483e`,`#081b22`,`#427769`,`#fff3ca`,`#f28b43`],Foundry:[`#798b8e`,`#141d26`,`#3c555d`,`#cb5737`,`#f6d094`],Seabird:[`#a8f1da`,`#071c2f`,`#257389`,`#ff5146`,`#fff3bb`],Gilded:[`#22222b`,`#090812`,`#645443`,`#efb848`,`#fff3cd`],Ube:[`#dbc4ff`,`#200e41`,`#7953ac`,`#ce145c`,`#ffdd78`],Porcelain:[`#f9f6ed`,`#101833`,`#819bb7`,`#1953cf`,`#e59b37`],Wasabi:[`#c8ed42`,`#102821`,`#609648`,`#084836`,`#fffbcd`],Magma:[`#29252d`,`#100d17`,`#71372f`,`#ff4010`,`#ffdc45`],Horizon:[`#3e99ea`,`#09244e`,`#2450a4`,`#fff7e1`,`#ff602b`],Peony:[`#ffb7cc`,`#401232`,`#ae426b`,`#a90d47`,`#fff2d0`],Infrared:[`#3a1230`,`#12091f`,`#892865`,`#ff246a`,`#ffe753`],Monochrome:[`#d7dce2`,`#090b10`,`#717880`,`#454951`,`#ffffff`],Ultraviolet:[`#4221a6`,`#100a34`,`#7862dc`,`#bbff25`,`#e7ffab`],Dune:[`#e7be86`,`#251d20`,`#966237`,`#71391d`,`#fffbdd`],Icebreaker:[`#112d40`,`#03121a`,`#356785`,`#9ef4ff`,`#ff2537`],Riptide:[`#092e50`,`#031222`,`#285679`,`#21ebbd`,`#ffe779`],Cardinal:[`#fff3df`,`#240f20`,`#914252`,`#cc153b`,`#ffc555`],Bluehour:[`#30347b`,`#080e2b`,`#615cb1`,`#ff9967`,`#fff4ce`],Citron:[`#ffdf66`,`#14162e`,`#ae662e`,`#425bce`,`#faffee`],Aubergine:[`#482141`,`#160e26`,`#88577d`,`#98f47d`,`#ffbbed`],Catalina:[`#bce9f0`,`#0b1628`,`#45809f`,`#c33646`,`#ffdb71`],Graphite:[`#252932`,`#08090e`,`#5b6473`,`#efebdd`,`#ff334f`],Foxglove:[`#27184b`,`#110d22`,`#693889`,`#ff93dd`,`#6cf8ff`],Brass:[`#263830`,`#0a1615`,`#596c56`,`#ffba4b`,`#fff6db`]},ke={pattern:`Original`,scheme:`Ignition`},Ae=`blackout.paint.v1`,je=Object.keys(g),Me=`Random Pattern`,Ne=`Random Color Scheme`;function Pe(){try{let e=localStorage.getItem(Ae);if(e===null)return{pattern:Me,scheme:Ne};let t=JSON.parse(e),n=t?.pattern===`Altitude`?`Outrun`:t?.pattern===`Argyle`?`Shark`:t?.pattern===`Deco`?`Sabre`:t?.pattern,r=t?.scheme===`Patina`?`Lagoon`:t?.scheme;if((n===`Random Pattern`||Oe.includes(n))&&(r===`Random Color Scheme`||typeof r==`string`&&Object.hasOwn(g,r))){let e={pattern:n,scheme:r};if(n!==t.pattern||r!==t.scheme)try{localStorage.setItem(Ae,JSON.stringify(e))}catch{}return e}}catch{}return{...ke}}function Fe(e,t=Math.random){let n=e=>e[Math.floor(t()*e.length)];return{pattern:e.pattern===`Random Pattern`?n(Oe):e.pattern,scheme:e.scheme===`Random Color Scheme`?n(je):e.scheme}}function Ie(e,t){let n=e.uniforms;n.pattern.value=Oe.indexOf(t.pattern);let r=[`pearl`,`carbon`,`slate`,`flare`,`amber`];g[t.scheme].forEach((e,i)=>{let a=n[r[i]];if(a.stock||=a.value.clone(),t.scheme===`Ignition`)a.value.copy(a.stock);else{let t=parseInt(e.slice(1),16);a.value.set(t>>16,t>>8&255,t&255).divideScalar(255)}})}var Le={[Me]:`M10 6H27Q41 6 54 24Q59 29 66 29H74V22L90 32L74 42V35H66Q55 35 46 24Q33 12 27 12H10Z M10 29H27Q31 29 38 23L43 28Q35 35 27 35H10Z M50 12Q58 6 66 6H74V0L90 9L74 19V12H66Q60 12 55 17Z`,Original:`M5 33 25 7H39L19 33Z M51 33 70 7H76L57 33Z M64 33 83 7H95L76 33Z`,"Center stripe":`M40 0H60V40H40Z M32 0H35V40H32Z M65 0H68V40H65Z`,"Split wings":`M0 0H49L15 40H0Z M85 0H100V40H51Z`,"Contrast tail":`M0 0H14L36 40H0Z M86 0H100V40H64Z`,Vortex:`M25 21C10 4 59 -9 70 10C44 -1 28 13 41 23C55 34 72 21 64 15C85 26 58 46 32 35C8 24 36 8 48 13C31 14 30 22 45 27Q29 28 25 21Z`,Checkpoint:`M0 0H20V20H0Z M20 20H40V40H20Z M40 0H60V20H40Z M60 20H80V40H60Z M80 0H100V20H80Z`,Sunburst:`M50 40 0 24V7Z M50 40 14 0H34Z M50 40 43 0H57Z M50 40 66 0H86Z M50 40 100 7V24Z`,Kestrel:`M0 5Q25 0 50 22Q75 0 100 5L82 25L83 15L67 32L68 21L50 40L32 21L33 32L17 15L18 25Z`,Slipstream:`M0 37Q28 0 100 3Q45 8 0 37Z M6 39Q61 30 100 7Q73 35 6 39Z M41 20L50 15L59 20L50 25Z`,Tidal:`M0 16C40 -23 58 52 100 10V24C58 66 40 -9 0 30Z`,Hive:`M8 20 17 5H34L43 20 34 35H17Z M57 20 66 5H83L92 20 83 35H66Z M36 0H64L57 12H43Z M36 40H64L57 28H43Z`,Voltage:`M0 32L39 1L33 22L74 0L68 19L100 6L55 40L61 19L19 40L25 20Z`,Outrun:`M32 16A18 18 0 0 1 68 16Z M32 19H68L67 23H33Z M34 26H66L64 29H36Z M0 38L23 15L44 33H56L80 11L100 38Z`,Shark:`M1 5Q51 23 99 4L83 24L81 13L68 30L65 17L51 36L47 18L33 30L30 16L16 24Z M5 17Q40 46 96 17Q44 60 5 17Z`,Firebird:`M4 39Q1 20 24 6Q19 26 35 20L65 0Q53 23 72 16L97 5Q86 30 55 31L64 22Q36 41 4 39Z`,Compass:`M50 0L55 13L68 5L60 17L94 20L60 23L68 35L55 27L50 40L45 27L32 35L40 23L6 20L40 17L32 5L45 13Z`,Manta:`M0 8Q32 7 50 0Q68 7 100 8Q68 12 50 40Q32 12 0 8Z M24 9L50 22L76 9L50 16Z`,Sabre:`M2 34L24 17L98 2L77 15Z M29 29L83 19L64 29L13 39Z`,Relay:`M0 9H32L50 27H71V22H83V34H71V31H48L30 13H0Z M100 7H67V3H55V15H67V11H100Z M0 31H18V35H30V23H18V27H0Z`,Tiger:`M0 0H18L38 36Z M25 0H46L55 26Z M55 0H70L71 34Z M82 0H99L83 37Z M29 40L6 23L13 40Z M64 40L48 25L50 40Z`,Corsair:`M0 11H26V29H0Z M74 11H100V29H74Z M50 0L55 14H70L58 23L63 38L50 29L37 38L42 23L30 14H45Z`,Sakura:`M50 17C30 -5 70 -5 50 17M53 19C67 -4 84 24 53 19M52 22C80 27 54 52 52 22M48 22C46 52 20 27 48 22M47 19C16 24 33 -4 47 19 M22 18Q8 18 4 5Q19 7 22 18 M78 18Q92 18 96 5Q81 7 78 18`,Eclipse:`M68 20A18 18 0 1 1 50 2A14 14 0 1 0 68 20Z M28 16Q-12 30 31 24L32 28Q-24 33 28 13Z M67 11Q124 5 71 27V24Q110 9 67 15Z`},Re=e=>e===`Original`?`Racer 07`:e===`Random Color Scheme`?`Random`:e;function ze(e){let t=document.querySelector(`#hangar`),n=document.querySelector(`#customize`),r=t.querySelector(`#turntable`),i={yaw:-.48,elevation:.86};function a(){i.yaw=-.48,i.elevation=.86}function o(e,t){i.yaw-=e,i.elevation=Math.max(-Math.PI/2,Math.min(Math.PI/2,i.elevation+t))}let s=null,c=0,l=0;function u(){let e=s;if(s=null,e!==null)try{r.hasPointerCapture(e)&&r.releasePointerCapture(e)}catch{}}r.onpointerdown=e=>{if(!(e.button<0||e.button>2||s!==null||e.target!==r)){e.preventDefault();try{r.setPointerCapture(e.pointerId)}catch{return}s=e.pointerId,c=e.clientX,l=e.clientY}},r.onpointermove=e=>{if(e.pointerId===s){if(!(e.buttons&7)){u();return}o((c-e.clientX)*Math.PI*2/r.clientWidth,(e.clientY-l)*Math.PI/r.clientHeight),c=e.clientX,l=e.clientY}};function d(e){e.pointerId===s&&u()}r.oncontextmenu=e=>{e.target===r&&e.preventDefault()},r.onauxclick=e=>{e.target===r&&e.button===1&&e.preventDefault()},r.onpointerup=d,r.onpointercancel=d,r.onlostpointercapture=d,window.addEventListener(`blur`,u),t.querySelector(`#resetPose`).addEventListener(`click`,a),t.onkeydown=e=>{if(e.altKey||e.metaKey||e.ctrlKey)return;let t=Number(e.key===`ArrowRight`)-Number(e.key===`ArrowLeft`),n=Number(e.key===`ArrowDown`)-Number(e.key===`ArrowUp`);(t||n)&&(e.preventDefault(),o(t*Math.PI/12,n*Math.PI/12))};let f=Pe(),p={...f},m=ke;function ee(){m=Fe(f),Ie(e,m)}function h(e,n){let r=t.querySelector(n),i=Array.from(r.querySelectorAll(`button`)),a=t.querySelector(`#`+e+`Count`),o=Math.ceil(i.length/12),s=0;function c(e){s=(e+o)%o,i.forEach((e,t)=>e.hidden=Math.floor(t/12)!==s),a.textContent=s+1+` / `+o}for(let n of[-1,1]){let r=t.querySelector(`#`+e+(n<0?`Prev`:`Next`));r.onclick=()=>c(s+n)}return()=>c(Math.floor(i.findIndex(e=>e.getAttribute(`aria-pressed`)===`true`)/12))}function te(){let n=p.scheme===`Random Color Scheme`?m.scheme:p.scheme;Ie(e,{pattern:p.pattern===`Random Pattern`?m.pattern:p.pattern,scheme:n}),t.querySelectorAll(`button[data-choice]`).forEach(e=>{let t=e.getAttribute(`data-choice`);e.setAttribute(`aria-pressed`,String(t===p.pattern||t===p.scheme))}),t.style.setProperty(`--graphic`,g[n][3]),t.style.setProperty(`--trim`,g[n][1]),t.querySelector(`#finishName`).textContent=Re(p.pattern)+`  /  `+Re(p.scheme)}function ne(){p={...f},te(),ie(),ae()}function re(e,n,r){let i=document.createElement(`button`);return i.textContent=Re(n),i.dataset.choice=n,i.onclick=()=>{r(),te()},t.querySelector(e).append(i),i}for(let e of[Me,...Oe])re(`#patterns`,e,()=>p.pattern=e).insertAdjacentHTML(`afterbegin`,`<svg aria-hidden="true" viewBox="0 0 100 40"><path fill-rule="evenodd" d="${Le[e]}"/></svg>`);for(let e of[Ne,...je]){let t=re(`#schemes`,e,()=>p.scheme=e),n=document.createElement(`span`),r=e===`Random Color Scheme`?[`#ff5678`,`#ffc352`,`#b5f530`,`#47edff`,`#8569bf`]:g[e];for(let e of r){let t=document.createElement(`i`);t.style.backgroundColor=e,n.append(t)}t.prepend(n)}let ie=h(`pt`,`#patterns`),ae=h(`ct`,`#schemes`);return ne(),n.onclick=()=>{a(),u(),t.showModal(),ne(),t.scrollTop=0;let e=t.querySelector(`#patterns [aria-pressed=true]`);e.focus({preventScroll:!0}),e.scrollIntoView({block:`nearest`,inline:`nearest`})},t.querySelector(`#cancel`).addEventListener(`click`,()=>t.close()),t.querySelector(`#equip`).addEventListener(`click`,()=>{f={...p};try{localStorage.setItem(Ae,JSON.stringify(f))}catch{n.textContent=`Customize · temporary`}t.close()}),t.onclose=()=>{t.open||(u(),ne(),n.focus())},{dialog:t,pose:i,startFlight:ee}}function Be(t){let n=new ne;n.visible=!1,t.add(n);let i={value:0},a={value:!1},s=new e(57,1,.2,3e4);function c(e,t){let s=new le,c=new o(1,1);s.index=c.index,s.setAttribute(`position`,c.attributes.position),s.instanceCount=e;let l=new d({uniforms:{age:i,water:a},defines:{KIND:t},transparent:!0,depthWrite:!1,vertexShader:`
        uniform float age;
        uniform bool water;
        varying vec2 q;
        varying float seed,life;
        float hash(float n){return fract(sin(n*77.3+11.)*4375.31);}
        void main(){
          float i=float(gl_InstanceID);
          seed=hash(i+2.);
          float a=i*2.39996;
          float t=max(0.,age-.13*seed);
          float h=hash(i+130.);
          float u=hash(i+190.);
          vec3 dir=vec3(cos(a),0.,sin(a));
          float spread=1.-exp(-3.8*t);
          vec3 pos;
          vec2 size;
          #if KIND==0
            // Billowing smoke or suspended mist
            pos=dir*(2.+10.*h)*spread;
            pos.y=(1.+(water?10.:15.)*u)*spread+t*(water?2.:6.);
            size=vec2((5.+8.*seed)*(.25+spread+t*.35));
            if(water){
              pos.y=1.+spread*(.3+u*2.);
              size*=vec2(.97,.46);
            }
            life=smoothstep(0.,.17,t)*(1.-smoothstep(1.,1.7,t));
          #elif KIND==1
            // Incandescent pockets, or the brief flash below the spray
            pos=dir*(1.+10.*h)*spread;
            pos.y=(1.+u*12.)*spread;
            if(water){
              float jet=spread*max(0.,1.-pow(t*.79,3.));
              pos=dir*(3.+h*7.)*spread;
              pos.y=(3.+u*8.)*jet;
              size=vec2(3.+seed*4.,(9.+u*20.)*jet);
              if(i>13.5){pos=vec3(0.,13.*jet,0.);size=vec2(8.,34.*jet);}
            }else{
              // The round flame size must not replace the tall water plume.
              size=vec2((5.+seed*9.)*(.18+spread));
            }
            life=1.-smoothstep(water?.64:.42,water?1.36:.84+u*.36,t);
          #else
            // Droplets and incandescent fragments follow diverging arcs.
            float band=mod(i,water?27.:64.);
            a=band*2.39996+.14*(u-.5);
            dir=vec3(cos(a),0.,sin(a));
            float v=(water?46.:32.)*(.24+.76*hash(band))*(.3+.7*h);
            float lateral=(water?24.:39.)*(.16+hash(band+51.))*(.4+.6*h);
            pos=dir*lateral*t;
            pos.y=.4+t*(v-22.*t);
            size=water?vec2(.23+.65*seed,.45+1.5*h):vec2(.19+.26*u,.55+2.8*h);
            life=(1.-smoothstep(.48,1.6,t))*smoothstep(-.1,.4,pos.y);
          #endif
          #if KIND==1
            size*=sqrt(life);
            #endif
            q=position.xy*2.;
          vec4 center=modelViewMatrix*vec4(pos,1.);
          vec2 offset=position.xy*size;
          #if KIND==1
            if(water)offset.x+=q.y*(mat3(modelViewMatrix)*pos).x*.48;
          #endif
          #if KIND==2
            vec2 along=normalize((mat3(modelViewMatrix)*(dir*lateral+vec3(0.,v-44.*t,0.))).xy+vec2(.001));
            offset=mat2(along.y,-along.x,along.x,along.y)*offset;
          #endif
          center.xy+=offset;
          gl_Position=projectionMatrix*center;
        }`,fragmentShader:`
        varying vec2 q;
        varying float seed,life;
        uniform bool water;
        uniform float age;
        void main(){
          float r=length(q);
          if(r>1.||life<=0.) discard;
          #if KIND==2
            // Tapered embers and white-tipped droplets.
            float width=water?length(vec2(q.x*(1.+.42*q.y),q.y)):abs(q.x)+abs(q.y);
            vec3 col=water?vec3(.32,.81,1.):vec3(1.,.31,.04);
            col=mix(col,water?vec3(1.):vec3(1.,.97,.51),1.-smoothstep(.46,.61,width-.35*q.y));
            gl_FragColor=vec4(col,life*(1.-smoothstep(.68,.95,width)));
          #else
            // Scalloped edges and offset highlights give each lobed puff
            // a drawn silhouette without a screen-space outline pass.
            float a=atan(q.y,q.x)+seed*12.+age*.7;
            float edge=r+.065*sin(a*5.+sin(a*3.))+.025*cos(a*9.);
            float shade=edge-.30*q.y+.16*q.x;
            #if KIND==1
              if(water){
                edge=length(vec2(q.x*(1.-.25*q.y),q.y))+.055*sin(5.*a);
                shade=edge-.5*q.y+.26*q.x;
              }
            #endif
            vec3 ink=water?vec3(.035,.29,.51):vec3(.13,.065,.12);
            #if KIND==0
              vec3 col=water?vec3(.08,.58,.83):vec3(.25,.21,.29);
              col=mix(col,water?vec3(.47,.88,.99):vec3(.43,.36,.43),1.-smoothstep(.57,.61,shade));
              col=mix(col,water?vec3(.93,1.,1.):vec3(.67,.52,.48),smoothstep(.47,.52,q.y-.1*q.x));
            #else
              vec3 col=water?vec3(.11,.65,.91):vec3(.92,.15,.035);
              col=mix(col,water?vec3(.58,.93,1.):vec3(1.,.49,.035),1.-smoothstep(.65,.69,shade));
              col=mix(col,water?vec3(1.):vec3(1.,.88,.18),1.-smoothstep(.41,.46,shade));
              col=mix(col,vec3(1.,1.,.9),1.-smoothstep(.15,.21,shade));
              ink=water?vec3(.055,.44,.7):vec3(.64,.065,.03);
            #endif
            col=mix(col,ink,smoothstep(.78,.82,edge));
            gl_FragColor=vec4(col,smoothstep(.0,.28,life)*(1.-smoothstep(.845,.88,edge)));
          #endif
        }`}),u=new r(s,l);u.frustumCulled=!1,u.renderOrder=10+t,n.add(u)}c(22,0),c(15,1),c(170,2);let l=new r(new de(.62,1,128),new d({transparent:!0,depthWrite:!1,side:2,uniforms:{age:i},vertexShader:`
      varying vec2 plane;
      void main(){
        plane=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,fragmentShader:`
      varying vec2 plane;
      uniform float age;
      void main(){
        float a=atan(plane.y,plane.x);
        float waves=sin(19.*a+age*3.)+.65*sin(47.*a)+.45*sin(95.*a-age*4.);
        float r=length(plane)+.014*waves;
        float crest=(1.-smoothstep(.023,.035,abs(r-.92)))+.38*exp(-abs(r-.76)*63.);
        float foam=.5+.5*sin(plane.x*450.+sin(plane.y*321.)*4.);
        gl_FragColor=vec4(.72,.94,1.,(crest+.17*foam*smoothstep(.66,.87,r)*(1.-smoothstep(.9,.97,r)))*exp(-age*1.55));
      }`}));return l.rotation.x=-Math.PI/2,l.position.y=.24,n.add(l),{camera:s,begin(e,t,r){n.position.copy(e.point),n.visible=!0,a.value=l.visible=e.water,i.value=0,s.position.set(-t.x,0,-t.z),s.position.lengthSq()<.001&&(s.position.z=-1),s.position.setLength(e.water?46:43).add(e.point),s.position.y=Math.max(e.point.y+14,r(s.position.x,s.position.z)+9),s.lookAt(e.point.x,e.point.y+6,e.point.z)},resize(e){s.aspect!==e&&(s.aspect=e,s.updateProjectionMatrix())},update(e){return i.value+=e,l.scale.setScalar(2+i.value*25),i.value>=1.65},clear(){n.visible=!1}}}var Ve=e=>Math.max(0,Math.min(1,e));function He(e,t,n){let r=Ve(Number.isFinite(e)?e/3e3:0),i=Math.sqrt(r),a=t?.23:0;return{motor:53+123*i+a*94,harmonic:94+171*i+a*121,rush:(290+920*r+a*1880)*(n?.71:1),motorGain:.105+.054*i+a*.13,airGain:(.053+.17*r+a*.29)*(n?.55:1),filter:n?1350:2860}}function Ue(e){let t=e.createGain();t.gain.value=0,t.connect(e.destination);let n=e.createBiquadFilter();n.type=`lowpass`,n.Q.value=.3,n.frequency.value=2860,n.connect(t);let r=e.createGain();r.gain.value=.11,r.connect(n);let i=e.createOscillator(),a=e.createOscillator();i.type=`triangle`,i.frequency.value=110,a.type=`sine`,a.frequency.value=181;let o=e.createGain();o.gain.value=.145,i.connect(r),a.connect(o),o.connect(r),i.start(),a.start();let s=e.createBufferSource(),c=e.createBuffer(1,2*e.sampleRate,e.sampleRate),l=c.getChannelData(0),u=2229610289,d=0;for(let e=0;e<l.length;e++){u^=u<<13,u^=u>>>17,u^=u<<5;let t=(u>>>0)/2147483648-1;d=d*.88+t*.12,l[e]=(t*.69+d*.57)*Math.min(1,e/128,(l.length-1-e)/128)}s.buffer=c,s.loop=!0;let f=e.createBiquadFilter(),p=e.createGain();f.type=`bandpass`,f.frequency.value=610,f.Q.value=.64,p.gain.value=.085,s.connect(f),f.connect(p),p.connect(n),s.start();function m(t,o,s,c=e.currentTime){let l=He(t,o,s);i.frequency.setTargetAtTime(l.motor,c,.13),a.frequency.setTargetAtTime(l.harmonic,c,.14),f.frequency.setTargetAtTime(l.rush,c,.19),r.gain.setTargetAtTime(l.motorGain,c,.12),p.gain.setTargetAtTime(l.airGain,c,.18),n.frequency.setTargetAtTime(l.filter,c,.2)}function ee(n,r=e.currentTime){t.gain.setTargetAtTime(n?.61:0,r,n?.115:.045)}return{note:m,audible:ee}}function We(e){let t=`blackout.sound.v1`,n=!1;try{n=localStorage.getItem(t)===`on`}catch{}let r,i,a=!1,o,s=0;function c(){e.setAttribute(`aria-pressed`,String(n)),e.textContent=n?`Engine & wind · On`:`Engine & wind · Off`}function l(){i?.audible(!1),o!==void 0&&window.clearTimeout(o),r&&r.state===`running`&&(o=window.setTimeout(()=>{o=void 0,(!n||!a)&&r?.suspend().catch(()=>{})},240))}function u(){if(!(!n||!a)){o!==void 0&&(window.clearTimeout(o),o=void 0);try{r??=new AudioContext,i??=Ue(r),s=0,r.resume().then(()=>{n&&a?i?.audible(!0):l()}).catch(()=>{})}catch{n=!1,c()}}}function d(){n=!n;try{localStorage.setItem(t,n?`on`:`off`)}catch{}c(),n?u():l()}return e.addEventListener(`click`,d),c(),{enter(){a=!0,u()},leave(){a=!1,l()},toggle:d,update(e,t,o){!n||!a||r?.state!==`running`||r.currentTime<s||(s=r.currentTime+1/30,i?.note(e,t,o))}}}var Ge=[`chase`,`orbit`,`cockpit`],Ke={chase:`external`,orbit:`orbit`,cockpit:`cockpit`},qe=new i,Je=.08;function Ye(e,t=0){return!Xe(e)||!Number.isFinite(t)?Number.isFinite(t)?t:0:(qe.set(0,0,1).applyQuaternion(e),Math.hypot(qe.x,qe.z)<=Je?t:Math.atan2(qe.x,qe.z))}function Xe(e){return Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.z)&&Number.isFinite(e.w)}var Ze=new i(0,.62,2.42),Qe=74,$e=new i,et=new s().setFromAxisAngle(new i(0,1,0),Math.PI),tt=class{attached=!1;disposed=!1;get active(){return this.attached}enter(e){this.disposed||(this.attached=!0,e.fov=Qe,e.near=.12,e.up.set(0,1,0),e.updateProjectionMatrix())}exit(e){this.disposed||(this.attached=!1,e.up.set(0,1,0),e.near=.2,e.updateProjectionMatrix())}update(e,t){this.disposed||!this.attached||!nt(t.displayPosition)||!rt(t.displayOrientation)||($e.copy(Ze).applyQuaternion(t.displayOrientation),e.position.copy(t.displayPosition).add($e),e.quaternion.copy(t.displayOrientation).multiply(et))}dispose(){this.disposed||(this.disposed=!0,this.attached=!1)}};function nt(e){return Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.z)}function rt(e){return Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.z)&&Number.isFinite(e.w)}function it(e){return e===`low`||e===`high`?e:`balanced`}var at=1.32,ot=.62,st=.055;function ct(e,t=!1){return(e?at:1)*(t?ot:1)}function lt(e,t,n,r=st){let i=Number.isFinite(t)?t:0,a=Number.isFinite(n)?l.clamp(n,0,1):0,o=Number.isFinite(r)?Math.max(0,r):st;return a<=0||o<=0?(e.x=0,e.y=0,e.z=0,e):(e.x=(Math.sin(i*1.35)*.68+Math.sin(i*2.7+.9)*.32)*o*a,e.y=(Math.sin(i*1.9+.55)*.7+Math.sin(i*3.4)*.3)*o*.62*a,e.z=(Math.cos(i*1.15+1.3)*.66+Math.sin(i*2.95-.4)*.34)*o*.9*a,e)}var _=new i,v=new i,ut=new i,y=new i,b=new i,x=new i,S=new i,dt=new i,ft=new s,pt=new s,mt=new i;new i,new s;var ht=new s,gt=new i,C=new i(0,1,0),w=new i,_t=new s,vt={chase:{lookOffset:new i(0,1.1,5.5),fov:60,lookLead:.055,maxLookLead:10,minDist:5,maxDist:24,defaultYaw:0,defaultPitch:.2,defaultDistance:14,followStiffness:9,yawOnly:!0},orbit:{lookOffset:new i(0,1.6,0),fov:57,lookLead:.025,maxLookLead:8,minDist:16,maxDist:48,defaultYaw:0,defaultPitch:.34,defaultDistance:30,followStiffness:5.5}},yt=Math.PI/2-.05,bt=2/3*10,xt=6,St=.14,Ct=.62,wt=8,Tt={maxSpeed:680,boostChasePullback:10,boostChaseLookLeadScale:.15,boostChaseLookOffsetZ:-2},Et=34440;function Dt(e){return e===`low`?22680:Et}var Ot=class{camera;mode=`chase`;cockpit=new tt;speedJuice=0;smoothTurns=!1;steeringLean=0;chasePose=new s;flightReference=new s;chaseNose=new i;nose=new i;chaseRotation=new s;stableHeading=0;lastAircraftPosition=new i;aircraftPositionReady=!1;groundClearance=1.15;yaw=0;orbitHeading=0;pitch=.28;distance=20;panPointer=null;lastX=0;lastY=0;initialized=!1;lookSmoothed=new i;lookReady=!1;cameraIdleSeconds=0;autoReturnEnabled=!0;autoReturnPreference=!0;cameraEffectsEnabled=!0;speedFramingScale=1;lookSensitivityValue=.005;canvas;shake=0;shakePhase=0;shakeOffset={x:0,y:0,z:0};speedFraming={distance:0,fov:0,lookLeadLimit:0};boostFraming=0;boostSway=0;boostPhase=0;externalBank=0;boostOffset={x:0,y:0,z:0};stormSway=0;stormPhase=0;stormTarget=0;stormOffset={x:0,y:0,z:0};reducedMotion=!1;disposed=!1;crashShot=!1;crashProgress=0;crashYaw=0;renderQuality=`balanced`;obstacleSampler=null;groundHeightCache=pe(8);occlusionDistance=0;occlusionReady=!1;constructor(t){this.canvas=t,this.camera=new e(62,1,.2,Et),this.bindInput(t),this.applyModeDefaults(`chase`)}get modeLabel(){return Ke[this.mode]}resetFlightReference(){this.flightReference.identity(),this.stableHeading=0}transportFlightReference(e){this.flightReference.premultiply(e).normalize(),this.chaseNose.applyQuaternion(e),this.camera.position.applyQuaternion(e),this.camera.quaternion.premultiply(e),this.camera.up.applyQuaternion(e),this.lookSmoothed.applyQuaternion(e),this.lastAircraftPosition.applyQuaternion(e)}setReducedMotion(e){this.disposed||(this.reducedMotion=e===!0,this.reducedMotion&&(this.shake=0,this.boostSway=0,this.stormSway=0,this.stormTarget=0,this.externalBank=0))}setRenderQuality(e){if(this.disposed)return;let t=it(e);this.renderQuality=t;let n=Dt(t);Math.abs(this.camera.far-n)>.5&&(this.camera.far=n,this.camera.updateProjectionMatrix())}setLookSensitivity(e){return this.disposed||(this.lookSensitivityValue=Number.isFinite(e)?l.clamp(e,.0015,.012):.005),this.lookSensitivityValue}get lookSensitivity(){return this.lookSensitivityValue}setAutoReturnEnabled(e){return this.autoReturnPreference=e===!0,this.disposed||(this.autoReturnEnabled=this.autoReturnPreference),this.autoReturnPreference}get autoReturnPreferenceEnabled(){return this.autoReturnPreference}setCameraEffectsEnabled(e){return this.cameraEffectsEnabled=e===!0,this.cameraEffectsEnabled||(this.shake=0,this.boostSway=0,this.stormSway=0,this.stormTarget=0,this.externalBank=0),this.cameraEffectsEnabled}get cameraEffectsAreEnabled(){return this.cameraEffectsEnabled}setSpeedFramingScale(e){return this.speedFramingScale=Number.isFinite(e)?l.clamp(e,0,1.5):1,this.speedFramingScale}get speedFramingScaleValue(){return this.speedFramingScale}setObstacleSampler(e){this.disposed||(this.obstacleSampler=e)}get prefersReducedMotion(){return this.reducedMotion}setMode(e,t){if(this.disposed)return;this.crashShot=!1;let n=this.mode===`cockpit`&&e!==`cockpit`;this.autoReturnEnabled=this.autoReturnPreference,this.mode=e,this.lookReady=!1,this.bumpInput(),e===`cockpit`?this.cockpit.enter(this.camera):(n&&this.cockpit.exit(this.camera),this.applyModeDefaults(e),e===`orbit`&&t&&Lt(t.displayOrientation)&&(this.orbitHeading=this.aircraftHeading(t))),t&&(e===`cockpit`?this.cockpit.update(this.camera,t):this.applyRig(t,0,!0),this.applyAircraftVisibility(t))}setTitleFraming(e){this.disposed||this.mode===`cockpit`||(this.autoReturnEnabled=!1,this.yaw=.55,this.pitch=.18,this.distance=19,this.bumpInput(),this.lookReady=!1,e&&(this.applyRig(e,0,!0),this.initialized=!0))}impulse(e=1){this.disposed||this.reducedMotion||!this.cameraEffectsEnabled||(this.shake=Math.max(this.shake,e),e>0&&(this.shakePhase=(this.shakePhase+e*1.7)%(Math.PI*2)))}beginCrashShot(e){this.disposed||(this.mode===`cockpit`&&this.setMode(`chase`,e),this.initialized=!0,this.crashShot=!0,this.crashProgress=0,this.endPan(),this.canvas.style.cursor=`crosshair`,this.crashYaw=Math.atan2(this.camera.position.x-e.position.x,-(this.camera.position.z-e.position.z)),this.boostSway=this.stormSway=this.stormTarget=0,(this.reducedMotion||!this.cameraEffectsEnabled)&&(y.copy(e.displayPosition),y.y+=2,this.camera.up.copy(C),this.camera.lookAt(y)),this.impulse(.55))}setCrashProgress(e){this.crashProgress=Number.isFinite(e)?l.clamp(e,0,1):0}setStormBuffet(e){if(!this.disposed){if(this.reducedMotion||!this.cameraEffectsEnabled||!Number.isFinite(e)){this.stormTarget=0;return}this.stormTarget=l.clamp(e,0,1)}}toggleMode(e){if(this.disposed)return this.mode;let t=Ge[(Ge.indexOf(this.mode)+1)%Ge.length];return this.setMode(t,e),this.mode}update(e,t){if(!this.disposed){if(!this.initialized){this.setMode(this.mode,e),this.initialized=!0;return}if(!(!Number.isFinite(t)||t<=0)){if(this.crashShot){if(this.reducedMotion||!this.cameraEffectsEnabled)return;fe(this.groundHeightCache),y.copy(e.displayPosition),y.y+=2;let n=this.crashProgress*this.crashProgress*(3-2*this.crashProgress);this.sphericalOffset(_,this.crashYaw+n*.22,.34+n*.12,28+n*18),b.copy(y).add(_),this.resolveGroundOcclusion(y,b,b,t,!1),this.camera.position.lerp(b,1-Math.exp(-2.5*t)),this.applyShake(t),this.clampAboveGround(this.camera.position),this.camera.up.copy(C),this.camera.lookAt(y);let r=l.damp(this.camera.fov,58,3,t);Math.abs(r-this.camera.fov)>.01&&(this.camera.fov=r,this.camera.updateProjectionMatrix()),this.applyAircraftVisibility(e);return}if(this.mode===`cockpit`){this.cockpit.update(this.camera,e),this.applyAircraftVisibility(e),this.applyShake(t),this.applyStormBuffet(t,!0);return}this.updateAutoReturn(t),this.applyRig(e,t,!1)}}}resize(e,t){let n=kt(e,t);Math.abs(this.camera.aspect-n)<1e-6||(this.camera.aspect=n,this.camera.updateProjectionMatrix())}attachToScene(e){this.disposed||this.camera.parent!==e&&e.add(this.camera)}dispose(){if(this.disposed)return;this.disposed=!0,this.endPan();let e=this.canvas,t={capture:!0};e.removeEventListener(`pointerdown`,this.onPointerDown,t),e.removeEventListener(`lostpointercapture`,this.onLostPointerCapture,t),window.removeEventListener(`blur`,this.endPan),window.removeEventListener(`pointerup`,this.onPointerUp,t),window.removeEventListener(`pointercancel`,this.onPointerUp,t),window.removeEventListener(`pointermove`,this.onPointerMove,t),e.removeEventListener(`wheel`,this.onWheel),e.removeEventListener(`auxclick`,this.onAuxClick,t),e.removeEventListener(`mousedown`,this.onMouseDownBlock,t),this.cockpit.dispose(),this.obstacleSampler=null,this.camera.removeFromParent()}bumpInput(){this.cameraIdleSeconds=0}updateAutoReturn(e){if(!this.autoReturnEnabled||this.mode===`cockpit`||this.panPointer!==null||e<=0||(this.cameraIdleSeconds=Math.min(7.666666666666666,this.cameraIdleSeconds+e),this.cameraIdleSeconds<bt))return;let t=vt[this.mode],n=1-Math.exp(-1.35*e);this.yaw=zt(this.yaw,t.defaultYaw,n),this.pitch=l.lerp(this.pitch,t.defaultPitch,n),this.distance=l.lerp(this.distance,t.defaultDistance,n),Math.abs(Rt(this.yaw,t.defaultYaw))<.002&&Math.abs(this.pitch-t.defaultPitch)<.002&&Math.abs(this.distance-t.defaultDistance)<.02&&(this.yaw=t.defaultYaw,this.pitch=t.defaultPitch,this.distance=t.defaultDistance)}applyModeDefaults(e){let t=vt[e];this.camera.fov=t.fov,this.camera.updateProjectionMatrix(),this.yaw=t.defaultYaw,this.pitch=t.defaultPitch,this.distance=t.defaultDistance}aircraftHeading(e){let t=this.mode===`orbit`?_t.copy(this.flightReference).invert().multiply(e.displayOrientation):e.displayOrientation;return this.stableHeading=Ye(t,this.stableHeading),this.stableHeading}sphericalOffset(e,t,n,r){let i=Math.cos(n),a=Math.sin(n),o=Math.cos(t),s=Math.sin(t);e.set(s*i*r,a*r,-o*i*r)}applyRig(e,t,n){if(this.mode===`cockpit`||!It(e.displayPosition)||!Lt(e.displayOrientation))return;fe(this.groundHeightCache);let r=vt[this.mode];!n&&t>0&&this.aircraftPositionReady&&(dt.subVectors(e.displayPosition,this.lastAircraftPosition),this.camera.position.add(dt),this.lookReady&&this.lookSmoothed.add(dt)),this.lastAircraftPosition.copy(e.displayPosition),this.aircraftPositionReady=!0;let i=Number.isFinite(e.speed)?Math.max(0,e.speed):0,a=l.clamp(i/Tt.maxSpeed,0,1),o=a*a*(3-2*a);if(n||t<=0)this.speedJuice=o;else{let e=1-Math.exp(-3.2*t);this.speedJuice=l.lerp(this.speedJuice,o,e)}let s=this.speedJuice,c=Ft(this.speedFraming,this.distance,r.fov,r.maxLookLead,s,r.maxDist,this.speedFramingScale),u=this.mode===`chase`&&e.engineState.afterburnerActive?1:0;this.boostFraming=n||t<=0?u:l.damp(this.boostFraming,u,4,t),c.distance+=Tt.boostChasePullback*this.boostFraming,c.lookLeadLimit*=l.lerp(1,Tt.boostChaseLookLeadScale,this.boostFraming),y.copy(e.displayPosition).addScaledVector(w.copy(C).applyQuaternion(this.flightReference),1.2),this.camera.up.copy(C),this.mode===`orbit`&&this.camera.up.applyQuaternion(this.flightReference),this.sphericalOffset(_,this.yaw,this.pitch,c.distance);let d=r.yawOnly?this.aircraftHeading(e):0;r.yawOnly&&pt.setFromAxisAngle(C,d);let f=r.yawOnly===!0&&Lt(e.displayOrientation),p=e.displayOrientation;if(f){if(this.smoothTurns){if(p=this.chasePose.copy(p).multiply(this.chaseRotation.setFromAxisAngle(this.nose.set(0,0,1),-.76*this.steeringLean)),this.nose.applyQuaternion(p),n||t<=0||!this.lookReady)this.chaseNose.copy(this.nose);else{let e=this.chaseNose.angleTo(this.nose),n=Math.min(.105,e*Math.exp(-t/.055));this.chaseRotation.setFromUnitVectors(this.nose,this.chaseNose),this.chaseRotation.slerp(ft,e>0?1-n/e:1),this.chaseNose.copy(this.nose).applyQuaternion(this.chaseRotation),p=this.chaseRotation.multiply(p)}}_.applyQuaternion(p),this.camera.up.copy(C).applyQuaternion(p)}else if(r.yawOnly)_.applyQuaternion(pt);else if(this.mode===`orbit`){let r=this.aircraftHeading(e);if(w.copy(this.camera.up),!n&&t>0){let e=Rt(this.orbitHeading,r),n=this.smoothTurns?l.clamp(e,-3*t,3*t):e;r=this.orbitHeading+n,n!==0&&(mt.subVectors(this.camera.position,y).applyAxisAngle(w,n),this.camera.position.copy(y).add(mt),this.lookReady&&(mt.subVectors(this.lookSmoothed,y).applyAxisAngle(w,n),this.lookSmoothed.copy(y).add(mt)))}this.orbitHeading=r,_.applyAxisAngle(C,this.orbitHeading).applyQuaternion(this.flightReference)}if(b.copy(y).add(_),this.resolveGroundOcclusion(y,b,b,t,n),n||t<=0||f)this.camera.position.copy(b);else{let e=1-Math.exp(-r.followStiffness*t);this.camera.position.lerp(b,e)}this.clampAboveGround(this.camera.position);let m=this.cameraEffectsEnabled&&!this.reducedMotion&&(this.shake>.002||this.boostSway>.001||this.stormSway>.001||this.stormTarget>.001||e.engineState.afterburnerActive);if(this.applyShake(t),this.applyBoostSway(e.engineState.afterburnerActive,t),this.applyStormBuffet(t,!1),m&&this.clampAboveGround(this.camera.position),r.yawOnly?(v.copy(r.lookOffset),v.z=l.lerp(v.z,Tt.boostChaseLookOffsetZ,this.boostFraming),v.applyQuaternion(f?p:pt)):v.copy(r.lookOffset).applyQuaternion(this.flightReference),v.add(e.displayPosition),!f&&r.lookLead>0&&It(e.velocity)&&(ut.copy(e.velocity).multiplyScalar(r.lookLead*(1+s*.4)),w.copy(C).applyQuaternion(this.flightReference),ut.addScaledVector(w,-.65*ut.dot(w)),ut.clampLength(0,c.lookLeadLimit),v.add(ut)),n||t<=0||!this.lookReady||f)this.lookSmoothed.copy(v),this.lookReady=!0;else{let e=1-Math.exp(-14*t);this.lookSmoothed.lerp(v,e)}this.camera.lookAt(this.lookSmoothed);let ee=f||this.reducedMotion||!this.cameraEffectsEnabled||this.mode===`orbit`?0:jt(Mt(e.displayOrientation,Math.PI),this.externalBank,Ct);this.externalBank=n||t<=0?ee:l.damp(this.externalBank,ee,wt,t),this.camera.rotateZ(this.externalBank),Math.abs(this.camera.fov-c.fov)>.05&&(this.camera.fov=c.fov,this.camera.updateProjectionMatrix()),this.applyAircraftVisibility(e)}resolveGroundOcclusion(e,t,n,r,i){n.copy(t),x.subVectors(t,e);let a=At(x.length(),this.renderQuality);for(let t=1;t<=a;t++){let r=t/a;S.copy(e).addScaledVector(x,r);let i=me(S.x,S.z,this.groundClearance,this.groundHeightCache),o=this.obstacleSampler?.(S.x,S.y,S.z)===!0;if(S.y>=i&&!o)continue;let s=Math.max(.06,(t-1.25)/a);n.copy(e).addScaledVector(x,s),n.y=Math.max(n.y,me(n.x,n.z,this.groundClearance,this.groundHeightCache));break}let o=1.5;x.subVectors(n,e);let s=x.length();if(s<o&&s>1e-6){x.multiplyScalar(o/s),n.copy(e).add(x);let t=me(n.x,n.z,this.groundClearance,this.groundHeightCache);n.y<t&&(n.y=t)}x.subVectors(n,e);let c=x.length();if(!Number.isFinite(c)||c<=1e-6)return;if(i||r<=0||!this.occlusionReady)this.occlusionDistance=c,this.occlusionReady=!0;else if(c<this.occlusionDistance)this.occlusionDistance=c;else{let e=1-Math.exp(-6*r);this.occlusionDistance=l.lerp(this.occlusionDistance,c,e)}if(this.occlusionDistance>=c)return;n.copy(e).addScaledVector(x,this.occlusionDistance/c);let u=me(n.x,n.z,this.groundClearance,this.groundHeightCache);n.y<u&&(n.y=u)}clampAboveGround(e){let t=me(e.x,e.z,this.groundClearance,this.groundHeightCache);e.y<t&&(e.y=t)}applyShake(e){if(this.reducedMotion||!this.cameraEffectsEnabled){this.shake=0;return}if(this.shake<=.002){this.shake=0;return}this.shakePhase=(this.shakePhase+Math.max(e,.008)*28)%(Math.PI*2);let t=Nt(this.shakeOffset,this.shakePhase,this.shake);this.camera.position.x+=t.x,this.camera.position.y+=t.y,this.camera.position.z+=t.z,this.shake*=Math.exp(-7*Math.max(e,.008))}applyBoostSway(e,t){if(this.reducedMotion||!this.cameraEffectsEnabled){this.boostSway=0;return}let n=+!!e;if(this.boostSway=t<=0?n:l.damp(this.boostSway,n,7,t),this.boostSway<=.001)return;this.boostPhase=(this.boostPhase+Math.max(t,.008)*18)%(Math.PI*2);let r=Pt(this.boostOffset,this.boostPhase,this.boostSway);this.camera.position.x+=r.x,this.camera.position.y+=r.y,this.camera.position.z+=r.z}applyStormBuffet(e,t){if(this.reducedMotion||!this.cameraEffectsEnabled){this.stormSway=0,this.stormTarget=0;return}let n=ct(t,this.renderQuality===`low`),r=this.stormTarget*n;if(this.stormSway=e<=0?r:l.damp(this.stormSway,r,5.5,e),this.stormSway<=.001){this.stormSway=0;return}this.stormPhase=(this.stormPhase+Math.max(e,.008)*(9+this.stormSway*7))%(Math.PI*2);let i=lt(this.stormOffset,this.stormPhase,this.stormSway);this.camera.position.x+=i.x,this.camera.position.y+=i.y,this.camera.position.z+=i.z}applyAircraftVisibility(e){if(e.status===`crashed`){e.mesh.visible=!1;return}e.mesh.visible=this.mode!==`cockpit`}bindInput(e){let t={capture:!0};e.addEventListener(`pointerdown`,this.onPointerDown,t),e.addEventListener(`lostpointercapture`,this.onLostPointerCapture,t),window.addEventListener(`blur`,this.endPan),window.addEventListener(`pointerup`,this.onPointerUp,t),window.addEventListener(`pointercancel`,this.onPointerUp,t),window.addEventListener(`pointermove`,this.onPointerMove,t),e.addEventListener(`wheel`,this.onWheel,{passive:!1}),e.addEventListener(`auxclick`,this.onAuxClick,t),e.addEventListener(`mousedown`,this.onMouseDownBlock,t)}onMouseDownBlock=e=>{e.button===1&&e.preventDefault()};onAuxClick=e=>{e.button===1&&(e.preventDefault(),e.stopPropagation())};onPointerDown=e=>{if(!(this.crashShot||this.panPointer!==null)&&e.button===1){e.preventDefault(),e.stopPropagation(),this.panPointer=e.pointerId,this.lastX=e.clientX,this.lastY=e.clientY,this.canvas.style.cursor=`grabbing`;try{this.canvas.setPointerCapture(e.pointerId)}catch{}this.bumpInput()}};endPan=()=>{let e=this.panPointer;if(e!==null){this.panPointer=null,this.canvas.style.cursor=`crosshair`;try{this.canvas.hasPointerCapture(e)&&this.canvas.releasePointerCapture(e)}catch{}}};onLostPointerCapture=e=>{e.pointerId===this.panPointer&&this.endPan()};onPointerUp=e=>{e.pointerId===this.panPointer&&(e.type===`pointercancel`||e.button===1||!(e.buttons&4))&&this.endPan()};onPointerMove=e=>{if(this.crashShot||e.pointerId!==this.panPointer)return;if(!(e.buttons&4)){this.endPan();return}let t=e.clientX-this.lastX,n=e.clientY-this.lastY;this.lastX=e.clientX,this.lastY=e.clientY,(t!==0||n!==0)&&this.mode!==`cockpit`&&(this.yaw+=t*this.lookSensitivityValue,this.yaw=l.euclideanModulo(this.yaw+Math.PI,Math.PI*2)-Math.PI,this.pitch=l.clamp(this.pitch+n*this.lookSensitivityValue,-yt,yt),this.bumpInput())};onWheel=e=>{if(e.preventDefault(),this.crashShot||this.mode===`cockpit`)return;let t=vt[this.mode],n=Math.exp(e.deltaY*.0012);this.distance=l.clamp(this.distance*n,t.minDist,t.maxDist),this.bumpInput()}};function kt(e,t){return(Number.isFinite(e)&&e>0?e:1)/(Number.isFinite(t)&&t>0?t:1)}function At(e,t=`balanced`){let n=Number.isFinite(e)?Math.max(0,e):1/0;return it(t)===`low`?n<=10?4:n<=22?5:6:n<=10?6:n<=22?8:10}function jt(e,t,n=Ct){if(!Number.isFinite(e))return 0;let r=Math.max(0,n);return Math.abs(e)>Math.PI/2&&t!==0&&Math.sign(t)!==Math.sign(e)?Math.sign(t)*r:l.clamp(e,-r,r)}function Mt(e,t=Ct){if(!Lt(e))return 0;ht.copy(e).invert(),gt.set(0,1,0).applyQuaternion(ht);let n=Math.atan2(-gt.x,gt.y),r=Number.isFinite(t)?Math.max(0,t):Ct;return l.clamp(Number.isFinite(n)?n:0,-r,r)}function Nt(e,t,n){let r=Number.isFinite(t)?t:0,i=(Number.isFinite(n)?Math.max(0,n):0)**2;return i===0?(e.x=0,e.y=0,e.z=0,e):(e.x=(Math.sin(r*1.7)*.72+Math.sin(r*3.1+1.2)*.28)*2.4*i,e.y=(Math.sin(r*2.1+.7)*.75+Math.sin(r*4.3)*.25)*1.6*i,e.z=(Math.cos(r*1.9+2)*.72+Math.sin(r*3.7-.8)*.28)*2.4*i,e)}function Pt(e,t,n){let r=Number.isFinite(t)?t:0,i=Math.min(1,Math.max(0,Number.isFinite(n)?n:0));return i===0?(e.x=0,e.y=0,e.z=0,e):(e.x=(Math.sin(r*1.6)*.7+Math.sin(r*2.9+.8)*.3)*.028*i,e.y=(Math.sin(r*2.2+.4)*.72+Math.sin(r*3.7)*.28)*.016*i,e.z=(Math.cos(r*1.4+1.1)*.7+Math.sin(r*3.2-.5)*.3)*.035*i,e)}function Ft(e,t,n,r,i,a=1/0,o=1){let s=Number.isFinite(t)?Math.max(0,t):17,c=Number.isFinite(n)?n:60,u=Number.isFinite(r)?Math.max(0,r):10,d=Number.isFinite(a)&&a>0?a:1/0,f=(Number.isFinite(i)?l.clamp(i,0,1):0)*(Number.isFinite(o)?l.clamp(o,0,1.5):1);return e.distance=Math.min(d,s*(1+f*St)),e.fov=c+f*xt,e.lookLeadLimit=l.lerp(u*.45,u,l.clamp(f,0,1)),e}function It(e){return Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.z)}function Lt(e){return Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.z)&&Number.isFinite(e.w)}function Rt(e,t){return l.euclideanModulo(t-e+Math.PI,Math.PI*2)-Math.PI}function zt(e,t,n){return e+Rt(e,t)*n}var Bt=`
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
`,T={Hull:0,Glass:1,Wing:2,Tail:3,Fin:4,Fairing:5,Collar:6};function Vt(){return new d({side:2,uniforms:{habitatKey:{value:new f(0,0,0,-1)},pattern:{value:0},pearl:{value:new i(.833,.884,.94)},carbon:{value:new i(.035,.058,.105)},slate:{value:new i(.245,.31,.393)},flare:{value:new i(1.04,.283,.054)},amber:{value:new i(1.14,.685,.124)}},vertexShader:`
      attribute float part;
      varying vec3 p, n, eye;
      varying vec2 st;
      varying float region;
      void main(){
        p=position;
        st=uv;
        region=part;
        vec4 world=modelMatrix*vec4(position,1.);
        eye=cameraPosition-world.xyz;
        n=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,fragmentShader:Ht})}var Ht=`
uniform int pattern;
uniform vec4 habitatKey;
uniform vec3 pearl, carbon, slate, flare, amber;
varying vec3 p, n, eye;
varying vec2 st;
varying float region;

float band(float d,float size){
  float px=max(fwidth(d),.001);
  return clamp((size-abs(d))/px+.5,0.,min(1.,2.*size/px));
}
${Bt}
float number07(vec2 q){
  q.x-=q.y*.18;
  vec2 zero=abs(q+vec2(.315,0.));
  float d=max(zero.x*1.65,zero.y);
  float ring=band(d-.388,.094);
  float seven=max(band(q.x-.325-q.y*.42,.089),band(q.y-.39,.09)*band(q.x-.32,.287));
  return max(ring,seven*band(q.y,.48)*band(q.x-.32,.315));
}

// Broad reflections on satin paint, a sharper horizon on smoked glass.
vec3 horizon(vec3 ray){
  float rim=.055+.085*sin(ray.x*7.+ray.z*5.)+.036*cos(ray.z*19.);
  vec3 sky=mix(vec3(.98,.72,.51),vec3(.09,.27,.51),smoothstep(.0,.72,ray.y));
  vec3 rock=mix(vec3(.044,.068,.106),vec3(.27,.21,.24),smoothstep(-.52,.12,ray.y));
  return mix(rock,sky,smoothstep(rim-.024,rim+.024,ray.y));
}

// Retain cool fill on dark liveries as the direct light falls away.
// Painted tip lights and the exhaust stay emissive.
vec3 skyFill(vec3 color,float direct){
  return color+(1.-direct)*(vec3(.026,.045,.086)-color*vec3(.205,.117,.046));
}

void main(){
  vec3 N=normalize(n), V=normalize(eye);
  if(dot(N,V)<0.) N=-N;
  vec3 R=reflect(-V,N);
  float fres=pow(1.-clamp(dot(N,V),0.,1.),3.);
  bool studio=habitatKey.w<0.;
  float direct=studio?1.:habitatKey.w;
  vec3 key=studio?normalize(vec3(-.54,.65,.61)):habitatKey.xyz;
  float sun=max(0.,dot(R,studio?normalize(vec3(-.31,.135,.941)):key));
  vec3 gleam=vec3(1.,.79,.54);
  if(!studio){
    // The brightest open sky is along the cylinder's axis. Keep a
    // broad satin reflection there even when the sun is out of view.
    vec3 ribbon=normalize(vec3(.44*key.x,.22*key.y,1.));
    float bounce=.992*dot(vec3(R.xy,abs(R.z)),ribbon);
    // Pearl light at +Z and ice at the opposite end. Keep the warm
    // direct glint where it wins, without a hard colour boundary.
    vec3 skylight=mix(vec3(.64,.82,1.),vec3(1.,.905,.735),.5+.5*R.z);
    gleam=mix(gleam,skylight,smoothstep(0.,.12,bounce-sun));
    sun=max(sun,bounce);
  }
  float x=abs(p.x), z=p.z, y=p.y, u=st.x, v=st.y;
  vec3 paint=pearl, emission=vec3(0.);
  float seam=0., gloss=.082, shade=1.;
  if(region<${T.Glass}.0-.5){
    float spine=x-.55+.073*max(z-1.,0.)-.042*max(-z-1.,0.);
    float hood=spine+.39*max(0.,z-3.76)+.63*max(0.,.689-z);
    if(y>.31 && z>-.5 && hood<.16)paint=carbon;
    if(pattern==0 && y>.31 && z>-.5)paint=mix(paint,flare,band(hood-.16,.033)*(1.-smoothstep(2.9,3.7,z)));
    if(v<0.){
      paint=mix(slate,pearl,.27+.36*smoothstep(.46,.95,-v));
      paint=mix(paint,slate,.85*(1.-smoothstep(.05,.34,-v)));
      seam=max(band(u-.349,.009),band(z-2.92+.72*x,.021));
      if(z<2.54 && z> -4.3)paint=mix(paint,slate,band(x,.26));
    }
    if(v>-.18 && z<4.89 && z>2.53){
      paint=mix(paint,carbon,band(v+.036,.067));
      paint=mix(paint,flare,band(v+.036,.023));
    }
    if(z>4.91-.36*x)paint=mix(pearl,slate,.14+.57*smoothstep(.0,.82,-v));
    if(z< -4.3+.54*x)paint=mix(pearl,slate,.7);
    if(z< -4.76+.57*x)paint=mix(carbon,slate,.47);
    if(z< -5.22+.43*x)paint=slate;
    if(z< -5.4)paint=carbon;
    seam=max(seam,max(band(z+4.3-.54*x,.021),band(z-4.91+.36*x,.017)));
    seam=max(seam,band(z+5.17-.47*x,.024));
    if(z<-.16 && y>.51){
      seam=max(seam,band(spine-.112,.016));
      seam=max(seam,band(z+2.954-.47*x,.014));
      if(pattern==0){
        if(abs(z+1.33)<.48 && abs(x-.393)<.102){
          paint=mix(slate,carbon,band(fract((z-.44*x)*6.)-.5,.329));
        }
        float dart=x+.109*max(0.,-z-1.87);
        paint=mix(paint,carbon,band(dart,.201));
        paint=mix(paint,flare,band(dart,.146));
      }
      if(spine>.121 && z< -2.42)paint=mix(paint,slate,.32);
      if(z< -2.94)seam=max(seam,band(x-.293,.009));
    }
    shade=.77+.23*smoothstep(.13,.97,y);
  }else if(region<${T.Wing}.0-.5){
    float sill=v-.054-.732*max(0.,1.44-z)-.42*max(0.,z-3.65);
    float hoop=z-1.047+.37*(y-1.);
    if(sill>.05 && hoop>.064){
      vec3 reflection=horizon(R);
      vec3 glass=mix(vec3(.013,.033,.068),vec3(.049,.13,.198),smoothstep(.05,.95,v));
      glass+=reflection*(.487+.192*fres);
      glass+=vec3(.65,.34,.148)*exp(-abs(R.y-.19)*7.)*.53;
      glass+=vec3(.36,.65,.88)*(.195*fres+.135*band(sill-.132,.018));
      glass+=vec3(1.,.93,.73)*.72*pow(sun,86.)*direct;
      glass+=vec3(.22,.54,.75)*.24*band(sill-.074,.023);
      glass*=.56+.44*smoothstep(.05,.365,sill);
      gl_FragColor=vec4(skyFill(glass,direct),1.);
      return;
    }
    paint=carbon;
    if(hoop<-.021)paint=mix(carbon,slate,.38);
    if(sill<-.06)paint=mix(carbon,slate,.45);
    gloss=.145;
  }else if(region<${T.Fin}.0-.5){
    bool wing=region<${T.Tail}.0-.5;
    float stripe=wing?x-.43*z-5.68:x-.48*(z+4.)-4.27;
    float tip=wing?6.48:4.01;
    paint=mix(pearl,slate,.075+.185*step(v,.222));
    if(stripe>-.12)paint=carbon;
    if(stripe>.19 && stripe<(wing ? 1.015 : .385))paint=flare;
    if(wing && stripe>.98 && stripe<1.04)paint=amber;
    paint=mix(paint,slate,band(stripe+.24,.031));
    if(v>.911)paint=mix(paint,slate,.31);
    if(v>.976 || v<.041)paint=slate;
    if(wing && x>6.373 && abs(v-.66)<.18)emission=vec3(.13,.91,1.2);
    if(pattern==0 && wing && p.x>0.)paint=mix(paint,carbon,number07(vec2(3.58-x,z+1.285)*1.29));
    if(pattern==0 && wing && p.x<0.){
      float chevron=z+1.356+1.08*abs(x-3.58);
      float mask=band(x-3.61,.49);
      paint=mix(paint,carbon,mask*band(chevron-.32,.124));
      paint=mix(paint,flare,mask*band(chevron+.054,.094));
    }
    seam=max(band(v-.222,.006),band(v-.911,.006));
    seam=max(seam,band(x-tip+.658,.018));
    if(v>.265 && v<.871){
      seam=max(seam,band(stripe+.342,.011));
      if(wing && stripe>1.24 && stripe<1.73 && v>.33 && v<.434)
        paint=mix(paint,pearl,band(fract(stripe*9.)-.5,.196));
    }
    if(v<.222)seam=max(seam,band(x-(wing?3.82:2.61),.024));
    seam=max(seam,band(x+(wing ? .48 : .35)*v-(wing?2.97:2.28),.014));
    shade=.38+.62*smoothstep(wing?1.495:1.31,wing?2.792:2.36,x);
  }else if(region<${T.Fairing}.0-.5){
    float mark=u-.42*v;
    paint=mix(carbon,slate,.48*smoothstep(.38,2.68,u));
    if(mark>1.659)paint=flare;
    if(mark>2.112)paint=amber;
    if(mark>2.17)paint=pearl;
    if(u>2.45)paint=slate;
    paint=mix(paint,pearl,band(mark-1.555,.025));
    seam=max(band(v-.232,.009),band(u-.78,.017));
    if(v<.232)shade=.81;
    shade*=.49+.51*smoothstep(.21,1.04,u);
  }else if(region<${T.Collar}.0-.5){
    if(v>4.4){
      paint=vec3(.018,.028,.045);
      gloss=.02;
      shade=.45;
    }else{
      paint=mix(slate,pearl,smoothstep(-.16,.545,v));
      float flash=v-.52+.071*z;
      if(z>1.94+.34*v)paint=mix(pearl,slate,.126);
      float taper=clamp((-z-.39)*.83,0.,1.);
      paint=mix(paint,flare,band(flash,.102*taper));
      if(z< -4.97)paint=slate;
      if(z< -5.423)paint=carbon;
      seam=max(band(z+3.03-.37*u,.018),band(z-.42-.4*u,.014));
      seam=max(seam,band(z-1.94-.34*v,.016));
      if(v<.51)seam=max(seam,band(v+.563-.24*z,.027));
      shade=.7+.3*smoothstep(.0,.67,u);
      if(v>.55)shade*=1.-.55*smoothstep(1.55,2.62,-z)*band(u-.38,.236);
    }
  }else{
    float rib=fract(atan(y,p.x)*2.864789);
    paint=mix(vec3(.075,.096,.15),vec3(.475,.539,.614),rib);
    if(z> -5.94)paint=mix(carbon,slate,.55);
    if(z> -5.78)paint=slate;
    if(abs(z+5.966)<.019)paint=amber;
    if(z< -6.292)paint=carbon;
    seam=max(band(z+5.88,.04),band(z+5.61,.018));
    gloss=.25;
  }
  // New graphics use the same panel seams, reflections and tip lights.
  if(pattern!=0){
    if(region<.5 && y>.22 && z> -4.65 && z<(pattern==1?6.3:5.1)){
      float lane=x+.28*max(0.,z-3.7);
      if(pattern==1){
        // Inset each layer from the same angled edges. The keyline stays
        // the same thickness around the shoulders and the aft point.
        float side=x-.61+.11*smoothstep(.1,1.6,z)+.21*max(-z-2.66,0.);
        float nose=(x+.26*(z-6.21))*.968;
        float aft=(1.08*x-z-4.14)*.68;
        float edge=max(side,max(nose,aft));
        float px=max(fwidth(edge),.001);
        paint=mix(paint,carbon,1.-smoothstep(.065-px,.065+px,edge));
        paint=mix(paint,amber,band(edge,.034));
        float arrow=z+2.04+1.24*x;
        vec3 core=mix(flare,carbon,band(arrow,.124));
        core=mix(core,amber,band(arrow+.29,.061));
        paint=mix(paint,core,1.-smoothstep(-.108-px,-.108+px,edge));
      }
      if(pattern==2){
        float division=p.x+.22*(z+1.89);
        float panel=max(x,abs(z+1.89)*.37);
        vec3 halves=mix(carbon,flare,smoothstep(-.02,.02,division));
        paint=mix(paint,halves,band(panel,.58));
      }
      if(pattern==4 && z<.35){
        float sweep=abs(z+1.9)-1.6*lane;
        paint=mix(paint,carbon,band(sweep,.68));
        paint=mix(paint,flare,band(sweep,.37));
      }
      if(pattern==5 && z<.42){
        // Wrap the pinstripe around the tapered end before the rear panel seam.
        float edge=max(x,(-z-3.64)*.58+.48*x);
        paint=mix(paint,carbon,band(edge,.53));
        paint=mix(paint,amber,band(edge-.42,.045));
      }
      if(pattern==6 && z<.3){
        // A solar disc with a separate orbit, clear of the rear panel.
        float r=length(vec2(x,z+1.99));
        paint=mix(paint,carbon,1.-smoothstep(.77,.82,r));
        paint=mix(paint,amber,band(r-.66,.038));
        paint=mix(paint,flare,1.-smoothstep(.49,.53,r));
        float horizonLines=band(z+2.04,.024)+band(z+2.18,.036)+band(z+2.33,.048);
        paint=mix(paint,carbon,horizonLines*band(r,.52));
      }
      if(pattern==7){
        // A single flight feather with split vanes and a curved shaft.
        float along=(z+1.9)/1.49;
        float shaft=p.x-.36*along+.17*along*along;
        float vane=max(0.,1.-1.56*(along-.13)*(along-.13));
        float width=(shaft<0.?.32:.46)*vane;
        float barb=along-1.19*abs(shaft)+.21*shaft;
        float notch=min(abs(barb+.48),min(abs(barb+.22),abs(barb-.09)));
        float split=1.-band(notch,.18*abs(shaft));
        paint=mix(paint,carbon,band(shaft,width+.064*vane));
        paint=mix(paint,shaft<0.?slate:flare,band(shaft,width)*split);
        paint=mix(paint,flare,band(abs(shaft)-width,.022)*band(along-.13,.75)*split);
        paint=mix(paint,amber,band(shaft,.035)*band(along+.045,.891));
      }
      if(pattern==8){
        // A closed deck badge, clear of both the glass and the rear seam.
        float badge=x/.46+abs(z+1.92)/1.40;
        paint=mix(paint,carbon,1.-smoothstep(.93,1.,badge));
        paint=mix(paint,flare,1.-smoothstep(.68,.75,badge));
        paint=mix(paint,amber,band(badge-.84,.034));
        float chevron=z+1.91+.53*x;
        paint=mix(paint,carbon,band(chevron,.12)*band(badge,.67));
        paint=mix(paint,pearl,band(chevron+.204,.04)*band(badge,.69));
      }
      if(pattern==10){
        float hex=max(x,.5*x+.866*abs(z+1.97));
        paint=mix(paint,carbon,band(hex,.68));
        paint=mix(paint,amber,band(hex-.55,.046));
        paint=mix(paint,flare,band(hex,.38));
      }
      if(pattern==11){
        // Stacked capacitor bars, broken by a single energized bus.
        float bus=abs(z+1.93);
        float frame=max(x+.21*max(0.,bus-.94),.38*bus);
        paint=mix(paint,carbon,band(frame,.57));
        float bars=band(mod(z+2.04,.32)-.16,.104)*band(x-.31,.155)*band(bus,1.14);
        paint=mix(paint,mix(flare,amber,smoothstep(.2,1.23,bus)),bars);
        paint=mix(paint,amber,band(x,.047)*band(bus,1.29));
      }
      if(pattern==12){
        vec2 moon=vec2(p.x,z+1.94);
        paint=mix(paint,carbon,band(length(moon),.79));
        paint=mix(paint,amber,band(length(moon)-.68,.037));
        paint=mix(paint,flare,band(length(moon),.56));
        paint=mix(paint,carbon,band(length(moon-vec2(.18,.12)),.39));
      }
      if(pattern>=13 && pattern!=21 && z<.13){
        vec2 badge=vec2(p.x,z+1.94);
        vec2 deck=badge/vec2(1.58,3.87)+.5;
        float edge=max(abs(deck.x-.5),abs(deck.y-.5)+.23*abs(deck.x-.5));
        vec3 graphic=collection(deck,badge/.68,true);
        paint=mix(paint,carbon,1.-smoothstep(.476,.49,edge));
        paint=mix(paint,graphic,1.-smoothstep(.442,.456,edge));
      }
      if(pattern==3 && z< -2.2+.57*x && z>=-4.3+.54*x)paint=carbon;
    }else if(region>1.5 && region<4.5){
      bool wing=region<2.5, fin=region>3.5;
      if(pattern==1){
        float sweep=fin?u-.48*v-1.5:(wing?x-.65*z-5.76:x-.63*(z+4.)-3.88);
        sweep/=wing?1.:.64;
        paint=sweep<-.63 && !fin?pearl:carbon;
        paint=mix(paint,flare,band(sweep,.31));
        paint=mix(paint,amber,band(sweep+.46,.041));
        paint=mix(paint,pearl,band(sweep-.57,.068));
        if(!fin && v<.2)paint=mix(paint,slate,.32);
      }else if(pattern==2){
        float split=fin?u-1.25:(wing?x+.48*z-2.64:x+.48*(z+4.)-2.42);
        paint=split<0.?pearl:carbon;
        paint=mix(paint,flare,band(split-.46,.39));
        paint=mix(paint,amber,band(split-1.02,.05));
        if(p.x<0.)paint=split<0.?carbon:flare;
        if(p.x<0.)paint=mix(paint,pearl,band(split-.43,.27));
      }else if(pattern==4){
        // The crossing on the spine opens into paired vortices.
        if(wing){
          float curl=length(vec2(x-3.65,z+1.48));
          float theta=atan(z+1.48,x-3.65);
          float spiral=sin(2.*theta-4.7*curl);
          float fade=1.-smoothstep(1.13,2.4,curl);
          paint=mix(carbon,slate,smoothstep(.38,1.8,curl));
          paint=mix(paint,flare,smoothstep(-.1,.04,spiral)*fade);
          paint=mix(paint,amber,band(spiral+.48,.11)*fade);
          paint=mix(paint,carbon,band(curl,.215));
        }else{
          paint=mix(carbon,slate,.42*v);
          if(!fin)paint=mix(paint,pearl,band(z+4.9+.2*(x-2.7)*(x-2.7),.13));
        }
      }else if(pattern==5){
        float lane=fin?u-1.54:(wing?x-4.8:x-3.04);
        paint=lane<0.?pearl:carbon;
        paint=mix(paint,flare,band(lane,.48));
        paint=mix(paint,amber,band(lane+.58,.04));
        if(wing && abs(lane)<.48){
          float check=mod(floor((lane+.48)/.24)+floor((z+2.)/.24),2.);
          vec3 tile=dot(pearl,vec3(.21,.72,.07))<.45?amber:pearl;
          paint=mix(carbon,tile,check);
        }
      }else if(pattern==6){
        // Radial wedges open from the aft root toward the leading edge.
        if(wing){
          float fan=cos(8.*atan(z+3.3,x-1.62));
          paint=mix(carbon,flare,smoothstep(-.14,.04,fan));
          paint=mix(paint,pearl,smoothstep(.54,.68,fan));
          paint=mix(paint,amber,band(fan+.75,.105));
          if(v<.14)paint=mix(paint,slate,.53);
        }else paint=mix(carbon,fin?amber:flare,smoothstep(.0,1.,v*v));
        if(v>.94)paint=carbon;
      }else if(pattern==7){
        // A swept leading edge breaks into individually notched primaries.
        float span=fin?(u-.38)/2.24:(wing?(x-1.92)/4.45:(x-1.23)/2.73);
        float arch=v-.58+.29*span-.22*sin(3.14159*span);
        if(wing){
          paint=mix(slate,pearl,smoothstep(.05,.78,v));
          paint=mix(paint,carbon,smoothstep(-.08,-.06,arch));
          paint=mix(paint,flare,band(arch-.08,.099));
          paint=mix(paint,amber,band(arch+.05,.015));
          float quill=(span+.40*v)*6.;
          float feather=abs(fract(quill)-.5);
          float notch=v-.43+.21*span+.49*feather;
          paint=mix(paint,carbon,1.-smoothstep(-.012,.012,notch));
          paint=mix(paint,flare,band(notch+.065,.027)*smoothstep(.08,.18,v));
        }else paint=mix(carbon,fin?amber:flare,band(arch,.12));
        if(span>.85+.10*v)paint=carbon;
      }else if(pattern==8){
        // Two slip lines split around a hollow swept blade.
        float span=fin?(u-.38)/2.24:(wing?(x-1.92)/4.45:(x-1.23)/2.73);
        float s=clamp(span,0.,1.);
        float bow=wing?.42*sin(3.14159*s):0.;
        float wake=v-.12-.67*s;
        float blade=wake-.36*bow;
        paint=mix(carbon,pearl,smoothstep(-.045,.045,wake));
        paint=mix(paint,slate,band(wake+.22*bow,.78*bow));
        paint=mix(paint,carbon,band(blade,.68*bow));
        paint=mix(paint,flare,band(blade,.52*bow));
        paint=mix(paint,carbon,band(blade+.09*bow,.25*bow));
        paint=mix(paint,amber,band(wake+.72*bow,.024));
        paint=mix(paint,pearl,band(wake+.88*bow+.08,.012));
      }else if(pattern>=9){
        float t=fin?(u-.38)/2.24:(wing?(x-1.92)/4.45:(x-1.23)/2.73);
        if(pattern==9){
          float wave=wing?v-.48-.21*sin(t*6.28-.65):v-.15-.35*t;
          paint=mix(carbon,pearl,smoothstep(-.1,.1,wave));
          paint=mix(paint,slate,band(wave+.13,.21));
          paint=mix(paint,flare,band(wave,.13));
          paint=mix(paint,amber,band(wave-.19,.019));
        }else if(pattern==10){
          if(wing){
            // A comb of cells dissolves out toward the tips.
            vec2 point=vec2(x,z)*1.42;
            vec2 unit=vec2(1.,1.732);
            vec2 a=mod(point,unit)-unit*.5;
            vec2 b=mod(point+unit*.5,unit)-unit*.5;
            vec2 offset=dot(a,a)<dot(b,b)?a:b;
            vec2 cell=abs(offset);
            float hex=max(cell.x,dot(cell,vec2(.5,.866)));
            float span=(point.x-offset.x)/1.42;
            float size=.425*(1.-smoothstep(4.24,6.4,span));
            vec3 tile=mix(slate,flare,smoothstep(2.,4.23,span));
            paint=mix(carbon,tile,band(hex,size));
            paint=mix(paint,amber,band(hex-.82*size,.054*size));
          }else paint=mix(carbon,fin?flare:slate,smoothstep(.43,.56,t+.3*v));
          if(v<.11||v>.92)paint=carbon;
        }else if(pattern==11){
          if(wing){
            // Offset lightning forks cut through a dark field. The fine
            // conductors follow the hard breaks of the broad main flash.
            float jolt=.47*clamp((t-.30)*9.,0.,1.)+.36*clamp((t-.67)*12.,0.,1.);
            float flash=v-.21-1.38*t+jolt;
            paint=mix(carbon,slate,smoothstep(.18,.81,abs(flash)));
            paint=mix(paint,pearl,band(flash+.144,.044));
            paint=mix(paint,flare,band(flash,.102));
            paint=mix(paint,amber,band(flash-.153,.017));
          }else paint=mix(carbon,slate,.54*v);
          float lead=t+.24*v;
          paint=mix(paint,carbon,band(lead-.27,.086)+band(lead-1.04,.086));
          paint=mix(paint,amber,band(lead-.27,.023)+band(lead-1.04,.023));
        }else if(pattern==12){
          // Eclipse: one crescent on the body inside an inclined orbit.
          paint=mix(carbon,slate,.45*v);
          if(wing){
            float orbit=v-.35-.48*t*t-.13;
            float halo=exp(-6.*abs(orbit));
            paint=mix(paint,flare,.46*halo);
            paint=mix(paint,flare,band(orbit,.048));
            paint=mix(paint,amber,band(orbit+.086,.011));
          }else if(fin){
            // Span and longitudinal distance keep the accent marks round on the swept fins.
            float dotRadius=length(vec2(u-1.66,z+4.65));
            paint=mix(paint,carbon,band(dotRadius,.44));
            paint=mix(paint,amber,band(dotRadius,.33));
          }
        }else{
          vec2 center=fin?vec2(t-.5,v-.5):(wing?vec2(x-4.,z+1.57):vec2(x-2.63,z+4.96));
          vec2 mark=center/(fin?.31:(wing?.94:.54));
          paint=collection(vec2(t,v),mark,false);
          if(v<.043 || v>.966)paint=mix(paint,carbon,.73);
        }
      }else{
        paint=wing?pearl:flare;
        if(wing && v<.28)paint=slate;
        if(wing && x>5.7)paint=carbon;
        if(!wing)paint=mix(flare,amber,smoothstep(.48,1.,v));
        if(wing)paint=mix(paint,amber,band(x-5.67,.05));
      }
    }
  }
  float light=.585+.178*N.y+.28*direct*max(0.,dot(N,key));
  vec3 c=mix(paint*light,horizon(R),gloss+.237*fres);
  c+=gleam*(.17*pow(sun,25.)+.43*pow(sun,192.))*direct;
  gl_FragColor=vec4(skyFill(c,direct)*shade*(1.-.34*seam)+emission,1.);
}`;function Ut(){let e=[],t=[],n=[],r=[];function i(i,a,o=!1){let s=a[0].length;for(let[c,l]of a.entries()){let a=n.length;for(let[u,[d,f,p,m,ee]]of l.entries()){if(e.push(d,f,p),t.push(m,ee),n.push(i),!c)continue;let l=a+u,h=a+(u+1)%s;o?r.push(l,h,l-s,h,h-s,l-s):r.push(l,l-s,h,h,l-s,h-s)}}}let a=[[0,1],[.22,.972],[.39,.842],[.54,.63],[.61,.566],[.71,.51],[.93,.18],[.99,.07],[1,0],[.97,-.055],[.74,-.22],[.68,-.32],[.57,-.69],[.45,-.87],[.24,-.98],[0,-1]];i(T.Hull,[[-5.75,.76,.76,0,-.76],[-5.36,.92,.86,.02,-.83],[-4.9,1.21,.92,.02,-.87],[-4.25,1.68,.985,.035,-.91],[-3.44,2.02,.974,.055,-.96],[-2.58,2.29,1.035,.093,-1.03],[-1.33,2.34,1.105,.12,-1.09],[-.1,2.19,1.2,.17,-1.115],[.85,1.98,1.21,.205,-1.1],[1.64,1.22,1.11,.23,-1.05],[2.28,1.014,.98,.23,-.98],[2.96,.97,.895,.19,-.76],[3.65,.92,.801,.16,-.64],[4.27,.817,.71,.128,-.535],[4.89,.704,.59,.099,-.445],[5.59,.568,.45,.068,-.34],[6.39,.392,.295,.046,-.218],[7.09,.216,.166,.03,-.109],[7.5,.094,.086,.022,-.038],[7.63,0,.02,.02,.02]].map(([e,t,n,r,i])=>{let o=l.smoothstep(-e,3.1,5.65),s=l.smoothstep(e,.45,3.85),c=a.map(([a,c])=>{let u=Math.atan2(a,c),d=c>0?.56*Math.sqrt(1-a*a)+.44*c:c,f=c<0?l.lerp(a,.82*Math.sqrt(1-c*c)+.18*a,s):a,p=l.lerp(f,Math.sin(u),o),m=l.lerp(l.lerp(c,d,s),Math.cos(u),o);return[t*p,r+m*(m>0?n-r:r-i),e,p,m]});return c.concat(c.slice(1,-1).reverse().map(([e,t,n,r,i])=>[-e,t,n,r,i]))})),i(T.Glass,[[.19,.32,1.154,.977,.87],[.56,.509,1.232,.908,.72],[.92,.632,1.315,.828,.595],[1.32,.723,1.412,.799,.504],[1.82,.773,1.484,.781,.45],[2.15,.783,1.493,.756,.408],[2.61,.765,1.447,.726,.389],[3.06,.705,1.322,.699,.38],[3.55,.625,1.139,.671,.353],[4.02,.493,.943,.638,.325],[4.48,.32,.767,.589,.3],[4.98,.132,.55,.477,.281]].map(([e,t,n,r,i])=>Array.from({length:28},(a,o)=>{let s=o*Math.PI/14,c=Math.cos(s),l=c>0?c*(1.18-.18*c)*(n-r)*.865:c*(r-i);return[t*Math.sin(s),r+l,e,Math.sin(s),c]})));let o=[[0,0],[.018,.252],[.218,.68],[.58,1],[.85,.88],[.982,.29],[1,0],[.984,-.26],[.79,-.67],[.33,-.59],[.024,-.16]];for(let e of[-1,1]){function t(t,n,r=0,a=0){let s=Math.cos(a),c=Math.sin(a);i(t,n.map(([t,n,i,a,l])=>o.map(([o,u])=>{let d=a*u+l;return[e*(r+t*s-d*c),t*c+d*s,n+(i-n)*o,t,o]})),e<0)}t(T.Wing,[[.74,-3.61,1.64,.43,.12],[1.44,-3.42,1.67,.413,.15],[1.85,-3.21,1.72,.359,.134],[2.38,-2.842,1.541,.265,.101],[2.74,-2.783,1.219,.229,.058],[4.94,-3.405,-.767,.12,-.149],[5.89,-3.68,-1.62,.086,-.197],[6.33,-3.48,-2.115,.068,-.129],[6.46,-3.364,-2.318,.045,-.069],[6.48,-3.331,-2.35,0,-.061]]),t(T.Tail,[[.76,-5.31,-3.22,.212,-.014],[1.39,-5.8,-3.32,.188,-.042],[2.08,-6.17,-3.35,.14,-.103],[3.48,-6.49,-4.91,.085,-.362],[3.98,-6.23,-5.48,.059,-.432],[4.01,-6.2,-5.519,0,-.441]]),t(T.Fin,[[.01,-5.22,-1.26,.357,0],[.41,-5.38,-1.8,.296,0],[.676,-5.35,-2.315,.168,0],[.95,-5.345,-2.91,.13,0],[2.48,-6.06,-4.56,.069,.139],[2.69,-5.89,-4.79,.058,.165],[2.71,-5.87,-4.822,0,.17]],1.375,1.014);let n=[[-1,.05],[-.87,.515],[-.51,.836],[-.25,.983],[.21,1],[.52,.922],[.92,.58],[1,.456],[1,.34],[.863,-.105],[.668,-.71],[.54,-.865],[.23,-1],[-.38,-.91],[-.73,-.63],[-.89,-.39]];i(T.Fairing,[[-5.747,1.526,.125,0,0,0,0],[-5.644,1.523,.108,.165,.116,0,0],[-5.28,1.52,.119,.374,.272,0,0],[-4.41,1.49,.125,.529,.492,0,0],[-3.42,1.47,.11,.682,.639,0,0],[-2.37,1.432,.053,.78,.744,0,0],[-1.31,1.41,-.024,.81,.827,0,0],[-.34,1.39,-.088,.773,.896,0,0],[.59,1.36,-.042,.686,.869,0,0],[1.5,1.318,.02,.609,.642,.135,0],[2.215,1.27,.018,.536,.492,.341,0],[2.299,1.27,.018,.526,.476,.342,0],[2.335,1.27,.018,.426,.344,.276,1],[2.12,1.3,.018,.277,.301,.16,1],[2.03,1.3,.018,0,0,0,1]].map(([t,r,i,a,o,s,c])=>n.map(([n,u])=>{let d=n<0?a*(1-.32*l.smoothstep(t,1.5,2.08)):a;return[e*(r+d*n),i+o*u,t+s*(u-n*.32),n,u+c*8]})),e<0)}i(T.Collar,[[-6.39,.604],[-6.4,.668],[-6.294,.711],[-5.94,.793],[-5.905,.788],[-5.88,.761],[-5.83,.763],[-5.78,.812],[-5.48,.859],[-5.44,.79]].map(([e,t])=>Array.from({length:54},(n,r)=>{let i=r*Math.PI/27,a=t-(r%3==0&&e<-5.93&&t>.64?.022:0);return[a*Math.sin(i),a*Math.cos(i),e,r/54,0]})));let s=new m;return s.setAttribute(`position`,new te(e,3)),s.setAttribute(`uv`,new te(t,2)),s.setAttribute(`part`,new te(n,1)),s.setIndex(r),s.computeVertexNormals(),s}function Wt(){let e=new ne;e.scale.z=Te;let t=new r(Ut(),Vt());t.name=`Exterior`,e.add(t);let n={value:0},a={value:0},o=new r(new ae(.65,64),new d({side:2,uniforms:{heat:n,time:a},vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 q;uniform float heat,time;
      void main(){
        float d=length(q);
        float angle=atan(q.y,q.x);
        float shimmer=.97+.03*sin(time*29.+d*15.);
        float radial=.5+.5*cos(18.*angle);
        vec3 tint=mix(vec3(.965,.282,.045),vec3(.064,.42,1.),heat);
        vec3 core=mix(vec3(1.,.96,.71),vec3(.71,.96,1.),heat);
        float halo=exp(-abs(d-.69)*35.);
        float rim=exp(-abs(d-.887)*44.);
        vec3 c=mix(core,tint,smoothstep(.08,.61,d))*(1.-.9*smoothstep(.31,.71,d));
        c+=halo*(.28*core+.66*tint)+rim*tint*(.28+.78*radial);
        c+=radial*tint*.15*smoothstep(.2,.75,d);
        gl_FragColor=vec4(c*shimmer*(1.-smoothstep(.9,1.,d)),1.);
      }`}));o.position.z=-6.38,e.add(o);let s=new r(new se(2.65,2.65,1).translate(0,0,-.5),new d({transparent:!0,depthWrite:!1,blending:2,uniforms:{heat:n,time:a},vertexShader:`
        varying vec3 eyePoint, origin, axis;
        void main(){
          origin=modelViewMatrix[3].xyz;
          axis=-modelViewMatrix[2].xyz;
          eyePoint=origin+mat3(modelViewMatrix)*position;
          gl_Position=projectionMatrix*vec4(eyePoint,1.);
        }`,fragmentShader:`
        varying vec3 eyePoint, origin, axis;
        uniform float time,heat;
        void main(){
          vec3 ray=normalize(eyePoint);
          vec3 a=origin-ray*dot(ray,origin);
          vec3 b=axis-ray*dot(ray,axis);
          float t=clamp(-dot(a,b)/max(.0001,dot(b,b)),0.,1.);
          vec3 delta=a+t*b;
          float r=length(delta);
          float wave=sin(44.*t-19.*time+delta.y*11.);
          float curl=sin(25.*t-14.*time+8.*delta.x);
          float pulse=.5+.5*cos(21.*t+.36*wave);
          float width=(.51+.065*pulse)*(1.-.72*t)+t*(.056*wave+.042*curl);
          float d=r/max(.08,width);
          float envelope=1.-smoothstep(.22,1.,t+.029*curl);
          float core=exp(-d*d*3.)*(.13+1.55*pulse*pulse);
          float shell=exp(-abs(d-.82)*6.);
          float haze=exp(-r*r*2.35)*(1.-smoothstep(1.,1.3,r));
          vec3 tint=mix(vec3(1.,.19,.025),vec3(.18,.29,1.),heat);
          vec3 hot=mix(vec3(1.,.64,.16),vec3(.26,.84,1.),heat);
          vec3 color=tint*(.6*haze+.57*shell+.66*exp(-d*d));
          color+=hot*core+mix(vec3(1.,.43,.06),vec3(.9,.84,1.),heat)*pow(max(0.,1.-d),3.);
          gl_FragColor=vec4(color,envelope*(.76+.09*heat));
        }`}));return s.position.z=-6.4,e.add(s),{finish:t.material,shell:t,mesh:e,position:e.position,displayPosition:e.position,orientation:e.quaternion,displayOrientation:e.quaternion,velocity:new i,status:`flying`,engineState:{afterburnerActive:!1},get speed(){return this.velocity.length()},animate(e,t=!1,r=198){let i=e-a.value,o=t?1:l.clamp((this.speed-r)/(r===198?84:r),0,1)*.5;n.value=i<0||e===0?0:l.damp(n.value,o,t?13:7,i),a.value=e,s.scale.z=(3.05+n.value*2.37)*(.98+.02*Math.sin(e*29))}}}function Gt(e,t=!1,n=!1){return t?e===`classic`?`inlet`:e===`v2`||e===`flat`||n?`archipelago`:e===`constant`?`constant-cylinder`:`variable-cylinder`:`variable-cylinder`}var Kt=`modulepreload`,qt=function(e,t){return new URL(e,t).href},Jt={},Yt=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e=document.getElementsByTagName(`link`),i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);function o(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}function s(e){return import.meta.resolve?import.meta.resolve(e):new URL(e,import.meta.url).href}r=o(t.map(t=>{if(t=qt(t,n),t=s(t),t in Jt)return;Jt[t]=!0;let r=t.endsWith(`.css`);for(let n=e.length-1;n>=0;n--){let i=e[n];if(i.href===t&&(!r||i.rel===`stylesheet`))return}let i=document.createElement(`link`);if(i.rel=r?`stylesheet`:Kt,r||(i.as=`script`),i.crossOrigin=``,i.href=t,a&&i.setAttribute(`nonce`,a),document.head.appendChild(i),r)return new Promise((e,n)=>{i.addEventListener(`load`,e),i.addEventListener(`error`,()=>n(Error(`Unable to preload CSS for ${t}`)))})}))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})},E=e=>document.getElementById(e),D=new URLSearchParams(location.search),Xt=Gt(D.get(`terrain`),!1,!1),O=Xt===`variable-cylinder`,k=O||Xt===`constant-cylinder`,Zt=`Random World`;document.title=`Blackout · Random World`;var Qt=k&&D.get(`quality`)===`low`,A=O?Ee:k?be.cruise:we,j=k?Se(D.get(`seed`)):void 0,$t=`blackout.view-scale`,M=Qt;try{k&&!Qt&&(M=localStorage.getItem($t)===`reduced`)}catch{}E(`stage`).textContent=`Preparing Random World`,E(`flight-world-label`).textContent=Zt;var en=k?Yt(O?()=>import(`./cylinderTubePreviewWorld-C-vwqPC8.js`):()=>import(`./cylinderWorld-B2iT-g96.js`),__vite__mapDeps([0,1,2,3,4,5,6]),import.meta.url):null;en?.catch(()=>{}),await new Promise(e=>requestAnimationFrame(()=>requestAnimationFrame(()=>e())));var tn=document.querySelector(`canvas`);function nn(e,t,n){E(`loading`).dataset.loadError=``,E(`stage`).textContent=e;let r=E(`loading-help`);r.textContent=t,r.hidden=!1;let i=E(`loading-retry`);throw i.hidden=!1,i.onclick=()=>location.reload(),i.focus(),n}function rn(){try{return new ce({canvas:tn,antialias:!Qt})}catch(e){return nn(`3D graphics unavailable`,`This browser couldn’t start 3D graphics. Reload to try again, or use a browser where WebGL 2 is available.`,e)}}var N=rn();function an(e){return e.catch(e=>{try{N.dispose()}catch{}return nn(`Flight files couldn’t load`,`Reload Blackout to try fetching the flight files again.`,e)})}var P=new t,F=new Ot(tn);F.attachToScene(P);var on=Xt===`archipelago`;F.camera.far=k?Ce:on?26e4:85e3,F.camera.updateProjectionMatrix();var sn=k?null:await an(Promise.all([Yt(()=>import(`./flightWorld-NUs23kmZ.js`),__vite__mapDeps([7,1,2,8,6]),import.meta.url),on?Yt(()=>import(`./archipelagoArt-B32yYUE1.js`),__vite__mapDeps([9,1,5,8]),import.meta.url):null,on?null:Yt(()=>import(`./surfaces-2lJoCH6p.js`),[],import.meta.url)])),I=sn?.[1]??null,cn=sn?.[2]??null,L=I?.createTerrainAtlas(),ln=I?.createTerrainStream(),R=en?(await an(en)).createCylinderWorld(P,j,D.get(`cylinderWorkers`)!==`off`,Qt):null,z=O&&R&&`prime`in R?R:null;function un(e,t){(e===0||e%4==0||e===t)&&!E(`loading`).hasAttribute(`data-waiting-for-graphics`)&&(E(`stage`).textContent=`Preparing terrain · `+e+`/`+t)}z&&await an(z.prime(un));var dn=sn?.[0].createFlightWorld(P,void 0,{landmarks:D.get(`landmarks`)===`1`,field:ln?.createWorld??I?.createArchipelago,createGrid:L?.createGrid})??null,B=R?.world??dn,fn=I?.daylight(B.seed),{terrain:V}=B,pn=dn?.updateSites,H=Be(P);(on||k)&&(H.camera.far=F.camera.far,H.camera.updateProjectionMatrix());var U=Wt(),W=ze(U.finish),mn=U.finish.uniforms.habitatKey.value;P.add(U.mesh),P.add(new p(16771806,14654344,1.95));var hn=new re(16764554,3);hn.position.set(-5,4,7),P.add(hn),k||(P.fog=new ie(16762779,56e-5));var gn=!0,_n=!1,vn=!1,G=N.getContext().isContextLost(),yn=document.hasFocus();function K(){!vn||_n||G||(_n=!0,requestAnimationFrame(e=>{_n=!1,Hr(e)}))}var bn=-1,xn=-1,Sn=0;function Cn(e=!1){if(G)return;let t=innerWidth,n=innerHeight,r=Math.min(devicePixelRatio,M?.82:1.5);!e&&t===bn&&n===xn&&r===Sn||(z?.setReduced(M),bn=t,xn=n,Sn=r,gn=!0,N.setDrawingBufferSize(t,n,r),F.resize(t,n),H.resize(F.camera.aspect),K())}Cn(),window.addEventListener(`resize`,()=>Cn());function wn(){let e=new Uint8Array(65536),t=73;for(let n=0;n<e.length;n++)t=Math.imul(t,1664525)+1013904223>>>0,e[n]=t>>>24;let r=new ee(e,256,256,a);return r.wrapS=r.wrapT=c,r.magFilter=n,r.minFilter=ue,r.generateMipmaps=!0,r.needsUpdate=!0,r}var Tn=k?null:wn(),En={value:0},Dn={value:new oe},On=I?.atlasVertex??`
#ifdef GRID
  attribute vec3 coarse;
  attribute vec2 zones;
  attribute vec4 slopes;
  uniform vec2 focus;
  uniform float spacing;
#endif
varying vec3 world, slope;
varying float elevation;
varying vec3 province;
void main(){
  #ifdef GRID
    vec2 d=abs(position.xz-focus);
    float blend=smoothstep(20.,29.,max(d.x,d.y)/spacing);
    world=mix(position,coarse,blend);
    #ifndef RIVER
      vec2 arid=mod(zones,256.)/255.;
      vec2 uplift=floor(zones/256.)/255.;
      province=vec3(smoothstep(16e6,81e6,dot(world.xz,world.xz)),
        mix(arid.x,arid.y,blend),mix(uplift.x,uplift.y,blend));
    #endif
    slope=mix(vec3(slopes.x,16.,slopes.y),vec3(slopes.z,16.,slopes.w),blend);
  #else
    slope=normal;
    world=(modelMatrix*vec4(position,1.)).xyz;
  #endif
  elevation=world.y;
  #ifdef RIVER
    world.y=0.;
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;function kn(e,t,n={},i=0){let a=new r(e,new d({uniforms:{grain:{value:Tn},clock:En,focus:Dn,spacing:{value:i},...fn?.uniforms,...I?.paintUniforms,...L?.layers.get(i)},defines:I?{...n,ARCHIPELAGO:1}:n,vertexShader:On,side:2,fragmentShader:`
      varying vec3 world, slope;
      varying float elevation;
      varying vec3 province;
      uniform sampler2D grain;
      uniform float clock;
      float noiseAt(vec2 p){return texture2D(grain,p/256.).r-.5;}
      ${I?.paintFragment??``}
      ${I?.atmosphere??cn?.inletAtmosphere??``}
        ${t}
      }`}));return P.add(a),a}var An=k?void 0:kn(new u(3400,48,24),I?.skyShader??`
  vec3 col=mix(horizon,vec3(.17,.37,.62),smoothstep(-.05,.52,ray.y));
  col+=vec3(.6,.36,.13)*pow(glow,155.);
  col=mix(col,vec3(1.,.996,.85),smoothstep(.9991,.9993,glow));
  gl_FragColor=vec4(col,1.);
`);An&&(An.material.depthWrite=!1,An.renderOrder=-2);var jn=R?null:void 0,Mn=R?void 0:null,Nn=(dn?.grids??[]).map(e=>{let t=e.step;jn?.watch(e.geo);let n=kn(e.geo,I?.rockShader??cn.rockShader,{GRID:1},t),r=kn(e.geo,I?.waterShader??cn.waterShader,{GRID:1,RIVER:1},t);return n.frustumCulled=r.frustumCulled=!1,(t,i)=>{e.update(t,i)&&(r.visible=e.geo.userData.wet,n.visible=e.geo.userData.dry)}}),q=new Set;function Pn(){if(R)return R.launch();let e=ye();return e.y=B.launchY,e}var J=Pn(),Y=`ready`,Fn=performance.now(),In=null,Ln=!1,Rn=!1,zn=null,Bn,Vn=document.querySelector(`dialog`),Hn=E(`plan`),Un=E(`panel`),X=E(`play`),Z=We(E(`flight-sound`)),Wn=E(`view-scale`);function Gn(){Wn.textContent=`Screen detail · `+(M?`Reduced`:`Standard`),Wn.setAttribute(`aria-pressed`,String(M))}k&&(E(`view-quality-line`).hidden=!1,Gn(),Wn.addEventListener(`click`,()=>{M=!M;try{localStorage.setItem($t,M?`reduced`:`standard`)}catch{}Gn(),Cn()}));var Kn=O?`No gravity or flight assist. You can fly through the centre. When you release boost or brake, the jet keeps its speed.`:`A/D turn left and right. W/S pitch. Q/E roll.`;E(`goal`).textContent=Kn;var qn=E(`hud`),Jn=E(`dial`);function Yn(e){let t;return n=>{n!==t&&(t=n,e.textContent=String(n))}}var Q=R?.flight.model===`habitat`;F.smoothTurns=Q;var Xn=new s,Zn=new s,Qn=new s;function $n(e=!1){!Q||!R?.flight.frameAt||(R.flight.frameAt(J,Zn),e?F.resetFlightReference():F.transportFlightReference(Qn.copy(Zn).invert().multiply(Xn)),Xn.copy(Zn))}var er=Q?ge:k?be.nitroMax:De,tr=Yn(E(`agl`)),nr=Yn(E(`velocity`)),rr=Yn(E(`drive`)),ir=Yn(E(`status`)),ar=R?.flight.travelScale??1,or=e=>Math.round(he(e,ar)),sr=k?er:we,cr=Jn.querySelectorAll(`.ticks span`);cr[1].textContent=String(or(sr/2)),cr[2].textContent=String(or(sr)),Jn.toggleAttribute(`data-wide-speed`,or(sr)>=1e5);var lr=``,ur=NaN,dr,fr=()=>or(J.speed),pr=(e=V.agl(J.x,J.y,J.z))=>Math.round(_e(Math.max(0,e)));if(z&&D.get(`previewStats`)===`1`){let e=z.snapshot;Object.assign(window,{blackoutTubePreview:{snapshot:()=>({...e(),phase:Y,camera:F.mode,station:J.z,arc:J.x,elevation:J.y,clearance:V.agl(J.x,J.y,J.z),speed:J.speed,worldSpeed:J.speed*(z.flight.travelScale??1),time:J.time,direction:J.direction.toArray(),worldAttitude:(z.flight.frameAt?.(J,new s)??new s).multiply(J.attitude).toArray(),worldCamera:(z.flight.frameAt?.(J,new s)??new s).multiply(F.camera.quaternion).toArray(),impact:J.impact?{height:J.impact.point.y,drawnHeight:V.surface(J.impact.point.x,J.impact.point.z),water:J.impact.water}:null})}})}var mr=E(`reserve`),hr=Yn(mr),gr=Jn.querySelector(`.liquid`),_r=-1;Q?(mr.removeAttribute(`aria-label`),E(`goal`).textContent+=` Hold Left Shift for up to five seconds of boost. Release to recharge.`):E(`goal`).textContent+=` Hold Left Shift for unlimited nitro up to `+or(er)+` m/s. Release to coast.`,Q?E(`goal`).textContent+=` Fly each bend by hand.`:R&&(E(`goal`).textContent+=` Follow the inside wall. Climb softens as you approach the centre.`);var vr=E(`graphics-notice`),yr=E(`graphics-message`),br=E(`graphics-retry`),xr=E(`hangar-graphics`);br.onclick=()=>location.reload();function Sr(){vr.hidden=!1,yr.textContent=Y===`pause`?`Waiting for 3D graphics. Your flight is paused.`:`Waiting for 3D graphics. Reload Blackout if they don’t return.`,xr.hidden=!1,xr.textContent=`Waiting for 3D graphics. Your paint choices are still selected.`}function Cr(e,t){let n=Y===`ready`;q.clear(),qn.hidden=!0,Un.hidden=!1,Hn.hidden=!n,E(`customize`).hidden=!n&&Y!==`impact`,E(`report`).hidden=n,E(`restart`).hidden=Y!==`pause`,E(`home`).hidden=n,E(`title`).textContent=e,E(`tag`).textContent=`Random World  /  Free flight`;let r=E(`detail`),i=n&&j!==void 0?`World ${j} selected`:``;r.textContent=i&&t?`${i} · ${t}`:i||t,r.hidden=!r.textContent,X.firstElementChild.textContent=n?`Launch flight`:Y===`pause`?`Resume flight`:`Fly again`,G?(Sr(),br.focus({preventScroll:!0})):X.focus({preventScroll:!0}),Un.scrollTop=0}function wr(e=!1,t=!1){if(!(G||In===Y||Ln)){if(z&&!e&&!Rn&&(!t||j===void 0||B.seed!==j)){Tr(t);return}H.clear(),q.clear(),Y=`flying`,e||(In=`flying`,W.startFlight(),R&&t&&j!==void 0?B.seed!==j&&R.world.restart(j):Rn||B.restart(),Rn=!1,j=void 0,J=Pn(),fn?.reset(B.seed),L?.adapt(0,0,1),Vr(J.x,J.z),U.mesh.visible=!0,Nr(),$n(!0),F.setMode(F.mode,U)),Un.hidden=!0,qn.hidden=!1,tn.focus(),Z.enter(),Fn=performance.now(),K()}}function Tr(e){Ln=!0,q.clear(),Z.leave(),Or(),qn.hidden=!0;let t=E(`loading`);t.hidden=!1,un(0,33),z.prepareRestart(e?j:void 0,un).then(()=>{let n=()=>{Ln=!1,Rn=!0,t.hidden=!0,wr(!1,e)};G?zn=n:n()},()=>{t.dataset.loadError=``,E(`stage`).textContent=`Terrain couldn’t prepare`;let e=E(`loading-help`),n=E(`loading-retry`);e.textContent=`Reload Blackout to try preparing the terrain again.`,e.hidden=!1,n.hidden=!1,n.onclick=()=>location.reload(),n.focus()})}var Er=()=>R?`   ·   World ${B.seed}`:``;function Dr(){return Fr(J.time)+`   ·   `+fr()+` m/s   ·   `+pr()+` m AGL`+Er()}function Or(){ln?.pause(),R?.pauseStreaming()}function kr(){Y===`flying`&&(Or(),Y=`pause`,Z.leave(),Cr(`Paused`,Dr()))}function Ar(){Y!==`ready`&&(In=`ready`),H.clear(),Or(),Y=`ready`,Z.leave(),J=Pn(),U.mesh.visible=!0,Cr(``,O?``:Kn),K()}X.onclick=()=>wr(Y===`pause`,Y===`ready`),E(`restart`).onclick=()=>wr(),E(`home`).onclick=e=>{Bn=e.detail>0?{time:e.timeStamp,x:e.clientX,y:e.clientY}:void 0,Ar()},Un.addEventListener(`click`,e=>{Y!==`ready`||!Bn||(e.detail>0&&(e.detail>1||In===`ready`||e.timeStamp-Bn.time<=320)&&Math.hypot(e.clientX-Bn.x,e.clientY-Bn.y)<=18?(e.preventDefault(),e.stopPropagation(),(G?br:X).focus({preventScroll:!0})):Bn=void 0)},!0);function jr(){Vn.showModal(),Vn.scrollTop=0}E(`help`).onclick=jr,E(`back`).onclick=()=>Vn.close(),window.addEventListener(`blur`,()=>{yn=!1,kr()}),window.addEventListener(`focus`,()=>{yn=!0,K()});function Mr(){G=!0,q.clear(),kr();let e=E(`loading`),t=Y===`burst`;if((!e.hidden||t)&&!e.hasAttribute(`data-load-error`)){e.dataset.waitingForGraphics=t?`impact`:`startup`,e.hidden=!1,E(`stage`).textContent=`Waiting for 3D graphics`;let n=E(`loading-help`);n.textContent=`Reload Blackout if graphics don’t return.`,n.hidden=!1;let r=E(`loading-retry`);r.hidden=!1,r.onclick=()=>location.reload(),r.focus()}else e.hidden&&(Sr(),(document.activeElement===X||document.activeElement===E(`restart`))&&br.focus({preventScroll:!0}));X.setAttribute(`disabled`,``),E(`restart`).setAttribute(`disabled`,``)}tn.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),Mr()}),tn.addEventListener(`webglcontextrestored`,()=>{G=!1;let e=E(`loading`);if(e.hasAttribute(`data-waiting-for-graphics`)&&!e.hasAttribute(`data-load-error`)){let t=e.dataset.waitingForGraphics===`impact`;delete e.dataset.waitingForGraphics,E(`stage`).textContent=`Preparing Random World`,E(`loading-help`).hidden=!0,E(`loading-retry`).hidden=!0,t&&(e.hidden=!0,tn.focus({preventScroll:!0}))}let t=document.activeElement===br;if(vr.hidden=!0,xr.hidden=!0,X.removeAttribute(`disabled`),E(`restart`).removeAttribute(`disabled`),t&&!Un.hidden&&!W.dialog.open&&!Vn.open&&X.focus({preventScroll:!0}),zn){let e=zn;zn=null,e()}Fn=performance.now(),Cn(!0)}),N.getContext().isContextLost()?Mr():G&&(G=!1,Cn(!0)),document.addEventListener(`visibilitychange`,()=>{document.hidden?kr():K()}),E(`customize`).addEventListener(`click`,K),W.dialog.addEventListener(`close`,()=>{gn=!0,K()}),window.addEventListener(`keyup`,e=>q.delete(e.code)),window.addEventListener(`keydown`,e=>{if(!(e.metaKey||e.ctrlKey||e.altKey||W.dialog.open||Vn.open||!E(`loading`).hidden)){if(e.repeat&&e.code!==`Tab`){e.preventDefault();return}e.code===`Escape`?Y===`pause`?wr(!0):kr():e.code===`KeyM`?Z.toggle():e.code===`KeyR`?wr():Y===`flying`?e.code===`KeyC`?F.toggleMode(U):(e.code===`Space`&&e.preventDefault(),q.add(e.code)):e.code===`KeyH`?jr():e.code===`Enter`&&document.activeElement===document.body&&X.click()}});function Nr(){R?U.position.set(0,0,0):U.position.set(J.x,J.y,J.z),F.steeringLean=Q?J.lean:0,U.orientation.copy(J.hullPose),U.velocity.copy(J.direction).multiplyScalar(J.speed),Y!==`ready`&&U.animate(J.time,J.burning,A)}var Pr=new h,Fr=e=>e.toFixed(2)+` s`,$=new e(35,1,.1,F.camera.far),Ir=matchMedia(`(prefers-reduced-motion: reduce)`);Ir.addEventListener(`change`,K);function Lr(){let e=new t,n=U.shell.clone();n.scale.copy(U.mesh.scale);let i=new f,a=new r(new o(2,2),new d({depthTest:!1,depthWrite:!1,uniforms:{layoutSize:{value:i}},vertexShader:`varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`varying vec2 coord;
      uniform vec4 layoutSize;
      float grid(vec2 q){
        vec2 d=abs(fract(q+.5)-.5)/fwidth(q);
        return 1.-smoothstep(.0,1.,min(d.x,d.y));
      }
      void main(){
        vec2 p=(coord-layoutSize.zw)*layoutSize.xy;
        float r=length(p);
        vec3 paper=mix(vec3(.99,.998,1.),vec3(.73,.81,.88),smoothstep(.08,1.25,r));
        float ink=.055*grid(p*20.)+.095*grid(p*4.);
        float ring=1.-smoothstep(.0006,.003,abs(r-.51));
        float shadow=exp(-dot(p-vec2(.02,-.09),p-vec2(.02,-.09))*17.);
        gl_FragColor=vec4(paper-vec3(.66,.51,.36)*(ink+.18*ring+.38*shadow),1.);
      }`}));return a.frustumCulled=!1,a.renderOrder=-1,e.add(a,n),()=>{let t=innerWidth<=700,r=t?Math.min(innerWidth*.77,innerHeight*.28):Math.min(innerWidth*.405,innerHeight*.68),a=22*innerHeight/r;i.set(innerWidth/r,innerHeight/r,t?.5:.73,t?.84:.535),n.quaternion.setFromEuler(Pr.set(Math.atan2(.76,.65)-W.pose.elevation,W.pose.yaw,0,`XYZ`)),$.position.set(0,a*.76,-a*.65),$.lookAt(0,0,0),$.setViewOffset(innerWidth,innerHeight,t?0:-innerWidth*.23,t?innerHeight*.34:innerHeight*.035,innerWidth,innerHeight),mn.set(0,0,0,-1),N.render(e,$)}}var Rr;function zr(e){let t=innerWidth<=720&&innerHeight>540,n=Ir.matches?0:Math.sin(e*32e-5),r=-.13+.038*n,i=innerWidth<1020,a=t?24*innerHeight/innerWidth:Math.max(18,(i?48:43)*innerHeight/innerWidth);U.position.y=R?70:B.launchY+70,U.orientation.setFromEuler(Pr.set(-.015,r-.86+.05*n,.21,`YXZ`)),$.position.set(-Math.sin(r)*a,U.position.y+a*.1,-Math.cos(r)*a),$.lookAt(U.position);let o=i?.238:.205;return $.setViewOffset(innerWidth,innerHeight,t?0:-innerWidth*o,t?innerHeight*.275:0,innerWidth,innerHeight),U.animate(Ir.matches?0:e*.001),$}var Br=NaN;function Vr(e,t,n=0){if(R){let r=Mn?performance.now():0;if(Y===`flying`){let r=J.speed*(R.flight.travelScale??1),i=Q&&n>0&&Number.isFinite(Br)?(t-Br)/n:J.direction.z*r;R.move(e,J.y,t,J.time,Q?void 0:J.direction.x*r*xe/(xe-J.y),i),Br=t}else R.move(e,J.y,t,J.time);Mn?.record(r);return}let r=jn?performance.now():0;Y===`flying`?ln?.tick(e,t,J.direction.x*J.speed,J.direction.z*J.speed):ln?.pause(),L?(Y===`flying`?L.adapt(J.speed,V.agl(e,J.y,t),n):Y===`ready`&&L.adapt(0,0,1),L.move(e,t,Dn.value)):Dn.value.set(e,t),pn?.(e,t);for(let n of Nn)n(e,t);jn?.record(r)}function Hr(e){if(G||Ln)return;let t=Math.min(.08,Math.max(0,(e-Fn)/1e3));if(Fn=e,W.dialog.open){Rr??=Lr(),Rr(),!document.hidden&&yn&&K();return}if(!gn&&Y!==`burst`&&Y!==`ready`&&Y!==`flying`)return;if(gn=!1,Y===`flying`&&(ve(J,q,t,V,R?.flight),Y=J.state,J.impact&&(Y=`burst`,Z.leave(),q.clear(),qn.hidden=!0,U.mesh.visible=!1,R?(R.move(J.x,J.y,J.z,J.time),H.begin(R.crashAt(J.impact),J.direction,R.floor)):H.begin(J.impact,J.direction,V.surface))),Nr(),Vr(J.x,J.z,t),Y===`flying`){$n(),F.update(U,t);let e=R?J.speed<=A?J.speed*we/A:we+(J.speed-A)*(De-we)/(er-A):J.speed;Z.update(e,J.burning,F.mode===`cockpit`)}Y===`burst`&&H.update(t)&&(Y=`impact`,Cr(J.impact?.water?`Water impact`:`Terrain impact`,String(B.seed)));let n=Y===`ready`?zr(e):J.impact?H.camera:F.camera;L?.camera(n.position),An?.position.copy(n.position);let r=J.time.toFixed(2);r!==lr&&(lr=r,qn.dataset.flightSeconds=r);let i=V.agl(J.x,J.y,J.z);if(tr(pr(i)),R?.shadeJet(Y===`flying`||Y===`pause`?i:1/0,J.direction.x,J.direction.z,mn),En.value=J.time,nr(fr()),rr(J.burning?`Boost`:q.has(`Space`)?`Brake`:(Q?Math.abs(J.speed-A)>1:J.speed>A+1)?`Coast`:`Cruise`),ir(J.burning?`Nitro`:Q&&J.reserve<5?`Recharging`:`Nitro ready`),Q){let e=Math.ceil(J.reserve*100/5);e!==_r&&(_r=e,hr(e+`%`),gr.style.transform=`translateX(`+(e-100)+`%)`)}let a=Math.min(1,J.speed/sr);a!==ur&&(ur=a,Jn.style.setProperty(`--thrust`,String(a))),J.burning!==dr&&(dr=J.burning,Jn.classList.toggle(`burn`,dr)),R?R.draw(N,n):N.render(P,n),In=null,E(`loading`).hidden||(E(`loading`).hidden=!0,Ar()),(Y===`flying`||Y===`burst`||Y===`ready`&&!document.hidden&&yn&&!Ir.matches)&&K()}vn=!0,K();