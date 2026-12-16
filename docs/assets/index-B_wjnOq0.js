const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./cylinderWorld-BmcTYDhC.js","./three-Z1ZsVaJa.js","./ground-DX4PaTWp.js","./cylinderCoordinates-Y_lS-N3N.js","./cylinderPaint-BcDIgWFt.js","./terrainNoise-CZzsFrrY.js","./terrainQuery-CDYE8erL.js","./flightWorld-Ok83HyGo.js","./inlet-B5JqEWZy.js","./archipelagoArt-Bn8V1nEx.js"])))=>i.map(i=>d[i]);
import{A as e,B as t,C as n,D as r,H as i,J as a,K as o,L as s,M as c,N as l,R as u,T as d,V as f,_ as p,a as m,c as h,d as g,f as ee,g as te,l as ne,m as re,o as ie,q as _,r as ae,t as oe,v as se,w as ce,z as le}from"./three-Z1ZsVaJa.js";import{n as ue,r as de,t as fe}from"./ground-DX4PaTWp.js";import{C as pe,_ as me,b as he,c as ge,l as _e,m as ve,s as ye,v as be,x as xe,y as Se}from"./cylinderCoordinates-Y_lS-N3N.js";(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var Ce=[`Original`,`Center stripe`,`Split wings`,`Contrast tail`,`Vortex`,`Checkpoint`,`Sunburst`,`Kestrel`,`Slipstream`,`Tidal`,`Hive`,`Voltage`,`Eclipse`],v={Ignition:[`#d4e1f0`,`#090f1b`,`#3e4f64`,`#ff480e`,`#ffaf20`],Admiral:[`#203960`,`#081327`,`#506e90`,`#dbe9ff`,`#ffc352`],Glacier:[`#ecfbff`,`#071c37`,`#48759b`,`#00cbea`,`#1963ff`],Ember:[`#b71c31`,`#200d22`,`#632337`,`#ffad36`,`#ffefd2`],Orchid:[`#513396`,`#190f38`,`#8569bf`,`#ff64bc`,`#76fff6`],Circuit:[`#1a2831`,`#060d16`,`#51626c`,`#b5f530`,`#fffac7`],Lagoon:[`#037776`,`#061e33`,`#064458`,`#67ffce`,`#ffda75`],Solar:[`#ffc13b`,`#191527`,`#87512c`,`#f33823`,`#fff4dc`],Royale:[`#261439`,`#090922`,`#633c83`,`#ffbd53`,`#ff940f`],Sorbet:[`#fff0ce`,`#291633`,`#a54454`,`#ff5250`,`#14c4b6`],Midnight:[`#161d4c`,`#04081b`,`#43409c`,`#47edff`,`#fa68c0`],Evergreen:[`#17483e`,`#081b22`,`#427769`,`#fff3ca`,`#f28b43`],Foundry:[`#798b8e`,`#141d26`,`#3c555d`,`#cb5737`,`#f6d094`],Seabird:[`#a8f1da`,`#071c2f`,`#257389`,`#ff5146`,`#fff3bb`],Gilded:[`#22222b`,`#090812`,`#645443`,`#efb848`,`#fff3cd`],Ube:[`#dbc4ff`,`#200e41`,`#7953ac`,`#ce145c`,`#ffdd78`],Porcelain:[`#f9f6ed`,`#101833`,`#819bb7`,`#1953cf`,`#e59b37`],Wasabi:[`#c8ed42`,`#102821`,`#609648`,`#084836`,`#fffbcd`],Magma:[`#29252d`,`#100d17`,`#71372f`,`#ff4010`,`#ffdc45`],Horizon:[`#3e99ea`,`#09244e`,`#2450a4`,`#fff7e1`,`#ff602b`],Peony:[`#ffb7cc`,`#401232`,`#ae426b`,`#a90d47`,`#fff2d0`],Patina:[`#a64e2d`,`#241521`,`#713a30`,`#6bffcc`,`#ffdfa9`],Infrared:[`#3a1230`,`#12091f`,`#892865`,`#ff246a`,`#ffe753`],Monochrome:[`#d7dce2`,`#090b10`,`#717880`,`#454951`,`#ffffff`],Ultraviolet:[`#4221a6`,`#100a34`,`#7862dc`,`#bbff25`,`#e7ffab`],Dune:[`#e7be86`,`#251d20`,`#966237`,`#71391d`,`#fffbdd`],Icebreaker:[`#112d40`,`#03121a`,`#356785`,`#9ef4ff`,`#ff6323`]},we={pattern:`Original`,scheme:`Ignition`},Te=`blackout.paint.v1`;function Ee(){try{let e=JSON.parse(localStorage.getItem(`blackout.paint.v1`)||`null`);if(Ce.includes(e?.pattern)&&typeof e.scheme==`string`&&Object.hasOwn(v,e.scheme))return{pattern:e.pattern,scheme:e.scheme}}catch{}return{...we}}function De(e,t){let n=e.uniforms;n.pattern.value=Ce.indexOf(t.pattern);let r=[`pearl`,`carbon`,`slate`,`flare`,`amber`];v[t.scheme].forEach((e,i)=>{let a=n[r[i]];if(a.stock||=a.value.clone(),t.scheme===`Ignition`)a.value.copy(a.stock);else{let t=parseInt(e.slice(1),16);a.value.set(t>>16,t>>8&255,t&255).divideScalar(255)}})}var Oe={Original:`M5 33 25 7H39L19 33Z M51 33 70 7H76L57 33Z M64 33 83 7H95L76 33Z`,"Center stripe":`M40 0H60V40H40Z M32 0H35V40H32Z M65 0H68V40H65Z`,"Split wings":`M0 0H49L15 40H0Z M85 0H100V40H51Z`,"Contrast tail":`M0 0H14L36 40H0Z M86 0H100V40H64Z`,Vortex:`M0 4Q42 1 50 24Q58 1 100 4Q66 12 50 40Q34 12 0 4Z`,Checkpoint:`M0 0H20V20H0Z M20 20H40V40H20Z M40 0H60V20H40Z M60 20H80V40H60Z M80 0H100V20H80Z`,Sunburst:`M50 40 0 24V7Z M50 40 14 0H34Z M50 40 43 0H57Z M50 40 66 0H86Z M50 40 100 7V24Z`,Kestrel:`M0 0 50 21 100 0 82 20 50 34 18 20Z M25 0 50 7 75 0 50 15Z`,Slipstream:`M0 32 44 7 100 7 56 32Z M36 20 50 27 64 20 50 23Z`,Tidal:`M0 16C40 -23 58 52 100 10V24C58 66 40 -9 0 30Z`,Hive:`M8 20 17 5H34L43 20 34 35H17Z M57 20 66 5H83L92 20 83 35H66Z M36 0H64L57 12H43Z M36 40H64L57 28H43Z`,Voltage:`M0 34 58 0 53 16 100 6 42 40 47 24Z`,Eclipse:`M0 16H100V24H0Z M50 1A19 19 0 1 0 50 39A19 19 0 1 0 50 1 M50 8A12 12 0 1 0 50 32A12 12 0 1 0 50 8`},ke=e=>e===`Original`?`Racer 07`:e;function Ae(e){let t=document.querySelector(`#hangar`),n=document.querySelector(`#customize`),r=t.querySelector(`#turntable`),i={yaw:-.48,elevation:.86};function a(){i.yaw=-.48,i.elevation=.86}function o(e,t){i.yaw-=e,i.elevation=Math.max(-Math.PI/2,Math.min(Math.PI/2,i.elevation+t))}let s=null,c=0,l=0;function u(){let e=s;if(s=null,e!==null)try{r.hasPointerCapture(e)&&r.releasePointerCapture(e)}catch{}}r.onpointerdown=e=>{if(e.button===0&&s===null&&e.target===r){try{r.setPointerCapture(e.pointerId)}catch{return}s=e.pointerId,c=e.clientX,l=e.clientY}},r.onpointermove=e=>{if(e.pointerId===s){if(!(e.buttons&1)){u();return}o((e.clientX-c)*Math.PI*2/r.clientWidth,(e.clientY-l)*Math.PI/r.clientHeight),c=e.clientX,l=e.clientY}};function d(e){e.pointerId===s&&u()}r.onpointerup=d,r.onpointercancel=d,r.onlostpointercapture=d,window.addEventListener(`blur`,u),t.querySelector(`#resetPose`).addEventListener(`click`,a),t.onkeydown=e=>{if(e.altKey||e.metaKey||e.ctrlKey)return;let t=Number(e.key===`ArrowRight`)-Number(e.key===`ArrowLeft`),n=Number(e.key===`ArrowDown`)-Number(e.key===`ArrowUp`);(t||n)&&(e.preventDefault(),o(t*Math.PI/12,n*Math.PI/12))};let f=Ee(),p={...f};function m(e,n){let r=t.querySelector(n),i=Array.from(r.querySelectorAll(`button`)),a=t.querySelector(`#`+e+`Count`),o=Math.ceil(i.length/12),s=0;function c(e){s=(e+o)%o,i.forEach((e,t)=>e.hidden=Math.floor(t/12)!==s),a.textContent=s+1+` / `+o}for(let n of[-1,1]){let r=t.querySelector(`#`+e+(n<0?`Prev`:`Next`));r.onclick=()=>c(s+n)}return()=>c(Math.floor(i.findIndex(e=>e.getAttribute(`aria-pressed`)===`true`)/12))}function h(){De(e,p),t.querySelectorAll(`button[data-choice]`).forEach(e=>{let t=e.getAttribute(`data-choice`);e.setAttribute(`aria-pressed`,String(t===p.pattern||t===p.scheme))}),t.style.setProperty(`--graphic`,v[p.scheme][3]),t.style.setProperty(`--trim`,v[p.scheme][1]),t.querySelector(`#finishName`).textContent=ke(p.pattern)+`  /  `+p.scheme}function g(){p={...f},h(),te(),ne()}function ee(e,n,r){let i=document.createElement(`button`);return i.textContent=ke(n),i.dataset.choice=n,i.onclick=()=>{r(),h()},t.querySelector(e).append(i),i}Ce.forEach(e=>{ee(`#patterns`,e,()=>p.pattern=e).insertAdjacentHTML(`afterbegin`,`<svg aria-hidden="true" viewBox="0 0 100 40"><path fill-rule="evenodd" d="${Oe[e]}"/></svg>`)});for(let e of Object.keys(v)){let t=ee(`#schemes`,e,()=>p.scheme=e),n=document.createElement(`span`);for(let t of v[e]){let e=document.createElement(`i`);e.style.backgroundColor=t,n.append(e)}t.prepend(n)}let te=m(`pt`,`#patterns`),ne=m(`ct`,`#schemes`);return g(),n.onclick=()=>{a(),u(),t.showModal(),g(),t.scrollTop=0;let e=t.querySelector(`#patterns [aria-pressed=true]`);e.focus({preventScroll:!0}),e.scrollIntoView({block:`nearest`,inline:`nearest`})},t.querySelector(`#cancel`).addEventListener(`click`,()=>t.close()),t.querySelector(`#equip`).addEventListener(`click`,()=>{f={...p};try{localStorage.setItem(Te,JSON.stringify(f))}catch{n.textContent=`Customize · temporary`}t.close()}),t.onclose=()=>{t.open||(u(),g(),n.focus())},{dialog:t,pose:i}}function je(t){let n=new te;n.visible=!1,t.add(n);let i={value:0},a={value:!1},o=new e(57,1,.2,3e4);function s(e,t){let o=new se,s=new c(1,1);o.index=s.index,o.setAttribute(`position`,s.attributes.position),o.instanceCount=e;let l=new f({uniforms:{age:i,water:a},defines:{KIND:t},transparent:!0,depthWrite:!1,vertexShader:`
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
        }`}),u=new r(o,l);u.frustumCulled=!1,u.renderOrder=10+t,n.add(u)}s(22,0),s(15,1),s(170,2);let l=new r(new le(.62,1,128),new f({transparent:!0,depthWrite:!1,side:2,uniforms:{age:i},vertexShader:`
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
      }`}));return l.rotation.x=-Math.PI/2,l.position.y=.24,n.add(l),{camera:o,begin(e,t,r){n.position.copy(e.point),n.visible=!0,a.value=l.visible=e.water,i.value=0,o.position.set(-t.x,0,-t.z),o.position.lengthSq()<.001&&(o.position.z=-1),o.position.setLength(e.water?46:43).add(e.point),o.position.y=Math.max(e.point.y+14,r(o.position.x,o.position.z)+9),o.lookAt(e.point.x,e.point.y+6,e.point.z)},resize(e){o.aspect!==e&&(o.aspect=e,o.updateProjectionMatrix())},update(e){return i.value+=e,l.scale.setScalar(2+i.value*25),i.value>=1.65},clear(){n.visible=!1}}}var Me=e=>Math.max(0,Math.min(1,e));function Ne(e,t,n){let r=Me(Number.isFinite(e)?e/3e3:0),i=Math.sqrt(r),a=t?.23:0;return{motor:53+123*i+a*94,harmonic:94+171*i+a*121,rush:(290+920*r+a*1880)*(n?.71:1),motorGain:.105+.054*i+a*.13,airGain:(.053+.17*r+a*.29)*(n?.55:1),filter:n?1350:2860}}function Pe(e){let t=e.createGain();t.gain.value=0,t.connect(e.destination);let n=e.createBiquadFilter();n.type=`lowpass`,n.Q.value=.3,n.frequency.value=2860,n.connect(t);let r=e.createGain();r.gain.value=.11,r.connect(n);let i=e.createOscillator(),a=e.createOscillator();i.type=`triangle`,i.frequency.value=110,a.type=`sine`,a.frequency.value=181;let o=e.createGain();o.gain.value=.145,i.connect(r),a.connect(o),o.connect(r),i.start(),a.start();let s=e.createBufferSource(),c=e.createBuffer(1,2*e.sampleRate,e.sampleRate),l=c.getChannelData(0),u=2229610289,d=0;for(let e=0;e<l.length;e++){u^=u<<13,u^=u>>>17,u^=u<<5;let t=(u>>>0)/2147483648-1;d=d*.88+t*.12,l[e]=(t*.69+d*.57)*Math.min(1,e/128,(l.length-1-e)/128)}s.buffer=c,s.loop=!0;let f=e.createBiquadFilter(),p=e.createGain();f.type=`bandpass`,f.frequency.value=610,f.Q.value=.64,p.gain.value=.085,s.connect(f),f.connect(p),p.connect(n),s.start();function m(t,o,s,c=e.currentTime){let l=Ne(t,o,s);i.frequency.setTargetAtTime(l.motor,c,.13),a.frequency.setTargetAtTime(l.harmonic,c,.14),f.frequency.setTargetAtTime(l.rush,c,.19),r.gain.setTargetAtTime(l.motorGain,c,.12),p.gain.setTargetAtTime(l.airGain,c,.18),n.frequency.setTargetAtTime(l.filter,c,.2)}function h(n,r=e.currentTime){t.gain.setTargetAtTime(n?.61:0,r,n?.115:.045)}return{note:m,audible:h}}function Fe(e){let t=`blackout.sound.v1`,n=!1;try{n=localStorage.getItem(t)===`on`}catch{}let r,i,a=!1,o,s=0;function c(){e.setAttribute(`aria-pressed`,String(n)),e.textContent=n?`Engine & wind · On`:`Engine & wind · Off`}function l(){i?.audible(!1),o!==void 0&&window.clearTimeout(o),r&&r.state===`running`&&(o=window.setTimeout(()=>{o=void 0,(!n||!a)&&r?.suspend().catch(()=>{})},240))}function u(){if(!(!n||!a)){o!==void 0&&(window.clearTimeout(o),o=void 0);try{r??=new AudioContext,i??=Pe(r),s=0,r.resume().then(()=>{n&&a?i?.audible(!0):l()}).catch(()=>{})}catch{n=!1,c()}}}function d(){n=!n;try{localStorage.setItem(t,n?`on`:`off`)}catch{}c(),n?u():l()}return e.addEventListener(`click`,d),c(),{enter(){a=!0,u()},leave(){a=!1,l()},toggle:d,update(e,t,o){!n||!a||r?.state!==`running`||r.currentTime<s||(s=r.currentTime+1/30,i?.note(e,t,o))}}}var Ie=[`chase`,`orbit`,`cockpit`],Le={chase:`external`,orbit:`orbit`,cockpit:`cockpit`},Re=new _,ze=.08;function Be(e,t=0){return!Ve(e)||!Number.isFinite(t)?Number.isFinite(t)?t:0:(Re.set(0,0,1).applyQuaternion(e),Math.hypot(Re.x,Re.z)<=ze?t:Math.atan2(Re.x,Re.z))}function Ve(e){return Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.z)&&Number.isFinite(e.w)}var He=new _(0,.62,2.42),Ue=74,We=new _,Ge=new l().setFromAxisAngle(new _(0,1,0),Math.PI),Ke=class{attached=!1;disposed=!1;get active(){return this.attached}enter(e){this.disposed||(this.attached=!0,e.fov=Ue,e.near=.12,e.up.set(0,1,0),e.updateProjectionMatrix())}exit(e){this.disposed||(this.attached=!1,e.up.set(0,1,0),e.near=.2,e.updateProjectionMatrix())}update(e,t){this.disposed||!this.attached||!qe(t.displayPosition)||!Je(t.displayOrientation)||(We.copy(He).applyQuaternion(t.displayOrientation),e.position.copy(t.displayPosition).add(We),e.quaternion.copy(t.displayOrientation).multiply(Ge))}dispose(){this.disposed||(this.disposed=!0,this.attached=!1)}};function qe(e){return Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.z)}function Je(e){return Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.z)&&Number.isFinite(e.w)}function Ye(e){return e===`low`||e===`high`?e:`balanced`}var Xe=1.32,Ze=.62,Qe=.055;function $e(e,t=!1){return(e?Xe:1)*(t?Ze:1)}function et(e,t,n,r=Qe){let i=Number.isFinite(t)?t:0,a=Number.isFinite(n)?d.clamp(n,0,1):0,o=Number.isFinite(r)?Math.max(0,r):Qe;return a<=0||o<=0?(e.x=0,e.y=0,e.z=0,e):(e.x=(Math.sin(i*1.35)*.68+Math.sin(i*2.7+.9)*.32)*o*a,e.y=(Math.sin(i*1.9+.55)*.7+Math.sin(i*3.4)*.3)*o*.62*a,e.z=(Math.cos(i*1.15+1.3)*.66+Math.sin(i*2.95-.4)*.34)*o*.9*a,e)}var y=new _,b=new _,tt=new _,x=new _,S=new _,C=new _,w=new _,nt=new _,rt=new l,it=new l,at=new _;new _,new l;var ot=new l,st=new _,T=new _(0,1,0),ct={chase:{lookOffset:new _(0,1.1,5.5),fov:60,lookLead:.055,maxLookLead:10,minDist:5,maxDist:24,defaultYaw:0,defaultPitch:.2,defaultDistance:14,followStiffness:9,yawOnly:!0},orbit:{lookOffset:new _(0,1.6,0),fov:57,lookLead:.025,maxLookLead:8,minDist:16,maxDist:48,defaultYaw:0,defaultPitch:.34,defaultDistance:30,followStiffness:5.5}},lt=Math.PI/2-.05,ut=2/3*10,dt=6,ft=.14,pt=.62,mt=8,ht={maxSpeed:680,boostChasePullback:10,boostChaseLookLeadScale:.15,boostChaseLookOffsetZ:-2},gt=34440;function _t(e){return e===`low`?22680:gt}var vt=class{camera;mode=`chase`;cockpit=new Ke;speedJuice=0;smoothTurns=!1;steeringLean=0;chasePose=new l;chaseNose=new _;nose=new _;chaseRotation=new l;stableHeading=0;lastAircraftPosition=new _;aircraftPositionReady=!1;groundClearance=1.15;yaw=0;orbitHeading=0;pitch=.28;distance=20;panPointer=null;lastX=0;lastY=0;initialized=!1;lookSmoothed=new _;lookReady=!1;cameraIdleSeconds=0;autoReturnEnabled=!0;autoReturnPreference=!0;cameraEffectsEnabled=!0;speedFramingScale=1;lookSensitivityValue=.005;canvas;shake=0;shakePhase=0;shakeOffset={x:0,y:0,z:0};speedFraming={distance:0,fov:0,lookLeadLimit:0};boostFraming=0;boostSway=0;boostPhase=0;externalBank=0;boostOffset={x:0,y:0,z:0};stormSway=0;stormPhase=0;stormTarget=0;stormOffset={x:0,y:0,z:0};reducedMotion=!1;disposed=!1;crashShot=!1;crashProgress=0;crashYaw=0;renderQuality=`balanced`;obstacleSampler=null;groundHeightCache=de(8);occlusionDistance=0;occlusionReady=!1;constructor(t){this.canvas=t,this.camera=new e(62,1,.2,gt),this.bindInput(t),this.applyModeDefaults(`chase`)}get modeLabel(){return Le[this.mode]}setReducedMotion(e){this.disposed||(this.reducedMotion=e===!0,this.reducedMotion&&(this.shake=0,this.boostSway=0,this.stormSway=0,this.stormTarget=0,this.externalBank=0))}setRenderQuality(e){if(this.disposed)return;let t=Ye(e);this.renderQuality=t;let n=_t(t);Math.abs(this.camera.far-n)>.5&&(this.camera.far=n,this.camera.updateProjectionMatrix())}setLookSensitivity(e){return this.disposed||(this.lookSensitivityValue=Number.isFinite(e)?d.clamp(e,.0015,.012):.005),this.lookSensitivityValue}get lookSensitivity(){return this.lookSensitivityValue}setAutoReturnEnabled(e){return this.autoReturnPreference=e===!0,this.disposed||(this.autoReturnEnabled=this.autoReturnPreference),this.autoReturnPreference}get autoReturnPreferenceEnabled(){return this.autoReturnPreference}setCameraEffectsEnabled(e){return this.cameraEffectsEnabled=e===!0,this.cameraEffectsEnabled||(this.shake=0,this.boostSway=0,this.stormSway=0,this.stormTarget=0,this.externalBank=0),this.cameraEffectsEnabled}get cameraEffectsAreEnabled(){return this.cameraEffectsEnabled}setSpeedFramingScale(e){return this.speedFramingScale=Number.isFinite(e)?d.clamp(e,0,1.5):1,this.speedFramingScale}get speedFramingScaleValue(){return this.speedFramingScale}setObstacleSampler(e){this.disposed||(this.obstacleSampler=e)}get prefersReducedMotion(){return this.reducedMotion}setMode(e,t){if(this.disposed)return;this.crashShot=!1;let n=this.mode===`cockpit`&&e!==`cockpit`;this.autoReturnEnabled=this.autoReturnPreference,this.mode=e,this.lookReady=!1,this.bumpInput(),e===`cockpit`?this.cockpit.enter(this.camera):(n&&this.cockpit.exit(this.camera),this.applyModeDefaults(e),e===`orbit`&&t&&Dt(t.displayOrientation)&&(this.orbitHeading=Be(t.displayOrientation,this.stableHeading))),t&&(e===`cockpit`?this.cockpit.update(this.camera,t):this.applyRig(t,0,!0),this.applyAircraftVisibility(t))}setTitleFraming(e){this.disposed||this.mode===`cockpit`||(this.autoReturnEnabled=!1,this.yaw=.55,this.pitch=.18,this.distance=19,this.bumpInput(),this.lookReady=!1,e&&(this.applyRig(e,0,!0),this.initialized=!0))}impulse(e=1){this.disposed||this.reducedMotion||!this.cameraEffectsEnabled||(this.shake=Math.max(this.shake,e),e>0&&(this.shakePhase=(this.shakePhase+e*1.7)%(Math.PI*2)))}beginCrashShot(e){this.disposed||(this.mode===`cockpit`&&this.setMode(`chase`,e),this.initialized=!0,this.crashShot=!0,this.crashProgress=0,this.endPan(),this.canvas.style.cursor=`crosshair`,this.crashYaw=Math.atan2(this.camera.position.x-e.position.x,-(this.camera.position.z-e.position.z)),this.boostSway=this.stormSway=this.stormTarget=0,(this.reducedMotion||!this.cameraEffectsEnabled)&&(x.copy(e.displayPosition),x.y+=2,this.camera.up.copy(T),this.camera.lookAt(x)),this.impulse(.55))}setCrashProgress(e){this.crashProgress=Number.isFinite(e)?d.clamp(e,0,1):0}setStormBuffet(e){if(!this.disposed){if(this.reducedMotion||!this.cameraEffectsEnabled||!Number.isFinite(e)){this.stormTarget=0;return}this.stormTarget=d.clamp(e,0,1)}}toggleMode(e){if(this.disposed)return this.mode;let t=Ie[(Ie.indexOf(this.mode)+1)%Ie.length];return this.setMode(t,e),this.mode}update(e,t){if(!this.disposed){if(!this.initialized){this.setMode(this.mode,e),this.initialized=!0;return}if(!(!Number.isFinite(t)||t<=0)){if(this.crashShot){if(this.reducedMotion||!this.cameraEffectsEnabled)return;ue(this.groundHeightCache),x.copy(e.displayPosition),x.y+=2;let n=this.crashProgress*this.crashProgress*(3-2*this.crashProgress);this.sphericalOffset(y,this.crashYaw+n*.22,.34+n*.12,28+n*18),S.copy(x).add(y),this.resolveGroundOcclusion(x,S,S,t,!1),this.camera.position.lerp(S,1-Math.exp(-2.5*t)),this.applyShake(t),this.clampAboveGround(this.camera.position),this.camera.up.copy(T),this.camera.lookAt(x);let r=d.damp(this.camera.fov,58,3,t);Math.abs(r-this.camera.fov)>.01&&(this.camera.fov=r,this.camera.updateProjectionMatrix()),this.applyAircraftVisibility(e);return}if(this.mode===`cockpit`){this.cockpit.update(this.camera,e),this.applyAircraftVisibility(e),this.applyShake(t),this.applyStormBuffet(t,!0);return}this.updateAutoReturn(t),this.applyRig(e,t,!1)}}}resize(e,t){let n=yt(e,t);Math.abs(this.camera.aspect-n)<1e-6||(this.camera.aspect=n,this.camera.updateProjectionMatrix())}attachToScene(e){this.disposed||this.camera.parent!==e&&e.add(this.camera)}dispose(){if(this.disposed)return;this.disposed=!0,this.endPan();let e=this.canvas,t={capture:!0};e.removeEventListener(`pointerdown`,this.onPointerDown,t),e.removeEventListener(`lostpointercapture`,this.onLostPointerCapture,t),window.removeEventListener(`blur`,this.endPan),window.removeEventListener(`pointerup`,this.onPointerUp,t),window.removeEventListener(`pointercancel`,this.onPointerUp,t),window.removeEventListener(`pointermove`,this.onPointerMove,t),e.removeEventListener(`wheel`,this.onWheel),e.removeEventListener(`auxclick`,this.onAuxClick,t),e.removeEventListener(`mousedown`,this.onMouseDownBlock,t),this.cockpit.dispose(),this.obstacleSampler=null,this.camera.removeFromParent()}bumpInput(){this.cameraIdleSeconds=0}updateAutoReturn(e){if(!this.autoReturnEnabled||this.mode===`cockpit`||this.panPointer!==null||e<=0||(this.cameraIdleSeconds=Math.min(7.666666666666666,this.cameraIdleSeconds+e),this.cameraIdleSeconds<ut))return;let t=ct[this.mode],n=1-Math.exp(-1.35*e);this.yaw=kt(this.yaw,t.defaultYaw,n),this.pitch=d.lerp(this.pitch,t.defaultPitch,n),this.distance=d.lerp(this.distance,t.defaultDistance,n),Math.abs(Ot(this.yaw,t.defaultYaw))<.002&&Math.abs(this.pitch-t.defaultPitch)<.002&&Math.abs(this.distance-t.defaultDistance)<.02&&(this.yaw=t.defaultYaw,this.pitch=t.defaultPitch,this.distance=t.defaultDistance)}applyModeDefaults(e){let t=ct[e];this.camera.fov=t.fov,this.camera.updateProjectionMatrix(),this.yaw=t.defaultYaw,this.pitch=t.defaultPitch,this.distance=t.defaultDistance}aircraftHeading(e){return this.stableHeading=Be(e.displayOrientation,this.stableHeading),this.stableHeading}sphericalOffset(e,t,n,r){let i=Math.cos(n),a=Math.sin(n),o=Math.cos(t),s=Math.sin(t);e.set(s*i*r,a*r,-o*i*r)}applyRig(e,t,n){if(this.mode===`cockpit`||!Et(e.displayPosition)||!Dt(e.displayOrientation))return;ue(this.groundHeightCache);let r=ct[this.mode];!n&&t>0&&this.aircraftPositionReady&&(nt.subVectors(e.displayPosition,this.lastAircraftPosition),this.camera.position.add(nt),this.lookReady&&this.lookSmoothed.add(nt)),this.lastAircraftPosition.copy(e.displayPosition),this.aircraftPositionReady=!0;let i=Number.isFinite(e.speed)?Math.max(0,e.speed):0,a=d.clamp(i/ht.maxSpeed,0,1),o=a*a*(3-2*a);if(n||t<=0)this.speedJuice=o;else{let e=1-Math.exp(-3.2*t);this.speedJuice=d.lerp(this.speedJuice,o,e)}let s=this.speedJuice,c=Tt(this.speedFraming,this.distance,r.fov,r.maxLookLead,s,r.maxDist,this.speedFramingScale),l=this.mode===`chase`&&e.engineState.afterburnerActive?1:0;this.boostFraming=n||t<=0?l:d.damp(this.boostFraming,l,4,t),c.distance+=ht.boostChasePullback*this.boostFraming,c.lookLeadLimit*=d.lerp(1,ht.boostChaseLookLeadScale,this.boostFraming),x.copy(e.displayPosition),x.y+=1.2,this.camera.up.copy(T),this.sphericalOffset(y,this.yaw,this.pitch,c.distance);let u=r.yawOnly?this.aircraftHeading(e):0;r.yawOnly&&it.setFromAxisAngle(T,u);let f=r.yawOnly===!0&&Dt(e.displayOrientation),p=e.displayOrientation;if(f){if(this.smoothTurns){if(p=this.chasePose.copy(p).multiply(this.chaseRotation.setFromAxisAngle(this.nose.set(0,0,1),-.76*this.steeringLean)),this.nose.applyQuaternion(p),n||t<=0||!this.lookReady)this.chaseNose.copy(this.nose);else{let e=this.chaseNose.angleTo(this.nose),n=Math.min(.105,e*Math.exp(-t/.055));this.chaseRotation.setFromUnitVectors(this.nose,this.chaseNose),this.chaseRotation.slerp(rt,e>0?1-n/e:1),this.chaseNose.copy(this.nose).applyQuaternion(this.chaseRotation),p=this.chaseRotation.multiply(p)}}y.applyQuaternion(p),this.camera.up.copy(T).applyQuaternion(p)}else if(r.yawOnly)y.applyQuaternion(it);else if(this.mode===`orbit`){let r=this.aircraftHeading(e);if(!n&&t>0){let e=Ot(this.orbitHeading,r),n=this.smoothTurns?d.clamp(e,-3*t,3*t):e;r=this.orbitHeading+n,n!==0&&(at.subVectors(this.camera.position,x).applyAxisAngle(T,n),this.camera.position.copy(x).add(at),this.lookReady&&(at.subVectors(this.lookSmoothed,x).applyAxisAngle(T,n),this.lookSmoothed.copy(x).add(at)))}this.orbitHeading=r,y.applyAxisAngle(T,this.orbitHeading)}if(S.copy(x).add(y),this.resolveGroundOcclusion(x,S,S,t,n),n||t<=0||f)this.camera.position.copy(S);else{let e=1-Math.exp(-r.followStiffness*t);this.camera.position.lerp(S,e)}this.clampAboveGround(this.camera.position);let m=this.cameraEffectsEnabled&&!this.reducedMotion&&(this.shake>.002||this.boostSway>.001||this.stormSway>.001||this.stormTarget>.001||e.engineState.afterburnerActive);if(this.applyShake(t),this.applyBoostSway(e.engineState.afterburnerActive,t),this.applyStormBuffet(t,!1),m&&this.clampAboveGround(this.camera.position),r.yawOnly?(b.copy(r.lookOffset),b.z=d.lerp(b.z,ht.boostChaseLookOffsetZ,this.boostFraming),b.applyQuaternion(f?p:it)):b.copy(r.lookOffset),b.add(e.displayPosition),!f&&r.lookLead>0&&Et(e.velocity)&&(tt.copy(e.velocity).multiplyScalar(r.lookLead*(1+s*.4)),tt.y*=.35,tt.clampLength(0,c.lookLeadLimit),b.add(tt)),n||t<=0||!this.lookReady||f)this.lookSmoothed.copy(b),this.lookReady=!0;else{let e=1-Math.exp(-14*t);this.lookSmoothed.lerp(b,e)}this.camera.lookAt(this.lookSmoothed);let h=f||this.reducedMotion||!this.cameraEffectsEnabled||this.mode===`orbit`?0:xt(St(e.displayOrientation,Math.PI),this.externalBank,pt);this.externalBank=n||t<=0?h:d.damp(this.externalBank,h,mt,t),this.camera.rotateZ(this.externalBank),Math.abs(this.camera.fov-c.fov)>.05&&(this.camera.fov=c.fov,this.camera.updateProjectionMatrix()),this.applyAircraftVisibility(e)}resolveGroundOcclusion(e,t,n,r,i){n.copy(t),C.subVectors(t,e);let a=bt(C.length(),this.renderQuality);for(let t=1;t<=a;t++){let r=t/a;w.copy(e).addScaledVector(C,r);let i=fe(w.x,w.z,this.groundClearance,this.groundHeightCache),o=this.obstacleSampler?.(w.x,w.y,w.z)===!0;if(w.y>=i&&!o)continue;let s=Math.max(.06,(t-1.25)/a);n.copy(e).addScaledVector(C,s),n.y=Math.max(n.y,fe(n.x,n.z,this.groundClearance,this.groundHeightCache));break}let o=1.5;C.subVectors(n,e);let s=C.length();if(s<o&&s>1e-6){C.multiplyScalar(o/s),n.copy(e).add(C);let t=fe(n.x,n.z,this.groundClearance,this.groundHeightCache);n.y<t&&(n.y=t)}C.subVectors(n,e);let c=C.length();if(!Number.isFinite(c)||c<=1e-6)return;if(i||r<=0||!this.occlusionReady)this.occlusionDistance=c,this.occlusionReady=!0;else if(c<this.occlusionDistance)this.occlusionDistance=c;else{let e=1-Math.exp(-6*r);this.occlusionDistance=d.lerp(this.occlusionDistance,c,e)}if(this.occlusionDistance>=c)return;n.copy(e).addScaledVector(C,this.occlusionDistance/c);let l=fe(n.x,n.z,this.groundClearance,this.groundHeightCache);n.y<l&&(n.y=l)}clampAboveGround(e){let t=fe(e.x,e.z,this.groundClearance,this.groundHeightCache);e.y<t&&(e.y=t)}applyShake(e){if(this.reducedMotion||!this.cameraEffectsEnabled){this.shake=0;return}if(this.shake<=.002){this.shake=0;return}this.shakePhase=(this.shakePhase+Math.max(e,.008)*28)%(Math.PI*2);let t=Ct(this.shakeOffset,this.shakePhase,this.shake);this.camera.position.x+=t.x,this.camera.position.y+=t.y,this.camera.position.z+=t.z,this.shake*=Math.exp(-7*Math.max(e,.008))}applyBoostSway(e,t){if(this.reducedMotion||!this.cameraEffectsEnabled){this.boostSway=0;return}let n=+!!e;if(this.boostSway=t<=0?n:d.damp(this.boostSway,n,7,t),this.boostSway<=.001)return;this.boostPhase=(this.boostPhase+Math.max(t,.008)*18)%(Math.PI*2);let r=wt(this.boostOffset,this.boostPhase,this.boostSway);this.camera.position.x+=r.x,this.camera.position.y+=r.y,this.camera.position.z+=r.z}applyStormBuffet(e,t){if(this.reducedMotion||!this.cameraEffectsEnabled){this.stormSway=0,this.stormTarget=0;return}let n=$e(t,this.renderQuality===`low`),r=this.stormTarget*n;if(this.stormSway=e<=0?r:d.damp(this.stormSway,r,5.5,e),this.stormSway<=.001){this.stormSway=0;return}this.stormPhase=(this.stormPhase+Math.max(e,.008)*(9+this.stormSway*7))%(Math.PI*2);let i=et(this.stormOffset,this.stormPhase,this.stormSway);this.camera.position.x+=i.x,this.camera.position.y+=i.y,this.camera.position.z+=i.z}applyAircraftVisibility(e){if(e.status===`crashed`){e.mesh.visible=!1;return}e.mesh.visible=this.mode!==`cockpit`}bindInput(e){let t={capture:!0};e.addEventListener(`pointerdown`,this.onPointerDown,t),e.addEventListener(`lostpointercapture`,this.onLostPointerCapture,t),window.addEventListener(`blur`,this.endPan),window.addEventListener(`pointerup`,this.onPointerUp,t),window.addEventListener(`pointercancel`,this.onPointerUp,t),window.addEventListener(`pointermove`,this.onPointerMove,t),e.addEventListener(`wheel`,this.onWheel,{passive:!1}),e.addEventListener(`auxclick`,this.onAuxClick,t),e.addEventListener(`mousedown`,this.onMouseDownBlock,t)}onMouseDownBlock=e=>{e.button===1&&e.preventDefault()};onAuxClick=e=>{e.button===1&&(e.preventDefault(),e.stopPropagation())};onPointerDown=e=>{if(!(this.crashShot||this.panPointer!==null)&&e.button===1){e.preventDefault(),e.stopPropagation(),this.panPointer=e.pointerId,this.lastX=e.clientX,this.lastY=e.clientY,this.canvas.style.cursor=`grabbing`;try{this.canvas.setPointerCapture(e.pointerId)}catch{}this.bumpInput()}};endPan=()=>{let e=this.panPointer;if(e!==null){this.panPointer=null,this.canvas.style.cursor=`crosshair`;try{this.canvas.hasPointerCapture(e)&&this.canvas.releasePointerCapture(e)}catch{}}};onLostPointerCapture=e=>{e.pointerId===this.panPointer&&this.endPan()};onPointerUp=e=>{e.pointerId===this.panPointer&&(e.type===`pointercancel`||e.button===1||!(e.buttons&4))&&this.endPan()};onPointerMove=e=>{if(this.crashShot||e.pointerId!==this.panPointer)return;if(!(e.buttons&4)){this.endPan();return}let t=e.clientX-this.lastX,n=e.clientY-this.lastY;this.lastX=e.clientX,this.lastY=e.clientY,(t!==0||n!==0)&&this.mode!==`cockpit`&&(this.yaw+=t*this.lookSensitivityValue,this.yaw=d.euclideanModulo(this.yaw+Math.PI,Math.PI*2)-Math.PI,this.pitch=d.clamp(this.pitch+n*this.lookSensitivityValue,-lt,lt),this.bumpInput())};onWheel=e=>{if(e.preventDefault(),this.crashShot||this.mode===`cockpit`)return;let t=ct[this.mode],n=Math.exp(e.deltaY*.0012);this.distance=d.clamp(this.distance*n,t.minDist,t.maxDist),this.bumpInput()}};function yt(e,t){return(Number.isFinite(e)&&e>0?e:1)/(Number.isFinite(t)&&t>0?t:1)}function bt(e,t=`balanced`){let n=Number.isFinite(e)?Math.max(0,e):1/0;return Ye(t)===`low`?n<=10?4:n<=22?5:6:n<=10?6:n<=22?8:10}function xt(e,t,n=pt){if(!Number.isFinite(e))return 0;let r=Math.max(0,n);return Math.abs(e)>Math.PI/2&&t!==0&&Math.sign(t)!==Math.sign(e)?Math.sign(t)*r:d.clamp(e,-r,r)}function St(e,t=pt){if(!Dt(e))return 0;ot.copy(e).invert(),st.set(0,1,0).applyQuaternion(ot);let n=Math.atan2(-st.x,st.y),r=Number.isFinite(t)?Math.max(0,t):pt;return d.clamp(Number.isFinite(n)?n:0,-r,r)}function Ct(e,t,n){let r=Number.isFinite(t)?t:0,i=(Number.isFinite(n)?Math.max(0,n):0)**2;return i===0?(e.x=0,e.y=0,e.z=0,e):(e.x=(Math.sin(r*1.7)*.72+Math.sin(r*3.1+1.2)*.28)*2.4*i,e.y=(Math.sin(r*2.1+.7)*.75+Math.sin(r*4.3)*.25)*1.6*i,e.z=(Math.cos(r*1.9+2)*.72+Math.sin(r*3.7-.8)*.28)*2.4*i,e)}function wt(e,t,n){let r=Number.isFinite(t)?t:0,i=Math.min(1,Math.max(0,Number.isFinite(n)?n:0));return i===0?(e.x=0,e.y=0,e.z=0,e):(e.x=(Math.sin(r*1.6)*.7+Math.sin(r*2.9+.8)*.3)*.028*i,e.y=(Math.sin(r*2.2+.4)*.72+Math.sin(r*3.7)*.28)*.016*i,e.z=(Math.cos(r*1.4+1.1)*.7+Math.sin(r*3.2-.5)*.3)*.035*i,e)}function Tt(e,t,n,r,i,a=1/0,o=1){let s=Number.isFinite(t)?Math.max(0,t):17,c=Number.isFinite(n)?n:60,l=Number.isFinite(r)?Math.max(0,r):10,u=Number.isFinite(a)&&a>0?a:1/0,f=(Number.isFinite(i)?d.clamp(i,0,1):0)*(Number.isFinite(o)?d.clamp(o,0,1.5):1);return e.distance=Math.min(u,s*(1+f*ft)),e.fov=c+f*dt,e.lookLeadLimit=d.lerp(l*.45,l,d.clamp(f,0,1)),e}function Et(e){return Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.z)}function Dt(e){return Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.z)&&Number.isFinite(e.w)}function Ot(e,t){return d.euclideanModulo(t-e+Math.PI,Math.PI*2)-Math.PI}function kt(e,t,n){return e+Ot(e,t)*n}var E={Hull:0,Glass:1,Wing:2,Tail:3,Fin:4,Fairing:5,Collar:6};function At(){return new f({side:2,uniforms:{habitatKey:{value:new a(0,0,0,-1)},pattern:{value:0},pearl:{value:new _(.833,.884,.94)},carbon:{value:new _(.035,.058,.105)},slate:{value:new _(.245,.31,.393)},flare:{value:new _(1.04,.283,.054)},amber:{value:new _(1.14,.685,.124)}},vertexShader:`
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
      }`,fragmentShader:jt})}var jt=`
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
  if(region<${E.Glass}.0-.5){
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
  }else if(region<${E.Wing}.0-.5){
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
  }else if(region<${E.Fin}.0-.5){
    bool wing=region<${E.Tail}.0-.5;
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
  }else if(region<${E.Fairing}.0-.5){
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
  }else if(region<${E.Collar}.0-.5){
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
        // Taper the stripe to a point ahead of the canopy and aft of the deck.
        float width=.78-.17*smoothstep(.1,1.6,z)-.61*smoothstep(3.55,6.3,z)-.49*smoothstep(2.7,4.65,-z);
        // Close all three bands before the V-shaped deck seam.
        float across=max(x,width-z-4.19+1.08*x);
        float edge=across-width;
        if(edge<0.){
          paint=carbon;
          float stripe=across-.62*width;
          if(stripe<0.)paint=flare;
          paint=mix(paint,amber,band(across-.81*width,.045*width));
          if(z<.55 && stripe<0.){
            float arrow=z+1.34*abs(x);
            paint=mix(paint,carbon,band(arrow+2.1,.105));
            paint=mix(paint,amber,band(arrow+2.43,.065));
          }
        }
      }
      if(pattern==2){
        float split=abs(x-.32)+.21*abs(z+1.9);
        paint=mix(paint,p.x<0.?carbon:flare,band(split,.255));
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
      if(pattern==7 && z<.3){
        float crest=abs(z+1.94+1.7*x)+.53*x;
        paint=mix(paint,carbon,band(crest,.68));
        paint=mix(paint,flare,band(crest,.44));
        paint=mix(paint,amber,band(crest,.1));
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
      if(pattern==9){
        float wave=z+1.97-.31*sin(p.x*4.);
        float taper=1.-smoothstep(.31,.94,x);
        paint=mix(paint,carbon,band(wave,.63*taper));
        paint=mix(paint,flare,band(wave,.32*taper));
        paint=mix(paint,amber,band(wave+.48*taper,.042*taper));
      }
      if(pattern==10){
        float hex=max(x,.5*x+.866*abs(z+1.97));
        paint=mix(paint,carbon,band(hex,.68));
        paint=mix(paint,amber,band(hex-.55,.046));
        paint=mix(paint,flare,band(hex,.38));
      }
      if(pattern==11){
        float bolt=z+1.95;
        float offset=p.x-.58*bolt+clamp(3.*bolt,-.36,.36);
        float width=max(0.,1.-abs(bolt)*.85);
        paint=mix(paint,carbon,band(offset,.49*width));
        paint=mix(paint,flare,band(offset,.31*width));
      }
      if(pattern==12){
        vec2 moon=vec2(p.x,z+1.94);
        paint=mix(paint,carbon,band(length(moon),.79));
        paint=mix(paint,amber,band(length(moon)-.68,.037));
        paint=mix(paint,flare,band(length(moon),.56));
        paint=mix(paint,carbon,band(length(moon-vec2(.18,.12)),.39));
      }
      if(pattern==3 && z< -2.2+.57*x && z>=-4.3+.54*x)paint=carbon;
    }else if(region>1.5 && region<4.5){
      bool wing=region<2.5, fin=region>3.5;
      float d=fin?u-.35*v:(wing?x-.43*z-4.65:x-.48*(z+4.)-3.25);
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
        // Mirrored arcs sweep across both wings and repeat on the fins.
        float arc=fin?u-1.52+.46*v:(wing?z+1.8+.24*(x-3.45)*(x-3.45):z+4.9+.2*(x-2.7)*(x-2.7));
        float scale=wing?1.:.59;
        arc/=scale;
        paint=mix(carbon,slate,smoothstep(-1.6,1.6,arc));
        paint=mix(paint,pearl,band(arc,.88));
        paint=mix(paint,flare,band(arc-.17,.48));
        paint=mix(paint,amber,band(arc+.52,.061));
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
        vec2 ray=fin?vec2(u+.15,v+.25):(wing?vec2(x-1.62,z+3.3):vec2(x-.95,z+6.28));
        float phase=atan(ray.y,ray.x)*(wing?8.:5.);
        float fan=cos(phase);
        paint=mix(carbon,flare,smoothstep(-.14,.04,fan));
        paint=mix(paint,pearl,smoothstep(.54,.68,fan));
        paint=mix(paint,amber,band(fan+.75,.105));
        if(v<.14)paint=mix(paint,slate,.53);
        if(v>.94)paint=carbon;
      }else if(pattern==7){
        // Three overlapping, tapered flight feathers with contrasting tips.
        float span=fin?u-.64:(wing?x-2.14:x-1.33);
        float t=span/(fin?1.96:(wing?4.34:2.68));
        float sweep=v-.29*t;
        paint=mix(pearl,slate,smoothstep(.4,1.,t));
        for(int i=0;i<3;i++){
          float base=float(i)*.255;
          float plume=sweep-base;
          float width=.21*clamp(1.3-t*1.47+.12*float(i),0.,1.);
          if(plume>0. && plume<width){
            paint=carbon;
            if(plume<width*.67)paint=i==1?amber:flare;
          }
        }
        if(t>.76+.18*v)paint=carbon;
        paint=mix(paint,flare,band(t-.76-.18*v,.026));
      }else if(pattern==8){
        // One long, closed ribbon per foil. The pigment ends inboard
        // rather than being cut off by the shape of the wing or fin.
        float span=fin?(u-.38)/2.24:(wing?(x-1.92)/4.45:(x-1.23)/2.73);
        float t=clamp(span,0.,1.);
        float taper=smoothstep(.0,.21,t)*(1.-smoothstep(.71,1.,t));
        float sweep=v-.32-.345*t-.067*sin(3.141593*t);
        float width=(wing?.25:.209)*(1.-.28*t)*taper;
        paint=mix(pearl,slate,.17+.34*smoothstep(.27,1.,t));
        if(v<.126||v>.936)paint=mix(paint,carbon,.68);
        paint=mix(paint,carbon,band(sweep,width));
        paint=mix(paint,flare,band(sweep+.024,width*.54));
        paint=mix(paint,amber,band(sweep-width*.78,.018*taper));
      }else if(pattern>=9){
        float t=fin?(u-.38)/2.24:(wing?(x-1.92)/4.45:(x-1.23)/2.73);
        if(pattern==9){
          float wave=v-.48-.21*sin(t*6.28-.65);
          paint=mix(carbon,pearl,smoothstep(-.1,.1,wave));
          paint=mix(paint,slate,band(wave+.13,.21));
          paint=mix(paint,flare,band(wave,.13));
          paint=mix(paint,amber,band(wave-.19,.019));
        }else if(pattern==10){
          // Nearest cell in two interleaved grids of hexagons.
          vec2 point=fin?vec2(u,1.8*v):vec2(x,z);
          point*=wing?1.42:1.97;
          vec2 unit=vec2(1.,1.732);
          vec2 a=mod(point,unit)-unit*.5;
          vec2 b=mod(point+unit*.5,unit)-unit*.5;
          vec2 cell=abs(dot(a,a)<dot(b,b)?a:b);
          float hex=max(cell.x,dot(cell,vec2(.5,.866)));
          vec3 tile=mix(slate,flare,smoothstep(.12,.72,t));
          paint=mix(carbon,tile,band(hex,.426));
          paint=mix(paint,amber,band(hex-.355,.025)*smoothstep(.2,.68,t));
          if(v<.11||v>.92)paint=carbon;
        }else if(pattern==11){
          float bolt=v-.51-.99*(t-.5)+clamp(4.6*(t-.51),-.28,.28);
          paint=bolt<0.?carbon:pearl;
          paint=mix(paint,flare,band(bolt,.156));
          paint=mix(paint,amber,band(bolt+.21,.021));
        }else{
          // Concentric wing insignia, repeated on a smaller scale aft.
          vec2 center=fin?vec2(t-.5,v-.5):(wing?vec2(x-4.,z+1.57):vec2(x-2.63,z+4.96));
          float r=length(center)/(fin?.33:(wing?.88:.53));
          paint=mix(carbon,slate,smoothstep(.35,.92,v));
          paint=mix(paint,flare,band(v-.51,.084));
          paint=mix(paint,carbon,band(r,1.16));
          paint=mix(paint,pearl,band(r,1.));
          paint=mix(paint,carbon,band(r,.79));
          paint=mix(paint,amber,band(r-.61,.053));
          paint=mix(paint,flare,band(r,.43));
        }
      }else{
        paint=wing?pearl:flare;
        if(wing && v<.28)paint=slate;
        if(wing && x>5.7)paint=carbon;
        if(!wing && d>(fin?1.84:.88))paint=carbon;
        paint=mix(paint,amber,band(wing?x-5.67:d-(fin?1.79:.83),.05));
      }
    }
  }
  float light=.585+.178*N.y+.28*direct*max(0.,dot(N,key));
  vec3 c=mix(paint*light,horizon(R),gloss+.237*fres);
  c+=gleam*(.17*pow(sun,25.)+.43*pow(sun,192.))*direct;
  gl_FragColor=vec4(skyFill(c,direct)*shade*(1.-.34*seam)+emission,1.);
}`;function Mt(){let e=[],t=[],n=[],r=[];function i(i,a,o=!1){let s=a[0].length;for(let[c,l]of a.entries()){let a=n.length;for(let[u,[d,f,p,m,h]]of l.entries()){if(e.push(d,f,p),t.push(m,h),n.push(i),!c)continue;let l=a+u,g=a+(u+1)%s;o?r.push(l,g,l-s,g,g-s,l-s):r.push(l,l-s,g,g,l-s,g-s)}}}let a=[[0,1],[.22,.972],[.39,.842],[.54,.63],[.61,.566],[.71,.51],[.93,.18],[.99,.07],[1,0],[.97,-.055],[.74,-.22],[.68,-.32],[.57,-.69],[.45,-.87],[.24,-.98],[0,-1]];i(E.Hull,[[-5.75,.76,.76,0,-.76],[-5.36,.92,.86,.02,-.83],[-4.9,1.21,.92,.02,-.87],[-4.25,1.68,.985,.035,-.91],[-3.44,2.02,.974,.055,-.96],[-2.58,2.29,1.035,.093,-1.03],[-1.33,2.34,1.105,.12,-1.09],[-.1,2.19,1.2,.17,-1.115],[.85,1.98,1.21,.205,-1.1],[1.64,1.22,1.11,.23,-1.05],[2.28,1.014,.98,.23,-.98],[2.96,.97,.895,.19,-.76],[3.65,.92,.801,.16,-.64],[4.27,.817,.71,.128,-.535],[4.89,.704,.59,.099,-.445],[5.59,.568,.45,.068,-.34],[6.39,.392,.295,.046,-.218],[7.09,.216,.166,.03,-.109],[7.5,.094,.086,.022,-.038],[7.63,0,.02,.02,.02]].map(([e,t,n,r,i])=>{let o=d.smoothstep(-e,3.1,5.65),s=d.smoothstep(e,.45,3.85),c=a.map(([a,c])=>{let l=Math.atan2(a,c),u=c>0?.56*Math.sqrt(1-a*a)+.44*c:c,f=c<0?d.lerp(a,.82*Math.sqrt(1-c*c)+.18*a,s):a,p=d.lerp(f,Math.sin(l),o),m=d.lerp(d.lerp(c,u,s),Math.cos(l),o);return[t*p,r+m*(m>0?n-r:r-i),e,p,m]});return c.concat(c.slice(1,-1).reverse().map(([e,t,n,r,i])=>[-e,t,n,r,i]))})),i(E.Glass,[[.19,.32,1.154,.977,.87],[.56,.509,1.232,.908,.72],[.92,.632,1.315,.828,.595],[1.32,.723,1.412,.799,.504],[1.82,.773,1.484,.781,.45],[2.15,.783,1.493,.756,.408],[2.61,.765,1.447,.726,.389],[3.06,.705,1.322,.699,.38],[3.55,.625,1.139,.671,.353],[4.02,.493,.943,.638,.325],[4.48,.32,.767,.589,.3],[4.98,.132,.55,.477,.281]].map(([e,t,n,r,i])=>Array.from({length:28},(a,o)=>{let s=o*Math.PI/14,c=Math.cos(s),l=c>0?c*(1.18-.18*c)*(n-r)*.865:c*(r-i);return[t*Math.sin(s),r+l,e,Math.sin(s),c]})));let o=[[0,0],[.018,.252],[.218,.68],[.58,1],[.85,.88],[.982,.29],[1,0],[.984,-.26],[.79,-.67],[.33,-.59],[.024,-.16]];for(let e of[-1,1]){function t(t,n,r=0,a=0){let s=Math.cos(a),c=Math.sin(a);i(t,n.map(([t,n,i,a,l])=>o.map(([o,u])=>{let d=a*u+l;return[e*(r+t*s-d*c),t*c+d*s,n+(i-n)*o,t,o]})),e<0)}t(E.Wing,[[.74,-3.61,1.64,.43,.12],[1.44,-3.42,1.67,.413,.15],[1.85,-3.21,1.72,.359,.134],[2.38,-2.842,1.541,.265,.101],[2.74,-2.783,1.219,.229,.058],[4.94,-3.405,-.767,.12,-.149],[5.89,-3.68,-1.62,.086,-.197],[6.33,-3.48,-2.115,.068,-.129],[6.46,-3.364,-2.318,.045,-.069],[6.48,-3.331,-2.35,0,-.061]]),t(E.Tail,[[.76,-5.31,-3.22,.212,-.014],[1.39,-5.8,-3.32,.188,-.042],[2.08,-6.17,-3.35,.14,-.103],[3.48,-6.49,-4.91,.085,-.362],[3.98,-6.23,-5.48,.059,-.432],[4.01,-6.2,-5.519,0,-.441]]),t(E.Fin,[[.01,-5.22,-1.26,.357,0],[.41,-5.38,-1.8,.296,0],[.676,-5.35,-2.315,.168,0],[.95,-5.345,-2.91,.13,0],[2.48,-6.06,-4.56,.069,.139],[2.69,-5.89,-4.79,.058,.165],[2.71,-5.87,-4.822,0,.17]],1.375,1.014);let n=[[-1,.05],[-.87,.515],[-.51,.836],[-.25,.983],[.21,1],[.52,.922],[.92,.58],[1,.456],[1,.34],[.863,-.105],[.668,-.71],[.54,-.865],[.23,-1],[-.38,-.91],[-.73,-.63],[-.89,-.39]];i(E.Fairing,[[-5.747,1.526,.125,0,0,0,0],[-5.644,1.523,.108,.165,.116,0,0],[-5.28,1.52,.119,.374,.272,0,0],[-4.41,1.49,.125,.529,.492,0,0],[-3.42,1.47,.11,.682,.639,0,0],[-2.37,1.432,.053,.78,.744,0,0],[-1.31,1.41,-.024,.81,.827,0,0],[-.34,1.39,-.088,.773,.896,0,0],[.59,1.36,-.042,.686,.869,0,0],[1.5,1.318,.02,.609,.642,.135,0],[2.215,1.27,.018,.536,.492,.341,0],[2.299,1.27,.018,.526,.476,.342,0],[2.335,1.27,.018,.426,.344,.276,1],[2.12,1.3,.018,.277,.301,.16,1],[2.03,1.3,.018,0,0,0,1]].map(([t,r,i,a,o,s,c])=>n.map(([n,l])=>{let u=n<0?a*(1-.32*d.smoothstep(t,1.5,2.08)):a;return[e*(r+u*n),i+o*l,t+s*(l-n*.32),n,l+c*8]})),e<0)}i(E.Collar,[[-6.39,.604],[-6.4,.668],[-6.294,.711],[-5.94,.793],[-5.905,.788],[-5.88,.761],[-5.83,.763],[-5.78,.812],[-5.48,.859],[-5.44,.79]].map(([e,t])=>Array.from({length:54},(n,r)=>{let i=r*Math.PI/27,a=t-(r%3==0&&e<-5.93&&t>.64?.022:0);return[a*Math.sin(i),a*Math.cos(i),e,r/54,0]})));let s=new m;return s.setAttribute(`position`,new ee(e,3)),s.setAttribute(`uv`,new ee(t,2)),s.setAttribute(`part`,new ee(n,1)),s.setIndex(r),s.computeVertexNormals(),s}function Nt(){let e=new te;e.scale.z=pe;let t=new r(Mt(),At());t.name=`Exterior`,e.add(t);let n={value:0},i={value:0},a=new r(new ie(.65,64),new f({side:2,uniforms:{heat:n,time:i},vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 q;uniform float heat,time;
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
      }`}));a.position.z=-6.38,e.add(a);let o=new r(new ae(2.65,2.65,1).translate(0,0,-.5),new f({transparent:!0,depthWrite:!1,blending:2,uniforms:{heat:n,time:i},vertexShader:`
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
        }`}));return o.position.z=-6.4,e.add(o),{finish:t.material,shell:t,mesh:e,position:e.position,displayPosition:e.position,orientation:e.quaternion,displayOrientation:e.quaternion,velocity:new _,status:`flying`,engineState:{afterburnerActive:!1},get speed(){return this.velocity.length()},animate(e,t=!1,r=198){let a=e-i.value,s=t?1:d.clamp((this.speed-r)/(r===198?84:r),0,1)*.5;n.value=a<0||e===0?0:d.damp(n.value,s,t?13:7,a),i.value=e,o.scale.z=(3.05+n.value*2.37)*(.98+.02*Math.sin(e*29))}}}function Pt(e,t=!1){return e===`classic`?`inlet`:e===`v2`||e===`flat`||t?`archipelago`:e===`constant`?`constant-cylinder`:`variable-cylinder`}var Ft=`modulepreload`,It=function(e,t){return new URL(e,t).href},Lt={},Rt=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e=document.getElementsByTagName(`link`),i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);function o(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}function s(e){return import.meta.resolve?import.meta.resolve(e):new URL(e,import.meta.url).href}r=o(t.map(t=>{if(t=It(t,n),t=s(t),t in Lt)return;Lt[t]=!0;let r=t.endsWith(`.css`);for(let n=e.length-1;n>=0;n--){let i=e[n];if(i.href===t&&(!r||i.rel===`stylesheet`))return}let i=document.createElement(`link`);if(i.rel=r?`stylesheet`:Ft,r||(i.as=`script`),i.crossOrigin=``,i.href=t,a&&i.setAttribute(`nonce`,a),document.head.appendChild(i),r)return new Promise((e,n)=>{i.addEventListener(`load`,e),i.addEventListener(`error`,()=>n(Error(`Unable to preload CSS for ${t}`)))})}))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})},D=e=>document.getElementById(e),O=new URLSearchParams(location.search),zt=Pt(O.get(`terrain`),!1),Bt=zt===`variable-cylinder`,k=Bt||zt===`constant-cylinder`,Vt=Bt&&O.get(`preview`)===`variable-cylinder`,Ht=Vt?`Variable cylinder preview`:`Random World`;document.title=`Blackout · `+Ht;var Ut=k&&O.get(`quality`)===`low`,A=k?ge.cruise:Se,j=k?ve(O.get(`seed`)):void 0,Wt=`blackout.view-scale`,M=Ut;try{k&&!Ut&&(M=localStorage.getItem(Wt)===`reduced`)}catch{}D(`stage`).textContent=`Preparing `+Ht,D(`flight-world-label`).textContent=Vt?`Variable cylinder · preview`:Ht;var Gt=k?Rt(Bt?()=>import(`./cylinderTubePreviewWorld-CEqGqxiy.js`):()=>import(`./cylinderWorld-BmcTYDhC.js`),__vite__mapDeps([0,1,2,3,4,5,6]),import.meta.url):null;Gt?.catch(()=>{}),await new Promise(e=>requestAnimationFrame(()=>requestAnimationFrame(()=>e())));var N=document.querySelector(`canvas`);function Kt(e,t,n){D(`loading`).dataset.loadError=``,D(`stage`).textContent=e;let r=D(`loading-help`);r.textContent=t,r.hidden=!1;let i=D(`loading-retry`);throw i.hidden=!1,i.onclick=()=>location.reload(),i.focus(),n}function qt(){try{return new oe({canvas:N,antialias:!Ut})}catch(e){return Kt(`3D graphics unavailable`,`This browser couldn’t start 3D graphics. Reload to try again, or use a browser where WebGL 2 is available.`,e)}}var P=qt();function Jt(e){return e.catch(e=>{try{P.dispose()}catch{}return Kt(`Flight files couldn’t load`,`Reload Blackout to try fetching the flight files again.`,e)})}var F=new t,I=new vt(N);I.attachToScene(F);var Yt=zt===`archipelago`;I.camera.far=k?ye:Yt?26e4:85e3,I.camera.updateProjectionMatrix();var Xt=k?null:await Jt(Promise.all([Rt(()=>import(`./flightWorld-Ok83HyGo.js`),__vite__mapDeps([7,1,2,8,6]),import.meta.url),Yt?Rt(()=>import(`./archipelagoArt-Bn8V1nEx.js`),__vite__mapDeps([9,1,5,8]),import.meta.url):null,Yt?null:Rt(()=>import(`./surfaces-2lJoCH6p.js`),[],import.meta.url)])),L=Xt?.[1]??null,Zt=Xt?.[2]??null,R=L?.createTerrainAtlas(),Qt=L?.createTerrainStream(),z=Gt?(await Jt(Gt)).createCylinderWorld(F,j,O.get(`cylinderWorkers`)!==`off`,Ut):null,B=Bt&&z&&`prime`in z?z:null;function $t(e,t){(e===0||e%4==0||e===t)&&!D(`loading`).hasAttribute(`data-waiting-for-graphics`)&&(D(`stage`).textContent=`Preparing terrain · `+e+`/`+t)}B&&await Jt(B.prime($t));var en=Xt?.[0].createFlightWorld(F,void 0,{landmarks:O.get(`landmarks`)===`1`,field:Qt?.createWorld??L?.createArchipelago,createGrid:R?.createGrid})??null,V=z?.world??en,tn=L?.daylight(V.seed),{terrain:H}=V,nn=en?.updateSites,U=je(F);(Yt||k)&&(U.camera.far=I.camera.far,U.camera.updateProjectionMatrix());var W=Nt(),G=Ae(W.finish),rn=W.finish.uniforms.habitatKey.value;F.add(W.mesh),F.add(new p(16771806,14654344,1.95));var an=new ne(16764554,3);an.position.set(-5,4,7),F.add(an),k||(F.fog=new re(16762779,56e-5));var on=!0,sn=!1,cn=!1,K=P.getContext().isContextLost(),ln=document.hasFocus();function q(){!cn||sn||K||(sn=!0,requestAnimationFrame(e=>{sn=!1,wr(e)}))}var un=-1,dn=-1,fn=0;function pn(e=!1){if(K)return;let t=innerWidth,n=innerHeight,r=Math.min(devicePixelRatio,M?.82:1.5);!e&&t===un&&n===dn&&r===fn||(un=t,dn=n,fn=r,on=!0,P.setDrawingBufferSize(t,n,r),I.resize(t,n),U.resize(I.camera.aspect),q())}pn(),window.addEventListener(`resize`,()=>pn());function mn(){let e=new Uint8Array(65536),t=73;for(let n=0;n<e.length;n++)t=Math.imul(t,1664525)+1013904223>>>0,e[n]=t>>>24;let r=new h(e,256,256,s);return r.wrapS=r.wrapT=u,r.magFilter=n,r.minFilter=ce,r.generateMipmaps=!0,r.needsUpdate=!0,r}var hn=k?null:mn(),gn={value:0},_n={value:new o},vn=L?.atlasVertex??`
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
}`;function yn(e,t,n={},i=0){let a=new r(e,new f({uniforms:{grain:{value:hn},clock:gn,focus:_n,spacing:{value:i},...tn?.uniforms,...L?.paintUniforms,...R?.layers.get(i)},defines:L?{...n,ARCHIPELAGO:1}:n,vertexShader:vn,side:2,fragmentShader:`
      varying vec3 world, slope;
      varying float elevation;
      varying vec3 province;
      uniform sampler2D grain;
      uniform float clock;
      float noiseAt(vec2 p){return texture2D(grain,p/256.).r-.5;}
      ${L?.paintFragment??``}
      ${L?.atmosphere??Zt?.inletAtmosphere??``}
        ${t}
      }`}));return F.add(a),a}var bn=k?void 0:yn(new i(3400,48,24),L?.skyShader??`
  vec3 col=mix(horizon,vec3(.17,.37,.62),smoothstep(-.05,.52,ray.y));
  col+=vec3(.6,.36,.13)*pow(glow,155.);
  col=mix(col,vec3(1.,.996,.85),smoothstep(.9991,.9993,glow));
  gl_FragColor=vec4(col,1.);
`);bn&&(bn.material.depthWrite=!1,bn.renderOrder=-2);var xn=z?null:void 0,Sn=z?void 0:null,Cn=(en?.grids??[]).map(e=>{let t=e.step;xn?.watch(e.geo);let n=yn(e.geo,L?.rockShader??Zt.rockShader,{GRID:1},t),r=yn(e.geo,L?.waterShader??Zt.waterShader,{GRID:1,RIVER:1},t);return n.frustumCulled=r.frustumCulled=!1,(t,i)=>{e.update(t,i)&&(r.visible=e.geo.userData.wet,n.visible=e.geo.userData.dry)}}),J=new Set;function wn(){if(z)return z.launch();let e=xe();return e.y=V.launchY,e}var Y=wn(),X=`ready`,Tn=performance.now(),En=null,Dn=!1,On=!1,kn=null,An,jn=document.querySelector(`dialog`),Mn=D(`plan`),Nn=D(`panel`),Z=D(`play`),Q=Fe(D(`flight-sound`)),Pn=D(`view-scale`);function Fn(){Pn.textContent=`Screen detail · `+(M?`Reduced`:`Standard`),Pn.setAttribute(`aria-pressed`,String(M))}k&&(D(`view-quality-line`).hidden=!1,Fn(),Pn.addEventListener(`click`,()=>{M=!M;try{localStorage.setItem(Wt,M?`reduced`:`standard`)}catch{}Fn(),pn()}));var In=`A/D turn left and right. W/S pitch. Q/E roll. Shallow banks ease level after `+be+` seconds.`;if(Vt){let e=document.createElement(`button`);e.type=`button`,e.id=`exit-tube-preview`,e.textContent=`Exit cylinder preview`,e.onclick=()=>{let e=new URL(location.href);for(let t of[`preview`,`previewStats`,`tileBuild`,`shape`])e.searchParams.delete(t);e.searchParams.set(`terrain`,`constant`),location.assign(e.href)},D(`home`).after(e)}D(`goal`).textContent=In;var Ln=D(`hud`),Rn=D(`dial`);function zn(e){let t;return n=>{n!==t&&(t=n,e.textContent=String(n))}}var Bn=z?.flight.model===`habitat`;I.smoothTurns=Bn;var Vn=Bn?11e3:k?ge.nitroMax:he,Hn=zn(D(`agl`)),Un=zn(D(`velocity`)),Wn=zn(D(`drive`)),Gn=zn(D(`status`));if(k){let e=Rn.querySelectorAll(`.ticks span`);e[1].textContent=String(Vn/2),e[2].textContent=String(Vn)}var Kn=``,qn=NaN,Jn,Yn=()=>Math.round(Y.speed),Xn=(e=H.agl(Y.x,Y.y,Y.z))=>Math.round(Math.max(0,e));if(B&&O.get(`previewStats`)===`1`){let e=B.snapshot;Object.assign(window,{blackoutTubePreview:{snapshot:()=>({...e(),phase:X,camera:I.mode,station:Y.z,arc:Y.x,elevation:Y.y,clearance:H.agl(Y.x,Y.y,Y.z),speed:Y.speed,worldSpeed:Y.speed*(B.flight.travelScale??1),time:Y.time,direction:Y.direction.toArray(),impact:Y.impact?{height:Y.impact.point.y,drawnHeight:H.surface(Y.impact.point.x,Y.impact.point.z),water:Y.impact.water}:null})}})}var Zn=D(`reserve`),Qn=zn(Zn),$n=Rn.querySelector(`.liquid`),er=-1;Bn?(Zn.removeAttribute(`aria-label`),D(`goal`).textContent+=` Hold Left Shift for up to five seconds of boost. Release to recharge.`):D(`goal`).textContent+=` Hold Left Shift for unlimited nitro up to `+Vn+` m/s. Release to coast.`,z&&(D(`goal`).textContent+=` Follow the inside wall. Climb softens as you approach the centre.`);var tr=D(`graphics-notice`),nr=D(`graphics-message`),rr=D(`graphics-retry`),ir=D(`hangar-graphics`);rr.onclick=()=>location.reload();function ar(){tr.hidden=!1,nr.textContent=X===`pause`?`Waiting for 3D graphics. Your flight is paused.`:`Waiting for 3D graphics. Reload Blackout if they don’t return.`,ir.hidden=!1,ir.textContent=`Waiting for 3D graphics. Your paint choices are still selected.`}function or(e,t){let n=X===`ready`;J.clear(),Ln.hidden=!0,Nn.hidden=!1,Mn.hidden=!n,D(`customize`).hidden=!n&&X!==`impact`,D(`report`).hidden=n,D(`restart`).hidden=X!==`pause`,D(`home`).hidden=n,D(`title`).textContent=e,D(`tag`).textContent=Ht+`  /  Free flight`,D(`detail`).textContent=n&&j!==void 0?`World ${j} selected · ${t}`:t,Z.firstElementChild.textContent=n?`Launch flight`:X===`pause`?`Resume flight`:`Fly again`,K?(ar(),rr.focus({preventScroll:!0})):Z.focus({preventScroll:!0}),Nn.scrollTop=0}function sr(e=!1,t=!1){if(!(K||En===X||Dn)){if(B&&!e&&!On&&(!t||j===void 0||V.seed!==j)){cr(t);return}U.clear(),J.clear(),X=`flying`,e||(En=`flying`,z&&t&&j!==void 0?V.seed!==j&&z.world.restart(j):On||V.restart(),On=!1,j=void 0,Y=wn(),tn?.reset(V.seed),R?.adapt(0,0,1),Cr(Y.x,Y.z),W.mesh.visible=!0,gr(),I.setMode(I.mode,W)),Nn.hidden=!0,Ln.hidden=!1,N.focus(),Q.enter(),Tn=performance.now(),q()}}function cr(e){Dn=!0,J.clear(),Q.leave(),dr(),Ln.hidden=!0;let t=D(`loading`);t.hidden=!1,$t(0,33),B.prepareRestart(e?j:void 0,$t).then(()=>{let n=()=>{Dn=!1,On=!0,t.hidden=!0,sr(!1,e)};K?kn=n:n()},()=>{t.dataset.loadError=``,D(`stage`).textContent=`Terrain couldn’t prepare`;let e=D(`loading-help`),n=D(`loading-retry`);e.textContent=`Reload Blackout to try preparing the terrain again.`,e.hidden=!1,n.hidden=!1,n.onclick=()=>location.reload(),n.focus()})}var lr=()=>z?`   ·   World ${V.seed}`:``;function ur(){return vr(Y.time)+`   ·   `+Yn()+` m/s   ·   `+Xn()+` m AGL`+lr()}function dr(){Qt?.pause(),z?.pauseStreaming()}function fr(){X===`flying`&&(dr(),X=`pause`,Q.leave(),or(`Paused`,ur()))}function pr(){X!==`ready`&&(En=`ready`),U.clear(),dr(),X=`ready`,Q.leave(),Y=wn(),W.mesh.visible=!0,or(``,In),q()}Z.onclick=()=>sr(X===`pause`,X===`ready`),D(`restart`).onclick=()=>sr(),D(`home`).onclick=e=>{An=e.detail>0?{time:e.timeStamp,x:e.clientX,y:e.clientY}:void 0,pr()},Nn.addEventListener(`click`,e=>{X!==`ready`||!An||(e.detail>0&&(e.detail>1||En===`ready`||e.timeStamp-An.time<=320)&&Math.hypot(e.clientX-An.x,e.clientY-An.y)<=18?(e.preventDefault(),e.stopPropagation(),(K?rr:Z).focus({preventScroll:!0})):An=void 0)},!0);function mr(){jn.showModal(),jn.scrollTop=0}D(`help`).onclick=mr,D(`back`).onclick=()=>jn.close(),window.addEventListener(`blur`,()=>{ln=!1,fr()}),window.addEventListener(`focus`,()=>{ln=!0,q()});function hr(){K=!0,J.clear(),fr();let e=D(`loading`),t=X===`burst`;if((!e.hidden||t)&&!e.hasAttribute(`data-load-error`)){e.dataset.waitingForGraphics=t?`impact`:`startup`,e.hidden=!1,D(`stage`).textContent=`Waiting for 3D graphics`;let n=D(`loading-help`);n.textContent=`Reload Blackout if graphics don’t return.`,n.hidden=!1;let r=D(`loading-retry`);r.hidden=!1,r.onclick=()=>location.reload(),r.focus()}else e.hidden&&(ar(),(document.activeElement===Z||document.activeElement===D(`restart`))&&rr.focus({preventScroll:!0}));Z.setAttribute(`disabled`,``),D(`restart`).setAttribute(`disabled`,``)}N.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),hr()}),N.addEventListener(`webglcontextrestored`,()=>{K=!1;let e=D(`loading`);if(e.hasAttribute(`data-waiting-for-graphics`)&&!e.hasAttribute(`data-load-error`)){let t=e.dataset.waitingForGraphics===`impact`;delete e.dataset.waitingForGraphics,D(`stage`).textContent=`Preparing `+Ht,D(`loading-help`).hidden=!0,D(`loading-retry`).hidden=!0,t&&(e.hidden=!0,N.focus({preventScroll:!0}))}let t=document.activeElement===rr;if(tr.hidden=!0,ir.hidden=!0,Z.removeAttribute(`disabled`),D(`restart`).removeAttribute(`disabled`),t&&!Nn.hidden&&!G.dialog.open&&!jn.open&&Z.focus({preventScroll:!0}),kn){let e=kn;kn=null,e()}Tn=performance.now(),pn(!0)}),P.getContext().isContextLost()?hr():K&&(K=!1,pn(!0)),document.addEventListener(`visibilitychange`,()=>{document.hidden?fr():q()}),D(`customize`).addEventListener(`click`,q),G.dialog.addEventListener(`close`,()=>{on=!0,q()}),window.addEventListener(`keyup`,e=>J.delete(e.code)),window.addEventListener(`keydown`,e=>{if(!(e.metaKey||e.ctrlKey||e.altKey||G.dialog.open||jn.open||!D(`loading`).hidden)){if(e.repeat&&e.code!==`Tab`){e.preventDefault();return}e.code===`Escape`?X===`pause`?sr(!0):fr():e.code===`KeyM`?Q.toggle():e.code===`KeyR`?sr():X===`flying`?e.code===`KeyC`?I.toggleMode(W):(e.code===`Space`&&e.preventDefault(),J.add(e.code)):e.code===`KeyH`?mr():e.code===`Enter`&&document.activeElement===document.body&&Z.click()}});function gr(){z?W.position.set(0,0,0):W.position.set(Y.x,Y.y,Y.z),I.steeringLean=Bn?Y.lean:0,W.orientation.copy(Y.hullPose),W.velocity.copy(Y.direction).multiplyScalar(Y.speed),X!==`ready`&&W.animate(Y.time,Y.burning,A)}var _r=new g,vr=e=>e.toFixed(2)+` s`,$=new e(35,1,.1,I.camera.far),yr=matchMedia(`(prefers-reduced-motion: reduce)`);yr.addEventListener(`change`,q);function br(){let e=new t,n=W.shell.clone();n.scale.copy(W.mesh.scale);let i=new a,o=new r(new c(2,2),new f({depthTest:!1,depthWrite:!1,uniforms:{layoutSize:{value:i}},vertexShader:`varying vec2 coord;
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
      }`}));return o.frustumCulled=!1,o.renderOrder=-1,e.add(o,n),()=>{let t=innerWidth<=700,r=t?Math.min(innerWidth*.77,innerHeight*.28):Math.min(innerWidth*.405,innerHeight*.68),a=22*innerHeight/r;i.set(innerWidth/r,innerHeight/r,t?.5:.73,t?.84:.535),n.quaternion.setFromEuler(_r.set(Math.atan2(.76,.65)-G.pose.elevation,G.pose.yaw,0,`XYZ`)),$.position.set(0,a*.76,-a*.65),$.lookAt(0,0,0),$.setViewOffset(innerWidth,innerHeight,t?0:-innerWidth*.23,t?innerHeight*.34:innerHeight*.035,innerWidth,innerHeight),rn.set(0,0,0,-1),P.render(e,$)}}var xr;function Sr(e){let t=innerWidth<=720&&innerHeight>540,n=yr.matches?0:Math.sin(e*32e-5),r=-.13+.038*n,i=innerWidth<1020,a=t?24*innerHeight/innerWidth:Math.max(18,(i?48:43)*innerHeight/innerWidth);W.position.y=z?70:V.launchY+70,W.orientation.setFromEuler(_r.set(-.015,r-.86+.05*n,.21,`YXZ`)),$.position.set(-Math.sin(r)*a,W.position.y+a*.1,-Math.cos(r)*a),$.lookAt(W.position);let o=i?.238:.205;return $.setViewOffset(innerWidth,innerHeight,t?0:-innerWidth*o,t?innerHeight*.275:0,innerWidth,innerHeight),W.animate(yr.matches?0:e*.001),$}function Cr(e,t,n=0){if(z){let n=Sn?performance.now():0;if(X===`flying`){let n=Y.speed*(z.flight.travelScale??1);z.move(e,Y.y,t,Y.time,Y.direction.x*n*_e/(_e-Y.y),Y.direction.z*n)}else z.move(e,Y.y,t,Y.time);Sn?.record(n);return}let r=xn?performance.now():0;X===`flying`?Qt?.tick(e,t,Y.direction.x*Y.speed,Y.direction.z*Y.speed):Qt?.pause(),R?(X===`flying`?R.adapt(Y.speed,H.agl(e,Y.y,t),n):X===`ready`&&R.adapt(0,0,1),R.move(e,t,_n.value)):_n.value.set(e,t),nn?.(e,t);for(let n of Cn)n(e,t);xn?.record(r)}function wr(e){if(K||Dn)return;let t=Math.min(.08,Math.max(0,(e-Tn)/1e3));if(Tn=e,G.dialog.open){xr??=br(),xr(),!document.hidden&&ln&&q();return}if(!on&&X!==`burst`&&X!==`ready`&&X!==`flying`)return;if(on=!1,X===`flying`&&(me(Y,J,t,H,z?.flight),X=Y.state,Y.impact&&(X=`burst`,Q.leave(),J.clear(),Ln.hidden=!0,W.mesh.visible=!1,z?(z.move(Y.x,Y.y,Y.z,Y.time),U.begin(z.crashAt(Y.impact),Y.direction,z.floor)):U.begin(Y.impact,Y.direction,H.surface))),gr(),Cr(Y.x,Y.z,t),X===`flying`){I.update(W,t);let e=z?Y.speed<=A?Y.speed*Se/A:Se+(Y.speed-A)*(he-Se)/(Vn-A):Y.speed;Q.update(e,Y.burning,I.mode===`cockpit`)}X===`burst`&&U.update(t)&&(X=`impact`,or(Y.impact?.water?`Water impact`:`Terrain impact`,vr(Y.time)+`   ·   R for a new world`+lr()));let n=X===`ready`?Sr(e):Y.impact?U.camera:I.camera;R?.camera(n.position),bn?.position.copy(n.position);let r=Y.time.toFixed(2);r!==Kn&&(Kn=r,Ln.dataset.flightSeconds=r);let i=H.agl(Y.x,Y.y,Y.z);if(Hn(Xn(i)),z?.shadeJet(X===`flying`||X===`pause`?i:1/0,Y.direction.x,Y.direction.z,rn),gn.value=Y.time,Un(Yn()),Wn(Y.burning?`Boost`:J.has(`Space`)?`Brake`:Y.speed>A+1?`Coast`:`Cruise`),Gn(Y.burning?`Nitro`:Bn&&Y.reserve<5?`Recharging`:`Nitro ready`),Bn){let e=Math.ceil(Y.reserve*100/5);e!==er&&(er=e,Qn(e+`%`),$n.style.transform=`translateX(`+(e-100)+`%)`)}let a=Math.min(1,Y.speed/(z?Vn:Se));a!==qn&&(qn=a,Rn.style.setProperty(`--thrust`,String(a))),Y.burning!==Jn&&(Jn=Y.burning,Rn.classList.toggle(`burn`,Jn)),z?z.draw(P,n):P.render(F,n),En=null,D(`loading`).hidden||(D(`loading`).hidden=!0,pr()),(X===`flying`||X===`burst`||X===`ready`&&!document.hidden&&ln&&!yr.matches)&&q()}cn=!0,q();