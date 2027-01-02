import{throughGlass as Ie,overheadUnit as Le}from"./firmament.js?v=8b6ac0de03";import{compile as Se}from"./render-passes.js?v=eae448f317";import{door as D}from"./landmarks.js?v=8c315e6e1a";import{threshold as Ne}from"./threshold.js?v=e5d3cc3d29";import{patterns as Ue}from"./patterns.js?v=b97f2efeae";import{masonry as Fe,grainUnit as De}from"./masonry.js?v=a56d230ace";import{meshed as Be,spaces as He}from"./rooms.js?v=2ce097eb0e";import{creased as We}from"./surfaces.js?v=6ae514c871";import{hall as Ve,bays as Me,side as V,ends as L,figure as F,plinths as Y,seats as ce,images as Ge,names as Oe,steps as j,always as Xe,crowd as X,columns as k,bands as Ce,parted as fe,beyond as Ye}from"./mirrors.js?v=6e7bc059b8";const{sin:S,cos:B,PI:$,max:J,min:K,abs:go,exp:je}=Math,le=$*2,z=e=>e.toFixed(4),{half:q,spring:Ke,south:Qe,north:M}=Ve,me=[-4.125,-1.375,1.375,4.125],de=2.02,he=q-.27,ve=(e,o,t,n=24)=>[[-e,o],...Array.from({length:n+1},(r,c)=>{const s=$-c*$/n;return[e*B(s),t+e*S(s)]}),[e,o]];function ee({limb:e},o,t,n,r=.17){e([[o,t,n],[o,t,n+.014]],[.04,.05],16,8),e([[o,t,n+.01],[o,t,n+r]],[.017,.015],17,7),e([[o,t,n+r+.008],[o,t,n+r+.026],[o,t,n+r+.055],[o,t,n+r+.088]],[.004,.013,.01,.001],18,6)}function Ze({limb:e}){for(const o of[-1,1])for(const t of Me)for(const[n,r,c,s]of[[.035,.03,.034,6],[.095,.015,.024,4]]){const v=ve(V.half+n,V.foot-n,V.spring).map(([E,m])=>[o*(q-r),t+E,m]);e(v,v.map(()=>c),16,s),e([v[0],v.at(-1)],[c,c],16,s)}for(const o of[-1,1])for(const[t,n,r]of[[.045,.05,.046],[.125,.025,.026]]){const c=ve(L.half+t,L.foot-t,L.spring,26).map(([s,v])=>[o*L.at+s,M-n,v]);e(c,c.map(()=>r),16,8),e([c[0],c.at(-1)],[r,r],16,8)}}function Je({box:e,limb:o},t,n){e(t*(q-.045),n,.16,.1,.56,.32,12),e(t*(q-.05),n,.335,.12,.6,.03,16),e(t*(q-.035),n,1.72,.07,.4,2.74,2);for(const r of[-.13,.13])e(t*(q-.074),n+r,1.72,.012,.016,2.5,16);e(t*(q-.06),n,3.12,.13,.52,.05,16),e(t*(q-.08),n,3.2,.17,.58,.1,12),o([[t*(q-.08),n,1.62],[t*(q-.1),n,1.72],[t*(q-.1),n,1.86],[t*(q-.08),n,1.98]],[.02,.065,.075,.02],16,10);for(const r of[-1,1])o(Array.from({length:7},(c,s)=>{const v=s/6;return[t*(q-.1-.17*v),n+r*.115*v,1.78-.1*S(v*$)+.06*v]}),Array(7).fill(.011),16,5),ee({limb:o},t*he,n+r*.115,de-.21)}function eo({box:e,limb:o},t,n){const{x:r,half:c,deep:s,high:v}=ce;e(t*r,n,v-.05,s,2*c,.1,20),e(t*r,n,v-.115,s+.03,2*c+.04,.035,16);for(const E of[-1,1])for(const m of[-1,1])o([[t*r+m*(s/2-.05),n+E*(c-.09),v-.12],[t*r+m*(s/2-.05),n+E*(c-.09),.22],[t*r+m*(s/2-.05),n+E*(c-.09),0]],[.034,.022,.014],12,8);for(const E of[-1,1])o([[t*r-s/2+.03,n+E*(c-.03),v+.02],[t*r+s/2-.03,n+E*(c-.03),v+.02]],[.055,.055],20,10)}function oo({box:e},{x:o,y:t}){e(o,t,.05,.78,.78,.1,12),e(o,t,.115,.68,.68,.03,16),e(o,t,.46,.56,.56,.66,2),e(o,t,.81,.68,.68,.05,12),e(o,t,.845,.6,.6,.02,16);for(const n of[-1,1])for(const r of[-.24,.24])e(o+n*.283,t+r,.46,.012,.012,.54,16),e(o+r,t+n*.283,.46,.012,.012,.54,16)}function to({box:e,rod:o,limb:t},{x:n,y:r}){for(const h of[-1,1])e(n,r+h*.86/2,1.325,.09,.055,.74+.05,12),e(n,r,1.325+h*.74/2,.1,.86+.1,.06,12),e(n,r+h*.26,.855+.045,.26,.1,.09,16);return e(n,r,1.325+.13,.05,.86,.022,16),[2,0,4,8,8,1,9,2].forEach((h,w)=>{const p=r-.43+.09+w*.6799999999999999/7,x=h>4,y=h%5;o([n,p,1.325-.74/2],[n,p,1.325+.74/2],.006,16);const b=(T,P)=>t([-1,-.45,.45,1].map(u=>[n,p,T+u*.03]),[.012,.044,.044,.012],P,8);b(1.325+(x?.185:.3),13);for(let T=0;T<4;T++)b(1.325+(T<y?.085-T*.064:-.125-(T-1)*.064),T<y?13:1)}),.6}function no(e,{x:o,y:t}){const{limb:n}=e;n([[o,t,.855],[o,t,.875],[o,t,.9],[o,t,.98],[o,t,1.04],[o,t,1.12],[o,t,1.34],[o,t,1.4]],[.17,.16,.06,.028,.055,.024,.02,.04],16,14),ee(e,o,t,1.42,.2);for(let r=0;r<4;r++){const c=r*$/2+$/4,s=E=>.215*S(E*$/2),v=E=>1.2-.11*S(E*$)+.13*E;n(Array.from({length:11},(E,m)=>{const h=m/10;return[o+s(h)*B(c),t+s(h)*S(c),v(h)]}),Array(11).fill(.012),16,6),ee(e,o+.215*B(c),t+.215*S(c),1.33,.17)}}export function furniture(e){Ne({room:12,name:He[12][0],pattern:Ue[12]},e),Ze(e);for(const o of[-1,1])for(const t of me)Je(e,o,t);for(const{s:o,y:t}of ce.places)eo(e,o,t);for(const o of Y)oo(e,o);to(e,Y[0]),no(e,Y[1])}export function layFigure({quad:e,tri:o,limb:t}){const n=([h,w,p,x,y],b)=>Array.from({length:b},(T,P)=>[h+x*B(P*le/b),w+y*S(P*le/b),p]),r=(h,w,p=14)=>{const x=h.map(y=>n(y,p));for(let y=1;y<x.length;y++)for(let b=0;b<p;b++)e(x[y-1][b],x[y-1][(b+1)%p],x[y][(b+1)%p],x[y][b],w);for(const y of[x[0],x.at(-1)])for(let b=1;b<p-1;b++)o(y[0],y[b],y[b+1],w)},c=([h,w,p],[x,y,b],T,P=12)=>r(Array.from({length:8},(u,H)=>{const N=-$/2+$*(.03+.94*H/7);return[h,w,p+b*S(N),x*B(N),y*B(N)]}),T,P),s=(h,w)=>c(h,[w,w,w],15,10),v=(h,w,p,x)=>{const y=T=>h.map((P,u)=>P+(w[u]-P)*T),b=[.05,.1,.3,.55,.8,.9,.95];t(b.map(y),b.map(T=>(p+(x-p)*T)*(T<.07||T>.93?.55:T<.1||T>.9?.86:1+.16*S($*K(1,T*1.4)))),14,10)};r([[0,0,0,.5,.5],[0,0,.03,.5,.5],[0,0,.04,.48,.48],[0,0,.1,.48,.48],[0,0,.115,.46,.46],[0,0,.13,.45,.45]],12,32),r([[0,0,.035,.507,.507],[0,0,.052,.507,.507]],16,32);const m=(h,w,p)=>[h,w,p+.13];r([[.012,0,.815,.06,.055],[.012,0,.845,.125,.085],[.01,0,.895,.15,.098],[.008,0,.95,.132,.088],[.006,0,.985,.085,.062]].map(([h,w,p,...x])=>[h,w,p+.13,...x]),14,20),s(m(.004,0,1.025),.064),r([[0,0,1.062,.08,.06],[0,.004,1.1,.118,.082],[-.002,.008,1.2,.152,.104],[-.004,.008,1.3,.172,.108],[-.006,.002,1.375,.16,.092],[-.006,-.004,1.42,.095,.064],[-.006,-.006,1.435,.05,.042]].map(([h,w,p,...x])=>[h,w,p+.13,...x]),14,18),t([m(-.006,-.006,1.43),m(-.006,-.002,1.5)],[.034,.031],15,10),s(m(-.006,0,1.485),.04),r([[.012,.026,1.492,.02,.022],[.012,.026,1.505,.046,.05],[.01,.022,1.545,.068,.078],[.006,.014,1.6,.082,.097],[.002,.006,1.655,.083,.101],[-.002,0,1.7,.066,.084],[-.004,-.002,1.728,.038,.05],[-.004,-.002,1.738,.01,.014]].map(([h,w,p,...x])=>[h,w,p+.13,...x]),14,20);for(const[h,w,p]of[[[-.078,0,.835],[-.082,.018,.475],[-.08,-.012,.085]],[[.102,.004,.832],[.138,.075,.478],[.16,.012,.085]]])s(m(...h),.062),v(m(...h),m(...w),.07,.05),s(m(...w),.05),v(m(...w),m(...p),.05,.032),s(m(...p),.034),c(m(p[0]+(p[0]>0?.012:-.004),p[1]+.062,.034),[.042,.112,.034],14);for(const[h,w,p,x,y]of[[[-.2,0,1.36],[-.262,-.03,1.085],[-.262,.045,.835],[-.258,.062,.765],[-.252,.082,.69]],[[.19,0,1.36],[.272,.03,1.105],[.14,.2,1.225],[.104,.232,1.272],[.072,.246,1.335]]])s(m(...h),.052),v(m(...h),m(...w),.046,.036),s(m(...w),.038),v(m(...w),m(...p),.037,.025),s(m(...p),.026),t([m(...p),m(...x),m(...x.map((b,T)=>(b+y[T])/2)),m(...y)],[.016,.036,.03,.008],14,9)}const G=`
uniform vec4 eye;
uniform float stature, lift, lit, clockTime;
uniform vec2 scale;
vec4 seen(vec3 world) {
  vec2 delta=world.xy-eye.xy;
  float z=dot(delta,eye.zw);
  return vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),world.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,ue=`
const float W=${z(q)}, H=${z(Ke)}, S=${z(Qe)}, E=${z(M)}, bay=2.75;
const vec3 moon=vec3(.52,.67,1.), warm=vec3(1.,.62,.30), dusk=vec3(.020,.030,.062);
const vec3 kept=vec3(.74,.80,.86);
float squared(float v) { return v*v; }
float moonlit(vec3 p) {
  float x=p.x-.17*(H+W-p.z), y=p.y+.11*(H+W-p.z);
  float pane=(1.-smoothstep(.50,.74,abs(x)))*smoothstep(.03,.11,abs(fract(y/.6875)-.5))*smoothstep(.02,.07,abs(x));
  return pane*smoothstep(S,S+1.2,p.y);
}
vec3 candles(vec3 p, vec3 n) {
  const float at[4]=float[4](${me.map(z).join(",")});
  float sum=0.;
  for (int i=0;i<9;i++) {
    vec3 c=i<8 ? vec3(float(i&1)*2.-1.,at[i>>1],${z(de)})*vec3(${z(he)},1.,1.) : vec3(${z(Y[1].x)},0.,1.62);
    vec3 to=c-p;
    float far=dot(to,to), beat=.95+.05*sin(clockTime*(2.1+.37*float(i))+float(i)*2.);
    sum+=max(0.,.30+.70*dot(n,to*inversesqrt(far)))*beat/(.10+far);
  }
  return warm*sum*.30*lit;
}`,ao=`#version 300 es
void main() { gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.); }`,ro=`#version 300 es
precision highp float;
${G}
${ue}
uniform vec2 extent;
uniform highp int turns;
out vec4 color;
float hash(vec2 p) { p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float cloud(vec2 p) { return .55*noise(p)+.28*noise(p*2.1+7.)+.17*noise(p*4.3+19.); }
float line(float v, float wide, float soft) { return 1.-smoothstep(wide,wide+soft,abs(v)); }
${Ie}
// How far inside an arched mirror a point is, or below 0 outside it.
float arch(vec2 q, float half_, float foot, float spring) {
  return q.y>spring ? half_-length(vec2(q.x,q.y-spring)) : min(half_-abs(q.x),q.y-foot);
}
vec3 flooring(vec3 p, float fine, out float glow) {
  // Oak laid in herringbone, dark with age and wax.
  vec2 q=p.xy/vec2(.42,.105);
  float column=floor(q.x), lean=mod(column,2.)*2.-1., slope=(fract(q.x)-.5)*lean*4., row=q.y+slope;
  float grain=noise(vec2(p.x*9.+column*5.,p.y*60.+slope*6.)), board=hash(vec2(column,floor(row)));
  float seam=max(line(fract(row)-.5+.5*sign(.5-fract(row)),.03,.02+fine*9.),line(fract(q.x)-.5+.5*sign(.5-fract(q.x)),.012,.01+fine*2.5))*(1.-smoothstep(.02,.08,fine));
  vec3 wood=mix(vec3(.115,.064,.040),vec3(.185,.105,.062),board*.75+.25*grain)*(1.-.45*seam);
  glow=0.;
  vec3 n=vec3(0.,0.,1.);
  return wood*(moon*.74+candles(p,n)*1.9+moon*moonlit(p)*4.6);
}
// The night behind the glass, and thin cloud lit by the moon going over.
vec3 heavenly(vec3 d) {
  vec3 e=normalize(d);
  float veil=smoothstep(.46,.88,cloud(e.xy/(e.z+.35)*2.6+vec2(clockTime*.010,-clockTime*.006)+3.));
  return aloft(d,2./(extent.y*scale.y))*1.55*(1.-.55*veil)+vec3(.030,.052,.120)+vec3(.115,.170,.300)*veil;
}
vec3 vault(vec3 p, vec3 d, out float glow) {
  float a=atan(p.x,p.z-H), y=p.y/bay+.5, near=abs(fract(y)-.5)*bay;
  vec3 n=vec3(-sin(a),0.,-cos(a));
  // Blue plaster in deep coffers, between ribs that stand on the piers.
  vec3 rgb=vec3(.070,.098,.190)*(.86+.28*cloud(vec2(a*5.,p.y*1.7)));
  float around=abs(fract(a*2.2918+.5)-.5)/2.2918*W, coffer=min(min(abs(near-.17),abs(near-1.25)),around);
  rgb*=1.-.35*line(coffer,.05,.03);
  rgb=mix(rgb,vec3(.40,.45,.55),line(coffer,.010,.012)*.62);
  rgb=mix(rgb,vec3(.115,.140,.215),line(near,.115,.01)); rgb=mix(rgb,vec3(.46,.50,.58),line(abs(near)-.120,.012,.010)*.8);
  rgb*=moon*.74+candles(p,n)*2.6;
  glow=0.;
  // The strip of glass, and the night behind it.
  float wide=abs(a)*W;
  if (wide<.60) {
    vec3 night=heavenly(d);
    float bar=max(line(abs(fract(p.y/.6875)-.5)-.5,.022,.02),line(wide,.018,.012));
    rgb=mix(night,vec3(.05,.065,.10),bar);
    glow=clamp(.10+night.g*.5,0.,.6)*(1.-bar);
  }
  rgb=mix(rgb,vec3(.42,.47,.57)*.55,line(wide-.62,.035,.01));
  return rgb;
}
// A wall, given along it and up. along is 0 in the middle of a bay.
vec3 panelled(vec3 p, vec3 n, float along, float z) {
  vec3 blue=vec3(.215,.240,.315)*(.90+.2*noise(vec2(along*7.,z*5.)));
  float low=.42, u=abs(along);
  vec3 rgb=blue;
  if (z<low+.02) rgb=vec3(.120,.068,.042)*(.8+.4*noise(vec2(along*46.,z*4.)));
  float mould=max(line(z-low,.018,.008),line(z-.115,.012,.006));
  mould=max(mould,line(z-(H-.05),.05,.01));
  mould=max(mould,line(z-(H-.17),.012,.006));
  rgb=mix(rgb,vec3(.50,.55,.64),mould*.85);
  rgb*=.72+.28*smoothstep(0.,.10,abs(z-(H-.11)));
  return rgb*(moon*(.50+.14*z/H)+candles(p,n)*2.3+moon*moonlit(p)*.35);
}
vec3 gable(vec3 p, vec3 d, bool far, out float glow) {
  vec3 n=vec3(0.,far ? -1. : 1.,0.);
  vec3 rgb=panelled(p,n,p.x,p.z);
  glow=0.;
  // Through the door: only the warmth of the gallery, behind whatever stands in the opening.
  if (!far && (p.z<${z(D.spring)} ? abs(p.x)<${z(D.half)} : length(vec2(p.x,p.z-${z(D.spring)}))<${z(D.half)})) { glow=.08; return vec3(.40,.27,.14); }
  if (p.z>H) {
    rgb=vec3(.085,.115,.205)*(.9+.2*cloud(p.xz*2.))*(moon*.85+candles(p,n)*1.8);
    float r=length(vec2(p.x,p.z-H));
    rgb=mix(rgb,vec3(.30,.35,.45),line(r-W+.16,.03,.01)*.7);
  }
  if (far) {
    // A round window over the mirrors, and the moon in the middle of it, wherever one stands.
    vec2 q=vec2(p.x,p.z-4.62);
    float r=length(q), az=atan(q.x,q.y);
    if (r<.86) {
      float disc=1.-smoothstep(.325,.340,r), sea=cloud(q*7.+2.);
      vec3 night=heavenly(d)+moon*(.36*exp(-r*3.4)+.20*exp(-pow(abs(r-.44)*13.,2.)));
      night=mix(night,vec3(.93,.96,1.)*(.80+.22*smoothstep(.35,.62,sea)),disc);
      float bar=max(line(r-.50,.012,.010),line(abs(fract(az*1.2732+.5)-.5)*.7854*r,.010,.010)*step(.50,r));
      float edge=line(r-.83,.045,.012);
      rgb=mix(mix(night,vec3(.040,.052,.085),bar),vec3(.42,.47,.57)*.72,edge);
      glow=(disc*.85+.12)*(1.-max(bar,edge));
    }
  }
  return rgb;
}
void main() {
  vec2 ndc=gl_FragCoord.xy/extent*2.-1.;
  float t=0., glow=0., own=1.;
  vec3 p=vec3(eye.xy,stature), d=vec3(eye.zw+vec2(eye.w,-eye.z)*ndc.x/scale.x,(ndc.y-lift)/scale.y), tint=vec3(1.), veil=vec3(0.), rgb=dusk;
  d+=(1.-step(vec3(1e-5),abs(d)))*1e-5;
  float fine=2./(extent.y*scale.y);
  for (int i=0;i<=turns;i++) {
    // The nearest of floor, sides, ends and vault.
    float down=d.z<0. ? -p.z/d.z : 1e6, across=(sign(d.x)*W-p.x)/d.x, along=d.y<0. && p.y<S ? 1e3 : ((d.y>0. ? E : S)-p.y)/d.y;
    bool high=p.z+d.z*across>H;
    if (high) {
      float a=dot(d.xz,d.xz), b=p.x*d.x+(p.z-H)*d.z, c=p.x*p.x+(p.z-H)*(p.z-H)-W*W;
      across=(-b+sqrt(max(0.,b*b-a*c)))/a;
    }
    float far=min(down,min(across,along));
    vec3 q=p+d*far;
    t+=far;
    float inside=-1.;
    vec2 on;
    if (far==across && !high) { on=vec2((fract(q.y/bay+.5)-.5)*bay,q.z); inside=abs(q.y)<6.8 ? arch(on,${z(V.half)},${z(V.foot)},${z(V.spring)}) : -1.; }
    else if (far==along && d.y>0.) { on=vec2(abs(q.x)-${z(L.at)},q.z); inside=arch(on,${z(L.half)},${z(L.foot)},${z(L.spring)}); }
    if (inside<0.) {
      rgb=far==down ? flooring(q,fine*t/max(.12,abs(normalize(d).z)),glow) : far==along ? gable(q,d,d.y>0.,glow) : high ? vault(q,d,glow) : panelled(q,vec3(-sign(d.x),0.,0.),(fract(q.y/bay+.5)-.5)*bay,q.z);
      if (far==along && d.y<0.) t+=4.*step(q.z<${z(D.spring)} ? abs(q.x) : length(vec2(q.x,q.z-${z(D.spring)})),${z(D.half)});
      break;
    }
    // Old glass: blackened at the rim, with a breath of blue all over.
    float spots=smoothstep(.46,.92,.52*cloud(q.yz*vec2(5.,4.)+q.x*3.)+.70*exp(-inside*8.)), bevel=line(inside-.055,.006,.004);
    vec3 keep=kept*(1.-.55*spots)*(1.-.4*bevel);
    veil+=tint*(vec3(.010,.015,.028)+vec3(.030,.036,.050)*spots+vec3(.09,.12,.18)*bevel);
    tint*=keep;
    own*=.72;
    if (far==along) d.y=-d.y; else d.x=-d.x;
    p=q+d*1e-4;
  }
  color=vec4(mix(dusk,rgb,own)*mix(vec3(1.),tint/max(own,.01),step(own,.99))*1.+veil,glow*own);
  gl_FragDepth=clamp(.5*(t*1.002-.1)/t+.5,0.,.99999);
}`,pe=[`#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 normal;
${G}
uniform vec4 place;
uniform float nearer;
out vec3 world;
out vec3 home;
out vec3 facing;
flat out int material;
void main() {
  material=int(point.w);
  home=point.xyz*.001;
  world=vec3(home.xy*place.xz+place.yw,home.z);
  facing=normal.xyz;
  gl_Position=seen(world);
  // nearer: how many metres nearer it is counted when two things are weighed against each other.
  if (nearer>0.) { float before=max(.2,gl_Position.w-nearer); gl_Position.z=(before*1.002-.1)/before*gl_Position.w; }
}`,`#version 300 es
precision highp float;
${G}
${ue}
in vec3 world;
in vec3 home;
in vec3 facing;
flat in int material;
uniform vec4 place;
uniform vec3 origin;
uniform float fade, ghost;
out vec4 color;
${Fe(12)}
void main() {
  // The light is where the thing itself stands; the eye looks at its image.
  vec3 turn=vec3(place.xz,1.), at=home+origin, n=normalize(facing), view=normalize(vec3(eye.xy,stature)-world)*turn;
  if (dot(n,view)<0.) n=-n;
  float along=(home.x*1.3-home.y)*95.+sin(home.z*7.+home.x*9.)*1.7, grain=.5+.5*sin(along)*(1.-smoothstep(.5,2.2,fwidth(along)));
  bool stone=isStone(material);
  float wide=max(length(fwidth(home.xy)),fwidth(home.z));
  vec3 base=stone ? masoned(material,home,wide,n) : material==0 ? vec3(.62,.44,.22) : material==1 ? vec3(.44,.46,.52) : material==2 ? vec3(.085,.110,.180) : material==12 ? vec3(.155,.088,.054)*(.86+.24*grain) : material==13 ? vec3(.46,.13,.16) :
    material==14 ? vec3(.74,.54,.36)*(.97+.035*sin(home.x*41.+home.y*23.+sin(home.z*5.+home.x*8.)*2.4)) : material==15 ? vec3(.44,.28,.17) : material==16 ? vec3(.62,.66,.74) : material==17 ? vec3(.86,.80,.70) : material==20 ? vec3(.085,.120,.235) : vec3(.3);
  float up=n.z*.5+.5, graze=squared(squared(max(0.,1.-max(0.,dot(n,view)))));
  vec3 lights=moon*(.34+.42*up)+candles(at,n)*1.7+moon*moonlit(at+vec3(0.,0.,.02))*max(0.,n.z*.8+n.x*-.2)*2.4;
  // The moon in the round window falls on whatever faces the end of the hall, and edges the rest.
  vec3 window=normalize(vec3(0.,E,4.62)-at);
  lights+=moon*(.42*max(0.,dot(n,window))+.35*graze);
  // The figure stands in moonlight of its own.
  float near=exp(-dot(at.xy-vec2(${z(F.x)},${z(F.y)}),at.xy-vec2(${z(F.x)},${z(F.y)}))*.9);
  lights+=vec3(.72,.82,1.)*near*(.30+.55*max(0.,dot(n,normalize(vec3(-.45,-.55,.70))))+.45*max(0.,dot(n,normalize(vec3(.35,.75,.55)))));
  vec3 rgb=base*lights, r=reflect(-view,n);
  vec3 given=mix(vec3(.030,.040,.080),vec3(.20,.27,.46),smoothstep(.35,.95,r.z))+warm*lit*.42*exp(-squared((r.z-.05)*4.))*(.4+.6*abs(r.x))+moon*pow(max(0.,dot(r,window)),40.)*.9;
  if (material==16 || material==0) rgb=rgb*.45+given*base*1.25;
  if (material==12 || material==14 || material==2 || material==13) rgb+=given*(.045+.30*graze);
  if (material==20) rgb+=moon*.035*graze+base*.10;
  if (stone) rgb=metals[(material-256)&15] ? rgb*.6+given*base*1.3 : rgb+given*(.02+.10*graze);
  rgb=passaged(rgb,base,at,n);
  float glow=0.;
  if (material==5) {
    // Lamplight behind old glass, warmest at the height of the gallery's lamps.
    float lamp=exp(-1.1*squared(home.z-1.9)-.9*home.x*home.x);
    rgb=vec3(1.,.70,.38)*(.16+.52*lamp)*(.94+.06*sin(home.x*31.+sin(home.z*17.)*1.5)); glow=.16*lamp;
  }
  if (material==17) rgb+=warm*lit*.34*smoothstep(.0,.25,fract(home.z*2.));
  if (material==18) { rgb=mix(vec3(1.,.70,.34),vec3(1.,.95,.80),.6)*(.25+.95*lit); glow=.95*lit; }
  color=vec4(mix(dusk,rgb,fade)*mix(vec3(1.),vec3(.90,.97,1.05),1.-fade),glow*fade);
  color=vec4(color.rgb*ghost,ghost);
  if (ghost>.99) color.a=glow*fade;
}`],we=[`#version 300 es
${G}
uniform vec4 where;
uniform vec3 sheet;
out vec2 uv;
void main() {
  uv=vec2(gl_VertexID&1,gl_VertexID>>1);
  vec2 q=(uv*2.-1.)*where.zw;
  uv.y=(uv.y+sheet.y-1.-sheet.x)/sheet.y;
  gl_Position=seen(vec3(where.x+q.x,sheet.z,where.y+q.y));
}`,`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D engraving;
uniform float lit, shown;
out vec4 color;
void main() { vec4 ink=texture(engraving,vec2(uv.x,1.-uv.y))*shown; color=vec4(ink.rgb*(.55+.45*lit),ink.a); }`],be=[`#version 300 es
${G}
uniform vec4 where;
out vec2 at;
void main() {
  // where: its middle, half its breadth, its foot and its height. at: across it from -1 to 1 with its halo about twice that, and metres below its top.
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
  at=vec2(q.x*4.-2.,(1.-q.y)*(where.w+.12)-.12);
  gl_Position=seen(vec3(where.x+at.x*where.y,${z(k.y)},where.z+where.w-at.y));
}`,`#version 300 es
precision highp float;
in vec2 at;
uniform vec4 where;
uniform float strength, clockTime;
out vec4 color;
void main() {
  float u=abs(at.x), body=(1.-smoothstep(.82,1.,u))*step(0.,at.y), round=sqrt(max(0.,1.-u*u)), up=1.-clamp(at.y/max(.001,where.w),0.,1.);
  float light=body*(.20+.62*round)*(.50+.50*up)*(.96+.04*sin(at.y*5.-clockTime*.7+where.x*9.));
  light+=body*.75*exp(-at.y*22.);
  float fall=max(0.,1.-u*.5);
  light+=.16*fall*fall*(at.y<0. ? 1.+at.y/.12 : 1.)*(1.-body);
  light*=strength;
  color=vec4(vec3(.56,.76,1.)*light,light*.35);
}`],ge=[`#version 300 es
${G}
uniform vec3 from, to;
uniform float wide;
uniform vec2 extent;
out vec2 uv;
void main() {
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vec4 a=seen(from), b=seen(to), c=uv.y<0. ? a : b;
  vec2 way=normalize((b.xy/b.w-a.xy/a.w)*extent+1e-5), off=vec2(-way.y,way.x);
  float px=max(1.6,wide*scale.y*extent.y*.5/c.w);
  // The images hang where these lines do. Counted as a little nearer, the lines are seen before them, and still behind the frame.
  float before=max(.2,c.w-.45);
  gl_Position=c;
  gl_Position.z=(before*1.002-.1)/before*c.w;
  gl_Position.xy+=off*uv.x*px*2./extent*c.w;
}`,`#version 300 es
precision highp float;
in vec2 uv;
uniform vec3 tone;
uniform float dashes;
out vec4 color;
void main() {
  float ink=1.-smoothstep(.35,1.,abs(uv.x));
  if (dashes>0.) ink*=smoothstep(.10,.18,abs(fract((uv.y*.5+.5)*dashes)-.5));
  color=vec4(tone*ink,ink*.25*max(tone.r,tone.b));
}`];export const glassSources=[[ao,ro],pe,we,ge,be];function io(){const e=Object.assign(document.createElement("canvas"),{width:1024,height:352}),o=e.getContext("2d"),t=(n,r,c,s,v)=>{o.beginPath(),o.roundRect?o.roundRect(n,r,c,s,v):o.rect(n,r,c,s)};return Oe.forEach((n,r)=>{const c=r*176;o.fillStyle="#0d1526",o.strokeStyle="#aeb8c9",o.lineWidth=5,t(8,c+8,1008,160,22),o.fill(),o.stroke(),o.lineWidth=1.5,t(20,c+20,984,136,14),o.stroke(),o.fillStyle="#e3eaf6",o.textAlign="center",o.textBaseline="middle",o.font="500 98px Newsreader, Georgia, 'Times New Roman', serif",o.fillText(n,512,c+94)}),e}const oe=4,te={across:1.86,high:1.86/1024*256};function so(e,{misses:o,crowded:t}){const n=e.getContext("2d"),r=(c,s,v,E,m)=>{n.font=(m?"600 ":"500 ")+E+"px "+(m?"Inter, system-ui, sans-serif":"Newsreader, Georgia, 'Times New Roman', serif"),n.fillText(c,s,v)};e.width=1024,e.height=oe*256,n.fillStyle="#dfe9fb",n.textAlign="center",n.textBaseline="middle",[X.model,X.ai].forEach((c,s)=>{r(t?c.reduce((v,E)=>v+E)+" answers":o[s].toFixed(2)+" points out",512,s*256+128,136),c.forEach((v,E)=>{const m=512+(E-1)*k.apart/te.across*1024;r(v,m,(s+2)*256+88,164),r(Ce[E],m,(s+2)*256+212,54,!0)})})}const xe=19,co=[.66,.82,1],ye=[.66,.45,.22],ze=e=>{const o=J(0,K(1,e));return o*o*(3-2*o)},ne=(e,o,t,n)=>e+(o-e)*(1-je(-t*n)),Ee=[1,0,1,0],C=e=>e%2?[-1,2*q*e,1,0]:[1,2*q*e,1,0],Te=([e,o])=>[e,o,-1,2*M];export function glassPass(e){const o=([a,i],f)=>{const l=Se(e,a,i),d={program:l};for(const A of["eye","stature","lift","scale","lit","clockTime",...f])d[A]=e.getUniformLocation(l,A);return d},t=o(glassSources[0],["extent","turns","overhead"]),n=o(pe,["place","origin","fade","ghost","nearer","grains"]),r=o(we,["where","sheet","shown","engraving"]),c=o(be,["where","strength"]),s=o(ge,["from","to","wide","extent","tone","dashes"]),v=a=>{e.activeTexture(e.TEXTURE0+xe),e.bindTexture(e.TEXTURE_2D,a)};function E(a,i){v(a),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,i),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.generateMipmap(e.TEXTURE_2D),e.activeTexture(e.TEXTURE0)}const[m,h]=[0,1].map(()=>{const a=e.createTexture();v(a);for(const i of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,i,e.CLAMP_TO_EDGE);return e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),a}),w=document.createElement("canvas");E(m,io());const p=e.getParameter(e.ARRAY_BUFFER_BINDING),x=e.createVertexArray(),y=a=>{const i=Be(a),f=e.createVertexArray();return e.bindVertexArray(f),[[i,4,e.FLOAT,!1],[We(i),4,e.BYTE,!0]].forEach(([l,d,A,g],R)=>{e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,l,e.STATIC_DRAW),e.enableVertexAttribArray(R),e.vertexAttribPointer(R,d,A,g,0,0)}),{made:f,corners:i.length/4}},b=y(furniture),T=y(layFigure);e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,p);const P=[j[0].model,j[0].ai],u={lit:0,miss:[...P],wanted:P,crowd:0,crowded:!1,told:0,telling:!1};let H=null;function N(a,{camera:i,zoom:f,lift:l,time:d}){e.useProgram(a.program),e.uniform4f(a.eye,...i.slice(0,4)),e.uniform1f(a.stature,i[4]),e.uniform1f(a.lift,l),e.uniform2f(a.scale,...f),e.uniform1f(a.lit,u.lit),e.uniform1f(a.clockTime,d)}function U({made:a,corners:i},f,l,{origin:d=[0,0,0],ghost:A=1,nearer:g=0}={}){e.uniform4f(n.place,...f),e.uniform1f(n.fade,l),e.uniform1f(n.ghost,A),e.uniform1f(n.nearer,g),e.uniform3f(n.origin,...d),e.bindVertexArray(a),e.drawArrays(e.TRIANGLES,0,i)}const ae=[F.x,F.y,0],Q=(a,i)=>{const[f,l,d]=C(a);U(T,[f,f*F.x+l,d,F.y],i,{origin:ae})};function re(a,i,f){const[l,d]=C(a);Ge(u.miss).forEach(({x:A,y:g},R)=>{const _=[l,l*A+d,-1,g],I={origin:ae,ghost:.8*f,nearer:R%2*.7};e.colorMask(!1,!1,!1,!1),e.disable(e.BLEND),U(T,_,i,I),e.colorMask(!0,!0,!0,!0),e.enable(e.BLEND),e.depthFunc(e.LEQUAL),U(T,_,i,I),e.depthFunc(e.LESS)})}function O(a,i,f,l,d=0){e.uniform3f(s.from,...a),e.uniform3f(s.to,...i),e.uniform1f(s.wide,f),e.uniform3f(s.tone,...l),e.uniform1f(s.dashes,d),e.drawArrays(e.TRIANGLE_STRIP,0,4)}function Ae({angle:a,zoom:i}){const f=Math.atan(1/i[0])+.02,l=d=>B(a-d)>-S(f);return{side:d=>l(d*$/2),end:l(0)}}function _e(a){const i=M+Ye,f=2.13,l=fe(Xe),[d,A]=[co,ye].map(g=>g.map(R=>R*a));u.miss.forEach((g,R)=>{const _=(R*2-1)*L.at,I=fe(g);O([_-I,i,f],[_+I,i,f],.007,d);for(const W of[-1,1])O([_+W*I,i,f-.16],[_+W*I,i,f],.007,d),O([_+W*l,i,.13],[_+W*l,i,f+.1],.004,A)})}const ie=[X.model,X.ai].flatMap((a,i)=>a.map((f,l)=>({x:(i*2-1)*k.at+(l-1)*k.apart,count:f,people:X.people[l]})));function qe(a){const{half:i,foot:f,tall:l,y:d}=k,A=ye.map(g=>g*1.5*a);for(const{x:g,people:R}of ie){const _=f+R*l;O([g-i*1.35,d,_],[g+i*1.35,d,_],.012,A);for(const I of[-1,1])O([g+I*i*1.35,d,f],[g+I*i*1.35,d,_],.004,A.map(W=>W*.55),R*l/.09)}}function Z(a,i,f,l,d,A){v(a),e.uniform4f(r.where,...d),e.uniform3f(r.sheet,i,f,l),e.uniform1f(r.shown,A),e.drawArrays(e.TRIANGLE_STRIP,0,4)}function se(a,i){u.wanted=[j[a].model,j[a].ai],u.crowded=i,so(w,{misses:u.wanted,crowded:i}),E(h,w),u.told=0,u.telling=!0}function Re(a,i,f){U(b,Ee,1),Q(0,1);const l=Ae(a),d=[-1,1].filter(l.side),A=i?d:[];for(const g of d)U(b,C(g),.72),Q(g,.72);l.end&&U(b,Te(Ee),.72);for(const g of A)U(b,C(2*g),.5),Q(2*g,.5),l.end&&U(b,Te(C(g)),.5);if(e.enable(e.BLEND),e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE),l.end&&f>.02){re(0,.88,f);for(const g of A)re(g,.62,f)}}function Pe(a,i){const f=te.across/2,l=te.high/2;N(r,a),e.uniform1i(r.engraving,xe);for(const d of[0,1]){const A=d*2-1,g=A*L.at;Z(m,d,2,M-.1,[g,3.38,1.12,.193],1),u.told>.01&&Z(h,d,oe,M-.1,[g,3.74,f*.8,l*.8],u.told),i>.01&&Z(h,d+2,oe,k.y,[A*k.at,k.foot-.05-l,f,l],i)}}function $e(a,i){N(c,a),e.uniform1f(c.strength,i);for(const{x:f,count:l}of ie)l&&(e.uniform4f(c.where,f,k.half,k.foot,l*k.tall*i),e.drawArrays(e.TRIANGLE_STRIP,0,4))}function ke(a){u.lit=ne(u.lit,1,a,.7),u.miss=u.miss.map((i,f)=>ne(i,u.wanted[f],a,2)),u.crowd+=J(-a*.7,K(a*.7,u.crowded-u.crowd)),u.told=ne(u.told,u.telling?1:0,a,1.8)}return{state:u,tell:a=>se(a,!1),gather:a=>se(a,!0),finish(){u.lit=1,u.told=+u.telling,u.miss=[...u.wanted],u.crowd=+u.crowded},sheen:.46,enter(a){Object.assign(u,{lit:a?1:.25,miss:[...P],wanted:P,crowd:0,crowded:!1,told:0,telling:!1}),H=null},draw(a,i,f){const{time:l,w:d,h:A}=a,g=H===null?0:J(0,K(.15,l-H));H=l,ke(g);const R=1-ze(u.crowd*2),_=ze(u.crowd*2-1);e.bindFramebuffer(e.FRAMEBUFFER,i),e.viewport(0,0,d,A),e.clear(e.DEPTH_BUFFER_BIT),e.depthFunc(e.ALWAYS),N(t,a),e.uniform2f(t.extent,d,A),e.uniform1i(t.turns,f?3:2),e.uniform1i(t.overhead,Le),e.bindVertexArray(x),e.drawArrays(e.TRIANGLES,0,3),e.depthFunc(e.LESS),N(n,a),e.uniform1i(n.grains,De),Re(a,f,R),e.depthMask(!1),e.bindVertexArray(x),Pe(a,_),e.blendFunc(e.ONE,e.ONE),_>.01&&$e(a,_),N(s,a),e.uniform2f(s.extent,d,A),R>.02&&_e(R),_>.01&&qe(_),e.depthMask(!0),e.disable(e.BLEND),e.bindVertexArray(null),e.activeTexture(e.TEXTURE0)}}}
