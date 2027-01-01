import{moonOver as pe}from"./firmament.js?v=b3fbd6f981";import{compile as he,sunlight as ve,waterLight as de,swell as ue}from"./render-passes.js?v=fa2a073c27";import{builder as T,stations as M,spine as W,weld as xe}from"./mesh.js?v=a93bda2098";import{pads as ee,pond as w,pondField as te,pondBed as oe}from"./garden.js?v=333b90ebd8";import{peacock as be,frog as ye,moonMoth as we,lights as ae,swarm as ge,beat as Ae,puff as ze,train as ke,bearing as Fe,plumage as Re}from"./fauna.js?v=3ee9893613";const{sin:i,cos:g,PI:se,atan2:U,hypot:_,min:L,max:E,abs:Ke,floor:C,sqrt:K}=Math,ne=se*2,y=(e,o)=>{const t=i(e*127.1+o*311.7)*43758.5453;return t-C(t)},D=e=>{const o=E(0,L(1,e));return o*o*(3-2*o)};export const visitors=[["Nishikigoi","Cyprinus rubrofuscus",26,"Living brocade: kohaku, sanke, showa, ogon, asagi and one red-capped tancho. Tap the water to feed them.",.4],["Butterflies","Lepidoptera",18,"Blue morphos, monarchs, swallowtails and glasswings. A morpho’s blue is structure, not pigment.",.3],["Dragonflies","Anax",7,"Each of the four wings steers by itself, so a dragonfly can hover, dart and fly backwards.",.3],["Hummingbirds","Trochilidae",3,"The only birds that hover in still air, drawing a figure of eight with every beat.",.3],["Synchronous fireflies","Photinus carolinus",ge,"No one leads. Each nudges its neighbours’ timing, and within a minute the whole garden flashes as one.",.2],["Peacock","Pavo cristatus",1,"The blue is structure, not pigment: rods of melanin, spaced to favour one colour. Wait, and he raises his train.",.7,.85],["Japanese tree frogs","Dryophytes japonicus",3,"Neighbours call in turn, never together, so each of them can be heard.",.3,.05],["Moon moths","Actias luna",5,"A grown moth never eats. It has about a week, and spends it looking for another.",.35]];const B=visitors[0][2],O=7,G=visitors.map((e,o)=>visitors.slice(0,o).reduce((t,a)=>t+a[2],0));export const crowd=visitors.reduce((e,o)=>e+o[2],O);const re=crowd-O;export const piers=[-.86,.86].flatMap(e=>[[e,10.4],[e,18.6]]).concat([-2.05,2.05].flatMap(e=>[[e,12.7],[e,16.1]]));const l=[0,0,0],Ee=[52,1587,1510,19009,342,9547,7078,15373,450,4039,20966,7525,584,1391,10440,8283,640,37613,22040,22327,46,1451,5222,8343,76,18017].map((e,o)=>({a:y(e,1)*ne,w:(.045+.05*y(e,2))*(o%2?1:-1),rx:.7+1.7*y(e,3),ry:.8+1.9*y(e,4),cx:(y(e,5)-.5)*6,cy:(y(e,6)-.5)*6,deep:.19+.36*y(e,7)}));function Be(e,o){const t=Ee[e];Ve(t,t.w*o+t.a,o)}function Ve({a:e,rx:o,ry:t,cx:a,cy:s,deep:r},n,c){l[0]=a+o*g(n)+.55*i(2.3*n+e*3),l[1]=w.y+s+t*i(n)+.6*g(1.7*n+e*5),l[2]=w.level-r+.07*i(c*.31+e*7),qe()}function qe(){const e=te(l[0],l[1]);if(e>.5){const o=((.5+.14*(1-Math.exp(-(e-.5)/.14)))/e)**.3846153846153846;l[0]*=o,l[1]=w.y+(l[1]-w.y)*o}ie()}function ie(){l[2]=E(l[2],L(w.level-.12,oe(l[0],l[1])+.15))}function Te(e,o,t){const a=t-o.at,{delay:s,travel:r}=o.calls[e];return r?D((a-s)/r)*(1-D((a-8.5-e*.11)/(r+2))):0}export const feedingLasts=20;function P(e,o,t){if(t?.before&&o-t.before.at<feedingLasts?P(e,o,t.before):Be(e,o),!t||o<t.at)return 0;const a=Te(e,t,o);if(a){const s=e*2.4+.22*(o-t.at)*(e%2?1:-1),r=.34+.115*K(e);l[0]+=(t.x+r*g(s)-l[0])*a,l[1]+=(t.y+r*i(s)-l[1])*a,l[2]+=(w.level-.09-.03*(e%3)-l[2])*a,ie()}return a}export function feeding(e,o,t,a){const s=n=>n&&t-n.at<feedingLasts?{...n,before:s(n.before)}:void 0;for(let n=0;n<4;n++){for(const[x,A,k]of ee){const F=_(e-x,o-A),h=k+.75;if(F<h){const z=F>.001?h/F:1;e=x+(F>.001?e-x:h)*z,o=A+(o-A)*z}}const c=te(e,o),f=c>.3?(.3/c)**(1/2.6):1;e*=f,o=w.y+(o-w.y)*f}const r={x:e,y:o,at:t,before:s(a)};return r.calls=Array.from({length:B},(n,c)=>{P(c,t,r.before);const f=_(l[0]-r.x,l[1]-r.y);return{delay:.12+.16*f+.3*y(c,9),travel:f<6.5?1.2+f*.8:0}}),r}const H=[[4.42,10.2,1.2],[-4.75,11.7,1.05],[4.62,11.5,1.2],[2.9,17.2,.7],[-3,11.5,.5],[-3.35,-1.5,3.2],[3.35,-1.5,3],[-3.35,4.5,3.1],[-5.55,23.3,.9],[4.75,23.3,.9],[6,12.5,2],[-6,14.5,2],[-6,17.6,1.9],[7.4,15,1.2],[-7.4,12,1.2],[-7.55,2.6,1.6],[7.55,2.6,1.6],[2.95,24.4,1.2],[-2.95,24.4,1.2],[0,20.2,1.6]],p=[0,0,0];function Q(e,o,t){const a=y(o,e*20+1)*ne;if(e===1){const s=H[(o*5+3)%H.length],r=H[(o*7+8)%H.length],c=_(s[0]-r[0],s[1]-r[1])<8?.5-.5*g(t*.13+a):.08*i(t*.2+a);p[0]=s[0]+(r[0]-s[0])*c+.75*i(t*.61+a*2)+.22*i(t*2.3+a*5),p[1]=s[1]+(r[1]-s[1])*c+.75*g(t*.53+a*3)+.22*g(t*1.9+a),p[2]=E(.35,s[2]+(r[2]-s[2])*c+.3*i(t*.83+a)+.1*i(t*3.7+a*4))}else if(e===2){const s=t*.42+a,r=C(s),n=r+D((s-r)*3.2);p[0]=3.1*i(n*.8+a*3)+.05*i(t*5+a),p[1]=w.y+3.7*g(n*.63+a*5),p[2]=.42+.28*i(n*2.7+a)+.03*i(t*4.1+a*2)}else if(e===3){const s=t*.19+a,r=C(s),n=D((s-r-.72)/.28),c=[[4.62,11.5,1.1],[7.55,2.6,1.55],[4.42,10.2,1.28],[7.4,6.2,1.5]],f=c[(o+r)%2*2+(o===2?1:0)],x=c[(o+r+1)%2*2+(o===2?1:0)];p[0]=f[0]+(x[0]-f[0])*n-.42+.05*i(t*1.7+a),p[1]=f[1]+(x[1]-f[1])*n+.1*i(t*1.1+a*2),p[2]=f[2]+(x[2]-f[2])*n+.05*i(t*2.3+a)+.3*i(n*se)}else if(e===7){const[s,r,n]=ae[o%ae.length],c=t*(.62+.2*y(o,142))*(o%2?1:-1)+a,f=.62+.26*i(t*.37+a*2);p[0]=s+f*g(c)+.08*i(t*2.9+a),p[1]=r+f*i(c)+.08*g(t*2.3+a*3),p[2]=n+.22+.24*i(t*.71+a)+.06*i(t*3.3+a*5)}else p[0]=(y(o,82)-.5)*17+.7*i(t*.23+a),p[1]=-4+y(o,83)*29+.7*g(t*.19+a*2),p[2]=.35+2.1*y(o,84)+.3*i(t*.37+a*3);return p}const j=.08;function _e(e,o,t){for(let a=0;a<B;a++){P(a,e-j,o);const s=l[0],r=l[1],n=l[2];P(a,e+j,o);let c=l[0]-s,f=l[1]-r;const x=l[2]-n,A=P(a,e,o);if(A){const F=o.x-l[0],h=o.y-l[1],z=_(F,h)||1,R=A**3*.12;c+=F/z*R,f+=h/z*R}const k=a*8;t[k]=l[0],t[k+1]=l[1],t[k+2]=l[2],t[k+3]=.52+.34*y(a,8),t[k+4]=U(f,c),t[k+5]=e*(2.1+1.3*y(a,10))+a*1.7+A*7,t[k+6]=E(-.4,L(.4,U(x,_(c,f)+.02)))+.24*A**4,t[k+7]=0}}const Le=[0,.13,.21,.115,.01,0,0,.17],De=[0,9,46,64,1,0,0,11];function Ie(e,o,t,a){const s=(G[e]+o)*8;Q(e,o,t-j);const r=p[0],n=p[1],c=p[2];Q(e,o,t+j);const f=p[0]-r,x=p[1]-n,A=p[2]-c;Q(e,o,t),a[s]=p[0],a[s+1]=p[1],a[s+2]=p[2],a[s+3]=Le[e]*(.85+.4*y(o,e*20+7)),a[s+4]=e===3?.2*i(t*.7):U(x,f),a[s+5]=t*De[e]+o*2.1+(e===1||e===7?2.6*i(t*1.1+o):0),a[s+6]=e===3?.62:e===4?0:E(-.5,L(.5,U(A,_(f,x)+.05))),a[s+7]=e===4?Ae(o,t):.25*i(t*.9+o*2)}function Ne(e,o){const t=G[5]*8,a=ke(e);o[t]=6.05+.1*i(e*.11),o[t+1]=24.15,o[t+2]=-.02,o[t+3]=1.18,o[t+4]=-2.35+.42*i(e*.13)*(1-.5*a)+.03*i(e*1.7)*a,o[t+5]=e,o[t+6]=.02*i(e*.9)*(1-a),o[t+7]=a}function Se(e,o){for(let t=0;t<3;t++){const[a,s,r]=ee[t],n=(G[6]+t)*8,c=[-.5,.35,-1.2][t];o[n]=a+r*.42*g(c),o[n+1]=s+r*.42*i(c),o[n+2]=-.082,o[n+3]=.2-.015*t,o[n+4]=c+.12*i(C(e/7+t)*2.7),o[n+5]=ze(t,e),o[n+6]=0,o[n+7]=0}}function Ue(e,o,t){for(let a=0;a<O;a++){const s=(re+a)*8,r=o?e-o.at:-1,n=a*2.4,c=r<0?0:L(D(r/.25),1-D((r-2.6-a*.72)/.3));t[s]=o?o.x+.07*K(a)*2.2*g(n):0,t[s+1]=o?o.y+.07*K(a)*2.2*i(n):0,t[s+2]=w.level+.012+.9*E(0,1-r/.35)**2,t[s+3]=.019*c,t[s+4]=n,t[s+5]=t[s+6]=t[s+7]=0}}export function life(e,o,t=new Float32Array(crowd*8)){_e(e,o,t);for(const a of[1,2,3,4,7])for(let s=0;s<visitors[a][2];s++)Ie(a,s,e,t);return Ne(e,t),Se(e,t),Ue(e,o,t),t}function Pe(){const e=T(),o=M([[-.5,.006,.028,0],[-.43,.022,.045,.002],[-.3,.055,.078,.005],[-.12,.094,.108,.008],[.06,.115,.12,.006],[.22,.112,.108,.002],[.35,.09,.083,-.004],[.44,.062,.056,-.012],[.49,.034,.03,-.018],[.505,.004,.006,-.02]],19);e.loft(W(o),14,30);const t=a=>[g(a),i(a)];for(const a of[-1,1])e.fin([[.27,a*.095,-.03],[.19,a*.22,-.05],[.05,a*.27,-.06]],[[.17,a*.1,-.045],[.07,a*.16,-.05],[.05,a*.27,-.06]],.004,31,6,6,t),e.fin([[-.04,a*.06,-.085],[-.1,a*.12,-.11],[-.19,a*.13,-.125]],[[-.11,a*.055,-.085],[-.16,a*.09,-.1],[-.19,a*.13,-.125]],.003,31,4,6,t),e.fin([[.475,a*.03,-.03],[.485,a*.05,-.05],[.475,a*.07,-.068]],[[.465,a*.03,-.03],[.475,a*.05,-.05],[.475,a*.07,-.068]],.003,31,3,5,t),e.ellipsoid([.405,a*.071,.012],[.016,.008,.016],32,5,8);return e.fin([[.13,0,.115],[.05,0,.2],[-.06,0,.195]],[[-.24,0,.08],[-.2,0,.12],[-.06,0,.195]],.004,31,7,6,t),e.fin([[-.46,0,.02],[-.58,0,.11],[-.74,0,.135]],[[-.52,0,0],[-.62,0,.03],[-.74,0,.135]],.004,31,6,6,t),e.fin([[-.46,0,-.015],[-.58,0,-.09],[-.71,0,-.11]],[[-.52,0,0],[-.61,0,-.025],[-.71,0,-.11]],.004,31,6,6,t),e.fin([[-.27,0,-.075],[-.34,0,-.135],[-.41,0,-.13]],[[-.36,0,-.055],[-.38,0,-.09],[-.41,0,-.13]],.003,31,4,6,t),e.mesh()}function X(e,o,t){const a=Array.from(e);for(const s of[-1,1])for(const[r,...n]of o)for(let c=0;c<n.length-1;c++)for(const[f,x]of[r,n[c],n[c+1]])a.push(f,s*x,0,t,0,0,1);return new Float32Array(a)}function Ye(){const e=T();return e.loft(W(M([[-.42,.008,.01,0],[-.2,.035,.035,0],[.02,.055,.055,0],[.16,.04,.04,0],[.26,.05,.045,0],[.32,.006,.008,0]],9)),6,34),X(e.mesh(),[[[.08,.02],[.22,.03],[.52,.32],[.74,.68],[.78,.88],[.66,.98],[.44,.96],[.16,.8],[-.02,.6],[-.04,.3],[0,.02]],[[0,.02],[.02,.1],[-.02,.55],[-.16,.72],[-.38,.72],[-.55,.56],[-.72,.42],[-.62,.3],[-.5,.14],[-.2,.02]]],33)}function $e(){const e=T();return e.loft(W(M([[-.72,.012,.012,0],[-.6,.018,.018,0],[-.1,.016,.016,0],[.02,.05,.055,.01],[.2,.055,.06,.015],[.28,.02,.02,.01],[.34,.055,.045,.01],[.4,.01,.01,.005]],15)),7,35),X(e.mesh(),[[[.17,.04],[.22,.06],[.29,.45],[.27,.74],[.22,.8],[.16,.72],[.11,.4],[.12,.05]],[[.06,.04],[.1,.06],[.12,.42],[.07,.7],[0,.75],[-.07,.62],[-.08,.3],[0,.05]]],36)}function Me(){const e=T();e.loft(W(M([[-.42,.03,.012,-.02],[-.3,.06,.05,-.01],[-.05,.13,.14,0],[.16,.13,.14,.02],[.3,.075,.08,.07],[.42,.095,.095,.1],[.52,.05,.05,.09],[.56,.013,.013,.085],[.98,.004,.004,.06]],20)),9,37);for(const o of[-1,1])e.fin([[-.3,o*.03,-.02],[-.5,o*.1,-.05],[-.72,o*.17,-.07]],[[-.4,0,-.02],[-.58,o*.02,-.05],[-.72,o*.17,-.07]],.012,37,4,6),e.ellipsoid([.45,o*.085,.12],[.018,.01,.018],32,4,6);return X(e.mesh(),[[[.14,.1],[.24,.12],[.3,.5],[.22,.95],[.1,1.12],[-.04,.9],[-.08,.5],[0,.12]]],38)}const We=()=>{const e=T();return e.ellipsoid([0,0,0],[1,1,1],39,5,8),e.mesh()},Ce=()=>{const e=T();return e.ellipsoid([0,0,0],[1,1,.8],40,5,7),e.mesh()};export const pondLight=`
float pondField(vec2 p) {
  vec2 q=abs((p-vec2(0.,${w.y.toFixed(3)}))/vec2(${w.a.toFixed(3)},${w.b.toFixed(3)}));
  return pow(q.x,2.6)+pow(q.y,2.6);
}
// Ripples: rings from the last feeding, and a steady stir under the cascade. Returns the slope.
uniform vec4 fed;
vec2 ripples(vec2 p, float t) {
  vec2 slope=vec2(0.);
  vec2 q=p-vec2(3.62,18.42);
  float d=length(q)+.001;
  slope+=q/d*sin(d*17.-t*7.)*.34*exp(-d*1.25);
  if (fed.w>0.) {
    q=p-fed.xy; d=length(q)+.001;
    float age=fed.z, front=age*.85;
    slope+=q/d*sin((d-front)*24.)*exp(-abs(d-front)*4.5)*exp(-age*.55)*.8;
    // Mouths at the surface.
    float feast=smoothstep(1.6,3.,age)*(1.-smoothstep(8.,11.,age));
    slope+=(vec2(noise(p*9.+t*2.7),noise(p*9.-t*2.3+7.))-.5)*1.5*feast*exp(-d*d*1.1);
  }
  return slope;
}
// The surface of still water is never still: slow swells, and fine ripples that level out far away.
vec2 stir(vec2 p, float away, float t) {
  vec2 g=.020*vec2(.8,.6)*cos(dot(p,vec2(.8,.6))*1.7+t*.8)+.018*vec2(-.45,.89)*cos(dot(p,vec2(-.45,.89))*2.6-t*.95+1.7);
  vec2 q=p*.23+vec2(.013,-.009)*t;
  float h=lightNet(q,t*.6,1.8), fine=exp(-away*.09);
  return g+fine*.16*vec2(lightNet(q+vec2(.02,0.),t*.6,1.8)-h,lightNet(q+vec2(0.,.02),t*.6,1.8)-h);
}
// Light through a depth of clear green water, from a point below the surface to the eye.
vec3 immersed(vec3 rgb, vec3 at, vec3 eye, float shade, float t) {
  float depth=${w.level.toFixed(3)}-at.z;
  vec3 ray=normalize(at-eye);
  float path=min(3.4,depth/max(.16,-ray.z));
  // Light arrives already gathered into a net by the surface above, and is lost again on its way up.
  float gathered=caustic(at.xy*1.15+ripples(at.xy,t)*.09,t*.8);
  rgb*=.60+vec3(2.2,2.7,2.4)*gathered*(.12+.88*shade)*exp(-depth*.35);
  rgb*=exp(-path*vec3(.80,.22,.28));
  return mix(rgb,vec3(.010,.125,.140),1.-exp(-path*.42));
}`,poolLight=`
// A pool two feet deep: every sight line bends at the surface and lands on pebbles.
vec3 pool(vec3 at, vec3 eye, float shade, float t) {
  vec3 ray=at-eye;
  float away=length(ray.xy);
  ray=normalize(ray);
  vec2 slope=stir(at.xy,away,t);
  vec3 wave=normalize(vec3(-slope,1.)), inward=refract(ray,wave,.75);
  float path=.58/max(.24,-inward.z);
  vec2 bed=at.xy+inward.xy*path, g=bed*6.5, cell=floor(g-.5);
  float near=9., tone=0., clear=1.-smoothstep(.25,.9,fwidth(at.x)*6.5+fwidth(at.y)*6.5);
  for (int i=0;i<4;i++) {
    vec2 k=cell+vec2(i&1,i>>1);
    float h=hash(k), d=length((g-k-.5-(vec2(h,fract(h*57.3))-.5)*.5)*vec2(1.,1.25));
    if (d<near) { near=d; tone=fract(h*91.7); }
  }
  vec3 stone=mix(vec3(.20,.25,.22),vec3(.62,.58,.47),tone*tone)*(1.-.62*smoothstep(.26,.60,near));
  stone=mix(vec3(.25,.27,.22),stone,clear);
  stone=mix(stone,vec3(.10,.19,.08),.65*smoothstep(.45,.75,noise(bed*1.3)));
  float gathered=caustic(bed*1.25,t*.8);
  vec3 rgb=stone*(.42+.55*shade+gathered*(.35+1.9*shade));
  rgb=mix(vec3(.012,.120,.135),rgb,exp(-path*vec3(1.35,.62,.66)));
  // Leaves of light on the skin itself.
  float facing=.02+.98*pow(1.-clamp(-dot(ray,wave),0.,1.),4.);
  vec3 back=reflect(ray,wave);
  float moon=pow(max(0.,dot(back,${pe(7)})),140.)*shade;
  return mix(rgb,heavens(back).rgb,facing)+vec3(1.,.88,.66)*moon*.8;
}`;const ce=`#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 pose;
layout(location=2) in vec4 motion;
layout(location=3) in vec3 surface;
uniform vec4 eye;
uniform float stature;
uniform vec2 scale;
uniform float clockTime, lift;
uniform int chosen;
out vec3 world, local, turn;
flat out int material, which, picked;
flat out float glow;
${Fe}
vec3 attitude(vec3 v, vec4 m) {
  float cb=cos(m.w), sb=sin(m.w), cp=cos(m.z), sp=sin(m.z), cy=cos(m.x), sy=sin(m.x);
  v=vec3(v.x,v.y*cb-v.z*sb,v.y*sb+v.z*cb);
  v=vec3(v.x*cp-v.z*sp,v.y,v.x*sp+v.z*cp);
  return vec3(v.x*cy-v.y*sy,v.x*sy+v.y*cy,v.z);
}
void main() {
  local=point.xyz;
  material=int(point.w);
  which=gl_InstanceID;
  picked=gl_InstanceID==chosen ? 1 : 0;
  glow=0.;
  vec3 p=point.xyz, n=surface;
  vec4 m=motion;
  if (material<=32) {
    // A carp swims from behind its shoulders; its tail and fins trail the stroke.
    float d=max(0.,.24-p.x)/.8, sway=.105*d*d, ph=m.y*1.6+6.*p.x;
    float slope=-.262*d*sin(ph)+sway*6.*cos(ph);
    p.y+=sway*sin(ph);
    float c=inversesqrt(1.+slope*slope), s=slope*c;
    n.xy=vec2(n.x*c-n.y*s,n.x*s+n.y*c);
    if (material==31) p.z+=.28*max(0.,abs(point.y)-.1)*sin(m.y*1.3+point.x*5.);
  } else if (material==33 || material==36 || material==38) {
    float side=sign(p.y), reach=abs(p.y), a;
    if (material==33) a=.42+.85*sin(m.y);
    else if (material==36) a=.10+.34*sin(m.y+(p.x<.1 ? 2.2 : 0.));
    else a=.1+.95*sin(m.y);
    p.y=side*reach*cos(a); p.z=reach*sin(a);
    if (material==38) p.x+=reach*.32*cos(m.y);
    n=vec3(0.,-side*sin(a),cos(a));
  } else if (material==39) {
    // Fireflies keep the time that fauna.js gives them: a quick rise and a slow fade.
    glow=smoothstep(0.,.05,m.w)*(1.-smoothstep(.07,.42,m.w));
    p*=.5+.9*glow;
    m=vec4(0.);
  } else if (material==47) {
    float side=sign(p.y), reach=abs(p.y), a=.18+.62*sin(m.y-.9*max(0.,-p.x));
    p.y=side*reach*cos(a); p.z=reach*sin(a)-.10*max(0.,-p.x-.5);
    n=vec3(0.,-side*sin(a),cos(a));
  } else if (material==42) {
    feather(p,n,m.w,m.y);
    m.w=0.;
  } else if (material==41 || material==43) {
    // The neck draws back as the train goes up.
    float neck=smoothstep(.62,.95,p.z);
    p.x-=neck*(.07*m.w+.02*sin(m.y*1.3)); p.z-=neck*.03*m.w;
    m.w=0.;
  } else if (material==45) {
    p=vec3(.27,0.,.225)+(p-vec3(.26,0.,.235))*(1.+vec3(.95,1.05,1.15)*m.y)-vec3(-.09,0.,.05)*m.y;
  }
  world=pose.xyz+pose.w*attitude(p,m);
  turn=attitude(n,m);
  vec2 delta=world.xy-eye.xy;
  float z=dot(delta,eye.zw);
  vec2 view=vec2(dot(delta,vec2(eye.w,-eye.z)),world.z-stature);
  gl_Position=vec4(view*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,le=`#version 300 es
precision highp float;
in vec3 world, local, turn;
flat in int material, which, picked;
flat in float glow;
uniform vec4 eye;
uniform float stature;
uniform highp sampler2DShadow shade;
${ve}
${de}
${ue}
${pondLight}
out vec4 color;
float blob(vec2 p, float seed, float cut) {
  float v=noise(p+seed*17.3)*.68+noise(p*2.3+seed*5.1)*.32;
  float w=fwidth(v)+.015;
  return smoothstep(cut-w,cut+w,v);
}
vec3 brocade(vec3 p, out float metal) {
  float id=float(which), seed=hash(vec2(id,3.)), back=smoothstep(-.06,.015,p.z);
  int kind=which==0 ? 5 : which%8;
  vec3 white=vec3(.97,.94,.88), red=vec3(.93,.19,.055), ink=vec3(.035,.04,.055);
  // Scales meet in a net that catches light along the back.
  vec2 g=vec2(p.x*30.,atan(p.y,p.z+.02)*6.);
  g.x+=.5*mod(floor(g.y),2.);
  float net=smoothstep(.30,.5,length(fract(g)-.5))*step(p.x,.27);
  metal=.25;
  bool fin=material==31;
  vec2 q=vec2(p.x*3.4,p.y*4.6);
  vec3 c=white;
  if (kind==0 || kind==4 || kind==7) c=mix(white,red,back*blob(q,seed,.47)*step(-.46,p.x)*step(p.x,.42)*(fin ? .15 : 1.));
  if (kind==1) { c=mix(white,red,back*blob(q,seed,.49)*(fin ? .1 : 1.)); c=mix(c,ink,back*blob(q*1.9+3.,seed+.4,.64)); }
  if (kind==2) { c=mix(ink,white,blob(q*1.1+2.,seed,.5)); c=mix(c,red,back*blob(q*1.2,seed+.7,.52)); }
  if (kind==3) { c=mix(vec3(1.,.72,.22),vec3(1.,.86,.52),p.z*4.+.5); metal=1.; }
  if (kind==5) { c=white; if (length((p.xy-vec2(.335,0.))*vec2(1.,1.12))<.062 && p.z>0.) c=red; }
  if (kind==6) { c=mix(vec3(.95,.43,.13),mix(vec3(.20,.33,.46),vec3(.56,.70,.78),net),back); if (fin) c=vec3(.95,.52,.2); }
  if (kind==7 && which%16==15) { c=vec3(.80,.86,.92); metal=1.; }
  c*=1.-.14*net*(kind==6 ? 0. : 1.);
  if (fin) c=mix(c,white,.35)*(.8+.2*sin(p.x*170.+abs(p.y)*90.));
  return c;
}
${Re}
vec3 scales(vec2 p, out float gloss) {
  // Wing patterns in the plane of the wing: p.x forward, p.y outward.
  float r=length(p*vec2(1.,.92)), edge=smoothstep(.62,.80,r+.05*noise(p*14.)), vein=0.;
  vec2 from=p-vec2(p.x>-.02 ? .1 : -.05,.02);
  float a=atan(from.y,from.x);
  vein=1.-smoothstep(.03,.11,abs(fract(a*4.2)-.5));
  float spots=(1.-smoothstep(.18,.26,length(fract(vec2(a*5.5,r*7.))-.5)))*step(.72,r);
  gloss=0.;
  vec3 dark=vec3(.03,.025,.03);
  int kind=which%4;
  if (kind==0) { gloss=1.; return mix(mix(vec3(.02,.24,.95),vec3(.18,.78,1.),smoothstep(.1,.6,r)),dark,edge)+spots*.7; }
  if (kind==1) return mix(mix(vec3(1.,.42,.05),dark,max(vein*.85,edge)),vec3(1.),spots);
  if (kind==2) return mix(mix(vec3(1.,.90,.50),dark,max(edge,step(.62,fract(p.x*3.4+.3*p.y))*step(p.y,.62)*.85)),vec3(.2,.5,1.),spots*step(p.x,0.));
  return mix(vec3(.72,.95,.90),vec3(.32,.13,.10),max(vein,edge));
}
uniform int film;
void main() {
  if ((material==36 || material==38)!=(film==1)) discard;
  vec3 viewer=vec3(eye.xy,stature), V=normalize(viewer-world), n=normalize(turn);
  vec3 light=normalize(vec3(sunFrame.xy,1.));
  vec3 s=lightSpace(world+vec3(0.,0.,.03))*.5+.5;
  float sun=texture(shade,vec3(s.xy,s.z-.0009));
  if (material==39) {
    float far=length(world-viewer);
    if (glow<.02) { color=vec4(.10,.09,.04,0.); return; }
    color=vec4(mix(vec3(.55,.85,.18),vec3(1.,1.,.62),glow)*(.35+.75*glow),glow*(1.-smoothstep(4.,26.,far)));
    return;
  }
  vec3 base; float gloss=.3, sheen=0.;
  if (material==36 || material==38) {
    // Clear film on a net of veins, or a wing beating too fast to see. Both are blended over the water.
    n*=sign(dot(n,V));
    vec2 p=vec2(local.x,abs(local.y));
    float edge=1.-abs(dot(n,V)), gleam=pow(max(0.,dot(n,normalize(V+light))),24.)*(.3+.7*sun), solid;
    if (material==36) {
      vec2 g=vec2((p.x-.09)*30.,p.y*17.+.5*floor((p.x-.09)*30.)), w=fwidth(g), f=abs(fract(g)-.5);
      float net=max(smoothstep(.5-.09-w.x,.5,f.x),smoothstep(.5-.07-w.y,.5,f.y))*(1.-smoothstep(.35,.8,max(w.x,w.y)));
      float mark=step(.64,p.y)*step(p.y,.71)*step(.16,p.x+step(p.x,.13)*.14);
      base=mix(mix(vec3(.62,.92,1.),vec3(.95,.78,1.),edge),vec3(.05,.09,.11),max(net,mark));
      solid=mix(.32+.35*edge*edge,.80,max(net*.8,mark));
    } else {
      base=vec3(.42,.52,.50);
      solid=.34*(1.-.55*smoothstep(.2,1.1,p.y));
    }
    color=vec4(base*(.80+.45*sun)+gleam*vec3(1.,.95,.85),min(1.,solid+gleam*.7+(picked==1 ? .2 : 0.)));
    return;
  } else if (material==42) {
    n*=sign(dot(n,V)+1e-4);
    vec4 eye1=ocellus(local,1.-abs(dot(n,V)));
    if (eye1.a<.5) discard;
    base=eye1.rgb*1.5; gloss=1.1; sheen=.8;
  } else if (material==41) { base=peacockSkin(local,1.-max(0.,dot(n,V))); gloss=1.3; sheen=.7; }
  else if (material==43) { base=vec3(.42,.36,.30); }
  else if (material==44) { base=frogSkin(local,which); gloss=1.5; }
  else if (material==45) { base=vec3(.93,.88,.62); gloss=1.5; }
  else if (material==46) {
    // A gold iris and a level pupil.
    vec2 e=vec2(local.x-.305,local.z-.432);
    base=mix(vec3(.90,.66,.16),vec3(.02),(1.-smoothstep(.8,1.05,length(e*vec2(40.,95.))))); gloss=2.;
  } else if (material==47) {
    n*=sign(dot(n,V)+1e-4);
    float through1;
    base=moonWing(vec2(local.x,abs(local.y)),through1);
    // Lamplight and moonlight come through the wing.
    base*=1.12; gloss=.1;
  } else if (material==48) { base=vec3(.93,.92,.84)*(.8+.3*noise(local.xy*60.)); gloss=.05; }
  else if (material==33) {
    n*=sign(dot(n,V));
    base=scales(vec2(local.x,abs(local.y)),sheen);
    if (which%4==3 && noise(local.xy*40.)>.5 && length(local.xy)<.6) base*=1.2;
    base*=.75+.5*sheen*pow(max(0.,dot(n,V)),2.);
  } else if (material==32) { base=vec3(.02); gloss=1.6; }
  else if (material==34) base=vec3(.06,.05,.05);
  else if (material==35) { base=mix(vec3(.02,.42,.62),vec3(.15,.85,.55),step(.02,local.x)); if (fract(local.x*9.)<.2) base*=.35; gloss=1.; }
  else if (material==37) {
    float throat=(1.-smoothstep(-.05,.0,local.z-.03))*smoothstep(.22,.34,local.x)*step(local.x,.53);
    base=local.x>.54 ? vec3(.05) : mix(mix(vec3(.80,.78,.70),vec3(.03,.42,.22),smoothstep(-.06,.02,local.z)),vec3(1.,.06,.30),throat);
    gloss=1.2;
  } else if (material==40) base=vec3(.72,.44,.20);
  else { base=brocade(local,sheen); gloss=.7; }
  float face=max(0.,dot(n,light)), up=.5+.5*n.z;
  vec3 rgb=base*(mix(vec3(.34,.33,.33),vec3(.66,.76,.90),up)+vec3(1.,.86,.62)*(.15+.85*sun)*(.25+.75*face));
  rgb+=vec3(1.,.93,.78)*pow(max(0.,dot(n,normalize(V+light))),gloss>1. ? 60. : 26.)*gloss*(.2+.8*sun);
  if (material<=31) rgb+=base*sheen*pow(1.-clamp(dot(n,V),0.,1.),2.)*vec3(.8,.75,.6)*.7;
  if (picked==1) rgb+=(pow(1.-clamp(dot(n,V),0.,1.),2.)+.08+.05*sin(clockTime*2.))*vec3(1.,.8,.45);
  if (world.z<${w.level.toFixed(3)} && material<=32) rgb=immersed(rgb,world,viewer,sun,clockTime);
  color=vec4(rgb,0.);
}`;export const gardenSources=[ce,le];export function gardenLife(e,o){const t=he(e,ce,le),[a,s,r,n,c,f,x,A,k]=["eye","scale","clockTime","sunFrame","chosen","fed","lift","film","stature"].map(v=>e.getUniformLocation(t,v));e.useProgram(t),e.uniform1i(e.getUniformLocation(t,"shade"),2),e.useProgram(o.program);const F=e.createBuffer(),h=new Float32Array(crowd*8);e.bindBuffer(e.ARRAY_BUFFER,F),e.bufferData(e.ARRAY_BUFFER,h.byteLength,e.DYNAMIC_DRAW);const z=[...G,re],R=[...visitors.map(v=>v[2]),O],Y=[Pe(),Ye(),$e(),Me(),We(),be(),ye(),we(),Ce()].map((v,u)=>{const{vertices:V,index:b}=xe(v),m=e.createVertexArray();e.bindVertexArray(m),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,V,e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.FLOAT,!1,28,0),e.enableVertexAttribArray(3),e.vertexAttribPointer(3,3,e.FLOAT,!1,28,16),e.bindBuffer(e.ARRAY_BUFFER,F);for(const d of[1,2])e.enableVertexAttribArray(d),e.vertexAttribPointer(d,4,e.FLOAT,!1,32,z[u]*32+(d-1)*16),e.vertexAttribDivisor(d,1);return e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ELEMENT_ARRAY_BUFFER,b,e.STATIC_DRAW),e.bindVertexArray(null),{vao:m,count:b.length,type:b instanceof Uint16Array?e.UNSIGNED_SHORT:e.UNSIGNED_INT}});e.bindBuffer(e.ARRAY_BUFFER,null);let I,Z;const N=new Float32Array(B*4),J=new Float32Array(B);return{poses:h,at(v,u,V){if(v!==I||u!==Z){const b=I===void 0||v<I?1:v-I;for(let m=0;m<B;m++)J[m]=h[m*8+4];life(v,u,h);for(let m=0;m<B&&b<.5;m++){const d=h[m*8+4]-J[m],q=U(i(d),g(d)),$=3.2*b;h[m*8+4]=J[m]+E(-$,L($,q))}I=v,Z=u,e.bindBuffer(e.ARRAY_BUFFER,F),e.bufferSubData(e.ARRAY_BUFFER,0,h),e.bindBuffer(e.ARRAY_BUFFER,null)}for(let b=0;b<B;b++){const m=b*8,d=h[m+2]-oe(h[m],h[m+1]),q=2.2/h[m+3];N[b*4]=h[m]-V[0]*d,N[b*4+1]=h[m+1]-V[1]*d,N[b*4+2]=g(h[m+4])*q,N[b*4+3]=i(h[m+4])*q}return N},film(v){e.useProgram(t),e.uniform1i(A,1);for(const u of[2,3])e.uniform1i(c,v>=z[u]&&v<z[u]+R[u]?v-z[u]:-1),e.bindVertexArray(Y[u].vao),e.drawElementsInstanced(e.TRIANGLES,Y[u].count,Y[u].type,0,R[u]);e.uniform1i(A,0),e.bindVertexArray(null),e.useProgram(o.program)},draw(v,u,V,b,m,d,q){e.useProgram(t),e.uniform4f(a,...u.slice(0,4)),e.uniform1f(k,u[4]),e.uniform2f(s,...V),e.uniform4f(n,...b),e.uniform1f(r,v),e.uniform1f(x,q),e.uniform4f(f,d?d.x:0,d?d.y:0,d?v-d.at:0,d&&v-d.at<feedingLasts?1:0),Y.forEach(({vao:$,count:fe,type:me},S)=>{e.uniform1i(c,m>=z[S]&&m<z[S]+R[S]?m-z[S]:-1),e.bindVertexArray($),e.drawElementsInstanced(e.TRIANGLES,fe,me,0,R[S])}),e.bindVertexArray(null),e.useProgram(o.program)}}}
