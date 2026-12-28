import{C as e,F as t,G as n,M as r,O as i,S as a,U as o,W as s,a as c,l,m as u,p as d}from"./three-Byo5oPGe.js";import{n as f,o as p,s as m}from"./inlet-B5htyPLQ.js";var{floor:h,abs:g,imul:_,min:v,max:y}=Math;function b(e,t,n){let r=_(e,461845907)^_(t,2246822507)^n;return r=_(r^r>>>16,2146121005),r=_(r^r>>>15,2221713035),(r^r>>>16)>>>0}function x(e,t,n,r,i){let a=b(e,t,n),o=a&1?r:-r,s=a&2?i:-i;return a&4?(o+s)*.7071067811865476:a&8?o:s}function S(e){return e*e*e*(e*(e*6-15)+10)}function C(e,t,n){let r=y(0,v(1,(n-e)/(t-e)));return r*r*(3-2*r)}function w(e,t,n){let r=h(e),i=h(t),a=e-r,o=t-i,s=S(a),c=S(o);return 1.4142135623730951*((1-c)*((1-s)*x(r,i,n,a,o)+s*x(r+1,i,n,a-1,o))+c*((1-s)*x(r,i+1,n,a,o-1)+s*x(r+1,i+1,n,a-1,o-1)))}function T(e,t,n){let r=0,i=1,a=.52;for(let o=0;o<5;o++){let s=y(0,1-g(w(e,t,n+o))),c=s*s;r+=a*c*i,i=.25+.75*c,a*=.48;let l=1.68*e+1.26*t;t=1.68*t-1.26*e,e=l}return r}function E(e,t,n){let r=1.64*e+1.23*t,i=1.64*t-1.23*e;return w(e,t,n)+.43*w(r,i,n+1)+.185*w(1.64*r+1.23*i,1.64*i-1.23*r,n+2)}function D(e,t,n){return{u:e+1750*w(e/7900,t/7900,n)+320*w(e/1600,t/1600,n+1),v:t+1750*w(e/7900,t/7900,n+2)+320*w(e/1600,t/1600,n+3)}}function O(e,t,n){let r=h(e),i=h(t),a=1/0,o=0,s=0,c=0;for(let l=i-1;l<=i+1;l++)for(let i=r-1;i<=r+1;i++){let r=b(i,l,n),u=e-i-.25-(r&65535)/131072,d=t-l-.25-(r>>>16)/131072,f=u*u+d*d;f<a&&(a=f,o=u,s=d,c=r)}return{r2:a,dx:o,dz:s,id:c}}function k(e){let t=e-Math.floor(e),n=t<.69?t/.69:(1-t)/.31;return n*(.38+.62*n*(3-2*n))}function A(e,t,n,r,i,a,o,s,c,l,u){let d=C(10,24,u),f=d*C(.51,.84,l),p=d*C(.32,.55,l)*(1-C(.6,.83,l))*(1-C(.41,.82,c));if(f+p===0)return a;let m=a;if(p>0){let e=w(n/4350,r/3650,i+43)+.28*w(r/1650,-n/1650,i+44),t=o+(98+590*c)*C(.035,.25,e)+68*s+36*e;m+=(t-m)*p}let h=C(.18,.65,c);if(f>0&&h<1){let a=w(n/2450,r/1820,i+45),l=(e*.914-t*.406)/818+.55*a+.139*w(e/1330,t/1185,i+46),u=.72*o+27+(.99+.59*a)*(122*k(l)+25*k(l*1.83+.77*a))+c*190*s;m+=(u-m)*f*(1-h)}if(f>0&&h>0){let e=w(n/5350,r/4170,i+47)+.24*w(r/1470,n/1270,i+48),t=375*C(-.29,-.105,e)+475*C(-.015,.15,e)+705*C(.225,.4,e),a=Math.abs(w(n/6180,r/4750,i+49)+.11*w(n/1730,r/1930,i+50)),l=(285+t)*(.36+.68*c)*C(.03,.235,a),u=.78*o+45+l+95*s+30*e;m+=(u-m)*f*h}return m}function j(e,t,n,r,i,a,o,s,c,l,u){let d=C(17,27,u)*(1-C(.21,.52,l))*(1-C(.57,.88,c)),f=(1-C(-1,14,u))*C(.53,.9,c)*(1-C(.52,.9,l)),p=a;if(d>0){let c=.77*e+.23*n,l=.77*t+.23*r,u=C(-.27,.36,w(c/7160,l/6310,i+51)),f=w(c/830,l/520,i+52)+.27*w(l/310,c/355,i+53),m=w((c-248*f)/3270,(l+150*f)/1700,i+76),h=Math.abs(w((c+l)/2560,(l-c)/3790,i+77)+.16*f),g=C(-.12,.16,m+.22*f),_=C(.11,.32,m-.14*f),v=C(.013,.175,h),y=(170*g+_*(407+179*h))*(.23+.77*v),b=.72*o+.28*a+(.33+.67*u)*y+76*s;p+=(b-p)*d}if(f>0){let e=1-C(.026,.31,Math.abs(w(n/7380,r/6400,i+54)+.19*w(r/2840,n/2100,i+55))),t=.7*o+365+835*c+90*w(n/3900,r/3900,i+56)+88*s;p+=(t-p)*f*e}return p}function M(e,t,n,r,i,a,o,s){let c=s*C(.34,.57,o)*C(.17,.52,a);if(c===0)return;let l=O(e/19200,t/19200,n+57);if(l.r2>=.0576)return;let u=Math.sqrt(l.r2),d=.176+(l.id&255)*25e-5,f=c*(1-C(.71*d,d,u));if(f===0)return;let p=.026+(l.id>>>8&63)*18e-5,m=2390+(l.id>>>14&1023),h=w(e/1970,t/1970,n+58)+.43*w(t/720,-e/720,n+59),g=u*(1+.139*h),_=Math.max(0,Math.min(1,(d-g)/(d-p))),v=565+(m-565)*_*(.29+.71*_),y=1-C(.33*p,.96*p,g);return{height:r+(v-730*y+(146*h+235*(i-.5))*(1-.9*y)-r)*f,hot:f>.83&&g<.57*p}}function ee(e,t,n,r,i,a,o,s,c,l){let u=C(84,390,a)*C(.05,.52,s);if(u===0)return a;let d=.819*n-.574*r,f=.574*n+.819*r,p=w(e/4500,t/3300,i+65),m=w((d+1370*p)/6200,f/15300,i+66)+.185*w(f/4570,d/1870,i+67),h=w((f+1290*m)/2380,(d+610*p)/5300,i+68)+.2*w((f-d)/1360,(f+d)/1750,i+69),g=w(e/720,t/610,i+70)+.36*w(t/257,e/237,i+71),_=m+.062*h+.019*g,v=C(-.61,-.08,_)*(1-C(-.068,.17,_)),y=C(.025,.48,Math.abs(h+.11*g)),b=.085+.087*p+.43*c+.394*v+.138*y+.066*g,x=(1-C(.02,.224,Math.abs(_-.335)))*(.46+.32*y);return a+u*(o+l*(s*(235+s*3500*Math.max(.01,b)*(1-x)))-a)}function te(e,t,n,r,i,a){let o=C(125,670,a);if(o===0)return a;let s=w((.81*e+.59*t)/330,(.81*t-.59*e)/870,i+72),c=w(e/160,t/213,i+73)+.43*w(t/84,e/72,i+74),l=w((n+.83*r)/945,(r-.83*n)/2140,i+75)+.34*s+.17*c,u=(1-C(.008,.295,Math.abs(l)))*C(-.33,.44,s+.25*c),d=(a+.012*n-.068*r+107*s+31*c)/194,f=d-Math.floor(d);return a+o*(91*(C(.12,.67,f)-f)+46*s+12*c+36*l-74*u)}function ne(e,t,n){let r=.616*e-.788*t,i=.788*e+.616*t;return C(.135,.799,w(r/97200,i/70300,n+85)+.181*w(i/34600,r/48600,n+86))}function re(e,t,n,r,i,a,o,s){let c=C(.008,.264,r),l=.615*e-.788*t,u=.788*e+.615*t,d=w(l/43200,u/35600,n+81)+.28*w(u/12600,l/17300,n+82),f=C(-.31,.04,d),p=C(.13,.49,d),m=w((e+t*.12)/15700,t/20800,n+83),h=w(t/6400,e/4690,n+84),g=C(.029,.426,Math.abs(m+.167*h)),_=(1570*f+3060*p)*(1+.16*h+.14*d),v=i*630+430*(w(l/3350,u/2700,n+90)+.46)*f,y=(a-o)*1.18+Math.max(0,_+v),b=o+(a-o)*(1-c)+c*g*y,x=m+.167*h,S=C(.131,.463,w(e/70900,t/53800,n+96)+.148*w(t/31600,e/19600,n+97));if(s<=.15)return ie(b,x,0,S);let T=C(.15,1,s),E=w(l/24300,u/29300,n+87),D=w((l+5750*E)/26300,u/71400,n+88),O=1-C(.004,.72,Math.abs(D-.16*E)),k=w(l/12100,u/10300,n+89),A=1-C(.012,.81,Math.abs(k+.22*D)),j=1-Math.abs(w(l/8e3,u/15700,n+91)),M=T*(680+T*(10500+9850*O+4430*A*O+2110*j*j));return ie(b,x,M*(1+3.67*C(130,25800,M)),S)}function ie(e,t,n,r){if(e<=100)return e+n;let i=e-100,a=Math.abs(t),o=C(-.16,.2,t),s=C(.05,.225,a),c=C(.1-.05*o,.44-.09*o,a),l=C(.24,.58,a),u=C(100,1440,e),d=1.37+1.45*s+4.62*c+1.63*l,f=i*(1+u*(d+(.63+.56*s+1.12*l-d)*r-1));return 100+f/(1+3e-6*f)+n}var N={ocean:0,shoal:1,beach:2,meadow:3,forest:4,jungle:5,savanna:6,dunes:7,badlands:8,tundra:9,taiga:10,alpine:11,glacier:12,volcanic:13,wetland:14};function P(e,t,n){return 13+38*E(e/12e4,t/12e4,n+31)+4*w(t/19200,e/19200,n+34)}function ae(e,t,n){return w(e/25e3,t/25e3,n+35)+.32*w(t/9900,e/9900,n+36)}function oe(e,t){return e-.0065*Math.max(0,t)}var se=[[N.meadow,14,.48,.25],[N.forest,13,.17,.45],[N.jungle,28,.2,.41],[N.savanna,26,.63,.26],[N.dunes,28,.94,.17],[N.badlands,22,.86,.8],[N.tundra,-5,.66,.3],[N.taiga,0,.23,.35],[N.alpine,5,.5,.93],[N.glacier,-9,.35,.97],[N.wetland,18,.06,.04]];function ce(e){let t=Math.max(0,1-e/32);return t*=t,t*=t,t*=t,t*=t,t*t}function F(e){return e+258048}function le(e,t,n,r,i,a=!1){if(e<=-42)return F(N.ocean);if(e<=0)return F(N.shoal);if(e<=1)return F(N.beach);let o=oe(r,e),s=.55*n+.45*C(100,1470,e),c=C(.43,.66,i)*C(.18,.62,n)*C(18,250,e),l=C(1,18,e),u=l<1?N.beach:N.volcanic,d=0,f=0,p=l<1?1-l:c*1.36,m=0,h=0,g=0;for(let n=0;n<se.length;n++){let[r,i,a,c]=se[n],_=(o-i)/9.5,v=(t-a)/.25,y=(s-c)/.34,b=ce(_*_+v*v+y*y)*l;r===N.glacier&&(b*=C(540,1430,e)),r===N.alpine&&(b*=C(235,965,e)),r===N.wetland&&(b*=1-C(110,420,e)),b>p?(g=h,f=d,h=m,d=u,m=p,u=r,p=b):b>m?(g=h,f=d,h=m,d=r,m=b):b>h?(g=h,f=r,h=b):b>g&&(g=b)}let _=p+m+h-3*g;if(_<1e-15)return F(o<0?N.tundra:N.meadow);let v=Math.round(63*(p-g)/_),y=Math.min(63-v,Math.round(63*(m-g)/_)),b=u+16*d+256*f+4096*(v+64*y);return a?-b:b}function ue(e){return Math.abs(e)&15}var{max:I}=Math;function L(e){function t(t,n){let r=t+5200*w(t/21500,n/21500,e+1)+780*w(t/4100,n/4100,e+2),i=n+5200*w(t/21500,n/21500,e+3)+780*w(t/4100,n/4100,e+4);return .222+w(r/72e3,i/72e3,e+5)+.43*w(i/27100,-r/27100,e+6)+.205*w(r/9400,i/9400,e+7)+.083*w(i/3010,r/3010,e+8)+.025*w(r/790,i/790,e+9)}function n(t,n){return C(-.32,.48,w(t/20500,n/20500,e+11)+.38*w(n/8250,t/8250,e+12)+.16*w(t/3330,n/3330,e+13))}function r(t,n){return C(-.48,.52,w(t/39500,n/39500,e+28)+.31*w(n/13100,t/13100,e+29))}function i(i,a,o){let s=ne(i,a,e),c=I(0,.15-s),l=I(t(i,a),.6*s-.09-120*c*c);if(l<=0){let e=395*l/(.41-l);return o&&(o.zone=le(e,0,0,0,0)),e}let u=n(i,a),{u:d,v:f}=D(i,a,e+14),p=52+26*w(d/6200,f/6200,e+18)+18*w(f/1330,d/1330,e+19)+11*w(i/391,a/391,e+20)+4*w(i/106,a/106,e+21),m=C(0,.08,l)*I(5,p)+18*C(.12,.9,l),h=T((.8*d+.6*f)/8100,(.8*f-.6*d)/5250,e+22),g=u*(320+u*3700*h),_=C(.005,.195,l),v=m+_*g,y=r(i,a),b=P(i,a,e),x=ae(i,a,e),S=C(.035,.13,l)*C(86,163,v),E=v;if(S>0){let t=j(i,a,d,f,e,A(i,a,d,f,e,ee(i,a,d,f,e,v,m,u,h,_),m,h,u,y,b),m,h,u,y,b);E+=(te(i,a,d,f,e,t)-E)*S}let O=M(i,a,e,E,h,u,x,S);return O&&(E=O.height),E=re(i,a,e,l,u,E,m,s),o&&(o.zone=le(E,y,u,b,x,O?.hot)),E}let[a,o,s]=de(e,i);function c(e,t){return{dry:r(e,t),high:n(e,t)}}return{launchY:s,height(e,t){return i(a+e,o+t)},climate(e,t){return c(a+e,o+t)},sample(e,t,n){n.height=i(a+e,o+t,n)},inspect(t,n){t+=a,n+=o;let r={height:0,zone:0},s=i(t,n,r),{dry:l,high:u}=c(t,n),d=P(t,n,e),f=ae(t,n,e),p=r.zone;return{height:s,dry:l,high:u,odd:f,temperature:oe(d,s),mix:p,region:ue(p)}}}}var R=new Map;function de(e,t){let n=R.get(e);if(n)return n;let r=fe(e,t);return R.size===16&&R.delete(R.keys().next().value),R.set(e,r),r}function fe(e,t){let n=0,r=0,i=138,a=-1/0,o=b(e,101,329)%5,s=o>=3,c=o===0,l=[];for(let n=0;n<3072;n++){let r=(b(n,1,e)%32e3-16e3)*10,i=(b(n,2,e)%32e3-16e3)*10,a=t(r,i);if(a<14||a>(c?86:s?25e3:2500)||s&&a<1200)continue;let o=c?138:Math.round(a+(s?3950:1580)),u=t(r,i+3e3),d=t(r,i+6e3);if(u>o-50||d>o-50)continue;let f=t(r,i+1500),p=t(r,i+4500);if(f>o-50||p>o-50)continue;let m=0,h=0,g=0,_=0,v=0,y=0;for(let e=-2;e<=2;e++){let n=-1,a=0;for(let s of[1700,3400,6200,9300,12800,18100,24300,30900]){let c=t(r+e*s*.334,i+s)-o;n=I(n,c/s),s<=9300&&(m=I(m,c)),a=I(a,c)}e||(v=n),n<.36&&h++,n>1&&g++,_=I(_,a),y+=C(.072,.268,n)*(1-C(.325,.598,n))}let x=C(.043,.202,v)*(1-C(.285,.46,v)),S=C(4500,11e3,_)*(1-C(18100,38e3,_)),w=C(1120,3750,m)*(1-C(6300,11300,m)),T=1-C(1090,2450,I(t(r+1650,i+1350),t(r-1650,i+1350))-o),E=1.5*y+1.05*h-1.16*g+2.56*x+2.63*S+2.1*w+1.36*T+C(0,24,Math.min(u,f,p,d))-.75*C(0,1550,o-4500-d);l.push({x:r,z:i,y:o,score:E})}l.sort((e,t)=>t.score-e.score);for(let{x:e,z:o,y:s,score:c}of l.slice(0,32)){let l=0,u=0;for(let n=-5;n<=5;n++){let r=-1;for(let i=580;i<=29100&&(r=I(r,(t(e+n*i*.129,o+i)-s)/i),!(r>.83));i+=315+.152*i);let i=1-C(.244,.62,r);l+=i*(n===0?1.8:1),u+=C(.032,.25,r)*i}let d=c*.46+l*1.75+u;if(d<=a)continue;let f=!0;for(let n=70;n<=6e3;n+=70)if(t(e,o+n)>s-43){f=!1;break}if(f){for(let n=0;n<=6e3;n+=10)if(t(e,o+n)>s-40){f=!1;break}f&&(n=e,r=o,i=s,a=d)}}if(!Number.isFinite(a))for(let e=0;e<=6e3;e+=10)i=I(i,Math.ceil(t(0,e))+280);return[n,r,i]}var pe=16384*(Float64Array.BYTES_PER_ELEMENT+2*Float32Array.BYTES_PER_ELEMENT);function z(e,t,n){return(e/n&127)+128*(t/n&127)}function B(e,t){return(e%5+5)%5+5*((t%5+5)%5)}function me(e){let t=e*128,n=Array(25),r;function i(e,t){let r=n[B(e,t)];return r&&r.x===e&&r.z===t?r:void 0}function a(e,n){let a=Math.floor(e/t),o=Math.floor(n/t);return(!r||r.x!==a||r.z!==o)&&(r=i(a,o)),r}function o(t){if(t.step!==e||t.heights.length!==16384||t.zones.length!==16384||t.water.length!==16384)throw Error(`Invalid terrain tile`);n[B(t.x,t.z)]=t,r=void 0}function s(){n.fill(void 0),r=void 0}return{span:t,step:e,get:a,find:i,install:o,clear:s,get size(){return n.filter(Boolean).length}}}function he(){return new Worker(new URL(``+new URL(`terrainWorker-3SMsQa0u.js`,import.meta.url).href,``+import.meta.url),{type:`module`})}function V(e,t){return e.epoch===t.epoch&&e.seed===t.seed&&e.step===t.step&&e.x===t.x&&e.z===t.z}function ge(e=he){let t=m.map(me),n=t[0],r=new Map(t.map(e=>[e.step,e])),i=[],a=[],o=[],s=!1,c=0,l=0,u=1/0,d=1/0,f=0,p=0,h=0,g=0,_=0;function v(){a.length=0,u=1/0}function y(){s=!0,v();for(let{worker:e}of i)e.terminate();i.length=0}function b(e){if(e.job||s)return;let t=a.pop();if(t){e.job=t;try{e.worker.postMessage(t)}catch{y()}}}function x(e,t){if(!(!e.job||!V(e.job,t)||s)){if(e.job=void 0,t.epoch===l){let e=r.get(t.step);u!==1/0&&Math.abs(t.x-Math.floor(u/e.span))<=2&&Math.abs(t.z-Math.floor(d/e.span))<=2&&(e.install(t),o[_++%128]=t.ms)}b(e)}}function S(){try{for(let t=0;t<3;t++){let t=e(),n={worker:t};i.push(n),t.onmessage=({data:e})=>x(n,e),t.onerror=e=>{e.preventDefault(),y()},t.onmessageerror=y}}catch{y()}}function C(e,n,r,o){if(s||!l||(e-u)**2+(n-d)**2<200**2&&(r-f)**2+(o-p)**2<220**2||(i.length||S(),s))return;u=e,d=n,f=r,p=o,a.length=0;let m=Math.max(1,r*r+o*o);for(let s=0;s<t.length;s++){let{span:u,step:d,find:f}=t[s],p=Math.floor(e/u),h=Math.floor(n/u);for(let t=h-2;t<=h+2;t++)for(let h=p-2;h<=p+2;h++){if(f(h,t))continue;let p=(h+.5)*u-e,g=(t+.5)*u-n,_=Math.max(0,Math.min(20,(r*p+o*g)/m)),v=Math.max(Math.abs(p-r*_),Math.abs(g-o*_))/u,y=.77*u/Math.sqrt(m),b=Math.max(0,_-y)+8*Math.max(0,v-.77)+s*.065,x={epoch:l,seed:c,step:d,x:h,z:t,score:b};i.some(e=>e.job&&V(e.job,x))||a.push(x)}}a.sort((e,t)=>t.score-e.score);for(let e of i)b(e)}function w(e){v();let i=++l;c=e;for(let e of t)e.clear();o.length=0,h=g=_=0;let a=L(c);function s(e,t){if(i!==l||e%n.step!==0||t%n.step!==0)return a.height(e,t);let r=n.get(e,t);return r?(h++,r.heights[z(e,t,n.step)]):(g++,a.height(e,t))}function u(e,t,o,s=n.step){let c=r.get(s);if(i===l&&c&&e%s===0&&t%s===0){let n=c.get(e,t);if(n){let r=z(e,t,s);o.height=n.heights[r],o.zone=n.zones[r],o.water=n.water[r],h++;return}g++}o.water=0,a.sample(e,t,o)}return{height:s,sample:u,climate:a.climate,launchY:a.launchY}}function T(){let e=o.slice().sort((e,t)=>e-t),n=t.reduce((e,t)=>e+t.size,0),r=i.filter(e=>e.job).length;return{disabled:s,workers:i.length,queued:a.length,inFlight:r,resident:n,hits:h,misses:g,finished:_,p95:e[Math.ceil(e.length*.95)-1],bytes:(n+r)*pe}}return{createWorld:w,tick:C,pause:v,stats:T}}var H=256,{floor:U,abs:W,min:_e,max:ve,round:ye}=Math;function G(e,t,n,r){let i=e*n,a=t*n,o=U(i),s=U(a),c=C(0,1,i-o),l=C(0,1,a-s),u=n-1;return((1-l)*((1-c)*b(o&u,s&u,r)+c*b(o+1&u,s&u,r))+l*((1-c)*b(o&u,s+1&u,r)+c*b(o+1&u,s+1&u,r)))/2147483648-1}function be(e,t){let n=G(e,t,4,911),r=G(t,e,8,917),i=e+.046*n+.009*r,a=t-.031*r+.026*n,o=G(i+a,i-a,8,919),s=G(2*i-a,i+a,16,929),c=G(i,a,32,937),l=G(i+a,a,64,941),u=1-C(.005,.13,W(o+.19*s+.08*c)),d=1-C(.008,.19,W(s+.23*c+.14*l));return .52+.16*n+.1*r+.18*o+.145*s+.08*c+.04*l+.026*G(e,t,128,953)-.16*u-.09*d}function xe(){let n=new Uint8Array(H*H*4),r=new Float32Array(H*H);for(let e=0;e<H;e++)for(let t=0;t<H;t++)r[e*H+t]=be(t/H,e/H);let i=(e,t)=>r[(t&255)*H+(e&255)],o=e=>ye(_e(1,ve(0,e))*255);for(let e=0;e<H;e++)for(let t=0;t<H;t++){let r=4*(e*H+t),a=i(t,e),s=i(t-1,e),c=i(t+1,e),l=i(t,e-1),u=i(t,e+1);n[r]=o(.5+2.5*(s-c)),n[r+1]=o(.5+2.5*(l-u)),n[r+2]=o(a),n[r+3]=o(.5+5*(a-.25*(s+c+l+u)))}let s=new l(n,H,H);return s.wrapS=s.wrapT=t,s.magFilter=a,s.minFilter=e,s.generateMipmaps=!0,s.needsUpdate=!0,s}var K=[14464119,16771245,0,0,0,0,0,0,0,2200],Se={ocean:K,shoal:K,beach:K,meadow:[3363648,10398809,0,0,0,0,0,0,0,2070],forest:[1259573,6062657,0,0,0,0,0,0,1,1940],jungle:[674104,5608774,0,0,0,0,0,0,1,2960],savanna:[7304002,13544539,0,0,0,0,0,0,0,2600],dunes:[13667148,16109189,1,0,0,0,0,0,0,2910],badlands:[10895401,16031064,0,1,0,0,0,0,0,2510],tundra:[7634788,11581856,0,0,0,0,0,0,0,1070],taiga:[1326900,5472628,0,0,0,0,0,0,.78,1250],alpine:[3689286,9871729,0,0,1,0,0,0,0,1600],glacier:[8502490,14413050,0,0,1,1,0,0,0,1030],volcanic:[2499895,6837844,0,0,0,0,1,0,0,3140],wetland:[3370088,8693086,0,0,0,0,0,1,0,1760]},Ce=e=>new s(e>>>16,e>>8&255,e&255).divideScalar(255),q=[];for(let e of Object.keys(N))q[N[e]]=Se[e];var we={reliefMap:{value:xe()},deepTint:{value:q.map(e=>Ce(e[0]))},brightTint:{value:q.map(e=>Ce(e[1]))},mineral:{value:q.map(e=>new n(e[2],e[3],e[4],e[5]))},habitat:{value:q.map(e=>new n(e[6],e[7],e[8],e[9]))}},Te=`
#if defined(GRID) && !defined(RIVER)
  varying vec3 lowTint, highTint;
  varying vec4 rockMix, ecoMix;
  varying float vent;
#endif
`,Ee=Te,De=Te+`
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
`,J=16,Oe=p(J,0,0,0);function ke(e){return[0,1,2,3].map(t=>p(e,J/2,t&1,t>>1))}var Ae=ke(J),je=ke(32);function Me(e,t,n,r){let i=n+2*r;return e===10&&t>=1?Oe:e===20&&t>=1?(t>=2?Ae:je)[i]:e===40&&t>=2?je[i]:f(e,n,r)}function Ne(e,t,n){let r=Math.max(0,Math.min(1,t-e));n.set(20-10*r,29-16*r)}function Pe(e,t,n,r){let i=e===2?1425:1500,a=e===2?1100:1200,o=2*Math.max(0,Math.min(1,Math.max((t-i+350)/350,(n-a+450)/450)));return e+Math.min(3*r,Math.max(-3*r,o-e))}var{floor:Y,abs:Fe}=Math,X=69,Ie=37,Z=16e3;function Q(e,t){let n=e%t;return n<0?n+t:n}function $(e,t=X){let n=new Float32Array(e*t*t*3),a=new l(n,t,t*e,r,u);return a.internalFormat=`RGB32F`,a.minFilter=a.magFilter=i,a.generateMipmaps=!1,{data:n,texture:a,size:t}}function Le(){let e=[];for(let t=-32;t<=32;t++)for(let n=-32;n<=32;n++)e.push(n,0,t);return new d(e,3)}function Re(){let e=$(2),t=$(2,Ie),r=$(m.length-2),i=0,a=Le(),l=new o,u=new o,d=new s,f=new Map;function p(e,t,n){return{heightMap:{value:e},offset:{value:t},atlasRow:{value:n},horizonMap:{value:r.texture},horizonOrigin:{value:l},origin:{value:u},eye:{value:d},morphBand:{value:new o(20,29)}}}function h(o,s){let l=m.indexOf(o);if(l===-1||!s.sample)throw Error(`Expected a sampled terrain level`);let d=l<2?l:l-2,h=new n,g=l<2?e:r,_=p(g.texture,h,d*X);f.set(o,_);let v=new c;v.setAttribute(`position`,a);let y={height:0,zone:0},b=s.sample,x=1/0,S=1/0;function C(e,n){let r=2*Y(e/(o*2)),a=2*Y(n/(o*2)),s=Y(e/o)-r,c=Y(n/o)-a;v.setIndex(Me(o,i,s,c)),Ne(l,i,_.morphBand.value);let{texture:f,data:p,size:m}=l<2&&i>=2?t:g,C=d*m,w=(m-1)/2;if(_.heightMap.value!==f&&(_.heightMap.value=f,_.atlasRow.value=C,x=S=1/0),h.set(r*o-u.x,a*o-u.y,Q(r,m),Q(a,m)),r===x&&a===S)return 0;let T=r-x,E=a-S,D=Fe(T)>=m||Fe(E)>=m;x=r,S=a;let O=0;for(let e=0;e<m;e++){let t=D||e+E<0||e+E>=m,n=t||T<0?0:m-T,i=t||T>=0?m:-T;if(n===i)continue;let s=a-w+e,c=(C+Q(s,m))*m;for(let e=n;e<i;e++){let t=r-w+e,n=3*(c+Q(t,m));y.water=0,b(t*o,s*o,y,o),p[n]=y.height,p[n+1]=y.zone,p[n+2]=y.water}O+=i-n}let k=!1,A=!1,j=(C+m)*m*3;for(let e=C*m*3;e<j&&!(k&&A);e+=3)p[e]<=p[e+2]?k=!0:A=!0;return v.userData.wet=k,v.userData.dry=A,f.needsUpdate=!0,O}function w(e,t){if(!t.sample)throw Error(`Expected a sampled terrain field`);b=t.sample,x=S=1/0}return{geo:v,step:o,update:C,reseed:w}}function g(e,t,n){u.set(Y(e/Z)*Z,Y(t/Z)*Z);let r=X*m[m.length-1];l.set(Q(u.x,r),Q(u.y,r)),n.set(e-u.x,t-u.y)}function _(e){d.set(e.x-u.x,e.y,e.z-u.y)}function v(e,t,n){i=Pe(i,e,t,n)}return{createGrid:h,layers:f,move:g,camera:_,adapt:v,bytes:e.data.byteLength+t.data.byteLength+r.data.byteLength}}var ze=`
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
      float shade=0., stride=${m[2]}.;
      vec3 sun=lightDir/length(lightDir.xz);
      for(int i=0;i<${m.length-2};i++){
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
  ${De}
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
`;function Be(e){let t={value:new o},n={value:new s},r={value:new s},i={value:new s},a={value:new s};function c(e){let o=Math.imul(e^e>>>16,2654435761)>>>0,s=(o>>>28)/15;t.value.set(o>>>8&255,o>>>16&255),n.value.set((o&1?-1:1)*(.65+.18*s),1.08-.345*s,.51).normalize(),r.value.set(.123+.09*s,.407+.046*s,.839-.077*s),i.value.set(.763+.155*s,.896-.054*s,.987-.15*s),a.value.set(1.15,1.055-.069*s,.928-.135*s)}return c(e),{uniforms:{drift:t,lightDir:n,zenith:r,skyline:i,sunlight:a},reset:c}}var Ve=`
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
`,He=`
  // Broken banks of high cloud, well above the horizon fade.
  vec2 uv=ray.xz/max(.085,ray.y+.082);
  vec2 breeze=mat2(.86,.51,-.51,.86)*uv*vec2(1.65,3.6)+drift+clock*.002;
  float billow=noiseAt(breeze)+.45*noiseAt(2.4*breeze)+.21*noiseAt(5.1*breeze);
  float cloud=smoothstep(.134,.52,billow)*smoothstep(.02,.19,ray.y);
  vec3 vapour=mix(vec3(.852,.900,.972),vec3(1.,.992,.935),smoothstep(.1,.48,billow));
  vec3 col=mix(skyColor,vapour,.51*cloud)+vec3(.69,.58,.37)*pow(glow,195.);
  gl_FragColor=vec4(mix(col,vec3(1.,.993,.908),smoothstep(.99946,.99958,glow)),1.);
`,Ue=`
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
`,We=`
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
`;export{ze as atlasVertex,Ve as atmosphere,L as createArchipelago,Re as createTerrainAtlas,ge as createTerrainStream,Be as daylight,Ee as paintFragment,we as paintUniforms,Ue as rockShader,He as skyShader,We as waterShader};