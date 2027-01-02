import{compile as Me}from"./render-passes.js?v=fdd048c478";import{meshed as Ie}from"./rooms.js?v=0016eb1203";import{creased as Xe,faces as Ce}from"./surfaces.js?v=6ae514c871";import{joiner as ue,panelStand as We}from"./casework.js?v=2f5ac8ba50";import{printPass as Ve}from"./prints.js?v=4fef82bfe1";import{lift as be,turned as we,cabin as je,liftPass as He,paned as Ge,byLift as Ye}from"./lift.js?v=622d61ed85";import{cellar as Qe,arch as I,bay as y,vaultAt as Ze,archAt as ze,openingAt as Re,sites as ke}from"./undercroft.js?v=5f71d05963";import{pieces as Je,closed as Ke,island as ge,lamps as ea,stuff as a}from"./worksites.js?v=c4677ea32c";import{boards as aa,stands as oa,noticeBack as ta}from"./siteboards.js?v=44d72338d5";import{gateway as sa,courses as ia,collarRound as ra}from"./foundations.js?v=2887d15a05";import{field as oe}from"./inlays.js?v=47fe3030e0";import{librarySource as na,made as ye}from"./materials.js?v=54bcc9dbd9";const{sin:O,cos:L,tan:ca,PI:$,min:_e,max:re,hypot:Ae}=Math,fa=$*2,te=[-1,1],b=e=>e.toFixed(4),{wall:l,eighth:K,south:ee,spring:X,crown:_,well:x,pier:ne}=Qe,A=e=>e*ca(K),w=l+I.thick,ce=9.6,se=ye("ivory"),fe={wide:1.12,deep:.81,from:oe.to-3*.81},Fe=Array.from({length:29},(e,m)=>{const s=m*$/56;return[x+(l-x)*O(s),X+(_-X)*L(s)]});function qe({quad:e,tri:m}){m([0,0,0],[-A(l),l,0],[A(l),l,0],a.paving),Fe.slice(1).forEach(([t,p],r)=>{const[n,i]=Fe[r];e([-A(n),n,i],[A(n),n,i],[A(t),t,p],[-A(t),t,p],a.vault)});const s=(t,p)=>[[-A(t),t,p],[A(t),t,p]],c=(t,p,r,n,i)=>{const[z,o]=s(t,p),[E,q]=s(r,n);e(z,o,q,E,i)};c(x,_+.1,x,ce,a.brick);for(const[t,p,r,n]of[[x,_+.1,x,_-.16],[x,_-.16,x+.05,_-.2],[x+.05,_-.2,x+.24,_-.2],[x+.24,_-.2,x+.28,_-.15],[x+.28,_-.15,x+.28,_+.02]])c(t,p,r,n,se)}const Ue=e=>m=>{const{quad:s}=m,c=ue(m),t=ze(I),p=A(l),r=X+.02,n=y.half,i=w+y.deep;for(const o of te)s([o*I.half,l,0],[o*p,l,0],[o*p,l,r],[o*I.half,l,r],a.brick);t.slice(1).forEach(([o,E],q)=>{const[h,d]=t[q];s([h,l,d],[o,l,E],[o,l,r],[h,l,r],a.brick),s([h,l-.04,d],[o,l-.04,E],[o,w,E],[h,w,d],a.stone)});for(const o of te)s([o*I.half,l-.04,0],[o*I.half,w,0],[o*I.half,w,I.spring],[o*I.half,l-.04,I.spring],a.stone);sa(m,e);const z=ze(y,20);s([-n,w,0],[n,w,0],[n,i,0],[-n,i,0],a.screed);for(const o of te)s([o*n,w,0],[o*n,i,0],[o*n,i,y.spring],[o*n,w,y.spring],a.brick),c.block(o*(n-.02),(w+i)/2,y.spring,.09,y.deep,.09,a.stone,.012);z.slice(1).forEach(([o,E],q)=>{const[h,d]=z[q];s([h,w,d],[o,w,E],[o,i,E],[h,i,d],a.barrel),s([h,i,0],[o,i,0],[o,i,E],[h,i,d],a.brick),s([h,w,re(0,Re(h))],[o,w,re(0,Re(o))],[o,w,E],[h,w,d],a.brick)})};export const reaches={post:[1.3,.9,ne+.9],slice:[A(w+y.deep)+.2,0,w+y.deep+.2],front:[2.95,oe.from-.1,w+y.deep+.1],works:[y.half+.3,l-.5,w+y.deep+.1]};function Ne(e){const{quad:m}=e,s=ue(e),c=.6,t=ne;ia(e,c),s.block(0,t-.02,X-.19,2*c,.1,.07,ye("bronze"),.012),s.block(0,t-.05,X-.08,2*c+.05,.15,.13,se,.016),s.block(0,t-.075,X+.02,2*c+.08,.21,.07,se,.014),s.block(0,(t+1.35)/2,.002,.034,t-1.35,.007,a.brass,.002);const p=34,r=L(K),n=h=>{const d=h*$/(2*p);return[(x+.1+(l-x-.1)*O(d))/r,Ze(x+.1+(l-x-.1)*O(d))]},i=[[-.1,0],[-.1,.09],[-.058,.145],[.058,.145],[.1,.09],[.1,0]],z=h=>{const[d,D]=[n(re(0,h-1)),n(_e(p,h+1))],R=Ae(D[0]-d[0],D[1]-d[1]),[he,f]=n(h),v=[(D[1]-d[1])/R,-(D[0]-d[0])/R];return i.map(([T,g])=>[T,he+v[0]*g,f+v[1]*g])};for(let h=0;h<p;h++){const[d,D]=[z(h),z(h+1)];for(let R=0;R<5;R++)m(d[R],d[R+1],D[R+1],D[R],se)}const o=t-.2,E=2.5,q=h=>h.map(([d,D,R])=>[d,E+D,R]);s.block(0,t-.012,E-.02,.17,.035,.3,a.brass,.01),s.limb([[0,t-.02,E-.14],[0,t-.12,E-.17],[0,o,E-.13]],[.014,.013,.016],a.brass,10),s.turned(0,o,q([[0,-.14],[.062,-.135],[.07,-.115],[.07,-.1],[.058,-.09]]),a.brass,26),s.turned(0,o,q([[.05,-.09],[.06,-.04],[.056,.03],[.034,.075],[0,.085]]),a.glow,26),s.turned(0,o,q([[0,.135],[.03,.125],[.078,.095],[.082,.088],[.03,.1]]),a.brass,26);for(let h=0;h<6;h++){const d=h*fa/6+.3;s.limb([[.068*O(d),o+.068*L(d),E-.1],[.073*O(d),o+.073*L(d),E],[.072*O(d),o+.072*L(d),E+.092]],[.0045,.0045,.0045],a.brass,5)}s.ring([0,o,E-.01],(h,d)=>[h,d,0],[0,0,1],.074,.004,a.brass,26,5)}function la(e){const{quad:m}=e,s=ue(e),c=l/L(K),t=5*K;m([-c-.1,ee,0],[c+.1,ee,0],[c+.1,ee,_+.3],[-c-.1,ee,_+.3],a.brick),s.block(0,ee+.012,.16,2*c,.05,.32,ye("verde",2),.012),s.block(0,ee+.02,.345,2*c,.06,.05,se,.012);for(const p of te){const r=(n,i)=>[p*(l*O(t)+n*L(t)),l*L(t)-n*O(t),i];m(r(-A(l),0),r(A(l),0),r(A(l),X+.02),r(-A(l),X+.02),a.brick)}}const{r:ie,shaft:M,tall:V,door:F}=be;function ma(e){const{rod:m,box:s}=e,{at:c,hoop:t,band:p,disc:r}=we(e);p(0,.035,0,M+.07),t(.035,.022,0,M+.05),r(.012,M+.06,2),p(0,.05,1,M+.2),r(.008,M+.2,1,40);for(const n of[$-F,$/2,.55].flatMap(i=>[i,-i])){m(c(n,0),c(n,ce),.026,0);const[i,z]=c(n,0);s(i,z,.09,.11,.11,.18,0),s(i,z,.21,.08,.08,.06,1)}for(const n of[3.6,6.4,8.4])t(n,.02,0),t(n+.09,.012,0);p(V,V+.1,0,M+.012),t(V,.02,0,M+.02),t(V+.1,.02,0,M+.02);for(const n of te){for(let i=0;i<9;i++){const z=n*($-F)*i/9,o=n*($-F)*(i+1)/9;m(c(z,.06),c(o,.92),.007,0),m(c(o,.06),c(z,.92),.007,0)}t(.92,.016,0,M,n>0?0:-$+F,n>0?$-F:0)}}const Pe=e=>m=>{const{rod:s}=m,{at:c,hoop:t}=we(m),p=M-.045,r=$,n=$+e*F,[i,z]=[_e(r,n),re(r,n)];for(const o of[r+e*.02,n-e*.02])s(c(o,.05,p),c(o,V-.03,p),.016,0);for(const o of[.06,.92,1.02,V-.04])t(o,o===.06?.024:.013,0,p,i,z);for(let o=1;o<5;o++)s(c(r+e*.02,1.02,p),c(r+e*F*o/5,1.02+.62*O($/2*(1-o/6)),p),.006,0);s(c(r+e*.07,1.06,p-.03),c(r+e*.07,1.4,p-.03),.013,0)};function pa(){const e=[],m=Ge(e);return m(-$+F,$-F,.04,ce,0),m($-F,$+F,V+.1,ce,0),[4,5].forEach((s,c)=>m($,$+(c?F:-F),.06,V-.04,s,M-.045)),new Float32Array(e)}const da=`
uniform vec4 eye;
uniform float stature, lift;
uniform vec2 scale;
vec4 seen(vec3 p) {
  vec2 delta=p.xy-eye.xy;
  float z=dot(delta,eye.zw);
  return vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),p.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,Be=`
layout(location=0) in vec4 point;
layout(location=1) in vec4 normal;
// place: the turn of the slice it is in, how far out it is set, and how high.
uniform vec4 place;
vec3 set(vec3 p) { return vec3(p.xy*mat2(place.x,place.y,-place.y,place.x),p.z); }`,Se=`
uniform vec3 lamp, lampSide, lampUp, lampWay;
const float opens=1.52, near=.25, far=6.;
vec3 inBeam(vec3 p) { vec3 d=p-lamp; float z=dot(d,lampWay); return vec3(vec2(dot(d,lampSide),dot(d,lampUp))/(z*opens),z); }`,Oe=[`#version 300 es
${Be}
${Se}
uniform vec4 tile;
void main() {
  vec3 at=inBeam(point.xyz*.001+vec3(0.,place.z,place.w));
  gl_Position=vec4((at.xy*tile.xy+tile.zw)*at.z,((at.z-near)/(far-near)*2.-1.)*at.z,at.z);
}`,`#version 300 es
precision mediump float;
void main() {}`],le=0,me=1,pe=2,ha=[a.brick,a.vault,a.barrel,a.stone,a.paving,a.screed];export const partOf=e=>e>=64?me:ha.includes(e)?pe:le;const de=e=>[`#version 300 es
${da}
${Be}
out vec3 world;
out vec3 home;
out vec3 facing;
flat out int material;
void main() {
  material=int(point.w+.5);
  home=point.xyz*.001+vec3(0.,place.z,place.w);
  world=set(home);
  facing=normal.xyz;
  gl_Position=seen(world);
}`,`#version 300 es
#define PART ${e}
#define SMOOTH_GRAIN
#define NO_GRILLE
#define hall -2
precision highp float;
precision highp sampler2DShadow;
uniform sampler2D grains;
in vec3 world;
in vec3 home;
in vec3 facing;
flat in int material;
uniform vec4 eye;
uniform vec4 place;
uniform float stature, cab, clockTime;
// Which site this is, or -1, and how carefully its shadow is read.
uniform int site, fine;
uniform sampler2DShadow shadows;
uniform vec4 tile;
${Se}
out vec4 color;
float hash(vec2 p) { vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f*=f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
${Ce}
${na}
float cloudy(vec2 p) { return noise(p)*.55+noise(p*2.13+7.)*.29+noise(p*4.7+3.)*.16; }
// Bricks in stretcher courses, q in metres. up: how the edges of each one turn the light.
vec3 bricks(vec2 q, out float up) {
  const vec2 size=vec2(.232,.078);
  vec2 g=q/size; float row=floor(g.y); g.x+=.5*mod(row,2.);
  vec2 id=floor(g), f=fract(g), w=fwidth(g), e=vec2(.030,.085);
  vec2 inn=smoothstep(e-w*.7,e+w*.7+.02,f)*smoothstep(e-w*.7,e+w*.7+.02,1.-f);
  float body=inn.x*inn.y, far=smoothstep(.35,1.1,max(w.x*3.,w.y)), a=hash(id), b=hash(id+17.);
  vec3 clay=mix(vec3(.345,.205,.170),vec3(.480,.305,.235),a);
  clay=mix(clay,vec3(.235,.175,.190),step(.86,b)*.75);
  clay*=.86+.28*cloudy(q*vec2(26.,34.)+id*3.1);
  vec3 lime=vec3(.450,.400,.355)*(.88+.24*noise(q*60.));
  up=(smoothstep(.62,.95,f.y)-1.+smoothstep(.05,.38,f.y))*body*(1.-far);
  vec3 one=mix(lime,clay,body);
  return mix(one,vec3(.395,.248,.200),far)*(.86+.28*cloudy(q*.9));
}
// The room as polished metal gives it back: a dark vault, warm lamps about the horizon and a pale floor.
vec3 given(vec3 r) {
  vec3 c=mix(vec3(.115,.105,.120),vec3(.060,.034,.036),smoothstep(-.15,.35,r.z));
  float round1=atan(r.x,r.y);
  c+=vec3(1.,.66,.34)*exp(-pow(abs(r.z-.12)*6.,2.))*(.30+.70*pow(.5+.5*cos(round1*8.),6.))*.85;
  if (site>=0) c+=vec3(1.,.88,.70)*1.5*pow(max(0.,dot(r,normalize(lamp-home))),60.);
  return c;
}
float shaded(vec3 at) {
  vec3 p=vec3(at.xy*tile.xy+tile.zw,(at.z-near)/(far-near)*2.-1.)*.5+.5;
  p.z-=.0030;
  if (fine==0) return texture(shadows,p);
  float s=0.; const float t=1.25/2048.;
  for (int i=-1;i<2;i++) for (int j=-1;j<2;j++) s+=texture(shadows,p+vec3(vec2(i,j)*t,0.));
  return s/9.;
}
void main() {
  vec3 at=home, n=normalize(facing), from=vec3(eye.xy,stature);
  // The eye, in the slice's own measure.
  from.xy=from.xy*mat2(place.x,-place.y,place.y,place.x);
  vec3 view=from-at; float away=length(view); view/=away;
  if (dot(n,view)<0.) n=-n;
  vec3 flatN=abs(n);
  vec2 q=flatN.z>.7 ? at.xy : flatN.x>flatN.y ? at.yz : at.xz;
  int m=material;
  float metal=0., gloss=0., sharp=30., glow=0., wrap=0., up=0.;
  vec3 base=vec3(.4), own=vec3(0.);
  float wide=max(length(fwidth(at.xy)),fwidth(at.z));
#if PART==1
  if (m>=256) {
    int id=(m-256)&15;
    base=quarried(id,(m-256)>>4,q,flatN,wide,n);
    // Under these lamps the beds of the travertine would look like the grain of a plank.
    if (id==IVORY) base=mix(base,vec3(.700,.590,.465),.55);
    // A metal that lies in the floor has only the dark vault to mirror, so it shows more of its own colour.
    metal=metals[id] ? mix(.85,.58,smoothstep(.7,.95,n.z)) : 0.; sharp=finishes[id].y; gloss=metals[id] ? 0. : finishes[id].z*.9;
  }
  else {
    // Ivory as it was broken from the rock: the grain stands out in lumps and chisel marks.
    vec2 at_=q+float(m)*.37; vec4 broad=texture(grains,at_*.31), fine=texture(grains,at_*1.7);
    base=vec3(.690,.585,.460)*(.62+.50*broad.r+.22*fine.r)*(1.-.30*smoothstep(.62,.9,fine.b));
    n=relief(n,flatN,at_,1.15,vec4(.7,.5,.3,0.),1.05,wide);
  }
#elif PART==2
  if (m==${a.brick}) { base=bricks(q,up); }
  else if (m==${a.vault}) { float a=acos(clamp((at.y-${b(x)})/${b(l-x)},0.,1.)); base=bricks(vec2(at.x+.05,a*${b((l-x+_-X)/2*1.12)}),up); }
  else if (m==${a.barrel}) { base=bricks(vec2(at.y,atan(at.x,at.z-(${b(y.spring+y.rise-(y.half**2+y.rise**2)/(2*y.rise))}))*${b((y.half**2+y.rise**2)/(2*y.rise))}),up); }
  else if (m==${a.stone}) { base=vec3(.560,.515,.450)*(.84+.24*cloudy(q*5.)+.10*noise(q*46.)); base*=1.-.10*smoothstep(.62,.80,noise(q*vec2(9.,21.)+5.)); gloss=.05; }
  else if (m==${a.paving}) {
    // Honed slate in courses round the lift, every one laid from the middle of its side outward. Where a hall's pattern is let in
    // (foundations.js) the stone is whole.
    const vec2 size=vec2(${b(fe.wide)},${b(fe.deep)});
    vec2 g=at.xy/size+vec2(0.,${b(-fe.from/fe.deep)}); float row=floor(g.y); g.x+=.5*mod(row,2.); vec2 id=floor(g), f=fract(g);
    vec2 off=min(f,1.-f)*size;
    bool whole=world.y>0. && abs(at.x)<${b(oe.half+.06)} && at.y>${b(oe.from-.05)} && at.y<${b(oe.to+.05)};
    float a=whole ? .5 : hash(abs(id+vec2(.5*mod(row,2.),0.))*vec2(1.,3.)+3.), line=whole ? 0. : (1.-smoothstep(.0022,.0022+max(wide,.0012),min(off.x,off.y)))*min(1.,.006/wide);
    // Each from another part of the quarry: cloud on cloud, and a pale vein here and there.
    vec2 cut=at.xy+a*vec2(37.1,19.3); vec4 broad=texture(grains,cut*.078+.3), fine_=texture(grains,cut*.21);
    base=mix(grounds[SLATE]*(.62+.62*broad.r+.18*fine_.b),veins[SLATE],clamp(broad.a*.8+fine_.a*.30*broad.g,0.,1.)*.5)*vec3(1.55,1.50,1.62)*(.86+.28*a);
    base*=1.-.55*line; gloss=.55; sharp=60.;
  }
  else if (m==${a.screed}) { base=vec3(.345,.325,.300)*(.74+.40*cloudy(at.xy*1.7)+.12*noise(at.xy*38.)); base*=1.-.16*smoothstep(.55,.75,noise(at.xy*vec2(1.3,5.)+2.)); }
#else
  if (m==${a.asphalt}) { base=vec3(.095,.097,.108)*(.78+.5*noise(at.xy*95.))*(.85+.3*cloudy(at.xy*2.)); }
  else if (m==${a.brass}) { base=vec3(.80,.62,.36); metal=.85; }
  else if (m==${a.inlay}) { base=vec3(.86,.58,.235)*(.84+.30*cloudy(q*7.)); gloss=.50; sharp=44.; }
  else if (m==${a.wire}) { base=vec3(.95,.70,.38); metal=.55; wrap=.5; own=vec3(.20,.13,.06); }
  else if (m==${a.chrome}) { base=vec3(.74,.77,.82); metal=.92; }
  else if (m==${a.steel}) { base=vec3(.085,.098,.125); gloss=.35; sharp=40.; }
  else if (m==${a.slate}) { base=vec3(.070,.085,.125)*(.9+.2*cloudy(q*9.)); gloss=.35; }
  else if (m==${a.teal}) { base=vec3(.040,.395,.420); gloss=.75; sharp=90.; }
  else if (m==${a.walnut}) { float a=(at.x*.6+at.y*1.)*90.+at.z*14.+4.*noise(vec2(at.x*3.+at.y*3.,at.z*7.)); base=vec3(.185,.095,.052)*(.80+.30*noise(vec2(a*.23,at.z*3.))+.12*sin(a)*(1.-smoothstep(.5,2.,fwidth(a)))); gloss=.22; }
  else if (m==${a.pine}) { vec2 p=flatN.z>.7 ? at.xy : vec2(at.x+at.y,at.z); float a=noise(vec2(p.x*3.,p.y*62.)), k=smoothstep(.93,.98,noise(p*vec2(7.,16.)+3.)); base=mix(vec3(.500,.345,.195),vec3(.620,.455,.275),a)*(1.-.45*k)*(.88+.24*cloudy(p*2.3)); gloss=.05; }
  else if (m==${a.card}) { base=vec3(.80,.775,.725); wrap=.15; }
  else if (m==${a.cream}) { base=vec3(.78,.72,.60)*(.93+.12*noise(q*30.)); }
  else if (m==${a.cloth}) {
    float a=noise(at.xy*5.+at.z*3.), weave=sin(at.x*1900.)*sin((at.y+at.z)*1900.)*.03*(1.-smoothstep(1.,2.5,away)); base=vec3(.500,.476,.430)*(.93+.10*a+weave); wrap=.22;
  }
  else if (m==${a.rubber}) { base=vec3(.045,.045,.050); gloss=.10; }
  else if (m==${a.red}) { base=vec3(.420,.032,.040); gloss=.80; sharp=80.; }
  else if (m==${a.lacquer}) { base=vec3(.022,.018,.038); gloss=.70; sharp=80.; }
  else if (m==${a.orange}) { base=vec3(.820,.235,.050); gloss=.20; }
  else if (m==${a.leaf}) { base=vec3(.105,.255,.120)*(.75+.5*noise(q*120.)); wrap=.2; }
  else if (m==${a.grass}) {
    // The beach runs round the island where shore() in worksites.js comes to .90, a little ragged where the grass stops.
    vec2 p=at.xy-vec2(${b(ge.x)},${b(w+ge.y)}); float a=atan(p.y,p.x), r=length(p/vec2(1.13,.79))/(1.+.07*sin(3.*a+.6)+.05*sin(5.*a+2.)+.03*sin(8.*a))+.022*(noise(at.xy*26.)-.5), w=fwidth(r);
    vec3 lawn=vec3(.215,.335,.165)*(.80+.36*cloudy(at.xy*14.)), beach=mix(vec3(.720,.590,.395),vec3(.470,.375,.250),smoothstep(.975,1.0,r))*(.92+.14*noise(at.xy*80.));
    base=mix(lawn,beach,smoothstep(.90-w,.90+w,r)); wrap=.1;
  }
  else if (m==${a.sea}) { float a=cloudy(at.xy*3.+4.); base=mix(vec3(.018,.110,.170),vec3(.035,.235,.275),a); gloss=.95; sharp=140.; }
  else if (m==${a.rose}) { base=vec3(.720,.330,.320); }
  else if (m==${a.ochre}) { base=vec3(.800,.560,.190); }
  else if (m==${a.sky}) { base=vec3(.330,.545,.640); }
  else if (m==${a.roof}) { base=vec3(.500,.185,.115); }
  else if (m==${a.stripes}) {
    float a=(at.x+at.z)*6.6, w=fwidth(a), s=smoothstep(.5-w,.5+w,abs(fract(a)*2.-1.));
    base=mix(vec3(.560,.055,.050),vec3(.800,.745,.640),s)*(.92+.12*noise(q*24.)); gloss=.22;
  }
  else if (m==${a.dark}) { base=vec3(.185,.195,.225); gloss=.95; sharp=60.; }
  else if (m==${a.spent}) { base=vec3(.330,.325,.330); gloss=.9; sharp=60.; }
#endif
  float ndv=max(0.,dot(n,view)), graze=pow(1.-min(1.,ndv),4.);
  // The light that comes from everywhere: least in the bays, in the corners and high in the shaft.
  float inside=smoothstep(${b(l-.1)},${b(l+1.1)},at.y), open=1.;
  if (m==${a.brick} || m==${a.stone} || m==${a.cloth} || m==${a.walnut}) open*=.62+.38*smoothstep(-.05,.55,at.z);
  if (m==${a.paving}) open*=.50+.50*(1.-smoothstep(${b(l-1)},${b(l+.05)},at.y))*smoothstep(1.0,1.9,length(world.xy));
  if (m==${a.vault}) open*=.55+.45*smoothstep(${b(x)},${b(x+1.6)},at.y);
  if (world.z>${b(_)}) open*=.22;
  if (m==${a.screed}) open*=.55+.45*(1.-smoothstep(${b(y.half-.7)},${b(y.half)},abs(at.x)))*(1.-smoothstep(${b(w+y.deep-.8)},${b(w+y.deep)},at.y));
  vec3 light=mix(vec3(.310,.262,.252),vec3(.400,.368,.410),n.z*.5+.5)*mix(1.,.60,inside)*open;
  // Whole slices are lit where they stand, so the lamps are weighed in the room's measure.
  vec3 N=vec3(n.xy*mat2(place.x,place.y,-place.y,place.x),n.z), V=vec3(view.xy*mat2(place.x,place.y,-place.y,place.x),view.z), shine=vec3(0.);
  // Brick, cloth and rough stone give nothing back, and nothing is worked out for it.
  bool bright=gloss>0. || metal>0.;
  for (int i=-2;i<3;i++) {
    float a=float(i)*${b($/4)};
    vec3 d=vec3(sin(a)*${b(ne-.2)},cos(a)*${b(ne-.2)},2.50)-world; float f=dot(d,d); d*=inversesqrt(f);
    float k=1./(.42+f)*mix(1.,.10,inside);
    light+=vec3(1.,.69,.39)*k*2.05*max(0.,(dot(N,d)+wrap)/(1.+wrap)+.10);
    if (bright) shine+=vec3(1.,.72,.44)*k*1.4*pow(max(0.,dot(N,normalize(d+V))),sharp);
  }
  { vec3 d=vec3(0.,0.,cab+2.15)-world; float f=dot(d,d); d*=inversesqrt(f); float k=smoothstep(-.35,.15,d.z+.55)/(.5+f)*(1.-inside); light+=vec3(1.,.76,.48)*k*1.9*max(0.,dot(N,d)*.8+.2); if (bright) shine+=vec3(1.,.76,.48)*k*.8*pow(max(0.,dot(N,normalize(d+V))),sharp); }
  if (site>=0 && at.y>${b(l-.1)}) {
    vec3 d=lamp-at; float f=dot(d,d); d*=inversesqrt(f);
    vec3 beam=inBeam(at+n*.012);
    float k=beam.z>near ? (1.-smoothstep(.45,1.,length(beam.xy)))/(.62+f)*step(${b(l-.02)},at.y) : 0.;
    if (k>.001) {
      k*=shaded(beam);
      light+=vec3(1.,.86,.66)*k*8.2*max(0.,(dot(n,d)+wrap)/(1.+wrap));
      if (bright) shine+=vec3(1.,.90,.74)*k*4.2*pow(max(0.,dot(n,normalize(d+view))),sharp);
    }
    // The lamp's light comes back off the floor and the walls of its bay.
    light+=vec3(.36,.29,.22)*inside*(.55+.45*max(0.,-n.z))*1.05*open;
    if (site==3) {
      vec3 p=vec3(-.55,${b(w+3.18)},2.1)-at; float g=dot(p,p); p*=inversesqrt(g);
      light+=vec3(1.,.16,.46)*(.18+.82*max(0.,dot(n,p)))*1.05/(.45+g)*inside;
      vec3 c=vec3(-1.1,${b(w+3.18)},1.72)-at; float h=dot(c,c); c*=inversesqrt(h);
      light+=vec3(.12,.72,1.)*(.18+.82*max(0.,dot(n,c)))*.34/(.35+h)*inside;
      shine+=vec3(1.,.25,.5)*.7*pow(max(0.,dot(n,normalize(p+view))),24.)/(.5+g)*inside;
    }
  }
  light*=1.+.20*up;
  // Close under a lamp the light rolls off, so pale things keep their folds.
  float peak=max(light.r,max(light.g,light.b)); if (peak>1.05) light*=(1.05+(peak-1.05)/(1.+(peak-1.05)*1.1))/peak;
  vec3 rgb=base*light*(1.-metal)+own*light;
  vec3 r=reflect(-view,n);
  if (metal>0.) rgb+=base*given(r)*metal*mix(.75,1.15,open)+base*shine*.9;
  if (gloss>0.) rgb+=(given(r)*(.05+.75*graze)*.7+shine)*gloss*mix(.6,1.,open);
#if PART==0
  if (m==${a.glow}) { float face=pow(ndv,.7); rgb=mix(vec3(1.,.62,.27),vec3(1.,.93,.76),face)*1.02; glow=.55*face; }
  // The lamps on the barriers glow and sink, each in its own time. Round the casino's sign the light runs along the bulbs.
  if (m==${a.bulb}) { float face=pow(ndv,.6), beat=at.y>${b(w+1.8)} ? .5+.5*sin(clockTime*2.1-at.x*3.4+at.z*2.) : .5+.5*sin(clockTime*1.5+float(site)*1.9); rgb=mix(vec3(.98,.45,.12),vec3(1.,.90,.64),face)*mix(.62,1.,beat); glow=.42*face*mix(.35,1.,beat); }
  if (m==${a.pink}) { rgb=mix(vec3(1.,.12,.42),vec3(1.,.80,.88),pow(ndv,2.2)); glow=.62*(.93+.07*sin(clockTime*2.7)); }
  if (m==${a.cyan}) { rgb=mix(vec3(.05,.62,.95),vec3(.80,.98,1.),pow(ndv,2.2)); glow=.52; }
#endif
  color=vec4(rgb,glow);
}`];export const cellarParts={post:Ne,slice:qe,front:Ue},cellarSources=[de(le),de(me),de(pe),Oe];const De=(e,m)=>[e[1]*m[2]-e[2]*m[1],e[2]*m[0]-e[0]*m[2],e[0]*m[1]-e[1]*m[0]],Le=e=>{const m=Ae(...e);return e.map(s=>s/m)},va=ea.map(({at:e,toward:m})=>{const s=[e[0],e[1]+w,e[2]],c=Le(m.map((p,r)=>p-e[r])),t=Le(De(c,[0,0,1]));return{from:s.map((p,r)=>p+c[r]*.05),way:c,side:t,up:De(t,c)}}),xe=18,j=2048,ua=[[.5,.5,-.5,-.5],[.5,.5,.5,-.5],[.5,.5,-.5,.5],[.5,.5,.5,.5]];export function cellarPass(e){const m=([f,v],T)=>{const g=Me(e,f,v);return Object.fromEntries([["program",g],...T.map(U=>[U,e.getUniformLocation(g,U)])])},s=["lamp","lampSide","lampUp","lampWay","tile","place"],c=[le,me,pe].map(f=>m(de(f),[...s,"eye","stature","lift","scale","cab","clockTime","site","fine","shadows","grains"])),t=m(Oe,s),p=e.getParameter(e.ARRAY_BUFFER_BINDING),r=f=>{const v=Ie(f),T=new Float32Array(v.length),g=e.createVertexArray();if(f===n)for(let k=3;k<v.length;k+=4)v[k]%=32,v[k]===13&&(v[k]=a.rose),v[k]===5&&(v[k]=a.glow);const U=[];let N=0;for(const k of[le,me,pe]){const S=N;for(let P=0;P<v.length;P+=12)partOf(Math.floor(v[P+3]+.5))===k&&(T.set(v.subarray(P,P+12),N),N+=12);U.push([S/4,(N-S)/4])}return e.bindVertexArray(g),[[T,4,e.FLOAT,!1],[Xe(T),4,e.BYTE,!0]].forEach(([k,S,P,H],G)=>{e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,k,e.STATIC_DRAW),e.enableVertexAttribArray(G),e.vertexAttribPointer(G,S,P,H,0,0)}),{made:g,runs:U,corners:T.length/4}},n=f=>je({...f,...we(f)}),i={slice:r(qe),fronts:ke.map((f,v)=>r(Ue(v))),post:r(Ne),rear:r(la),cage:r(ma),stands:r(f=>{oa.forEach(v=>We(f,v)),ta(f),ra(f)}),cab:r(n),left:r(Pe(-1)),right:r(Pe(1)),closed:r(Ke)},z=Je.map(r);e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,p);const o=Ve(e,{program:null},{13:aa}),E=He(e,{program:null},pa());function q(f,{made:v,corners:T},g=0,U=0,N=0,[k,S]=[0,T]){S&&(e.uniform4f(f.place,L(g),O(g),U,N),e.bindVertexArray(v),e.drawArrays(e.TRIANGLES,k,S))}function h(f,v){const{from:T,way:g,side:U,up:N}=va[v];e.uniform3f(f.lamp,...T),e.uniform3f(f.lampWay,...g),e.uniform3f(f.lampSide,...U),e.uniform3f(f.lampUp,...N),e.uniform4f(f.tile,...ua[v])}let d;function D(){d=e.createTexture(),e.activeTexture(e.TEXTURE0+xe),e.bindTexture(e.TEXTURE_2D,d),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT16,j,j);for(const[v,T]of[[e.TEXTURE_MIN_FILTER,e.LINEAR],[e.TEXTURE_MAG_FILTER,e.LINEAR],[e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE],[e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE],[e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE],[e.TEXTURE_COMPARE_FUNC,e.LEQUAL]])e.texParameteri(e.TEXTURE_2D,v,T);const f=e.createFramebuffer();e.bindFramebuffer(e.FRAMEBUFFER,f),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,d,0),e.viewport(0,0,j,j),e.clear(e.DEPTH_BUFFER_BIT),e.useProgram(t.program),e.enable(e.SCISSOR_TEST),z.forEach((v,T)=>{e.scissor(T%2*j/2,(T>>1)*j/2,j/2,j/2),h(t,T),q(t,v,0,w),q(t,i.closed,0,l)}),e.disable(e.SCISSOR_TEST),e.bindFramebuffer(e.FRAMEBUFFER,null),e.deleteFramebuffer(f),e.activeTexture(e.TEXTURE0)}const R={cab:0,doors:1};function he({camera:f,zoom:v,lift:T,time:g},U){e.activeTexture(e.TEXTURE0+xe),e.bindTexture(e.TEXTURE_2D,d),e.activeTexture(e.TEXTURE0);const[N,k,S,P]=f,H=1/v[0],G=(u,B,ae,Q)=>{const C=L(u),Z=O(u),ve=[[-B,ae],[B,ae],[B,Q],[-B,Q]].map(([W,J])=>{const Te=W*C+J*Z-N,$e=J*C-W*Z-k;return[Te*P-$e*S,Te*S+$e*P]});return ve.some(([,W])=>W>0)&&ve.some(([W,J])=>W<J*H+.05)&&ve.some(([W,J])=>W>-J*H-.05)},Ee=R.doors*(F+.03),Y=[[i.stands,-1],[i.cage,-1,0,-ie],[i.cab,-1,0,-ie,R.cab],[i.left,-1,Ee,-ie],[i.right,-1,-Ee,-ie]];ke.forEach(({turn:u},B)=>{G(u,...reaches.works)&&Y.push([i.closed,B,u,l],[z[B],B,u,w]),G(u,...reaches.front)&&Y.push([i.fronts[B],B,u])});for(let u=-2;u<3;u++)G(u*$/4,...reaches.post)&&Y.push([i.post,-1,u*$/4]);Y.push([i.rear,-1]);for(let u=0;u<8;u++)G((2*u-3)*K,...reaches.slice)&&Y.push([i.slice,-1,(2*u-3)*K]);c.forEach((u,B)=>{e.useProgram(u.program),e.uniform4f(u.eye,...f.slice(0,4)),e.uniform1f(u.stature,f[4]),e.uniform1f(u.lift,T),e.uniform2f(u.scale,...v),e.uniform1f(u.cab,R.cab),e.uniform1f(u.clockTime,g),e.uniform1i(u.fine,+U),e.uniform1i(u.shadows,xe),e.uniform1i(u.grains,5);let ae;for(const[Q,C,...Z]of Y)Q.runs[B][1]&&(C!==ae&&(ae=C,e.uniform1i(u.site,C),C>=0&&h(u,C)),q(u,Q,Z[0],Z[1],Z[2],Q.runs[B]))})}return{state:R,sheen:.42,draw(f,v,T){d||D(),e.bindFramebuffer(e.FRAMEBUFFER,v),e.viewport(0,0,f.w,f.h),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.disable(e.BLEND),he(f,T),o.draw(f),e.enable(e.BLEND),e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE),e.depthMask(!1);const[g,U,N,k,S]=f.camera,P=O(be.turn),H=L(be.turn);E([...Ye(g,U+ie),N*H+k*P,k*H-N*P,S],f.zoom,f.lift,[R.cab,0,R.doors]),e.depthMask(!0),e.disable(e.BLEND),e.bindVertexArray(null),e.activeTexture(e.TEXTURE0)}}}
