import{jeweller as D}from"./jeweller.js?v=958e983c06";import{lustre as h}from"./portico.js?v=e3840f32d8";const{cos:z,sin:b,PI:V,sqrt:E,abs:I,min:J,cosh:T,hypot:B}=Math,N=2*V,x=0,K=1,L=2,O=3,G=4;export const tiers=[{count:5,r:.52,z:-1.7,turn:V/2},{count:10,r:.97,z:-2.44,turn:V/2+V/10}];const y={r:.29,z:-.94},A={r:.62,z:-2.74};export const bowl={r:.6,z:A.z-.05,deep:.44};const _=(r,c,s)=>[r*z(c),r*b(c),s],j=tiers.flatMap(({count:r,r:c,z:s,turn:t})=>Array.from({length:r},(e,u)=>({r:c,z:s,a:t+u*N/r}))),R=.235;export const candles=()=>j.map(({r,z:c,a:s})=>_(r,s,c+R));export function hanging(r,c){let s=.001,t=60;for(let p=0;p<80;p++){const l=(s+t)/2;(T(l)-1)/(2*l)*r<c?s=l:t=l}const e=s,u=r/(2*e);return p=>u*(T(e*(2*p-1))-T(e))}export function seeds(r=233){const c=V*(3-E(5));return Array.from({length:r},(s,t)=>{const e=bowl.r*E((t+.5)/r);return _(e,t*c,bowl.z-bowl.deep*E(1-(e/bowl.r)**2*.97))})}export const plainFrom=(r,c)=>B(r-h.x,c-h.y)>8.5;export function lustreMesh(r=!1){const c=D([h.x,h.y,h.top],K,h.size,r),{data:s,stone:t,tube:e,turned:u,strand:p}=c;u([0,0],[[.135,0],[.135,-.03],[.115,-.045],[.1,-.075],[.045,-.1],[.03,-.13],[0,-.135]],24,x);for(let o=0;o<11;o++){const a=-.165-o*.064,m=o*V/2;e(Array.from({length:12},(w,v)=>{const k=v*N/12,n=.026*z(k);return[n*z(m),n*b(m),a+.046*b(k)]}),.0085,5,x,!0)}Q(c),W(c,y.r,y.z-.055,y.z+.035,20);for(let o=0;o<20;o++)C(c,o*N/20,y.r+.012,y.z+.03,o%2?.15:.25,o%2?.036:.05);for(let o=0;o<10;o++){const a=o*N/10;e([_(.05,a,y.z-.02),_(y.r-.01,a,y.z-.015)],.008,5,x);const[m,w]=_(y.r+.14,a,0);t([m,w,y.z+.13],.015,.085,6,.25,o)}for(const o of j)U(c,o);W(c,A.r,A.z-.05,A.z+.05,40);for(let o=0;o<30;o++)C(c,o*N/30,A.r+.01,A.z+.05,o%3?.075:.13,o%3?.03:.042);for(let o=0;o<55;o++){const[a,m]=_(A.r+.016,(o+.5)*N/55,0),w=o%2?.085:.125;t([a,m,A.z-.066-w*.22],.0125,w,6,.22,o)}for(let o=0;o<40;o++){const a=(o+.5)*N/40,m=y.z-.045,w=m-A.z-.04;p(v=>_(y.r-.01+(A.r-y.r)*v**2.3,a,m-w*(1-(1-v)**1.25)),23,v=>.0155+.009*v)}X(c),seeds().forEach(([o,a,m],w)=>{const v=B(o,a)/bowl.r;t([o,a,m],.032-.005*v,.085+.02*(1-v),6,.36,w*.7)});const l=bowl.z-bowl.deep;u([0,0],[[0,l-.145],[.03,l-.135],[.045,l-.11],[.03,l-.085],[.06,l-.065],[.08,l-.035],[.05,l-.01],[0,l]],16,x);const i=(h.tip-h.top)/h.size,f=l-.14-i;return t([0,0,i+f*.66],.058,f,10,.34),new Float32Array(s)}function W({turned:r,tube:c},s,t,e,u){const p=l=>c(Array.from({length:60},(i,f)=>_(s+.008,f*N/60,l)),.011,7,x,!0);r([0,0],[[s,t],[s,e]],60,G),r([0,0],[[s-.012,e],[s-.012,t]],60,x),p(t),p(e);for(let l=0;l<u;l++){const[i,f]=_(s+.002,(l+.5)*N/u,0),o=(e-t)*.17;r([i,f],[[0,(t+e)/2-o*1.5],[o,(t+e)/2-o*.6],[o,(t+e)/2+o*.6],[0,(t+e)/2+o*1.5]],6,x)}}function Q({turned:r,stone:c}){const s=(t,e)=>r([0,0],[[.018,t-.05],[e*.55,t-.045],[e,t-.018],[e,t+.018],[e*.55,t+.045],[.018,t+.05]],18,x);r([0,0],[[.018,-2.92],[.018,-.84]],8,x);for(const[t,e]of[[-.88,.06],[-1.36,.085],[-1.86,.1],[-2.34,.085],[-2.62,.13],[-2.86,.07]])s(t,e);for(const t of[0,V/10])c([0,0,-1.62],.115,.4,10,.5,t);r([0,0],[[.03,-1.31],[.05,-1.27],[.085,-1.16],[.08,-1.06],[.045,-.98],[.03,-.93]],20,G),r([0,0],[[.03,-2.29],[.065,-2.24],[.115,-2.12],[.105,-2],[.055,-1.92],[.03,-1.91]],20,G)}function U({turned:r,tube:c,stone:s},{r:t,z:e,a:u}){const p=t>.7,l=p?1:.8,i=z(u),f=b(u),o=(n,d)=>[n*i,n*f,d],[a,m]=o(t,0),w=[[.06,e-.02],[t*.34,e-.44*l],[t*1.06,e-.5*l],[t,e-.05]],v=n=>{const d=1-n,g=[d*d*d,3*d*d*n,3*d*n*n,n*n*n];return[0,1].map(M=>w.reduce(($,q,F)=>$+g[F]*q[M],0))};c(Array.from({length:15},(n,d)=>o(...v(d/14))),n=>(.02-.009*n)*(p?1:.85),7,x);const k=(n,d,g)=>{const[M,$]=v(n);c(Array.from({length:18},(q,F)=>{const P=F/17,H=P*6.6,S=d*(1-.82*P);return o(M+g*(d-S*z(H)),$+S*b(H)+d*.3*P)}),q=>.0115-.006*q,5,x)};k(.3,.085*l,1),k(.62,.06*l,-1);for(const n of[.12,.46,.8]){const[d,g]=v(n);r(o(d,g),[[0,g-.022],[.024*l,g-.008],[.024*l,g+.008],[0,g+.022]],8,x)}r([a,m],[[.012,e-.065],[.03,e-.055],[.018,e-.035],[.034,e-.015]],10,x);for(let n=0;n<12;n++){const d=n*N/12,g=.098*l,[M,$]=[a+g*z(d),m+g*b(d)];s([a+g*.55*z(d),m+g*.55*b(d),e-.004],.03*l,.03,5,.5,d),s([M,$,e-.03],.0125,n%2?.07:.1,6,.24,d)}r([a,m],[[.02,e],[.034,e+.008],[.022,e+.025],[.026,e+.055],[.03,e+.06]],12,x),r([a,m],[[.019,e+.055],[.019,e+R-.03],[0,e+R-.026]],10,O),r([a,m],[[0,e+R-.03],[.016,e+R-.012],[.0195,e+R+.008],[.0145,e+R+.038],[.006,e+R+.066],[0,e+R+.082]],10,L)}function X({strand:r,stone:c}){const s=({r:i,z:f,a:o},a)=>[..._(i-a,o,0).slice(0,2),f-.03],t=[],e=(i,f,o,a,m)=>{const w=B(f[0]-i[0],f[1]-i[1]),v=hanging(w,o),k=n=>[i[0]+(f[0]-i[0])*n,i[1]+(f[1]-i[1])*n,i[2]+(f[2]-i[2])*n+v(n)];r(k,a,n=>m*(.72+.5*(1-I(2*n-1)))),t.push(k(.5))};let u=0;for(const{count:i}of tiers){const f=j.slice(u,u+i);f.forEach((o,a)=>e(s(o,-.06),s(f[(a+1)%i],-.06),i>5?.17:.2,(i>5,17),.0155)),u+=i}for(const[i,f,o]of t)c([i,f,o-.055],.019,.11,6,.26);const[p,l]=[j.slice(0,5),j.slice(5)];for(const i of p)for(const f of l){const o=s(i,0),a=s(f,.05);I(Math.atan2(b(i.a-f.a),z(i.a-f.a)))<.4&&e(o,a,.13,20,.0125)}}function C({sheet:r},c,s,t,e,u){const l=[-1,-.5,0,.5,1],i=Array.from({length:9},(f,o)=>{const a=o/8,m=a*a*3.4,w=s+e*(.06*a+.17*(1-z(m))),v=t+e*(.8*a+.17*b(m)),k=u*(.55+.45*b(V*J(1,.15+.95*a)))*(1-.9*a**6)*(o%2?1.14:.88);return l.map(n=>{const d=w+u*(.55*n*n-.16*(1-I(n)));return[d*z(c)-k*n*b(c),d*b(c)+k*n*z(c),v-u*.5*n*n*a]})});r(i,x,[0,0,t-e])}export const lustreSources=(r,c)=>[`${r}
layout(location=0) in vec4 point;
layout(location=1) in vec3 normal;
out vec3 world, facing;
flat out vec3 cut;
flat out int kind;
${c}
void main() { world=point.xyz; facing=cut=normal; kind=int(point.w+.5); gl_Position=lensed(world); }`,`${r}
in vec3 world, facing;
flat in vec3 cut;
flat in int kind;
out vec4 color;
const vec3 middle=vec3(${[h.x,h.y,h.top+h.size*tiers[1].z].map(s=>s.toFixed(3)).join(",")});
// What stands in a direction from it: coffers overhead, pale stone and the lit doors to the north, the night beyond the columns to the
// south, and the floor.
vec3 about(vec3 d) {
  vec3 wall=mix(vec3(.030,.042,.095),vec3(.60,.42,.26),smoothstep(-.25,.45,d.y));
  wall*=.72+.28*step(.30,abs(fract(atan(d.x,d.y)*1.9099)-.5));
  vec2 q=abs(fract(d.xy/max(.2,d.z)*.62)-.5);
  vec3 over=mix(vec3(.74,.55,.35),vec3(.05,.07,.17),step(max(q.x,q.y),.30));
  return mix(mix(vec3(.15,.105,.070),wall,smoothstep(-.55,-.05,d.z)),over,smoothstep(.35,.62,d.z));
}
// Its own candles as a facet catches them: two rings of them.
float candles(vec3 d) {
  float a=atan(d.y,d.x)*.1591549, low=abs(fract(a*10.+.5)-.5), high=abs(fract(a*5.+.25)-.5), u=(d.z-.10)*4.2, v=(d.z-.52)*4.2;
  return exp(-low*low*46.-u*u)+.8*exp(-high*high*70.-v*v);
}
void main() {
  vec3 V=normalize(vec3(eye.xy,stature)-world), N=normalize(kind==1 ? cut : facing);
  if (dot(N,V)<0.) N=-N;
  float edge=1.-clamp(dot(N,V),0.,1.), glow=0.;
  vec3 R=reflect(-V,N), rgb;
  // How near the candles are, all round: the light it stands in.
  float near=.55+.45*exp(-3.*abs(world.z-middle.z));
  if (kind==0) {
    vec3 gold=vec3(1.,.735,.36);
    rgb=gold*(about(R)*1.10+vec3(1.,.86,.64)*candles(R)*.90+vec3(.40,.35,.30)*near)+vec3(1.,.90,.70)*.20*pow(edge,4.);
    glow=.05+.16*candles(R);
  } else if (kind==1) {
    // A ray bends in at this facet and out at another, whose tilt is guessed from this one's. Blue bends more than red.
    vec3 back=normalize(N*.35+vec3(N.y,-N.x,.55*sign(N.z))), into=refract(-V,N,.66), away=reflect(into,back), split=back*.045;
    vec3 seen=vec3(about(normalize(into-split)).r,about(into).g,about(normalize(into+split)).b);
    float inner=max(candles(away),candles(into)), fresnel=.06+.94*pow(edge,5.);
    vec3 fire=vec3(pow(max(0.,dot(away,normalize(vec3(.30,.42,.86)))),18.),pow(max(0.,dot(away,normalize(vec3(.34,.40,.85)))),18.),pow(max(0.,dot(away,normalize(vec3(.38,.38,.84)))),18.));
    rgb=mix(vec3(dot(seen,vec3(.32,.48,.20))),seen,.55)*.70+vec3(.30,.268,.225)*near+mix(vec3(1.),about(R),.5)*fresnel*.8+vec3(1.,.90,.72)*inner*.95+fire*1.5;
    glow=.04+.40*min(1.,inner*.6+fire.g);
  } else if (kind==4) {
    // Green marble, polished: dark cloud, and a pale vein where two of them meet.
    vec3 p=(world-middle)*9.;
    float cloud=.5+.25*sin(p.x*1.7+2.*sin(p.z*1.3+p.y))+.25*sin(p.y*2.3+1.7*sin(p.x*1.1-p.z*1.9)), vein=1.-smoothstep(.0,.09,abs(cloud-.46));
    rgb=mix(vec3(.030,.150,.105)*(.7+.9*cloud),vec3(.50,.68,.55),vein*.45)*(.55+.75*near)+about(R)*(.10+.55*pow(edge,4.))+vec3(1.,.86,.64)*candles(R)*.45;
  } else if (kind==2) {
    float own=floor(atan(world.y-middle.y,world.x-middle.x)*3.2), flick=1.+.07*sin(clockTime*7.3+own*2.1)*sin(clockTime*4.1+own*5.3);
    rgb=mix(vec3(1.,.95,.80),vec3(1.,.66,.28),edge)*flick*1.05; glow=.95;
  } else { rgb=vec3(.97,.86,.68)*(.66+.34*smoothstep(-.1,.10,world.z-middle.z)); glow=.22; }
  color=vec4(rgb,glow);
}`];
