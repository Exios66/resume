import{jeweller as D}from"./jeweller.js?v=d171538685";import{lustre as b}from"./portico.js?v=3fbe07eeae";const{cos:k,sin:x,PI:V,sqrt:F,abs:I,min:J,cosh:T,hypot:S}=Math,N=2*V,w=0,K=1,L=2,O=3,B=4;export const tiers=[{count:5,r:.52,z:-1.7,turn:V/2},{count:10,r:.97,z:-2.44,turn:V/2+V/10}];const h={r:.29,z:-.94},A={r:.62,z:-2.74};export const bowl={r:.6,z:A.z-.05,deep:.44};const _=(t,i,a)=>[t*k(i),t*x(i),a],j=tiers.flatMap(({count:t,r:i,z:a,turn:n})=>Array.from({length:t},(e,v)=>({r:i,z:a,a:n+v*N/t}))),R=.235;export const candles=()=>j.map(({r:t,z:i,a})=>_(t,a,i+R));export function hanging(t,i){let a=.001,n=60;for(let m=0;m<80;m++){const f=(a+n)/2;(T(f)-1)/(2*f)*t<i?a=f:n=f}const e=a,v=t/(2*e);return m=>v*(T(e*(2*m-1))-T(e))}export function seeds(t=233){const i=V*(3-F(5));return Array.from({length:t},(a,n)=>{const e=bowl.r*F((n+.5)/t);return _(e,n*i,bowl.z-bowl.deep*F(1-(e/bowl.r)**2*.97))})}export function lustreMesh(){const t=D([b.x,b.y,b.top],K,b.size),{data:i,stone:a,tube:n,turned:e,strand:v}=t;e([0,0],[[.135,0],[.135,-.03],[.115,-.045],[.1,-.075],[.045,-.1],[.03,-.13],[0,-.135]],24,w);for(let o=0;o<11;o++){const r=-.165-o*.064,s=o*V/2;n(Array.from({length:12},(u,p)=>{const z=p*N/12,y=.026*k(z);return[y*k(s),y*x(s),r+.046*x(z)]}),.0085,5,w,!0)}Q(t),W(t,h.r,h.z-.055,h.z+.035,20);for(let o=0;o<20;o++)C(t,o*N/20,h.r+.012,h.z+.03,o%2?.15:.25,o%2?.036:.05);for(let o=0;o<10;o++){const r=o*N/10;n([_(.05,r,h.z-.02),_(h.r-.01,r,h.z-.015)],.008,5,w);const[s,u]=_(h.r+.14,r,0);a([s,u,h.z+.13],.015,.085,6,.25,o)}for(const o of j)U(t,o);W(t,A.r,A.z-.05,A.z+.05,40);for(let o=0;o<30;o++)C(t,o*N/30,A.r+.01,A.z+.05,o%3?.075:.13,o%3?.03:.042);for(let o=0;o<55;o++){const[r,s]=_(A.r+.016,(o+.5)*N/55,0),u=o%2?.085:.125;a([r,s,A.z-.066-u*.22],.0125,u,6,.22,o)}for(let o=0;o<40;o++){const r=(o+.5)*N/40,s=h.z-.045,u=s-A.z-.04;v(p=>_(h.r-.01+(A.r-h.r)*p**2.3,r,s-u*(1-(1-p)**1.25)),23,p=>.0155+.009*p)}X(t),seeds().forEach(([o,r,s],u)=>{const p=S(o,r)/bowl.r;a([o,r,s],.032-.005*p,.085+.02*(1-p),6,.36,u*.7)});const m=bowl.z-bowl.deep;e([0,0],[[0,m-.145],[.03,m-.135],[.045,m-.11],[.03,m-.085],[.06,m-.065],[.08,m-.035],[.05,m-.01],[0,m]],16,w);const f=(b.tip-b.top)/b.size,l=m-.14-f;return a([0,0,f+l*.66],.058,l,10,.34),new Float32Array(i)}function W({turned:t,tube:i},a,n,e,v){const m=f=>i(Array.from({length:60},(l,o)=>_(a+.008,o*N/60,f)),.011,7,w,!0);t([0,0],[[a,n],[a,e]],60,B),t([0,0],[[a-.012,e],[a-.012,n]],60,w),m(n),m(e);for(let f=0;f<v;f++){const[l,o]=_(a+.002,(f+.5)*N/v,0),r=(e-n)*.17;t([l,o],[[0,(n+e)/2-r*1.5],[r,(n+e)/2-r*.6],[r,(n+e)/2+r*.6],[0,(n+e)/2+r*1.5]],6,w)}}function Q({turned:t,stone:i}){const a=(n,e)=>t([0,0],[[.018,n-.05],[e*.55,n-.045],[e,n-.018],[e,n+.018],[e*.55,n+.045],[.018,n+.05]],18,w);t([0,0],[[.018,-2.92],[.018,-.84]],8,w);for(const[n,e]of[[-.88,.06],[-1.36,.085],[-1.86,.1],[-2.34,.085],[-2.62,.13],[-2.86,.07]])a(n,e);for(const n of[0,V/10])i([0,0,-1.62],.115,.4,10,.5,n);t([0,0],[[.03,-1.31],[.05,-1.27],[.085,-1.16],[.08,-1.06],[.045,-.98],[.03,-.93]],20,B),t([0,0],[[.03,-2.29],[.065,-2.24],[.115,-2.12],[.105,-2],[.055,-1.92],[.03,-1.91]],20,B)}function U({turned:t,tube:i,stone:a},{r:n,z:e,a:v}){const m=n>.7,f=m?1:.8,l=k(v),o=x(v),r=(c,d)=>[c*l,c*o,d],[s,u]=r(n,0),p=[[.06,e-.02],[n*.34,e-.44*f],[n*1.06,e-.5*f],[n,e-.05]],z=c=>{const d=1-c,g=[d*d*d,3*d*d*c,3*d*c*c,c*c*c];return[0,1].map(M=>p.reduce(($,q,P)=>$+g[P]*q[M],0))};i(Array.from({length:15},(c,d)=>r(...z(d/14))),c=>(.02-.009*c)*(m?1:.85),7,w);const y=(c,d,g)=>{const[M,$]=z(c);i(Array.from({length:18},(q,P)=>{const E=P/17,G=E*6.6,H=d*(1-.82*E);return r(M+g*(d-H*k(G)),$+H*x(G)+d*.3*E)}),q=>.0115-.006*q,5,w)};y(.3,.085*f,1),y(.62,.06*f,-1);for(const c of[.12,.46,.8]){const[d,g]=z(c);t(r(d,g),[[0,g-.022],[.024*f,g-.008],[.024*f,g+.008],[0,g+.022]],8,w)}t([s,u],[[.012,e-.065],[.03,e-.055],[.018,e-.035],[.034,e-.015]],10,w);for(let c=0;c<12;c++){const d=c*N/12,g=.098*f,[M,$]=[s+g*k(d),u+g*x(d)];a([s+g*.55*k(d),u+g*.55*x(d),e-.004],.03*f,.03,5,.5,d),a([M,$,e-.03],.0125,c%2?.07:.1,6,.24,d)}t([s,u],[[.02,e],[.034,e+.008],[.022,e+.025],[.026,e+.055],[.03,e+.06]],12,w),t([s,u],[[.019,e+.055],[.019,e+R-.03],[0,e+R-.026]],10,O),t([s,u],[[0,e+R-.03],[.016,e+R-.012],[.0195,e+R+.008],[.0145,e+R+.038],[.006,e+R+.066],[0,e+R+.082]],10,L)}function X({strand:t,stone:i}){const a=({r:l,z:o,a:r},s)=>[..._(l-s,r,0).slice(0,2),o-.03],n=[],e=(l,o,r,s,u)=>{const p=S(o[0]-l[0],o[1]-l[1]),z=hanging(p,r),y=c=>[l[0]+(o[0]-l[0])*c,l[1]+(o[1]-l[1])*c,l[2]+(o[2]-l[2])*c+z(c)];t(y,s,c=>u*(.72+.5*(1-I(2*c-1)))),n.push(y(.5))};let v=0;for(const{count:l}of tiers){const o=j.slice(v,v+l);o.forEach((r,s)=>e(a(r,-.06),a(o[(s+1)%l],-.06),l>5?.17:.2,(l>5,17),.0155)),v+=l}for(const[l,o,r]of n)i([l,o,r-.055],.019,.11,6,.26);const[m,f]=[j.slice(0,5),j.slice(5)];for(const l of m)for(const o of f){const r=a(l,0),s=a(o,.05);I(Math.atan2(x(l.a-o.a),k(l.a-o.a)))<.4&&e(r,s,.13,20,.0125)}}function C({sheet:t},i,a,n,e,v){const f=[-1,-.5,0,.5,1],l=Array.from({length:9},(o,r)=>{const s=r/8,u=s*s*3.4,p=a+e*(.06*s+.17*(1-k(u))),z=n+e*(.8*s+.17*x(u)),y=v*(.55+.45*x(V*J(1,.15+.95*s)))*(1-.9*s**6)*(r%2?1.14:.88);return f.map(c=>{const d=p+v*(.55*c*c-.16*(1-I(c)));return[d*k(i)-y*c*x(i),d*x(i)+y*c*k(i),z-v*.5*c*c*s]})});t(l,w,[0,0,n-e])}export const lustreSources=(t,i)=>[`${t}
layout(location=0) in vec4 point;
layout(location=1) in vec3 normal;
out vec3 world, facing;
flat out vec3 cut;
flat out int kind;
${i}
void main() { world=point.xyz; facing=cut=normal; kind=int(point.w+.5); gl_Position=lensed(world); }`,`${t}
in vec3 world, facing;
flat in vec3 cut;
flat in int kind;
out vec4 color;
const vec3 middle=vec3(${[b.x,b.y,b.top+b.size*tiers[1].z].map(a=>a.toFixed(3)).join(",")});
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
  float a=atan(d.y,d.x)*.1591549, low=abs(fract(a*10.)-.5), high=abs(fract(a*5.+.25)-.5), u=(d.z-.10)*4.2, v=(d.z-.52)*4.2;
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
