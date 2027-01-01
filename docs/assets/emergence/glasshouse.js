import{throughGlass as Le,overheadUnit as Ne}from"./firmament.js?v=e110d22ea1";import{compile as Se}from"./render-passes.js?v=7a321dd52e";import{door as D}from"./landmarks.js?v=9468d7acb6";import{meshed as Fe}from"./rooms.js?v=bf8d784e4a";import{creased as Ue}from"./surfaces.js?v=76a735b4b6";import{hall as De,bays as Be,side as M,ends as N,figure as B,plinths as j,seats as le,images as He,names as We,steps as K,always as Ve,crowd as C,columns as I,bands as Me,parted as me,beyond as Ge}from"./mirrors.js?v=a2429c10bc";const{sin:$,cos:S,PI:P,max:oe,min:Q,abs:mo,exp:Oe}=Math,de=P*2,E=e=>e.toFixed(4),{half:q,spring:Xe,south:H,north:G}=De,he=[-4.125,-1.375,1.375,4.125],ve=2.02,ue=q-.27,Z=(e,o,t,n=24)=>[[-e,o],...Array.from({length:n+1},(i,f)=>{const c=P-f*P/n;return[e*S(c),t+e*$(c)]}),[e,o]];function te({limb:e},o,t,n,i=.17){e([[o,t,n],[o,t,n+.014]],[.04,.05],16,8),e([[o,t,n+.01],[o,t,n+i]],[.017,.015],17,7),e([[o,t,n+i+.008],[o,t,n+i+.026],[o,t,n+i+.055],[o,t,n+i+.088]],[.004,.013,.01,.001],18,6)}function Ce({limb:e}){for(const o of[-1,1])for(const t of Be)for(const[n,i,f,c]of[[.035,.03,.034,6],[.095,.015,.024,4]]){const s=Z(M.half+n,M.foot-n,M.spring).map(([x,d])=>[o*(q-i),t+x,d]);e(s,s.map(()=>f),16,c),e([s[0],s.at(-1)],[f,f],16,c)}for(const o of[-1,1])for(const[t,n,i]of[[.045,.05,.046],[.125,.025,.026]]){const f=Z(N.half+t,N.foot-t,N.spring,26).map(([c,s])=>[o*N.at+c,G-n,s]);e(f,f.map(()=>i),16,8),e([f[0],f.at(-1)],[i,i],16,8)}}function Ye({limb:e,box:o,quad:t,rod:n,tri:i}){const{half:f,spring:c}=D,s=H-.42,x=Z(f,0,c),d=([a,l],h)=>[a,h,l];for(const[a,l,h,z]of[[.05,H+.03,.05,8],[.135,H+.01,.026,6]]){const b=Z(f+a,0,c).map(g=>d(g,l));e(b,b.map(()=>h),16,z)}for(let a=1;a<x.length;a++)t(d(x[a-1],H+.02),d(x[a],H+.02),d(x[a],s-.05),d(x[a-1],s-.05),12),i([0,s-.03,1],d(x[a-1],s-.03),d(x[a],s-.03),5);i([0,s-.03,1],[-f,s-.03,0],[f,s-.03,0],5);for(const a of[-1,1]){for(const[l,h]of[[.045,.09],[f-.05,.1]])o(a*l,s,c/2,h,.07,c,12);for(const[l,h]of[[.2,.4],[1.02,.1],[c-.06,.13]])o(a*f/2,s,l,f,.07,h,12);for(const l of[.37,.68])n([a*l,s,.4],[a*l,s,c-.1],.014,12);for(const l of[.71,1.56])n([a*.09,s,l],[a*(f-.1),s,l],.014,12);e([[a*.075,s+.075,.92],[a*.075,s+.085,1],[a*.075,s+.085,1.12],[a*.075,s+.075,1.2]],[.008,.014,.014,.008],16,6)}for(let a=1;a<6;a++){const l=a*P/6;n([.22*S(l),s,c+.22*$(l)],[f*S(l),s,c+f*$(l)],.014,12)}e(Array.from({length:13},(a,l)=>[.22*S(l*P/12),s,c+.22*$(l*P/12)]),Array(13).fill(.018),12,5),o(0,(H+s)/2,.012,2*f,H-s+.1,.024,12)}function je({box:e,limb:o},t,n){e(t*(q-.045),n,.16,.1,.56,.32,12),e(t*(q-.05),n,.335,.12,.6,.03,16),e(t*(q-.035),n,1.72,.07,.4,2.74,2);for(const i of[-.13,.13])e(t*(q-.074),n+i,1.72,.012,.016,2.5,16);e(t*(q-.06),n,3.12,.13,.52,.05,16),e(t*(q-.08),n,3.2,.17,.58,.1,12),o([[t*(q-.08),n,1.62],[t*(q-.1),n,1.72],[t*(q-.1),n,1.86],[t*(q-.08),n,1.98]],[.02,.065,.075,.02],16,10);for(const i of[-1,1])o(Array.from({length:7},(f,c)=>{const s=c/6;return[t*(q-.1-.17*s),n+i*.115*s,1.78-.1*$(s*P)+.06*s]}),Array(7).fill(.011),16,5),te({limb:o},t*ue,n+i*.115,ve-.21)}function Ke({box:e,limb:o},t,n){const{x:i,half:f,deep:c,high:s}=le;e(t*i,n,s-.05,c,2*f,.1,20),e(t*i,n,s-.115,c+.03,2*f+.04,.035,16);for(const x of[-1,1])for(const d of[-1,1])o([[t*i+d*(c/2-.05),n+x*(f-.09),s-.12],[t*i+d*(c/2-.05),n+x*(f-.09),.22],[t*i+d*(c/2-.05),n+x*(f-.09),0]],[.034,.022,.014],12,8);for(const x of[-1,1])o([[t*i-c/2+.03,n+x*(f-.03),s+.02],[t*i+c/2-.03,n+x*(f-.03),s+.02]],[.055,.055],20,10)}function Qe({box:e},{x:o,y:t}){e(o,t,.05,.78,.78,.1,12),e(o,t,.115,.68,.68,.03,16),e(o,t,.46,.56,.56,.66,2),e(o,t,.81,.68,.68,.05,12),e(o,t,.845,.6,.6,.02,16);for(const n of[-1,1])for(const i of[-.24,.24])e(o+n*.283,t+i,.46,.012,.012,.54,16),e(o+i,t+n*.283,.46,.012,.012,.54,16)}function Ze({box:e,rod:o,limb:t},{x:n,y:i}){for(const a of[-1,1])e(n,i+a*.86/2,1.325,.09,.055,.74+.05,12),e(n,i,1.325+a*.74/2,.1,.86+.1,.06,12),e(n,i+a*.26,.855+.045,.26,.1,.09,16);return e(n,i,1.325+.13,.05,.86,.022,16),[2,0,4,8,8,1,9,2].forEach((a,l)=>{const h=i-.43+.09+l*.6799999999999999/7,z=a>4,b=a%5;o([n,h,1.325-.74/2],[n,h,1.325+.74/2],.006,16);const g=(T,k)=>t([-1,-.45,.45,1].map(w=>[n,h,T+w*.03]),[.012,.044,.044,.012],k,8);g(1.325+(z?.185:.3),13);for(let T=0;T<4;T++)g(1.325+(T<b?.085-T*.064:-.125-(T-1)*.064),T<b?13:1)}),.6}function Je(e,{x:o,y:t}){const{limb:n}=e;n([[o,t,.855],[o,t,.875],[o,t,.9],[o,t,.98],[o,t,1.04],[o,t,1.12],[o,t,1.34],[o,t,1.4]],[.17,.16,.06,.028,.055,.024,.02,.04],16,14),te(e,o,t,1.42,.2);for(let i=0;i<4;i++){const f=i*P/2+P/4,c=x=>.215*$(x*P/2),s=x=>1.2-.11*$(x*P)+.13*x;n(Array.from({length:11},(x,d)=>{const a=d/10;return[o+c(a)*S(f),t+c(a)*$(f),s(a)]}),Array(11).fill(.012),16,6),te(e,o+.215*S(f),t+.215*$(f),1.33,.17)}}export function furniture(e){Ye(e),Ce(e);for(const o of[-1,1])for(const t of he)je(e,o,t);for(const{s:o,y:t}of le.places)Ke(e,o,t);for(const o of j)Qe(e,o);Ze(e,j[0]),Je(e,j[1])}export function layFigure({quad:e,tri:o,limb:t}){const n=([a,l,h,z,b],g)=>Array.from({length:g},(T,k)=>[a+z*S(k*de/g),l+b*$(k*de/g),h]),i=(a,l,h=14)=>{const z=a.map(b=>n(b,h));for(let b=1;b<z.length;b++)for(let g=0;g<h;g++)e(z[b-1][g],z[b-1][(g+1)%h],z[b][(g+1)%h],z[b][g],l);for(const b of[z[0],z.at(-1)])for(let g=1;g<h-1;g++)o(b[0],b[g],b[g+1],l)},f=([a,l,h],[z,b,g],T,k=12)=>i(Array.from({length:8},(w,W)=>{const F=-P/2+P*(.03+.94*W/7);return[a,l,h+g*$(F),z*S(F),b*S(F)]}),T,k),c=(a,l)=>f(a,[l,l,l],15,10),s=(a,l,h,z)=>{const b=T=>a.map((k,w)=>k+(l[w]-k)*T),g=[.05,.1,.3,.55,.8,.9,.95];t(g.map(b),g.map(T=>(h+(z-h)*T)*(T<.07||T>.93?.55:T<.1||T>.9?.86:1+.16*$(P*Q(1,T*1.4)))),14,10)};i([[0,0,0,.5,.5],[0,0,.03,.5,.5],[0,0,.04,.48,.48],[0,0,.1,.48,.48],[0,0,.115,.46,.46],[0,0,.13,.45,.45]],12,32),i([[0,0,.035,.507,.507],[0,0,.052,.507,.507]],16,32);const d=(a,l,h)=>[a,l,h+.13];i([[.012,0,.815,.06,.055],[.012,0,.845,.125,.085],[.01,0,.895,.15,.098],[.008,0,.95,.132,.088],[.006,0,.985,.085,.062]].map(([a,l,h,...z])=>[a,l,h+.13,...z]),14,20),c(d(.004,0,1.025),.064),i([[0,0,1.062,.08,.06],[0,.004,1.1,.118,.082],[-.002,.008,1.2,.152,.104],[-.004,.008,1.3,.172,.108],[-.006,.002,1.375,.16,.092],[-.006,-.004,1.42,.095,.064],[-.006,-.006,1.435,.05,.042]].map(([a,l,h,...z])=>[a,l,h+.13,...z]),14,18),t([d(-.006,-.006,1.43),d(-.006,-.002,1.5)],[.034,.031],15,10),c(d(-.006,0,1.485),.04),i([[.012,.026,1.492,.02,.022],[.012,.026,1.505,.046,.05],[.01,.022,1.545,.068,.078],[.006,.014,1.6,.082,.097],[.002,.006,1.655,.083,.101],[-.002,0,1.7,.066,.084],[-.004,-.002,1.728,.038,.05],[-.004,-.002,1.738,.01,.014]].map(([a,l,h,...z])=>[a,l,h+.13,...z]),14,20);for(const[a,l,h]of[[[-.078,0,.835],[-.082,.018,.475],[-.08,-.012,.085]],[[.102,.004,.832],[.138,.075,.478],[.16,.012,.085]]])c(d(...a),.062),s(d(...a),d(...l),.07,.05),c(d(...l),.05),s(d(...l),d(...h),.05,.032),c(d(...h),.034),f(d(h[0]+(h[0]>0?.012:-.004),h[1]+.062,.034),[.042,.112,.034],14);for(const[a,l,h,z,b]of[[[-.2,0,1.36],[-.262,-.03,1.085],[-.262,.045,.835],[-.258,.062,.765],[-.252,.082,.69]],[[.19,0,1.36],[.272,.03,1.105],[.14,.2,1.225],[.104,.232,1.272],[.072,.246,1.335]]])c(d(...a),.052),s(d(...a),d(...l),.046,.036),c(d(...l),.038),s(d(...l),d(...h),.037,.025),c(d(...h),.026),t([d(...h),d(...z),d(...z.map((g,T)=>(g+b[T])/2)),d(...b)],[.016,.036,.03,.008],14,9)}const O=`
uniform vec4 eye;
uniform float stature, lift, lit, clockTime;
uniform vec2 scale;
vec4 seen(vec3 world) {
  vec2 delta=world.xy-eye.xy;
  float z=dot(delta,eye.zw);
  return vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),world.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,pe=`
const float W=${E(q)}, H=${E(Xe)}, S=${E(H)}, E=${E(G)}, bay=2.75;
const vec3 moon=vec3(.52,.67,1.), warm=vec3(1.,.62,.30), dusk=vec3(.020,.030,.062);
const vec3 kept=vec3(.74,.80,.86);
float squared(float v) { return v*v; }
float moonlit(vec3 p) {
  float x=p.x-.17*(H+W-p.z), y=p.y+.11*(H+W-p.z);
  float pane=(1.-smoothstep(.50,.74,abs(x)))*smoothstep(.03,.11,abs(fract(y/.6875)-.5))*smoothstep(.02,.07,abs(x));
  return pane*smoothstep(S,S+1.2,p.y);
}
vec3 candles(vec3 p, vec3 n) {
  const float at[4]=float[4](${he.map(E).join(",")});
  float sum=0.;
  for (int i=0;i<9;i++) {
    vec3 c=i<8 ? vec3(float(i&1)*2.-1.,at[i>>1],${E(ve)})*vec3(${E(ue)},1.,1.) : vec3(${E(j[1].x)},0.,1.62);
    vec3 to=c-p;
    float far=dot(to,to), beat=.95+.05*sin(clockTime*(2.1+.37*float(i))+float(i)*2.);
    sum+=max(0.,.30+.70*dot(n,to*inversesqrt(far)))*beat/(.10+far);
  }
  return warm*sum*.30*lit;
}`,eo=`#version 300 es
void main() { gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.); }`,oo=`#version 300 es
precision highp float;
${O}
${pe}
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
${Le}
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
  if (!far && (p.z<${E(D.spring)} ? abs(p.x)<${E(D.half)} : length(vec2(p.x,p.z-${E(D.spring)}))<${E(D.half)})) { glow=.08; return vec3(.40,.27,.14); }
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
    float down=d.z<0. ? -p.z/d.z : 1e6, across=(sign(d.x)*W-p.x)/d.x, along=((d.y>0. ? E : S)-p.y)/d.y;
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
    if (far==across && !high) { on=vec2((fract(q.y/bay+.5)-.5)*bay,q.z); inside=abs(q.y)<6.8 ? arch(on,${E(M.half)},${E(M.foot)},${E(M.spring)}) : -1.; }
    else if (far==along && d.y>0.) { on=vec2(abs(q.x)-${E(N.at)},q.z); inside=arch(on,${E(N.half)},${E(N.foot)},${E(N.spring)}); }
    if (inside<0.) {
      rgb=far==down ? flooring(q,fine*t/max(.12,abs(normalize(d).z)),glow) : far==along ? gable(q,d,d.y>0.,glow) : high ? vault(q,d,glow) : panelled(q,vec3(-sign(d.x),0.,0.),(fract(q.y/bay+.5)-.5)*bay,q.z);
      if (far==along && d.y<0.) t+=4.*step(q.z<${E(D.spring)} ? abs(q.x) : length(vec2(q.x,q.z-${E(D.spring)})),${E(D.half)});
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
}`,we=[`#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 normal;
${O}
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
${O}
${pe}
in vec3 world;
in vec3 home;
in vec3 facing;
flat in int material;
uniform vec4 place;
uniform vec3 origin;
uniform float fade, ghost;
out vec4 color;
void main() {
  // The light is where the thing itself stands; the eye looks at its image.
  vec3 turn=vec3(place.xz,1.), at=home+origin, n=normalize(facing), view=normalize(vec3(eye.xy,stature)-world)*turn;
  if (dot(n,view)<0.) n=-n;
  float along=(home.x*1.3-home.y)*95.+sin(home.z*7.+home.x*9.)*1.7, grain=.5+.5*sin(along)*(1.-smoothstep(.5,2.2,fwidth(along)));
  vec3 base=material==0 ? vec3(.62,.44,.22) : material==1 ? vec3(.44,.46,.52) : material==2 ? vec3(.085,.110,.180) : material==12 ? vec3(.155,.088,.054)*(.86+.24*grain) : material==13 ? vec3(.46,.13,.16) :
    material==14 ? vec3(.74,.54,.36)*(.97+.035*sin(home.x*41.+home.y*23.+sin(home.z*5.+home.x*8.)*2.4)) : material==15 ? vec3(.44,.28,.17) : material==16 ? vec3(.62,.66,.74) : material==17 ? vec3(.86,.80,.70) : material==20 ? vec3(.085,.120,.235) : vec3(.3);
  float up=n.z*.5+.5, graze=squared(squared(max(0.,1.-max(0.,dot(n,view)))));
  vec3 lights=moon*(.34+.42*up)+candles(at,n)*1.7+moon*moonlit(at+vec3(0.,0.,.02))*max(0.,n.z*.8+n.x*-.2)*2.4;
  // The moon in the round window falls on whatever faces the end of the hall, and edges the rest.
  vec3 window=normalize(vec3(0.,E,4.62)-at);
  lights+=moon*(.42*max(0.,dot(n,window))+.35*graze);
  // The figure stands in moonlight of its own.
  float near=exp(-dot(at.xy-vec2(${E(B.x)},${E(B.y)}),at.xy-vec2(${E(B.x)},${E(B.y)}))*.9);
  lights+=vec3(.72,.82,1.)*near*(.30+.55*max(0.,dot(n,normalize(vec3(-.45,-.55,.70))))+.45*max(0.,dot(n,normalize(vec3(.35,.75,.55)))));
  vec3 rgb=base*lights, r=reflect(-view,n);
  vec3 given=mix(vec3(.030,.040,.080),vec3(.20,.27,.46),smoothstep(.35,.95,r.z))+warm*lit*.42*exp(-squared((r.z-.05)*4.))*(.4+.6*abs(r.x))+moon*pow(max(0.,dot(r,window)),40.)*.9;
  if (material==16 || material==0) rgb=rgb*.45+given*base*1.25;
  if (material==12 || material==14 || material==2 || material==13) rgb+=given*(.045+.30*graze);
  if (material==20) rgb+=moon*.035*graze+base*.10;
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
}`],xe=[`#version 300 es
${O}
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
void main() { vec4 ink=texture(engraving,vec2(uv.x,1.-uv.y))*shown; color=vec4(ink.rgb*(.55+.45*lit),ink.a); }`],ge=[`#version 300 es
${O}
uniform vec4 where;
out vec2 at;
void main() {
  // where: its middle, half its breadth, its foot and its height. at: across it from -1 to 1 with its halo about twice that, and metres below its top.
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
  at=vec2(q.x*4.-2.,(1.-q.y)*(where.w+.12)-.12);
  gl_Position=seen(vec3(where.x+at.x*where.y,${E(I.y)},where.z+where.w-at.y));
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
}`],be=[`#version 300 es
${O}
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
}`];export const glassSources=[[eo,oo],we,xe,be,ge];function to(){const e=Object.assign(document.createElement("canvas"),{width:1024,height:352}),o=e.getContext("2d"),t=(n,i,f,c,s)=>{o.beginPath(),o.roundRect?o.roundRect(n,i,f,c,s):o.rect(n,i,f,c)};return We.forEach((n,i)=>{const f=i*176;o.fillStyle="#0d1526",o.strokeStyle="#aeb8c9",o.lineWidth=5,t(8,f+8,1008,160,22),o.fill(),o.stroke(),o.lineWidth=1.5,t(20,f+20,984,136,14),o.stroke(),o.fillStyle="#e3eaf6",o.textAlign="center",o.textBaseline="middle",o.font="500 98px Newsreader, Georgia, 'Times New Roman', serif",o.fillText(n,512,f+94)}),e}const ne=4,ae={across:1.86,high:1.86/1024*256};function no(e,{misses:o,crowded:t}){const n=e.getContext("2d"),i=(f,c,s,x,d)=>{n.font=(d?"600 ":"500 ")+x+"px "+(d?"Inter, system-ui, sans-serif":"Newsreader, Georgia, 'Times New Roman', serif"),n.fillText(f,c,s)};e.width=1024,e.height=ne*256,n.fillStyle="#dfe9fb",n.textAlign="center",n.textBaseline="middle",[C.model,C.ai].forEach((f,c)=>{i(t?f.reduce((s,x)=>s+x)+" answers":o[c].toFixed(2)+" points out",512,c*256+128,136),f.forEach((s,x)=>{const d=512+(x-1)*I.apart/ae.across*1024;i(s,d,(c+2)*256+88,164),i(Me[x],d,(c+2)*256+212,54,!0)})})}const ye=19,ao=[.66,.82,1],ze=[.66,.45,.22],Ee=e=>{const o=oe(0,Q(1,e));return o*o*(3-2*o)},re=(e,o,t,n)=>e+(o-e)*(1-Oe(-t*n)),Te=[1,0,1,0],Y=e=>e%2?[-1,2*q*e,1,0]:[1,2*q*e,1,0],Ae=([e,o])=>[e,o,-1,2*G];export function glassPass(e){const o=([r,m],v)=>{const u=Se(e,r,m),p={program:u};for(const A of["eye","stature","lift","scale","lit","clockTime",...v])p[A]=e.getUniformLocation(u,A);return p},t=o(glassSources[0],["extent","turns","overhead"]),n=o(we,["place","origin","fade","ghost","nearer"]),i=o(xe,["where","sheet","shown","engraving"]),f=o(ge,["where","strength"]),c=o(be,["from","to","wide","extent","tone","dashes"]),s=r=>{e.activeTexture(e.TEXTURE0+ye),e.bindTexture(e.TEXTURE_2D,r)};function x(r,m){s(r),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,m),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.generateMipmap(e.TEXTURE_2D),e.activeTexture(e.TEXTURE0)}const[d,a]=[0,1].map(()=>{const r=e.createTexture();s(r);for(const m of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,m,e.CLAMP_TO_EDGE);return e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),r}),l=document.createElement("canvas");x(d,to());const h=e.getParameter(e.ARRAY_BUFFER_BINDING),z=e.createVertexArray(),b=r=>{const m=Fe(r),v=e.createVertexArray();return e.bindVertexArray(v),[[m,4,e.FLOAT,!1],[Ue(m),4,e.BYTE,!0]].forEach(([u,p,A,y],R)=>{e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,u,e.STATIC_DRAW),e.enableVertexAttribArray(R),e.vertexAttribPointer(R,p,A,y,0,0)}),{made:v,corners:m.length/4}},g=b(furniture),T=b(layFigure);e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,h);const k=[K[0].model,K[0].ai],w={lit:0,miss:[...k],wanted:k,crowd:0,crowded:!1,told:0,telling:!1};let W=null;function F(r,{camera:m,zoom:v,lift:u,time:p}){e.useProgram(r.program),e.uniform4f(r.eye,...m.slice(0,4)),e.uniform1f(r.stature,m[4]),e.uniform1f(r.lift,u),e.uniform2f(r.scale,...v),e.uniform1f(r.lit,w.lit),e.uniform1f(r.clockTime,p)}function U({made:r,corners:m},v,u,{origin:p=[0,0,0],ghost:A=1,nearer:y=0}={}){e.uniform4f(n.place,...v),e.uniform1f(n.fade,u),e.uniform1f(n.ghost,A),e.uniform1f(n.nearer,y),e.uniform3f(n.origin,...p),e.bindVertexArray(r),e.drawArrays(e.TRIANGLES,0,m)}const ie=[B.x,B.y,0],J=(r,m)=>{const[v,u,p]=Y(r);U(T,[v,v*B.x+u,p,B.y],m,{origin:ie})};function se(r,m,v){const[u,p]=Y(r);He(w.miss).forEach(({x:A,y},R)=>{const _=[u,u*A+p,-1,y],L={origin:ie,ghost:.8*v,nearer:R%2*.7};e.colorMask(!1,!1,!1,!1),e.disable(e.BLEND),U(T,_,m,L),e.colorMask(!0,!0,!0,!0),e.enable(e.BLEND),e.depthFunc(e.LEQUAL),U(T,_,m,L),e.depthFunc(e.LESS)})}function X(r,m,v,u,p=0){e.uniform3f(c.from,...r),e.uniform3f(c.to,...m),e.uniform1f(c.wide,v),e.uniform3f(c.tone,...u),e.uniform1f(c.dashes,p),e.drawArrays(e.TRIANGLE_STRIP,0,4)}function _e({angle:r,zoom:m}){const v=Math.atan(1/m[0])+.02,u=p=>S(r-p)>-$(v);return{side:p=>u(p*P/2),end:u(0)}}function qe(r){const m=G+Ge,v=2.13,u=me(Ve),[p,A]=[ao,ze].map(y=>y.map(R=>R*r));w.miss.forEach((y,R)=>{const _=(R*2-1)*N.at,L=me(y);X([_-L,m,v],[_+L,m,v],.007,p);for(const V of[-1,1])X([_+V*L,m,v-.16],[_+V*L,m,v],.007,p),X([_+V*u,m,.13],[_+V*u,m,v+.1],.004,A)})}const ce=[C.model,C.ai].flatMap((r,m)=>r.map((v,u)=>({x:(m*2-1)*I.at+(u-1)*I.apart,count:v,people:C.people[u]})));function Re(r){const{half:m,foot:v,tall:u,y:p}=I,A=ze.map(y=>y*1.5*r);for(const{x:y,people:R}of ce){const _=v+R*u;X([y-m*1.35,p,_],[y+m*1.35,p,_],.012,A);for(const L of[-1,1])X([y+L*m*1.35,p,v],[y+L*m*1.35,p,_],.004,A.map(V=>V*.55),R*u/.09)}}function ee(r,m,v,u,p,A){s(r),e.uniform4f(i.where,...p),e.uniform3f(i.sheet,m,v,u),e.uniform1f(i.shown,A),e.drawArrays(e.TRIANGLE_STRIP,0,4)}function fe(r,m){w.wanted=[K[r].model,K[r].ai],w.crowded=m,no(l,{misses:w.wanted,crowded:m}),x(a,l),w.told=0,w.telling=!0}function Pe(r,m,v){U(g,Te,1),J(0,1);const u=_e(r),p=[-1,1].filter(u.side),A=m?p:[];for(const y of p)U(g,Y(y),.72),J(y,.72);u.end&&U(g,Ae(Te),.72);for(const y of A)U(g,Y(2*y),.5),J(2*y,.5),u.end&&U(g,Ae(Y(y)),.5);if(e.enable(e.BLEND),e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE),u.end&&v>.02){se(0,.88,v);for(const y of A)se(y,.62,v)}}function ke(r,m){const v=ae.across/2,u=ae.high/2;F(i,r),e.uniform1i(i.engraving,ye);for(const p of[0,1]){const A=p*2-1,y=A*N.at;ee(d,p,2,G-.1,[y,3.38,1.12,.193],1),w.told>.01&&ee(a,p,ne,G-.1,[y,3.74,v*.8,u*.8],w.told),m>.01&&ee(a,p+2,ne,I.y,[A*I.at,I.foot-.05-u,v,u],m)}}function $e(r,m){F(f,r),e.uniform1f(f.strength,m);for(const{x:v,count:u}of ce)u&&(e.uniform4f(f.where,v,I.half,I.foot,u*I.tall*m),e.drawArrays(e.TRIANGLE_STRIP,0,4))}function Ie(r){w.lit=re(w.lit,1,r,.7),w.miss=w.miss.map((m,v)=>re(m,w.wanted[v],r,2)),w.crowd+=oe(-r*.7,Q(r*.7,w.crowded-w.crowd)),w.told=re(w.told,w.telling?1:0,r,1.8)}return{state:w,tell:r=>fe(r,!1),gather:r=>fe(r,!0),finish(){w.lit=1,w.told=+w.telling,w.miss=[...w.wanted],w.crowd=+w.crowded},sheen:.46,enter(r){Object.assign(w,{lit:r?1:.25,miss:[...k],wanted:k,crowd:0,crowded:!1,told:0,telling:!1}),W=null},draw(r,m,v){const{time:u,w:p,h:A}=r,y=W===null?0:oe(0,Q(.15,u-W));W=u,Ie(y);const R=1-Ee(w.crowd*2),_=Ee(w.crowd*2-1);e.bindFramebuffer(e.FRAMEBUFFER,m),e.viewport(0,0,p,A),e.clear(e.DEPTH_BUFFER_BIT),e.depthFunc(e.ALWAYS),F(t,r),e.uniform2f(t.extent,p,A),e.uniform1i(t.turns,v?3:2),e.uniform1i(t.overhead,Ne),e.bindVertexArray(z),e.drawArrays(e.TRIANGLES,0,3),e.depthFunc(e.LESS),F(n,r),Pe(r,v,R),e.depthMask(!1),e.bindVertexArray(z),ke(r,_),e.blendFunc(e.ONE,e.ONE),_>.01&&$e(r,_),F(c,r),e.uniform2f(c.extent,p,A),R>.02&&qe(R),_>.01&&Re(_),e.depthMask(!0),e.disable(e.BLEND),e.bindVertexArray(null),e.activeTexture(e.TEXTURE0)}}}
