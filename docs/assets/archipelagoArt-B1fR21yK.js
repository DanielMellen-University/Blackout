import{A as e,I as t,J as n,T as r,X as i,Y as a,a as o,l as s,m as c,p as l,w as u,z as d}from"./three-2kZ91_0j.js";import{a as f,i as p,n as m,o as h,r as g,s as _,t as v}from"./terrainNoise-CZzsFrrY.js";import{n as y,o as b,s as x}from"./inlet-IklC3X--.js";function S(e){let t=e-Math.floor(e),n=t<.69?t/.69:(1-t)/.31;return n*(.38+.62*n*(3-2*n))}function C(e,t,n,r,i,a,o,s,c,l,u){let d=f(10,24,u),m=d*f(.51,.84,l),h=d*f(.32,.55,l)*(1-f(.6,.83,l))*(1-f(.41,.82,c));if(m+h===0)return a;let g=a;if(h>0){let e=p(n/4350,r/3650,i+43)+.28*p(r/1650,-n/1650,i+44),t=o+(98+590*c)*f(.035,.25,e)+68*s+36*e;g+=(t-g)*h}let _=f(.18,.65,c);if(m>0&&_<1){let a=p(n/2450,r/1820,i+45),l=(e*.914-t*.406)/818+.55*a+.139*p(e/1330,t/1185,i+46),u=.72*o+27+(.99+.59*a)*(122*S(l)+25*S(l*1.83+.77*a))+c*190*s;g+=(u-g)*m*(1-_)}if(m>0&&_>0){let e=p(n/5350,r/4170,i+47)+.24*p(r/1470,n/1270,i+48),t=375*f(-.29,-.105,e)+475*f(-.015,.15,e)+705*f(.225,.4,e),a=Math.abs(p(n/6180,r/4750,i+49)+.11*p(n/1730,r/1930,i+50)),l=(285+t)*(.36+.68*c)*f(.03,.235,a),u=.78*o+45+l+95*s+30*e;g+=(u-g)*m*_}return g}function w(e,t,n,r,i,a,o,s,c,l,u){let d=f(17,27,u)*(1-f(.21,.52,l))*(1-f(.57,.88,c)),m=(1-f(-1,14,u))*f(.53,.9,c)*(1-f(.52,.9,l)),h=a;if(d>0){let c=.77*e+.23*n,l=.77*t+.23*r,u=f(-.27,.36,p(c/7160,l/6310,i+51)),m=p(c/830,l/520,i+52)+.27*p(l/310,c/355,i+53),g=p((c-248*m)/3270,(l+150*m)/1700,i+76),_=Math.abs(p((c+l)/2560,(l-c)/3790,i+77)+.16*m),v=f(-.12,.16,g+.22*m),y=f(.11,.32,g-.14*m),b=f(.013,.175,_),x=(170*v+y*(407+179*_))*(.23+.77*b),S=.72*o+.28*a+(.33+.67*u)*x+76*s;h+=(S-h)*d}if(m>0){let e=Math.abs(p(n/7380,r/6400,i+54)+.19*p(r/2840,n/2100,i+55)),t=1-f(.026,.31,e),a=.7*o+365+835*c+90*p(n/3900,r/3900,i+56)+88*s;h+=(a-h)*m*t}return h}function T(e,t,n,r,i,a,o,s){let c=s*f(.34,.57,o)*f(.17,.52,a);if(c===0)return;let l=v(e/19200,t/19200,n+57);if(l.r2>=.0576)return;let u=Math.sqrt(l.r2),d=.176+(l.id&255)*25e-5,m=c*(1-f(.71*d,d,u));if(m===0)return;let h=.026+(l.id>>>8&63)*18e-5,g=2390+(l.id>>>14&1023),_=p(e/1970,t/1970,n+58)+.43*p(t/720,-e/720,n+59),y=u*(1+.139*_),b=Math.max(0,Math.min(1,(d-y)/(d-h))),x=565+(g-565)*b*(.29+.71*b),S=1-f(.33*h,.96*h,y);return{height:r+(x-730*S+(146*_+235*(i-.5))*(1-.9*S)-r)*m,hot:m>.83&&y<.57*h}}function E(e,t,n,r,i,a,o,s,c,l){let u=f(84,390,a)*f(.05,.52,s);if(u===0)return a;let d=.819*n-.574*r,m=.574*n+.819*r,h=p(e/4500,t/3300,i+65),g=p((d+1370*h)/6200,m/15300,i+66)+.185*p(m/4570,d/1870,i+67),_=p((m+1290*g)/2380,(d+610*h)/5300,i+68)+.2*p((m-d)/1360,(m+d)/1750,i+69),v=p(e/720,t/610,i+70)+.36*p(t/257,e/237,i+71),y=g+.062*_+.019*v,b=f(-.61,-.08,y)*(1-f(-.068,.17,y)),x=f(.025,.48,Math.abs(_+.11*v)),S=.085+.087*h+.43*c+.394*b+.138*x+.066*v,C=(1-f(.02,.224,Math.abs(y-.335)))*(.46+.32*x);return a+u*(o+l*(s*(235+s*3500*Math.max(.01,S)*(1-C)))-a)}function D(e,t,n,r,i,a){let o=f(125,670,a);if(o===0)return a;let s=p((.81*e+.59*t)/330,(.81*t-.59*e)/870,i+72),c=p(e/160,t/213,i+73)+.43*p(t/84,e/72,i+74),l=p((n+.83*r)/945,(r-.83*n)/2140,i+75)+.34*s+.17*c,u=(1-f(.008,.295,Math.abs(l)))*f(-.33,.44,s+.25*c),d=(a+.012*n-.068*r+107*s+31*c)/194,m=d-Math.floor(d);return a+o*(91*(f(.12,.67,m)-m)+46*s+12*c+36*l-74*u)}function O(e,t,n){let r=.616*e-.788*t,i=.788*e+.616*t;return f(.135,.799,p(r/97200,i/70300,n+85)+.181*p(i/34600,r/48600,n+86))}function k(e,t,n,r,i,a,o,s){let c=f(.008,.264,r),l=.615*e-.788*t,u=.788*e+.615*t,d=p(l/43200,u/35600,n+81)+.28*p(u/12600,l/17300,n+82),m=f(-.31,.04,d),h=f(.13,.49,d),g=p((e+t*.12)/15700,t/20800,n+83),_=p(t/6400,e/4690,n+84),v=Math.abs(g+.167*_),y=f(.029,.426,v),b=(1570*m+3060*h)*(1+.16*_+.14*d),x=i*630+430*(p(l/3350,u/2700,n+90)+.46)*m,S=(a-o)*1.18+Math.max(0,b+x),C=o+(a-o)*(1-c)+c*y*S,w=g+.167*_,T=f(.131,.463,p(e/70900,t/53800,n+96)+.148*p(t/31600,e/19600,n+97));if(s<=.15)return A(C,w,0,T);let E=f(.15,1,s),D=p(l/24300,u/29300,n+87),O=p((l+5750*D)/26300,u/71400,n+88),k=1-f(.004,.72,Math.abs(O-.16*D)),j=p(l/12100,u/10300,n+89),M=1-f(.012,.81,Math.abs(j+.22*O)),N=1-Math.abs(p(l/8e3,u/15700,n+91)),P=E*(680+E*(10500+9850*k+4430*M*k+2110*N*N));return A(C,w,P*(1+3.67*f(130,25800,P)),T)}function A(e,t,n,r){if(e<=100)return e+n;let i=e-100,a=Math.abs(t),o=f(-.16,.2,t),s=f(.05,.225,a),c=f(.1-.05*o,.44-.09*o,a),l=f(.24,.58,a),u=f(100,1440,e),d=1.37+1.45*s+4.62*c+1.63*l,p=i*(1+u*(d+(.63+.56*s+1.12*l-d)*r-1));return 100+p/(1+3e-6*p)+n}var j={ocean:0,shoal:1,beach:2,meadow:3,forest:4,jungle:5,savanna:6,dunes:7,badlands:8,tundra:9,taiga:10,alpine:11,glacier:12,volcanic:13,wetland:14};function M(e,t,n){return 13+38*m(e/12e4,t/12e4,n+31)+4*p(t/19200,e/19200,n+34)}function N(e,t,n){return p(e/25e3,t/25e3,n+35)+.32*p(t/9900,e/9900,n+36)}function P(e,t){return e-.0065*Math.max(0,t)}var F=[[j.meadow,14,.48,.25],[j.forest,13,.17,.45],[j.jungle,28,.2,.41],[j.savanna,26,.63,.26],[j.dunes,28,.94,.17],[j.badlands,22,.86,.8],[j.tundra,-5,.66,.3],[j.taiga,0,.23,.35],[j.alpine,5,.5,.93],[j.glacier,-9,.35,.97],[j.wetland,18,.06,.04]];function I(e){let t=Math.max(0,1-e/32);return t*=t,t*=t,t*=t,t*=t,t*t}function L(e){return e+258048}function R(e,t,n,r,i,a=!1){if(e<=-42)return L(j.ocean);if(e<=0)return L(j.shoal);if(e<=1)return L(j.beach);let o=P(r,e),s=.55*n+.45*f(100,1470,e),c=f(.43,.66,i)*f(.18,.62,n)*f(18,250,e),l=f(1,18,e),u=l<1?j.beach:j.volcanic,d=0,p=0,m=l<1?1-l:c*1.36,h=0,g=0,_=0;for(let n=0;n<F.length;n++){let[r,i,a,c]=F[n],v=(o-i)/9.5,y=(t-a)/.25,b=(s-c)/.34,x=I(v*v+y*y+b*b)*l;r===j.glacier&&(x*=f(540,1430,e)),r===j.alpine&&(x*=f(235,965,e)),r===j.wetland&&(x*=1-f(110,420,e)),x>m?(_=g,p=d,g=h,d=u,h=m,u=r,m=x):x>h?(_=g,p=d,g=h,d=r,h=x):x>g?(_=g,p=r,g=x):x>_&&(_=x)}let v=m+h+g-3*_;if(v<1e-15)return L(o<0?j.tundra:j.meadow);let y=Math.round(63*(m-_)/v),b=Math.min(63-y,Math.round(63*(h-_)/v)),x=u+16*d+256*p+4096*(y+64*b);return a?-x:x}function ee(e){return Math.abs(e)&15}var{max:z}=Math;function te(e){function t(t,n){let r=t+5200*p(t/21500,n/21500,e+1)+780*p(t/4100,n/4100,e+2),i=n+5200*p(t/21500,n/21500,e+3)+780*p(t/4100,n/4100,e+4);return .222+p(r/72e3,i/72e3,e+5)+.43*p(i/27100,-r/27100,e+6)+.205*p(r/9400,i/9400,e+7)+.083*p(i/3010,r/3010,e+8)+.025*p(r/790,i/790,e+9)}function n(t,n){return f(-.32,.48,p(t/20500,n/20500,e+11)+.38*p(n/8250,t/8250,e+12)+.16*p(t/3330,n/3330,e+13))}function r(t,n){return f(-.48,.52,p(t/39500,n/39500,e+28)+.31*p(n/13100,t/13100,e+29))}function i(i,a,o){let s=O(i,a,e),c=z(0,.15-s),l=z(t(i,a),.6*s-.09-120*c*c);if(l<=0){let e=395*l/(.41-l);return o&&(o.zone=R(e,0,0,0,0)),e}let u=n(i,a),{u:d,v:m}=_(i,a,e+14),g=52+26*p(d/6200,m/6200,e+18)+18*p(m/1330,d/1330,e+19)+11*p(i/391,a/391,e+20)+4*p(i/106,a/106,e+21),v=f(0,.08,l)*z(5,g)+18*f(.12,.9,l),y=h((.8*d+.6*m)/8100,(.8*m-.6*d)/5250,e+22),b=u*(320+u*3700*y),x=f(.005,.195,l),S=v+x*b,A=r(i,a),j=M(i,a,e),P=N(i,a,e),F=f(.035,.13,l)*f(86,163,S),I=S;if(F>0){let t=w(i,a,d,m,e,C(i,a,d,m,e,E(i,a,d,m,e,S,v,u,y,x),v,y,u,A,j),v,y,u,A,j);I+=(D(i,a,d,m,e,t)-I)*F}let L=T(i,a,e,I,y,u,P,F);return L&&(I=L.height),I=k(i,a,e,l,u,I,v,s),o&&(o.zone=R(I,A,u,j,P,L?.hot)),I}let[a,o,s]=ne(e,i);function c(e,t){return{dry:r(e,t),high:n(e,t)}}return{launchY:s,height(e,t){return i(a+e,o+t)},climate(e,t){return c(a+e,o+t)},sample(e,t,n){n.height=i(a+e,o+t,n)},inspect(t,n){t+=a,n+=o;let r={height:0,zone:0},s=i(t,n,r),{dry:l,high:u}=c(t,n),d=M(t,n,e),f=N(t,n,e),p=r.zone;return{height:s,dry:l,high:u,odd:f,temperature:P(d,s),mix:p,region:ee(p)}}}}var B=new Map;function ne(e,t){let n=B.get(e);if(n)return n;let r=re(e,t);return B.size===16&&B.delete(B.keys().next().value),B.set(e,r),r}function re(e,t){let n=0,r=0,i=138,a=-1/0,o=g(e,101,329)%5,s=o>=3,c=o===0,l=[];for(let n=0;n<3072;n++){let r=(g(n,1,e)%32e3-16e3)*10,i=(g(n,2,e)%32e3-16e3)*10,a=t(r,i);if(a<14||a>(c?86:s?25e3:2500)||s&&a<1200)continue;let o=c?138:Math.round(a+(s?3950:1580)),u=t(r,i+3e3),d=t(r,i+6e3);if(u>o-50||d>o-50)continue;let p=t(r,i+1500),m=t(r,i+4500);if(p>o-50||m>o-50)continue;let h=0,_=0,v=0,y=0,b=0,x=0;for(let e=-2;e<=2;e++){let n=-1,a=0;for(let s of[1700,3400,6200,9300,12800,18100,24300,30900]){let c=t(r+e*s*.334,i+s)-o;n=z(n,c/s),s<=9300&&(h=z(h,c)),a=z(a,c)}e||(b=n),n<.36&&_++,n>1&&v++,y=z(y,a),x+=f(.072,.268,n)*(1-f(.325,.598,n))}let S=f(.043,.202,b)*(1-f(.285,.46,b)),C=f(4500,11e3,y)*(1-f(18100,38e3,y)),w=f(1120,3750,h)*(1-f(6300,11300,h)),T=z(t(r+1650,i+1350),t(r-1650,i+1350))-o,E=1-f(1090,2450,T),D=1.5*x+1.05*_-1.16*v+2.56*S+2.63*C+2.1*w+1.36*E+f(0,24,Math.min(u,p,m,d))-.75*f(0,1550,o-4500-d);l.push({x:r,z:i,y:o,score:D})}l.sort((e,t)=>t.score-e.score);for(let{x:e,z:o,y:s,score:c}of l.slice(0,32)){let l=0,u=0;for(let n=-5;n<=5;n++){let r=-1;for(let i=580;i<=29100&&(r=z(r,(t(e+n*i*.129,o+i)-s)/i),!(r>.83));i+=315+.152*i);let i=1-f(.244,.62,r);l+=i*(n===0?1.8:1),u+=f(.032,.25,r)*i}let d=c*.46+l*1.75+u;if(d<=a)continue;let p=!0;for(let n=70;n<=6e3;n+=70)if(t(e,o+n)>s-43){p=!1;break}if(p){for(let n=0;n<=6e3;n+=10)if(t(e,o+n)>s-40){p=!1;break}p&&(n=e,r=o,i=s,a=d)}}if(!Number.isFinite(a))for(let e=0;e<=6e3;e+=10)i=z(i,Math.ceil(t(0,e))+280);return[n,r,i]}var ie=16384*(Float64Array.BYTES_PER_ELEMENT+2*Float32Array.BYTES_PER_ELEMENT);function V(e,t,n){return(e/n&127)+128*(t/n&127)}function H(e,t){return(e%5+5)%5+5*((t%5+5)%5)}function ae(e){let t=e*128,n=Array(25),r;function i(e,t){let r=n[H(e,t)];return r&&r.x===e&&r.z===t?r:void 0}function a(e,n){let a=Math.floor(e/t),o=Math.floor(n/t);return(!r||r.x!==a||r.z!==o)&&(r=i(a,o)),r}function o(t){if(t.step!==e||t.heights.length!==16384||t.zones.length!==16384||t.water.length!==16384)throw Error(`Invalid terrain tile`);n[H(t.x,t.z)]=t,r=void 0}function s(){n.fill(void 0),r=void 0}return{span:t,step:e,get:a,find:i,install:o,clear:s,get size(){return n.filter(Boolean).length}}}function oe(){return new Worker(new URL(``+new URL(`terrainWorker-3SMsQa0u.js`,import.meta.url).href,``+import.meta.url),{type:`module`})}function U(e,t){return e.epoch===t.epoch&&e.seed===t.seed&&e.step===t.step&&e.x===t.x&&e.z===t.z}function se(e=oe){let t=x.map(ae),n=t[0],r=new Map(t.map(e=>[e.step,e])),i=[],a=[],o=[],s=!1,c=0,l=0,u=1/0,d=1/0,f=0,p=0,m=0,h=0,g=0;function _(){a.length=0,u=1/0}function v(){s=!0,_();for(let{worker:e}of i)e.terminate();i.length=0}function y(e){if(e.job||s)return;let t=a.pop();if(t){e.job=t;try{e.worker.postMessage(t)}catch{v()}}}function b(e,t){if(!(!e.job||!U(e.job,t)||s)){if(e.job=void 0,t.epoch===l){let e=r.get(t.step);u!==1/0&&Math.abs(t.x-Math.floor(u/e.span))<=2&&Math.abs(t.z-Math.floor(d/e.span))<=2&&(e.install(t),o[g++%128]=t.ms)}y(e)}}function S(){try{for(let t=0;t<3;t++){let t=e(),n={worker:t};i.push(n),t.onmessage=({data:e})=>b(n,e),t.onerror=e=>{e.preventDefault(),v()},t.onmessageerror=v}}catch{v()}}function C(e,n,r,o){if(s||!l||(e-u)**2+(n-d)**2<200**2&&(r-f)**2+(o-p)**2<220**2||(i.length||S(),s))return;u=e,d=n,f=r,p=o,a.length=0;let m=Math.max(1,r*r+o*o);for(let s=0;s<t.length;s++){let{span:u,step:d,find:f}=t[s],p=Math.floor(e/u),h=Math.floor(n/u);for(let t=h-2;t<=h+2;t++)for(let h=p-2;h<=p+2;h++){if(f(h,t))continue;let p=(h+.5)*u-e,g=(t+.5)*u-n,_=Math.max(0,Math.min(20,(r*p+o*g)/m)),v=Math.max(Math.abs(p-r*_),Math.abs(g-o*_))/u,y=.77*u/Math.sqrt(m),b=Math.max(0,_-y)+8*Math.max(0,v-.77)+s*.065,x={epoch:l,seed:c,step:d,x:h,z:t,score:b};i.some(e=>e.job&&U(e.job,x))||a.push(x)}}a.sort((e,t)=>t.score-e.score);for(let e of i)y(e)}function w(e){_();let i=++l;c=e;for(let e of t)e.clear();o.length=0,m=h=g=0;let a=te(c);function s(e,t){if(i!==l||e%n.step!==0||t%n.step!==0)return a.height(e,t);let r=n.get(e,t);return r?(m++,r.heights[V(e,t,n.step)]):(h++,a.height(e,t))}function u(e,t,o,s=n.step){let c=r.get(s);if(i===l&&c&&e%s===0&&t%s===0){let n=c.get(e,t);if(n){let r=V(e,t,s);o.height=n.heights[r],o.zone=n.zones[r],o.water=n.water[r],m++;return}h++}o.water=0,a.sample(e,t,o)}return{height:s,sample:u,climate:a.climate,launchY:a.launchY}}function T(){let e=o.slice().sort((e,t)=>e-t),n=t.reduce((e,t)=>e+t.size,0),r=i.filter(e=>e.job).length;return{disabled:s,workers:i.length,queued:a.length,inFlight:r,resident:n,hits:m,misses:h,finished:g,p95:e[Math.ceil(e.length*.95)-1],bytes:(n+r)*ie}}return{createWorld:w,tick:C,pause:_,stats:T}}var W=256,{floor:ce,abs:le,min:ue,max:de,round:fe}=Math;function G(e,t,n,r){let i=e*n,a=t*n,o=ce(i),s=ce(a),c=f(0,1,i-o),l=f(0,1,a-s),u=n-1;return((1-l)*((1-c)*g(o&u,s&u,r)+c*g(o+1&u,s&u,r))+l*((1-c)*g(o&u,s+1&u,r)+c*g(o+1&u,s+1&u,r)))/2147483648-1}function pe(e,t){let n=G(e,t,4,911),r=G(t,e,8,917),i=e+.046*n+.009*r,a=t-.031*r+.026*n,o=G(i+a,i-a,8,919),s=G(2*i-a,i+a,16,929),c=G(i,a,32,937),l=G(i+a,a,64,941),u=1-f(.005,.13,le(o+.19*s+.08*c)),d=1-f(.008,.19,le(s+.23*c+.14*l));return .52+.16*n+.1*r+.18*o+.145*s+.08*c+.04*l+.026*G(e,t,128,953)-.16*u-.09*d}function me(){let e=new Uint8Array(W*W*4),t=new Float32Array(W*W);for(let e=0;e<W;e++)for(let n=0;n<W;n++)t[e*W+n]=pe(n/W,e/W);let n=(e,n)=>t[(n&255)*W+(e&255)],i=e=>fe(ue(1,de(0,e))*255);for(let t=0;t<W;t++)for(let r=0;r<W;r++){let a=4*(t*W+r),o=n(r,t),s=n(r-1,t),c=n(r+1,t),l=n(r,t-1),u=n(r,t+1);e[a]=i(.5+2.5*(s-c)),e[a+1]=i(.5+2.5*(l-u)),e[a+2]=i(o),e[a+3]=i(.5+5*(o-.25*(s+c+l+u)))}let a=new s(e,W,W);return a.wrapS=a.wrapT=d,a.magFilter=u,a.minFilter=r,a.generateMipmaps=!0,a.needsUpdate=!0,a}var K=[14464119,16771245,0,0,0,0,0,0,0,2200],he={ocean:K,shoal:K,beach:K,meadow:[3363648,10398809,0,0,0,0,0,0,0,2070],forest:[1259573,6062657,0,0,0,0,0,0,1,1940],jungle:[674104,5608774,0,0,0,0,0,0,1,2960],savanna:[7304002,13544539,0,0,0,0,0,0,0,2600],dunes:[13667148,16109189,1,0,0,0,0,0,0,2910],badlands:[10895401,16031064,0,1,0,0,0,0,0,2510],tundra:[7634788,11581856,0,0,0,0,0,0,0,1070],taiga:[1326900,5472628,0,0,0,0,0,0,.78,1250],alpine:[3689286,9871729,0,0,1,0,0,0,0,1600],glacier:[8502490,14413050,0,0,1,1,0,0,0,1030],volcanic:[2499895,6837844,0,0,0,0,1,0,0,3140],wetland:[3370088,8693086,0,0,0,0,0,1,0,1760]},ge=e=>new a(e>>>16,e>>8&255,e&255).divideScalar(255),q=[];for(let e of Object.keys(j))q[j[e]]=he[e];var _e={reliefMap:{value:me()},deepTint:{value:q.map(e=>ge(e[0]))},brightTint:{value:q.map(e=>ge(e[1]))},mineral:{value:q.map(e=>new i(e[2],e[3],e[4],e[5]))},habitat:{value:q.map(e=>new i(e[6],e[7],e[8],e[9]))}},ve=`
#if defined(GRID) && !defined(RIVER)
  varying vec3 lowTint, highTint;
  varying vec4 rockMix, ecoMix;
  varying float vent;
#endif
`,ye=ve,be=ve+`
#if defined(GRID) && !defined(RIVER)
  uniform vec3 deepTint[${q.length}], brightTint[${q.length}];
  uniform vec4 mineral[${q.length}], habitat[${q.length}];
  void addPaint(int id,float w){
    lowTint+=deepTint[id]*w;
    highTint+=brightTint[id]*w;
    rockMix+=mineral[id]*w;
    ecoMix+=habitat[id]*w;
  }
  void mixPaint(float zone,float strength){
    if(zone<0.)vent+=strength;
    int code=int(abs(zone));
    int a=(code>>12)&63, b=(code>>18)&63;
    addPaint(code&15,strength*float(a)/63.);
    addPaint((code>>4)&15,strength*float(b)/63.);
    addPaint((code>>8)&15,strength*float(63-a-b)/63.);
  }
  void paintRegions(vec2 zones,float blend){
    vent=0.;
    lowTint=vec3(0.);highTint=vec3(0.);
    rockMix=vec4(0.);ecoMix=vec4(0.);
    mixPaint(zones.x,1.-blend);
    mixPaint(zones.y,blend);
  }
#endif
`,J=16,xe=b(J,0,0,0);function Se(e){return[0,1,2,3].map(t=>b(e,J/2,t&1,t>>1))}var Ce=Se(J),we=Se(32);function Te(e,t,n,r){let i=n+2*r;return e===10&&t>=1?xe:e===20&&t>=1?(t>=2?Ce:we)[i]:e===40&&t>=2?we[i]:y(e,n,r)}function Ee(e,t,n){let r=Math.max(0,Math.min(1,t-e));n.set(20-10*r,29-16*r)}function De(e,t,n,r){let i=e===2?1425:1500,a=e===2?1100:1200,o=2*Math.max(0,Math.min(1,Math.max((t-i+350)/350,(n-a+450)/450)));return e+Math.min(3*r,Math.max(-3*r,o-e))}var{floor:Y,abs:Oe}=Math,X=69,ke=37,Z=16e3;function Q(e,t){let n=e%t;return n<0?n+t:n}function $(n,r=X){let i=new Float32Array(n*r*r*3),a=new s(i,r,r*n,t,c);return a.internalFormat=`RGB32F`,a.minFilter=a.magFilter=e,a.generateMipmaps=!1,{data:i,texture:a,size:r}}function Ae(){let e=[];for(let t=-32;t<=32;t++)for(let n=-32;n<=32;n++)e.push(n,0,t);return new l(e,3)}function je(){let e=$(2),t=$(2,ke),r=$(x.length-2),s=0,c=Ae(),l=new n,u=new n,d=new a,f=new Map;function p(e,t,i){return{heightMap:{value:e},offset:{value:t},atlasRow:{value:i},horizonMap:{value:r.texture},horizonOrigin:{value:l},origin:{value:u},eye:{value:d},morphBand:{value:new n(20,29)}}}function m(n,a){let l=x.indexOf(n);if(l===-1||!a.sample)throw Error(`Expected a sampled terrain level`);let d=l<2?l:l-2,m=new i,h=l<2?e:r,g=p(h.texture,m,d*X);f.set(n,g);let _=new o;_.setAttribute(`position`,c);let v={height:0,zone:0},y=a.sample,b=1/0,S=1/0;function C(e,r){let i=2*Y(e/(n*2)),a=2*Y(r/(n*2)),o=Y(e/n)-i,c=Y(r/n)-a;_.setIndex(Te(n,s,o,c)),Ee(l,s,g.morphBand.value);let{texture:f,data:p,size:x}=l<2&&s>=2?t:h,C=d*x,w=(x-1)/2;if(g.heightMap.value!==f&&(g.heightMap.value=f,g.atlasRow.value=C,b=S=1/0),m.set(i*n-u.x,a*n-u.y,Q(i,x),Q(a,x)),i===b&&a===S)return 0;let T=i-b,E=a-S,D=Oe(T)>=x||Oe(E)>=x;b=i,S=a;let O=0;for(let e=0;e<x;e++){let t=D||e+E<0||e+E>=x,r=t||T<0?0:x-T,o=t||T>=0?x:-T;if(r===o)continue;let s=a-w+e,c=(C+Q(s,x))*x;for(let e=r;e<o;e++){let t=i-w+e,r=3*(c+Q(t,x));v.water=0,y(t*n,s*n,v,n),p[r]=v.height,p[r+1]=v.zone,p[r+2]=v.water}O+=o-r}let k=!1,A=!1,j=(C+x)*x*3;for(let e=C*x*3;e<j&&!(k&&A);e+=3)p[e]<=p[e+2]?k=!0:A=!0;return _.userData.wet=k,_.userData.dry=A,f.needsUpdate=!0,O}function w(e,t){if(!t.sample)throw Error(`Expected a sampled terrain field`);y=t.sample,b=S=1/0}return{geo:_,step:n,update:C,reseed:w}}function h(e,t,n){u.set(Y(e/Z)*Z,Y(t/Z)*Z);let r=X*x[x.length-1];l.set(Q(u.x,r),Q(u.y,r)),n.set(e-u.x,t-u.y)}function g(e){d.set(e.x-u.x,e.y,e.z-u.y)}function _(e,t,n){s=De(s,e,t,n)}return{createGrid:m,layers:f,move:h,camera:g,adapt:_,bytes:e.data.byteLength+t.data.byteLength+r.data.byteLength}}var Me=`
  varying vec3 world, relative;
  varying float elevation;
  #ifdef GRID
    uniform highp sampler2D heightMap;
    uniform vec4 offset;
    uniform vec2 origin, focus, morphBand, drift;
    uniform vec3 eye;
    uniform int atlasRow;
    uniform float spacing;
    vec3 dataAt(ivec2 delta){
      int size=textureSize(heightMap,0).x;
      ivec2 texel=(ivec2(offset.zw)+delta+size)%size;
      texel.y+=atlasRow;
      return texelFetch(heightMap,texel,0).rgb;
    }
    // Reuse the already resident outer rings as a multiscale horizon.
    // One bilinear height along the sun at each octave (160 m to 10 km).
    // texelFetch wraps X and Z independently, never into another atlas row.
    uniform highp sampler2D horizonMap;
    uniform vec2 horizonOrigin;
    uniform vec3 lightDir;
    varying float sunlit;
    float hill(vec2 point,int row){
      const int size=${X};
      vec2 p=mod(point,float(size));
      ivec2 a=ivec2(floor(p)), b=(a+1)%size;
      a.y+=row*size;
      b.y+=row*size;
      vec2 f=fract(p);
      return mix(mix(texelFetch(horizonMap,a,0).r,texelFetch(horizonMap,ivec2(b.x,a.y),0).r,f.x),
                 mix(texelFetch(horizonMap,ivec2(a.x,b.y),0).r,texelFetch(horizonMap,b,0).r,f.x),f.y);
    }
    float daylightAt(vec2 local,float y){
      float shade=0., stride=${x[2]}.;
      vec3 sun=lightDir/length(lightDir.xz);
      for(int i=0;i<${x.length-2};i++){
        float run=4.*stride;
        vec2 point=local+run*sun.xz;
        vec2 range=abs(point-focus)/stride;
        // Outside this band the ring may already contain wrapped data
        // from the opposite side. Fade before that can happen.
        float coverage=1.-smoothstep(21.,29.,max(range.x,range.y));
        if(coverage>0.){
          float slope=(hill((point+horizonOrigin)/stride,i)-y)/run;
          shade=max(shade,coverage*smoothstep(-.135,.105,slope-sun.y));
        }
        stride*=2.;
      }
      return 1.-shade;
    }
    #ifndef RIVER
      varying vec3 bedNormal;
      vec3 gradientAt(ivec2 p,int stepCells){
        ivec2 east=ivec2(stepCells,0),north=ivec2(0,stepCells);
        float dx=dataAt(p-east).x-dataAt(p+east).x;
        float dz=dataAt(p-north).x-dataAt(p+north).x;
        return normalize(vec3(dx,2.*spacing*float(stepCells),dz));
      }
    #endif
  #endif
  ${be}
  void main(){
    #ifdef GRID
      ivec2 here=ivec2(position.xz);
      ivec2 parent=here-(here&ivec2(1));
      vec2 p=offset.xy+position.xz*spacing;
      vec2 d=abs(p-focus);
      float blend=smoothstep(morphBand.x,morphBand.y,max(d.x,d.y)/spacing);
      vec2 local=mix(p,offset.xy+vec2(parent)*spacing,blend);
      vec3 a=dataAt(here), b=dataAt(parent);
      float bed=mix(a.x,b.x,blend),water=mix(a.z,b.z,blend);
      elevation=bed-water;
      #ifdef RIVER
        float y=water;
      #else
        float y=bed;
        // The material follows a wider slope than any single facet. Match
        // the exact neighbour spacing at both ends of a level transition.
        if(blend<=0.)bedNormal=gradientAt(here,1);
        else if(blend>=1.)bedNormal=gradientAt(parent,2);
        else bedNormal=mix(gradientAt(here,1),gradientAt(parent,2),blend);
        paintRegions(vec2(a.y,b.y),blend);
      #endif
      sunlit=daylightAt(local,y);
      relative=vec3(local.x,y,local.y)-eye;
      world=vec3(local.x+origin.x,y,local.y+origin.y);
      world.xz+=(drift-128.)*26.74;
    #else
      relative=position;
      world=position+cameraPosition;
      elevation=world.y;
    #endif
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*relative,1.);
  }
`;function Ne(e){let t={value:new n},r={value:new a},i={value:new a},o={value:new a},s={value:new a};function c(e){let n=Math.imul(e^e>>>16,2654435761)>>>0,a=(n>>>28)/15;t.value.set(n>>>8&255,n>>>16&255),r.value.set((n&1?-1:1)*(.65+.18*a),1.08-.345*a,.51).normalize(),i.value.set(.123+.09*a,.407+.046*a,.839-.077*a),o.value.set(.763+.155*a,.896-.054*a,.987-.15*a),s.value.set(1.15,1.055-.069*a,.928-.135*a)}return c(e),{uniforms:{drift:t,lightDir:r,zenith:i,skyline:o,sunlight:s},reset:c}}var Pe=`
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
`,Fe=`
  // Broken banks of high cloud, well above the horizon fade.
  vec2 uv=ray.xz/max(.085,ray.y+.082);
  vec2 breeze=mat2(.86,.51,-.51,.86)*uv*vec2(1.65,3.6)+drift+clock*.002;
  float billow=noiseAt(breeze)+.45*noiseAt(2.4*breeze)+.21*noiseAt(5.1*breeze);
  float cloud=smoothstep(.134,.52,billow)*smoothstep(.02,.19,ray.y);
  vec3 vapour=mix(vec3(.852,.900,.972),vec3(1.,.992,.935),smoothstep(.1,.48,billow));
  vec3 col=mix(skyColor,vapour,.51*cloud)+vec3(.69,.58,.37)*pow(glow,195.);
  gl_FragColor=vec4(mix(col,vec3(1.,.993,.908),smoothstep(.99946,.99958,glow)),1.);
`,Ie=`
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
`,Le=`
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
`;export{Me as atlasVertex,Pe as atmosphere,te as createArchipelago,je as createTerrainAtlas,se as createTerrainStream,Ne as daylight,ye as paintFragment,_e as paintUniforms,Ie as rockShader,Fe as skyShader,Le as waterShader};