import{C as e,D as t,H as n,J as r,K as i,L as a,P as o,R as s,T as c,V as l,W as u,a as d,b as f,c as p,f as m,q as h,s as g,u as _,w as v}from"./three-Z1ZsVaJa.js";import{d as y,g as b,i as x,l as S,o as C,p as w,t as T,u as E}from"./cylinderCoordinates-C53uSdjV.js";import{a as D,r as O}from"./terrainNoise-CZzsFrrY.js";import{t as k}from"./terrainQuery-CDYE8erL.js";var{abs:A,floor:j,sin:M,PI:N}=Math,ee=22e4,te=[0,1,2,3,4,5,5,4,3,2,1,0];function ne(e,t){let n=1-e*e-t;return n<=0?0:n*n*n*n}function re(e){let t=O(e,18,613),n=(t>>>16&255)*6>>8,r=t&1?n:11-n,i=1.25+.45*(t&255)/255,a=O(35,8,e)*N/2147483648,o=O(54,5,e)*N/2147483648,s=.23*M(a)+.067*M(o),c=.16*M(o)+.043*M(a);function l(t,n){let l=b(t-E)*2/T,u=.23*M(a+n/119e3)+.067*M(o+n/38700)-s,d=l+u-2*j((l+u)*.5),f=n/ee+.16*M(o+N*l)+.043*M(a+3*N*l)-c,p=j(f),m=0,h=0;for(let t=0;t<2;t++){let n=p+t,a=O(72,n,e),o=n===0?0:(a&65535)/32768,s=((r+j(n*i+(a>>>16)/65536))%12+12)%12,c=((a>>>8&255)/255-.5)*.32,l=te[s]+c,u=te[(s+1)%12]-c,g=A(d-o),_=g>1?2-g:g,v=(f-n)*(f-n),y=ne(_,v),b=ne(1-_,v);m+=l*y+u*b,h+=y+b}return(m/h+.5)/6}return{aridity:l}}var P=T/8,F=34e3,I=Math.sin(C),L=Math.cos(C),{abs:R,cos:z,floor:ie,hypot:B,sin:V}=Math;function H(e,t){let n=new Int32Array(64).fill(-1),r=new Float64Array(64),i=Array(64);function a(e){for(let n=0;n<8;n++){let r=1.4*e.across*z(n*Math.PI/4),i=1.4*e.along*V(n*Math.PI/4);if(R(t(e.arc+r*e.cos-i*e.sin,e.axial+r*e.sin+i*e.cos)-e.level-550)>.55*B(r,i))return!1}return!0}function o(o,s){let c=O(o,s,92)&63;if(n[c]===o&&r[c]===s)return i[c];n[c]=o,r[c]=s;let l=O(o,s,e+521),u;if((l&255)<167){let n=(o+.3+.39*(l>>>8&255)/255)*P,r=(s+.31+.37*(l>>>16&255)/255)*F,i=w(n,E),c=i*I+r*L,d=i*L-r*I;if(!(c>-6e3&&c<52500&&R(d)<12700)&&(R(i)>18e3||R(r)>18e3)){let i=t(n,r),c=O(o,s,e+875);if(i>760&&i<8100){let e=(c>>>22&1023)*Math.PI/510;u={arc:n,axial:r,across:3900+12*(c&255),along:2600+11*(c>>>8&255),cos:z(e),sin:V(e),level:5*Math.round((i+85)/5),shoreStyle:c>>>16&63},a(u)||(u=void 0)}}}return i[c]=u,u}function s(e,t){return o(ie(b(e)/P)&7,ie(t/F))}function c(e,t,n,r){r.water=0;let i=s(e,t);if(!i)return n;let a=w(e,i.arc),o=t-i.axial,c=(a*i.cos+o*i.sin)/i.across,l=(-a*i.sin+o*i.cos)/i.along,u=B(c,l);if(u>=1.5)return n;let d=i.level-180;if(u>.42){let e=c/u,t=l/u,n=(i.shoreStyle&1?-1:1)*(4*e*e*e-3*e),r=(.059+47e-5*i.shoreStyle)*(.5+.5*(.65*n+.7*e*t)),a=(225+2.4*i.shoreStyle)*D(.09,.77,.68*(2*t*t-1)+.32*n),o=(.069+26e-5*i.shoreStyle)*(.64*n+.36*(1-2*t*t))*D(.42,.58,u)*(1-D(.73,.98,u));d+=650*D(.42+r,.97+.33*r,u+o)+a*D(.66,1.013,u)}let f=1-D(1.05,1.5,u);return u<1.04&&(r.water=i.level),n+(d-n)*f}return{shape:c,choose:s}}var ae=1810,U=1920;function oe(e,t){let n=Math.abs(e);if(n<=ae)return e*.048;let r=D(-.42,.55,t),i=D(ae,3910,n);if(e>0)return e*.048+i*(106+178*r);let a=.048*n+i*(122-80*r);return a<=235?-a:-235-95*(a-235)/(a-140)}function W(e){return D(U,5400,e)}var{abs:G,cos:se,floor:ce,max:K,min:q,sin:le,sqrt:ue}=Math,de=le(C),fe=se(C),J=(e,t,n)=>e+(t-e)*n,pe=5,me=T/pe,he=.34,ge=19600,_e=e=>(e%pe+pe)%pe,ve=[[[-1,0],[1,0],[-1,-1],[0,1],[0,-1],[-1,1]],[[-1,0],[1,0],[0,-1],[1,1],[1,-1],[0,1]]];function ye(e){let t=(t,n)=>O(_e(t),n,e+1009);function n(n,r){let i=O(_e(n),r,e+1013),a=t(n,r),o=e=>me*(he+(1-2*he)*e/65535),s=a/4294967296;return{x:(n+.5*(r&1))*me+o(i&65535),z:r*me+o(i>>>16),rank:a,mouth:3130-7950*s+3840*(1-D(0,.28,s))}}function r(n,r){let i=t(n,r),a=ve[r&1],o=0,s=-1;for(let c=0;c<6;c++){let[l,u]=a[c],d=t(n+l,r+u),f=(i-d)*(1+(O(i,d,e+517)&255)/70);f>o&&(s=c,o=f)}return s}let i=new Float64Array(512).fill(1/0),a=new Int8Array(512),o=new Uint8Array(512);function s(e,n,s){e=_e(e);let c=O(e,n,101)&511;if(i[c]!==n||a[c]!==e){i[c]=n,a[c]=e;let s=ve[n&1],l=t(e,n),u=0,d=0,f=1/0,p=1/0;for(let i=0;i<6;i++){let[a,o]=s[i],c=t(e+a,n+o);c<=l||c>=p||r(e+a,n+o)!==(i^1)||(c<f?(p=f,d=u,f=c,u=1<<i):(p=c,d=1<<i))}o[c]=u|d}return o[c]&1<<s}function c(t,r){let i=n(t,r),a=[],o=ve[r&1],c=!0;for(let l=-1;l<=1;l++){let u=l===0?i:n(t+l,r);for(let i=0;i<6;i++){let[d,f]=o[i];if(l&&(f===0||l*(d+.5-(r&1))>0))continue;let p=t+l+d,m=r+f;if(!s(p,m,i^1)&&!s(t+l,r,i))continue;l===0&&(c=!1);let h=n(p,m),g=u.rank>h.rank?u:h,_=g===u?h:u,v=_.x-g.x,y=_.z-g.z,b=ue(v*v+y*y),x=O(g.rank,_.rank,e+1019);a.push({x:g.x,z:g.z,ux:v/b,uz:y/b,length:b,from:g.mouth,to:_.mouth,split:.25+.5*(x&65535)/65535,side:x&65536?1:-1,fork:.28+.76*(x>>>17)/32767})}}return{i:t,j:r,home:i,channels:a,isolated:c}}let l=Array(256);return(e,t)=>{let n=ce(t/me),r=ce(e/me-.5*(n&1)),i=O(r,n,97)&255,a=l[i];return a&&a.i===r&&a.j===n?a:l[i]=c(r,n)}}function be(e,t){let n=ye(e),r=O(e,13,70),i=O(e,18,613),a=(r&65535)*4.5,o=(r>>>16)*4.8,s=(r&1?1:-1)*(.11+.22*(i>>>8&255)/255),c=i&1?1:-1,l=1-(i>>>16&255)/255,u=(i&65535)/65536*2*Math.PI,d=(O(e,25,1321)>>>16)/65536,f=D(.73,.99,1-l),p=D(.64,.96,l),m=D(.24,.94,l),h=1-D(.11,.63,l);return function(e,r){let i=e+a+r*s,l=r+o,g=t(i,l,8,71500,1),_=t(i,l,12,57600,2),v=t(i,l,26,20800,3),y=t(i,l,36,15600,4),x=t(i,l,80,7900,5),S=t(i,l,216,3210,6),C=b(i+12100*g+3700*v+910*x+193*S),T=l+10910*_+3370*y+740*x-151*S,O=t(C,T,8,134e3,7)+.32*t(C,T,22,48e3,8),k=970+4740*D(-.29,.37,O)+2520*D(.31,.69,O)+620*O,A=t(C-.55*T,T,6,99400,9)+.38*_,j=D(-.34,.39,A),M=t(C-.26*T,T,10,72700,10)+.16*v,N=t(C+.42*T,T,26,37400,11),ee=1-D(.024,.54,G(M+.15*N)),te=1-D(.025,.29,G(M-.19*N+.049*x)),ne=1-D(.03,.42,G(N+.21*v)),re=J(.28,1.19,j)*(ee*(6740+4230*ne)+8460*te),P=t(C,T,65,10800,12)+.38*x,F=(.29+.43*ee+.38*j)*(1700*P+570*x+315*S+77*t(i,l,557,1070,13)),I=K(290,k+re+F),L=n(C,T),R=I;for(let e of L.channels){let t=C-e.x,n=T-e.z,r=t*e.ux+n*e.uz,i=n*e.ux-t*e.uz,a=q(e.length,K(0,r)),o=r-a,s=i*i+o*o;if(s>=ge*ge)continue;let c=ue(s),l=J(e.from,e.to,D(0,e.length,a))+1080*y+460*x,u=oe(c-l,S+y)+2210*D(0,7100,-l),d=K(800,l+1120),f=J(u,I,D(d,ge,c)),p=i*e.side,m=G(r-e.split*e.length+e.fork*p+610*x),h=(1-D(460,6180,m))*D(0,9800,p)*(1-D(12400,ge,c)),g=K(0,f-u);R=q(R,f-h*g*12300/(14600+g))}if(L.isolated&&L.home.mouth>0){let e=C-L.home.x,t=T-L.home.z,n=ue(e*e+t*t);if(n<ge){let e=n-L.home.mouth-1350*y;R=q(R,J(oe(e,S),I,D(K(0,L.home.mouth+1120),ge,n)))}}let z=22500+38400*O+1440*j+1120*P+310*S;if(z<17900){let e=oe(z,S+y);R=q(R,J(e,I,D(1580,17900,z)))}let ie=w(e,E),B=ie*de+r*fe,V=ie*fe-r*de,H=G(V),ae=(1-D(19800,41300,H))*D(-37900,-9500,B)*(1-D(47500,83100,B)),U=D(10500,37800,r)*(1-D(72400,123e3,r))*(1-D(11900,32700,G(ie-4600*g)))*D(0,4300,-V);if(R*=1-.77*U,!ae)return R;let se=D(0,8100,G(B)),ce=D(4150,13800,B)*(1-D(21200,38100,B)),pe=le(B/6260+u)+.53*le(B/2490-u),me=c*1420+se*(1590*pe+1710*y+710*x)+ce*(f*(3570*le(B/4030+u)+1300*x)-3550*p),he=D(11100,22500,B),_e=690+574*m+se*(330+m*(2330+1510*_)+460*x)+he*1150+ce*(1640*p+1730*d-660*f),ve=G(V-me)-K(570,_e),ye=D(.5,.85,d)+.62*(1-D(.14,.42,d)),be=D(3700,10300,B)*(1-D(13100,29700,B))*ye,xe=G(V-(me-be*c*(5320+2860*m+2380*g+980*S)))-(660+820*m+250*y)*be;ve=q(ve,xe);let Y=oe(ve,S+.54*x),Se=J(Y<=0?Y:Y*315/(315+Y),Y,D(1050,3710,H)),Ce=le(B/5890+u)+.63*P,we=6240+1840*v+870*x+1740*Ce,X=W(ve)*D(1230,4300,H),Te=D(1600,we+4400,H),Ee=D(we-2460,we+1530,H),De=J(D(we+280,16170+3070*y,H),D(we+1430,we+7180,H),h),Oe=10140+3790*j+3640*ne+1740*v+2070*P,ke=G(B-7850+.176*H-1070*y),Ae=(1-D(1220,4560,ke))*D(1800,5700,H)*(1-D(14900,24700,H)),je=K(0,(910+1780*D(-.22,.39,y+.58*x-.21*S))*Te+Ee*(1840+710*Ce)+De*(Oe-3420)+F),Me=1-.79*Ae*(V*c<0?1:.25),Ne=D(0,3900,-V)*(1-h*(1-D(10500,18300,B))),Pe=J(.06,.46,(.27+.73*D(.2,.72,v+.62*_))*(1-D(23700,40100,B))),Fe=Se+X*je*Me*J(1,Pe,Ne);return J(R,Fe,ae)}}var{cos:xe,floor:Y,max:Se,min:Ce,sin:we}=Math,X=34e3,Te=29800,Ee=4200;function De(e){return e<=Te?e:Te+Ee*(1-Math.exp((Te-e)/Ee))}function Oe(e,t,n){let r=e&1?-t:t,i=e&2?-n:n;return e&4?(r+i)*.7071067811865476:e&8?r:i}var ke=e=>Math.max(1,Math.round(e*.5));function Ae(e){return e*e*e*(e*(6*e-15)+10)}function je(e,t,n,r,i,a){let o=Ae(e),s=Ae(t),c=Oe(n,e,t)*(1-o)+Oe(r,e-1,t)*o;return(c+(Oe(i,e,t-1)*(1-o)+Oe(a,e-1,t-1)*o-c)*s)*1.4142135623730951}function Me(e,t,n,r,i){n=ke(n);let a=b(e)*n/T,o=t/r,s=Y(a),c=Y(o),l=a-s,u=o-c,d=s+1===n?0:s+1;return je(l,u,O(s,c,i)&15,O(d,c,i)&15,O(s,c+1,i)&15,O(d,c+1,i)&15)}function Ne(e){let{aridity:t}=re(e),n=new Int32Array(64).fill(-1),r=new Float64Array(64),i=new Int32Array(64),a=new Uint8Array(256);function o(t,o,s,c,l){if(l<0||l>=64)return Me(t,o,s,c,e+l);s=ke(s);let u=b(t)*s/T,d=o/c,f=Y(u),p=Y(d),m=f+1===s?0:f+1,h=4*l;if(n[l]!==f||r[l]!==p||i[l]!==m){n[l]=f,r[l]=p,i[l]=m;let t=e+l;a[h]=O(f,p,t)&15,a[h+1]=O(m,p,t)&15,a[h+2]=O(f,p+1,t)&15,a[h+3]=O(m,p+1,t)&15}return je(u-f,d-p,a[h],a[h+1],a[h+2],a[h+3])}let s=be(e,o),c=H(e,s),l={water:0};function u(e,t){let n=c.shape(e,t,s(e,t),l);return l.water=Ce(l.water,X),De(n)}let d=8192,f=new Int32Array(d).fill(-1),p=new Float64Array(d),m=new Float64Array(d),h=new Float64Array(d);function g(e,t){let n=e&x-1,r=O(n,t,431)&8191;return(f[r]!==n||p[r]!==t)&&(f[r]=n,p[r]=t,m[r]=u(n*y,t*y),h[r]=l.water),r}let _=(e,t)=>m[g(e,t)],v=(e,t)=>h[g(e,t)];function C(e,n,r,i,a=y){let o=g(e,n);r[i]=m[o],r[i+1]=t(e*a,n*a),r[i+2]=h[o]}let w=1/0,D=1/0,A=0,j=0;function M(e,t){if(e===w&&t===D)return;w=e,D=t;let n=b(e)/y,r=t/y,i=Y(n),a=Y(r),o=n-i,s=r-a,c=g(i,a),l=m[c],u=h[c],d=g(i+1,a),f=m[d],p=h[d],_=g(i,a+1),v=m[_],x=h[_],S=g(i+1,a+1),C=m[S],T=h[S];A=te(o,s,l,f,v,C),j=u||p||x||T?te(o,s,u,p,x,T):0}let N=(e,t)=>(M(e,t),A),ee=(e,t)=>(M(e,t),j);function te(e,t,n,r,i,a){let o=S-n,s=S-r,c=S-i,l=S-a;if(e===0)return n+(i-n)*t;let u=y/S,d=-we(u*e),f=we(u*(1-e)),p=d*o,m=f*s,h=d*c,g=f*l,_=-(p*(1-t)+h*t)/(m-p),v=xe(u*e),b=xe(u*(1-e));if(_<=1-t)return S-(o*(1-t-_)+c*t)*v-s*_*b;let x=(t*g+(1-t)*m)/(g-h);return S-((1-t)*s+(t-x)*l)*b-c*x*v}function ne(e,t,n,r){if(t-r<=0)return!1;let i=S-t;if(i<=r)return!1;let a=t-r-.01;if(a>34e3)return!0;let o=S*Math.atan2(r,i-r),s=Y((e-o)/y),c=Math.ceil((e+o)/y),l=Y((n-r)/y),u=Math.ceil((n+r)/y);for(let e=l;e<=u;e++)for(let t=s;t<=c;t++){let n=g(t,e);if(m[n]>=a||h[n]>=a)return!1}return!0}let P={...k(N,N,ee),clearsHull:ne},F=b(E),I=810+Se(0,N(F,0));return{raw:u,vertex:_,waterVertex:v,renderSample:C,height:N,water:ee,basinAt:c.choose,terrain:P,aridity:t,launchArc:F,launchY:I}}var Pe=`
    vec3 axialLight(vec3 d){
      return mix(vec3(.792,.895,.984),vec3(.987,.943,.833),.5+.5*d.z);
    }
    vec3 skyColor(vec3 d){
      // The opening is just a few pixels wide. A continuous falloff
      // keeps subpixel shifts stable with no texture samples or sun disc.
      float cone=dot(d.xy,d.xy);
      float core=1./(1.+12000.*cone);
      vec3 white=mix(vec3(.912,.969,.997),vec3(.997,.994,.959),.5+.5*d.z);
      return mix(mix(axialLight(d),white,core),haze,smoothstep(.0015,.008,cone));
    }
`,Fe=[{name:`tundra`,soil:6786688,stone:4215399,snow:4250},{name:`maritime`,soil:3701083,stone:3754072,snow:6370},{name:`prairie`,soil:8627544,stone:5593443,snow:8300},{name:`steppe`,soil:12820823,stone:9199434,snow:11100},{name:`badlands`,soil:12745036,stone:9324857,snow:13500},{name:`dunes`,soil:14399351,stone:11630680,snow:16700}],Ie=e=>`vec3(${[16,8,0].map(t=>((e>>t&255)/255).toFixed(5)).join(`,`)})`,Le=`
  struct Ground {vec3 plain; vec3 stone; float snow;};
  Ground climate(float dry){
    Ground p;
    ${Fe.map(({soil:e,stone:t,snow:n},r)=>{let i=`vec4(${Ie(e)},${n}.)`;if(r===0)return`vec4 layer=${i}; p.stone=${Ie(t)};`;let a=e=>((r+e)/Fe.length).toFixed(6);return`
        float t${r}=smoothstep(${a(-.43)},${a(.43)},dry);
        layer=mix(layer,${i},t${r});
        p.stone=mix(p.stone,${Ie(t)},t${r});`}).join(`
`)}
    p.plain=layer.rgb; p.snow=layer.a;
    return p;
  }
`,Re=Le+`
  // All masks are evaluated on the same physical surface. A bank is
  // relative to local water, not the shell, and steep rock sheds snow.
  vec3 paintLand(float slope,float lee,float range,float dist,vec3 weather,
      out float cliffs,out float snow){
    float broad=weather.x,fold=weather.y,vein=weather.z;
    Ground p=climate(aridity+.055*broad);
    float dry=smoothstep(.36,.80,aridity);
    float bank=elevation-waterLevel;
    float shoulder=smoothstep(.16,.90,(elevation+1060.*broad+510.*fold)/p.snow);

    // Broad meadow patches run down into a cooler alluvial ribbon.
    // No contour lines around every hill and no saturated grass at altitude.
    float shelf=smoothstep(-.058,.083,broad+.46*fold+.15*vein);
    vec3 plain=p.plain+mix(vec3(-.039,-.042,-.018),vec3(.038,.035,.012),shelf);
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
`,ze=`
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
`,Be=`
  ${ze}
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
`,Ve=16*y;function He(e){return Math.round(127*e/(1+Math.abs(e)))}function Ue(e,t){let n=0,r=[];for(let[i,a]of e.entries()){let o=a.geometry.getAttribute(`grade`);if(a.spacing<Ve){a.geometry.setAttribute(`parentGrade`,o),a.waterGeometry?.setAttribute(`parentGrade`,o);continue}let s=e[i+1]??t,c=s.geometry.getAttribute(`grade`).array,l=a.geometry.getAttribute(`position`),u=s.geometry.getAttribute(`position`),d=1-2*u.getX(0),p=1-2*l.getX(0),m=1-2*l.getZ(0),h=l.getX(0)/2-u.getX(0),g=l.getZ(0)/2-u.getZ(0),v=new f(new Int8Array(2*l.count),2,!0).setUsage(_),y=v.array;a.geometry.setAttribute(`parentGrade`,v),a.waterGeometry?.setAttribute(`parentGrade`,v),n+=y.byteLength;let b=-1;r.push(()=>{if(b===o.version)return;b=o.version;let e=h+Math.round((a.offset.x-s.offset.x)/s.spacing),t=g+Math.round((a.offset.y-s.offset.y)/s.spacing);for(let n=0,r=0;n<m;n++){let i=e+(t+(n>>1))*d;for(let e=0;e<p;e++){let t=i+(e>>1),a=2*(t+(e&1)),o=2*(t+(n&1)*d);y[r++]=He(.5*(c[a]+c[o])),y[r++]=He(.5*(c[a+1]+c[o+1]))}}v.needsUpdate=!0})}return{bytes:n,refresh(){for(let e of r)e()}}}var We=14.5,Ge=21.8,Ke=24,qe=[1,2,4,8,16,32,64,128],Je=[6200,13200,24600],Ye=900,Xe=720,Ze=Je[0]-Ye;function Qe(e,t){for(;t<Je.length&&e>=Je[t];)t++;for(;t>0&&e<Je[t-1]-Ye;)t--;return t}function $e(e,t){return t>0&&e<Je[t-1]-Ye+Xe?t-1:-1}var et=x/256/2,{floor:tt,cos:nt,sin:rt,round:it}=Math;function at(e,t){let n=e-t;return n>75?1:n<-75?2:0}function ot(e,t,n,r,i){let a=e[3*t],o=e[3*n],s=e[3*r],c=e[3*i];return Math.abs(a+c-o-s)>256*y&&at(a,e[3*t+2])===1&&at(o,e[3*n+2])===1&&at(s,e[3*r+2])===1&&at(c,e[3*i+2])===1}function st(e,t,n,r,i){let a=e*2+1,o=[];for(let s=-t;s<t;s++)for(let c=-e;c<e;c++){if(n&&c>=r-n&&c<r+n&&s>=i-n&&s<i+n)continue;let l=(s+t)*a+c+e,u=l+1,d=l+a,f=d+1;o.push(l,d,u,u,d,f)}return new u(o,1)}function ct(e,t,n,r,i){let a=0,o=0;for(let s=0;s<e.length;s+=3){let c=e[s],l=e[s+1],u=e[s+2],d=t[3*c]-t[3*c+2],f=t[3*l]-t[3*l+2],p=t[3*u]-t[3*u+2],m=Math.max(d,f,p),h=Math.min(d,f,p);if(i){let e=i[4*c]-i[4*c+2],t=i[4*l]-i[4*l+2],n=i[4*u]-i[4*u+2],r=(e,t)=>{let n=4*e,r=i[n+1],a=i[n+3];if(r===0&&a===0)return t;let o=S-i[n],s=S-i[n+2];return Math.sqrt(s*s+a*a)-Math.sqrt(o*o+r*r)},a=r(c,e),o=r(l,t),s=r(u,n);m=Math.max(m,a,o,s),h=Math.min(h,a,o,s)}let g=16+.12*(m-h);m>=-g&&(n[a++]=c,n[a++]=l,n[a++]=u),h<=g&&(r[o++]=c,r[o++]=l,r[o++]=u)}return{landCount:a,waterCount:o}}function lt(e,t,n,r,a,o=!1){let s=t*2+1,c=n*2+1,l=s*c,f=y*e,p=new d,h=new i,g={min:0,max:0},v=new Float32Array(3*l),C=new m(new Float32Array(3*l),3),T=C.array,E=new m(new Float32Array(a?0:4*l),4),D=E.array,O=new m(new Float32Array(2*l),2),k=O.array,A=new Float32Array(3*l),j=Array.from({length:a||!r?1:4},(e,i)=>st(t,n,r,i&1,i>>>1&1)),M=1/0,N=1/0,ee=-1,te,ne,re=!0,P=!0;for(let e=0,r=0;e<c;e++)for(let i=0;i<s;i++,r+=3)v[r]=i-t,v[r+2]=e-n;p.setAttribute(`position`,new m(v,3)),p.setAttribute(`bed`,C.setUsage(_)),p.setAttribute(`grade`,O.setUsage(_)),a||p.setAttribute(`coarseBed`,E.setUsage(_));let F=!a&&e>=32,I=a===`render`||F?new d:void 0;a===`samples`&&p.setDrawRange(0,0);let L=j[0],R=a?L.count:24*t*n,z=I?{land:new u(new Uint16Array(R),1).setUsage(_),water:new u(new Uint16Array(R),1).setUsage(_)}:void 0;if(I&&z){for(let[e,t]of Object.entries(p.attributes))I.setAttribute(e,t);p.setIndex(z.land),I.setIndex(z.water),p.setDrawRange(0,0),I.setDrawRange(0,0)}let ie=rt(f/S),B=nt(f/S),V=j.reduce((e,t)=>e+t.array.byteLength,0)+(z?z.land.array.byteLength+z.water.array.byteLength:0);function H(){if(!I||!z)return;if(F&&!(re&&P)){p.setIndex(L),I.setIndex(L),p.setDrawRange(0,L.count),I.setDrawRange(0,L.count);return}let{landCount:e,waterCount:t}=ct(L.array,T,z.land.array,z.water.array,a?void 0:D);p.setIndex(z.land),I.setIndex(z.water),p.setDrawRange(0,e),I.setDrawRange(0,t),z.land.clearUpdateRanges(),z.water.clearUpdateRanges(),e&&(z.land.addUpdateRange(0,e),z.land.needsUpdate=!0),t&&(z.water.addUpdateRange(0,t),z.water.needsUpdate=!0),a&&(P=e>0,re=t>0)}return{geometry:p,waterGeometry:I,offset:h,spacing:f,relief:g,topology:a?j[0].array:void 0,get indexBytes(){return V+(ne?.array.byteLength??0)},update(i,l,u,d,m,_){d||=te!==i,te=i;let v=b(l)/f,y=u/f,R=a?tt(v):2*tt(v/2),z=a?tt(y):2*tt(y/2),V=_&&r?4:a?0:tt(v)-R+2*(tt(y)-z),ae=V!==ee;if(ae&&(L=V===4?ne??=st(t,n,0,0,0):j[j.length===1?0:V],I||p.setIndex(L),ee=V),h.set(w(R*f,l),z*f-u),!d&&R===M&&z===N)return ae&&F&&H(),0;let U=R-M,oe=x/e;U-=it(U/oe)*oe;let W=z-N,G=!d&&Math.abs(U)<s&&Math.abs(W)<c,se=G?Math.max(0,-U):0,ce=G?Math.min(s,s-U):0,K=G?Math.max(0,-W):0,q=G?Math.min(c,c-W):0;if(G){let e=W<0?-1:1,t=W<0?K-1:q;for(let n=W<0?q-1:K;n!==t;n+=e){let e=3*(n*s+se),t=e+3*(W*s+U);A.copyWithin(e,t,t+3*(ce-se))}}let le=0;for(let r=0;r<c;r++){let a=r>=K&&r<q?se:s,o=(z+r-n)*e;for(let n=0;n<s;){if(n===a){n=ce;continue}let c=(R+n-t)*e,l=3*(r*s+n++);m?.sample(c,o,e,A,l)||i.renderSample(c,o,A,l),le++}}re=P=!1;let ue=1/0,de=-1/0;M=R,N=z;for(let e=0,r=0;e<c;e++)for(let i=0;i<s;i++,r++){let l=A[3*r],u=A[3*r+2];ue=Math.min(ue,l,u),de=Math.max(de,l,u),l<=u?re=!0:P=!0;let d=A[3*r+1];if(!a&&(e===0||e===c-1)&&i&1?d=(A[3*r-2]+A[3*r+4])*.5:!a&&(i===0||i===s-1)&&e&1&&(d=(A[3*(r-s)+1]+A[3*(r+s)+1])*.5),T[3*r]=l,T[3*r+1]=d,T[3*r+2]=u,!a){let a=l,c=0,d=u,f=0,p=i&1,m=e&1;if((p||m)&&Math.max(Math.abs(i-t),Math.abs(e-n))>=tt(14.5)-2){let e=p?1-(m?s:0):s,t=(r-e)*3,n=(r+e)*3;if(o&&(!(at(A[t],A[t+2])&at(A[n],A[n+2]))||p&&m&&ot(A,r-s-1,r+s-1,r-s+1,r+s+1)))T[3*r+1]=A[3*r+1];else{let e=p?B:1,r=p?ie:0;a=S*(1-e)+(A[t]+A[n])*.5*e,c=(A[t]-A[n])*r*.5,d=S*(1-e)+(A[t+2]+A[n+2])*.5*e,f=(A[t+2]-A[n+2])*r*.5}}D[4*r]=a,D[4*r+1]=c,D[4*r+2]=d,D[4*r+3]=f}let p=i>0?r-1:r,m=i<s-1?r+1:r,h=e>0?r-s:r,g=e<c-1?r+s:r;if(a&&(i===0||i===s-1)){let e=r-i;k[2*r]=(A[3*(e+1)]-A[3*(e+s-2)])/(2*f)}else k[2*r]=(A[3*m]-A[3*p])/(f*(m-p));k[2*r+1]=(A[3*g]-A[3*h])/(f*(g-h)/s)}return g.min=ue,g.max=de,C.needsUpdate=!0,O.needsUpdate=!0,a||(E.needsUpdate=!0),H(),p.userData.wet=re,p.userData.dry=P,le}}}function ut(e=`render`){let t=qe.map((t,n)=>lt(t,Ke,Ke,n?Ke/2:0,void 0,e===`samples`&&t*2==256)),n=lt(256,et,68,Ke/2,e),r=0,i=0,a=0;function o(e,o,c,l,u,d=0,f=-1){let p=performance.now();r=0,a=d,f>=0&&f<d&&(r+=t[f].update(e,o,c,l,u));for(let n=d;n<t.length;n++)r+=t[n].update(e,o,c,l,u,n===d);r+=n.update(e,o,c,l),s.refresh(),i=performance.now()-p}let s=Ue(t,n),c=t.reduce((e,t)=>e+t.geometry.getAttribute(`position`).count,0)+n.geometry.getAttribute(`position`).count,l=c*44+16*t.reduce((e,t)=>e+t.geometry.getAttribute(`position`).count,0)+s.bytes;return{rings:t,wall:n,move:o,stats:()=>({vertices:c,sampled:r,ms:i,bytes:l,dropped:a,farTriangles:(n.geometry.drawRange.count+(n.waterGeometry?.drawRange.count??0))/3,indices:n.indexBytes+t.reduce((e,t)=>e+t.indexBytes,0)}),dispose(){for(let e of[...t,n])e.geometry.dispose(),e.waterGeometry?.dispose()}}}var dt=15,ft=2*dt+1,pt=1450;function mt(t){let n=t.geometry.getAttribute(`bed`),r=t.geometry.getAttribute(`position`),i=-r.getX(0),o=-r.getZ(0),s=2*i,l=new Uint8Array(ft*ft),u=new p(l,ft,ft,a);u.minFilter=u.magFilter=e;let d=new Float32Array(s),f=new Float32Array(s);function m(e){let r=e.x/e.z,a=Math.floor(r),c=r-a,p=t.spacing*e.y/e.z,m=Math.min(o,dt+8+Math.ceil(X/p));d.fill(0);for(let e=m;e>=-dt;e--){let t=(o+e)*(s+1),r=(s+a)%s;for(let a=0;a<s;a++){let o=r+1===s?0:r+1,u=d[r]*(1-c)+d[o]*c-p;r=o,e<=dt&&a>=i-dt&&a<=i+dt&&(l[(e+dt)*ft+a-i+dt]=Math.round(255/X*Math.max(0,u))),f[a]=Math.max(u,n.getX(t+a),n.getZ(t+a))}let u=d;d=f,f=u}u.needsUpdate=!0}function h(e){let n=-t.offset.x/t.spacing,r=-t.offset.y/t.spacing,i=(l.length-1)/2,a=c.lerp(l[i],l[i+1],n),o=c.lerp(l[i+ft],l[i+ft+1],n),s=c.lerp(a,o,r)*X/255;return 1-.5*c.smoothstep(s-e,90,pt)}return{texture:u,scale:1/(t.spacing*ft),update:m,pilotVisibility:h,bytes:l.byteLength,dispose:()=>u.dispose()}}var Z=x/256,ht=y*256,gt=[{rows:6,stride:2,columns:64},{rows:12,stride:4,columns:64},{rows:15,stride:8,columns:32},{rows:10,stride:16,columns:32},{rows:10,stride:32,columns:16},{rows:9,stride:64,columns:16}],_t=132e4,vt=265e4,Q=[Z,...gt.flatMap(e=>Array(e.rows).fill(e.columns))],yt=[],bt=[],xt=[],$=0;for(let e of Q)yt.push($),$+=e+1;for(let e=0;e<Q.length-1;e++){let t=Q[e],n=Q[e+1],r=t/n,i=yt[e],a=yt[e+1];r===1&&e>=gt[0].rows&&xt.push({first:bt.length,end:bt.length+n*6,arc:2*(1-Math.cos(2*Math.PI/n))});for(let e=0;e<n;e++){let t=i+r*e,n=a+e;for(let e=0;e<r;e++)bt.push(t+e,n,t+e+1);bt.push(t+r,n,n+1)}}var St=Uint16Array.from(bt);function Ct(e,t){let n=t=>e[3*t]>e[3*t+2];for(let{first:r,end:i,arc:a}of xt)for(let o=r;o<i;o+=6){let r=St[o],i=St[o+1],s=r+1,c=i+1,l=e[3*r],u=e[3*i],d=e[3*s],f=e[3*c],p=(l-f)*(l-f)+a*(48e3-l)*(48e3-f)<(u-d)*(u-d)+a*(48e3-u)*(48e3-d)&&n(r)&&n(i)&&n(s)&&n(c);t[o+2]=p?c:s,t[o+3]=p?r:s,t[o+4]=p?c:i,t[o+5]=p?s:c}}function wt(e){let t=e.geometry.getAttribute(`bed`),n=e.geometry.getAttribute(`grade`);return[1,-1].map(e=>{let r=new d,a=new d,o=new m(new Float32Array($*3),3).setUsage(_),s=new m(new Float32Array($*3),3).setUsage(_),c=new m(new Float32Array($*2),2).setUsage(_);for(let e of[r,a])e.setAttribute(`position`,o),e.setAttribute(`bed`,s),e.setAttribute(`grade`,c);let l=new u(new Uint16Array(St.length),1).setUsage(_),f=new u(new Uint16Array(St.length),1).setUsage(_),p=s.array,h=St.slice();r.setIndex(l),a.setIndex(f),r.setDrawRange(0,0),a.setDrawRange(0,0);let g=new i,v=new Float64Array(Q.length),y,S=1/0,C=new Map,T=0,E={geometry:r,waterGeometry:a,offset:g,spacing:ht,indexBytes:l.array.byteLength+f.array.byteLength+h.byteLength,update:k};function D(e,t,n){let r=new Float32Array(n*3),i=x/n;for(let a=0;a<n;a++)e.renderSample(a*i,t*256,r,3*a);return T+=n,r}function O(e,t){let n=t*Q[e],r=Math.floor(n),i=yt[e]+r,a=p[3*i];return r===n?a:.5*(a+p[3*(i+1)])}function k(i,u,d,m){let _=Math.floor(d/ht);if(g.set(w(0,u),_*ht-d),m||=i!==y,y=i,T=0,!m&&_===S)return 0;m&&C.clear(),S=_,v[0]=_+e*68;let x=Math.floor(b(u)/ht)-Z/2,E=e>0?136*(Z+1):0;for(let r=0;r<=Z;r++){let i=E+(r-x+Z)%Z;o.setXYZ(r,r,0,e*68),s.setXYZ(r,t.getX(i),t.getY(i),t.getZ(i)),c.setXY(r,n.getX(i),n.getY(i))}let k=1,A=e*v[0];for(let t of gt){let n=(Math.floor(A/t.stride)+1)*t.stride;for(let r=0;r<t.rows;r++)v[k++]=e*(n+r*t.stride);A=n+(t.rows-1)*t.stride}let j=new Map;for(let e=1;e<Q.length;e++){let t=Q[e],n=v[e],r=C.get(n);(!r||r.length!==t*3)&&(r=D(i,n,t)),j.set(n,r);let a=yt[e];p.set(r,3*a),p.set(r.subarray(0,3),3*(a+t));for(let e=0;e<=t;e++)o.setXYZ(a+e,e*Z/t,0,n-_)}C=j;for(let e=1;e<Q.length;e++){let t=Q[e],n=yt[e],r=Math.min(e+1,Q.length-1),i=2*ht*Z/t,a=(v[r]-v[e-1])*ht;for(let o=0;o<=t;o++){let s=n+(o?o-1:t-1),l=n+(o===t?1:o+1);c.setXY(n+o,(p[3*l]-p[3*s])/i,(O(r,o/t)-O(e-1,o/t))/a)}}Ct(p,h);let M=ct(h,p,l.array,f.array);r.setDrawRange(0,M.landCount),a.setDrawRange(0,M.waterCount);for(let e of[o,s,c,l,f])e.needsUpdate=!0;return T}return{grid:E,direction:e,update:k,stats:()=>({changed:T,vertices:$,lowReach:v[0]*ht,farReach:v[v.length-1]*ht,bytes:$*32+($-Q.length-Z)*12,triangles:(r.drawRange.count+a.drawRange.count)/3}),dispose(){C.clear(),r.dispose(),a.dispose()}}})}function Tt(){let t=new Uint8Array(16384),n=e=>e*e*(3-2*e);function r(e,t,r,i){let a=e*r/128,o=t*r/128,s=Math.floor(a),c=Math.floor(o),l=n(a-s),u=n(o-c),d=(e,t)=>(O(e%r,t%r,i)>>>24)/255,f=d(s,c),p=d(s+1,c),m=d(s,c+1),h=d(s+1,c+1);return f*(1-l)*(1-u)+p*l*(1-u)+m*(1-l)*u+h*l*u}for(let e=0,n=0;e<128;e++)for(let i=0;i<128;i++,n++)t[n]=Math.round(255*(.63*r(i,e,8,57)+.26*r(i,e,23,61)+.11*r(i,e,56,92)));let i=new p(t,128,128,a);return i.wrapS=i.wrapT=s,i.magFilter=e,i.minFilter=v,i.generateMipmaps=!0,i.needsUpdate=!0,i}var Et=_t,Dt=vt;function Ot(t){let n=t.geometry,r=n.getAttribute(`position`),a=1-2*r.getX(0),s=1-2*r.getZ(0),c=n.getAttribute(`bed`),l=n.getAttribute(`grade`),u=new Uint8Array(a*s*4),d=new i(a,s),f=new p(u,a,s,o);f.magFilter=f.minFilter=e;let m=-1,h=e=>Math.round(255*Math.min(1,Math.max(0,e)));function g(e){if(m===c.version)return!1;m=c.version;for(let t=0;t<r.count;t++){let n=c.getX(t),r=c.getZ(t)-n,i=l.getX(t)*S/(S-n),a=l.getY(t),o=(e.y-i*e.x-a*e.z)/Math.sqrt(1+i*i+a*a);u[4*t]=h(n/X),u[4*t+1]=h(c.getY(t)),u[4*t+2]=h(.5+r/550),u[4*t+3]=h(.5+.5*o)}return f.needsUpdate=!0,!0}return{texture:f,size:d,refresh:g,bytes:u.byteLength,dispose:()=>f.dispose()}}function kt(e,i=!1){let a={value:new h},o={value:0},s={value:Tt()},u=mt(e),d={value:new h(-.48,.62,.57).normalize()},f={value:new r(0,0,0,1)};function p(e,t,n,r){let i=d.value;Number.isFinite(e)?r.set(i.x,i.y,i.z,u.pilotVisibility(a.value.y)):r.set(0,0,0,-1);let o=1-c.smoothstep(e,15,96);if(o<=0||e<0){f.value.x=0;return}let s=Math.hypot(t,n),l=.79+.061*e;s>.01?f.value.set(.37*o,l,t/s,n/s):f.value.set(.37*o,l,f.value.z,f.value.w)}let m={value:new g(.32,.56,.85)},_={value:new g(.67,.78,.9)},v=Ot(e),y=`
    // The same diffuse response from the closest shelf to the far
    // wall. Keep cold skylight in the lee, with broad warm faces and a
    // narrower sunward highlight. Roll off pale snow without clipping.
    vec3 habitatLight(vec3 base,float direct,float visibility){
      float beam=visibility*(.68*smoothstep(-.13,.31,direct)+.32*smoothstep(.32,.86,direct));
      vec3 fill=vec3(.414,.506,.667),key=vec3(.757,.603,.365);
      vec3 lit=base*(fill+beam*key)+vec3(.038,.055,.086)*(1.-beam);
      return lit-.59*max(lit-.866,vec3(0.));
    }
    ${Pe}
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
      #ifdef LOCAL_SURFACE
        // The near rings never reach the axial light or the end fade.
        return mix(rgb,tint,broad+low);
      #else
        // A little more separation between successive axial layers, never
        // enough to obscure the distant outline of the whole cylinder.
        float remote=smoothstep(160000.,565000.,travel)*mix(.025,.091,axial);
        // Change the distant scattering colour, not its strength.
        tint=mix(tint,axialLight(d),smoothstep(100000.,350000.,travel));
        float distant=smoothstep(480000.,1780000.,travel)*.235;
        return mix(rgb,tint,broad+low+remote+distant);
      #endif
    }
  `,b=new t(new n(105e3,24,16),new l({side:1,depthWrite:!1,uniforms:{zenith:m,haze:_,origin:a,shellMap:{value:v.texture},shellSize:{value:v.size},shellOffset:{value:e.offset},shellSpacing:{value:e.spacing}},vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position.z=gl_Position.w;
      }
    `,fragmentShader:`
      uniform vec3 zenith,haze,origin;
      uniform float shellSpacing;
      uniform sampler2D shellMap;
      uniform vec2 shellSize,shellOffset;
      varying vec3 ray;
      const float R=${S.toFixed(1)},C=${T.toFixed(6)};
      ${y}
      ${Le}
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
        float altitude=${X.toFixed(1)}*cellPaint.r;
        Ground p=climate(cellPaint.g);
        vec3 land=mix(p.plain,p.stone,smoothstep(.11,.85,altitude/p.snow));
        float snow=.66*smoothstep(.98,1.53,altitude/p.snow);
        land=habitatLight(mix(land,vec3(.675,.770,.807),snow),cellPaint.a*2.-1.,1.);
        vec3 water=mix(vec3(.125,.392,.45),vec3(.063,.238,.338),smoothstep(.58,.92,cellPaint.b));
        float wetted=smoothstep(.46,.57,cellPaint.b);
        vec3 surface=mix(land,water,wetted);
        surface=clearAir(surface,d,travel,altitude);
        return mix(surface,sky,smoothstep(${Et.toFixed(1)},${Dt.toFixed(1)},abs(axial)));
      }
      void main(){
        vec3 d=normalize(ray);
        gl_FragColor=vec4(backing(d,skyColor(d)),1.);
      }
    `}));b.renderOrder=1,b.frustumCulled=!1;let x=`
    uniform vec3 origin, haze, zenith;
    uniform sampler2D grain;
    uniform vec3 daylight;
    uniform float clock;
    uniform vec4 jetShadow;
    ${y}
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
        return 1.-penumbra.y*smoothstep(90.,${pt}.,penumbra.x);
      #endif
    }
    const float R=${S.toFixed(1)};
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
      #ifdef WALL
        float outer=smoothstep(${Et.toFixed(1)},${Dt.toFixed(1)},abs(world.z));
        return outer>0.?mix(rgb,skyColor(direction),outer):rgb;
      #else
        return rgb;
      #endif
    }
  `;function C(n,r,c){let p=new l({uniforms:{offset:{value:n.offset},spacing:{value:n.spacing},origin:a,clock:o,grain:s,daylight:d,zenith:m,haze:_,jetShadow:f,ridgeMap:{value:u.texture},ridgeOffset:{value:e.offset},ridgeScale:{value:u.scale}},defines:{...r?{WATER:1}:{},...c?{WALL:1,...i?{LEAN_WALL:1}:{}}:{LOCAL_SURFACE:1}},side:2,vertexShader:`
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
        const float R=${S.toFixed(1)}, C=${T.toFixed(6)};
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
            float rim=step(${23.9.toFixed(1)},max(abs(position.x),abs(position.z)));
            float morph=max(rim,smoothstep(${We.toFixed(1)},${Ge.toFixed(1)},width));
            vec4 parent=vec4(R-coarseBed.x,coarseBed.y,R-coarseBed.z,coarseBed.w);
            if(spacing>=${(Ve-1).toFixed(1)}){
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
            float horizon=texture2D(ridgeMap,.5+(uv-ridgeOffset)*ridgeScale).r*${X.toFixed(1)};
            #ifdef WATER
              penumbra.x=horizon-waterLevel;
            #else
              penumbra.x=horizon-elevation;
            #endif
            penumbra.y=.50*(1.-smoothstep(16500.,25000.,length(uv)));
          #endif
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }
      `,fragmentShader:x+(r?`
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
        ${Re}
        void main(){
          if(elevation<waterLevel)discard;
          vec3 up=radial();
          #ifdef LEAN_WALL
            vec3 along=vec3(up.y,-up.x,0.);
            vec3 normal=normalize(up-along*gradeAt.x*R/(R-elevation)-vec3(0.,0.,gradeAt.y));
            float slope=1.-dot(normal,up);
            float lee=clamp(.63*dot(normal,along)+.77*normal.z,-.65,.65);
            // The outer ring touches the wall at 12 ± 1 cells. Match its
            // rock and soil here, then fade to the texture-free far field.
            float range=smoothstep(13.,20.,wallSpan);
            vec3 weather=vec3(0.);
            if(wallSpan<20.){
              ${ze}
              weather=(1.-range)*vec3(coarse,mottle,veins);
            }
            float cliffs,snow;
            vec3 col=paintLand(slope,lee,range,
              length(world-cameraPosition),weather,cliffs,snow);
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
          ${Be}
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
      `)}),h=new t((r?n.waterGeometry:void 0)??n.geometry,p);return h.frustumCulled=!1,h}function w(e){let t=.8*Math.sin(e*.003569),n=.72*Math.cos(e*.004901);d.value.set(-.48+.28*t,.62,.57+.29*n).normalize(),m.value.setRGB(.28+n*.045,.51+n*.035,.81+t*.04),_.value.setRGB(.7+t*.039,.79+n*.046,.91+n*.025)}function E(){return v.refresh(d.value)?(u.update(d.value),!0):!1}return{surface:C,sky:b,seed:w,shadeJet:p,clock:o,origin:a,wallBytes:v.bytes+u.bytes,refreshWall:E,dispose(){b.geometry.dispose(),b.material.dispose(),s.value.dispose(),v.dispose(),u.dispose()}}}export{qe as a,Ze as c,ct as d,Re as f,Me as g,X as h,ut as i,$e as l,Ne as m,Tt as n,at as o,ze as p,wt as r,ot as s,kt as t,Qe as u};