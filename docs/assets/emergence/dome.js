import{compile as _e}from"./render-passes.js?v=fa2a073c27";import{doorway as Re}from"./landmarks.js?v=8dc741919d";import{meshed as Ae}from"./rooms.js?v=810c12f3c8";import{creased as Te}from"./surfaces.js?v=76a735b4b6";import{firmament as Ee}from"./firmament.js?v=c62a0f23d5";import{room as Y,desk as $,controls as W,seats as he,projector as te,onDesk as oe,layers as J,neurons as Pe,turning as re,starAt as ke,laid as $e}from"./planetarium.js?v=0be3e007c2";const{sin:z,cos:_,PI:I,max:V,min:B,exp:pe,abs:ne}=Math,P=I*2,u=e=>e.toFixed(4),K=32,Ie=[64,96,128],Z=160;function De({box:e,rod:l,quad:d,curve:a,bead:n,limb:h}){const{x:s,y:r,half:v,deep:p}=$;e(s,r+.02,.46,1.28,.44,.8,12),e(s,r+.02,.05,1.44,.58,.1,0),e(s,r+.02,.115,1.36,.52,.03,1);for(const c of[-.42,0,.42]){e(s+c,r-.205,.49,.36,.02,.6,2);for(const f of[-1,1])e(s+c+f*.18,r-.215,.49,.012,.02,.62,0),e(s+c,r-.215,.49+f*.3,.36,.02,.012,0)}const i=(c,f,g)=>oe(c,f,g),x=[[-v,-p],[v,-p],[v,p],[-v,p]],m=(c,f)=>d(...x.map(([g,A])=>i(g,A,c)),f);m(.03,21),m(-.03,12),x.forEach(([c,f],g)=>{const[A,T]=x[(g+1)%4];d(i(c,f,-.03),i(A,T,-.03),i(A,T,.03),i(c,f,.03),12),l(i(c,f,.032),i(A,T,.032),.016,0),n(...i(c,f,.036),.024,0)});for(const c of[-1,1]){const f=[i(c*.62,-p+.05,-.03),i(c*.62,p-.05,-.03)];d(f[0],f[1],[f[1][0],f[1][1],.86],[f[0][0],f[0][1],.86],12)}const[,y]=W[0],b=(c,f,g,A)=>a(28,T=>i(y+c*_(T*P),c*z(T*P),f),g,A);b(.165,.045,.012,0),b(.12,.085,.018,K);for(let c=0;c<8;c++){const f=c*P/8,g=y+.12*_(f),A=.12*z(f);n(...i(g,A,.095),.017,K),l(i(y,0,.08),i(g,A,.085),.007,K)}n(...i(y,0,.09),.036,K),n(...i(y,.12,.105),.024,4+K),Ie.forEach((c,f)=>{const g=W[f+1][1],A=[4,13,5][f];for(const T of[-1,1])l(i(g+T*.028,-.14,.036),i(g+T*.028,.14,.036),.008,0);a(10,T=>i(g,.05*_(I*T),.035+.05*z(I*T)),.02,0),h([i(g,0,.05),i(g,0,.12),i(g,0,.24)],[.014,.01,.012],c,8),h([i(g,0,.235),i(g,0,.255),i(g,0,.285),i(g,0,.315),i(g,0,.332)],[.012,.036,.044,.032,.006],A+c,10)}),a(10,c=>[s+.7-.1*c,r+.3-.16*c,1.18+.4*z(c*I/2)],.012,0),h([[s+.6,r+.14,1.6],[s+.6,r+.13,1.57],[s+.6,r+.12,1.53]],[.02,.07,.1],0,10),n(s+.6,r+.12,1.535,.045,5)}const ie=.75;function Ne({limb:e,rod:l,curve:d,bead:a}){e([[0,0,0],[0,0,.1],[0,0,.11]],[.72,.72,.6],1,16),e([[0,0,.1],[0,0,.18],[0,0,.6],[0,0,.7]],[.52,.44,.36,.46],12,12),d(24,r=>[.46*_(r*P),.46*z(r*P),.7],.024,0),d(24,r=>[.56*_(r*P),.56*z(r*P),.12],.018,0),e([[0,0,.7],[0,0,.78],[0,0,.86],[0,0,1]],[.44,.2,.12,.1],0,14);const n=te.z,h=.52,s=r=>[r*z(h),0,n+r*_(h)];for(const r of[-1,1])d(14,v=>{const p=-I/2+I*.62*v;return[.1*z(v*I),r*.62*_(p),n+.92*z(p)]},.028,0);l([0,-.62,n],[0,.62,n],.022,0);for(const r of[-1,1]){const v=r*.5,p=.3,i=12;e(Array.from({length:i+1},(x,m)=>s(v-p*_(I*m/i)*.999)),Array.from({length:i+1},(x,m)=>V(.004,p*z(I*m/i))),21+Z,18);for(let x=1;x<6;x++)for(let m=0,y=5+4*(3-ne(3-x));m<y;m++){const b=m*P/y+x*.4,c=-p*_(I*x/6),f=p*z(I*x/6)*1.02,[g,,A]=s(v+c*1.02);a([g+f*_(b)*_(h),f*z(b),A-f*_(b)*z(h)],.012+.006*((m*7+x)%3===0),(r>0?5:4)+Z)}for(const x of[-.02,.02]){const[m,,y]=s(v+x);d(26,b=>[m+(p+.012)*_(b*P)*_(h),(p+.012)*z(b*P),y-(p+.012)*_(b*P)*z(h)],.009,Z)}}for(let r=0;r<8;r++){const v=r*P/8,p=(i,x)=>{const[m,,y]=s(i);return[m+x*_(v)*_(h),x*z(v),y-x*_(v)*z(h)]};l(p(-.24,.17),p(.24,.17),.01,Z)}for(const r of[-.24,0,.24]){const[v,,p]=s(r);d(22,i=>[v+.17*_(i*P)*_(h),.17*z(i*P),p-.17*_(i*P)*z(h)],.012,Z)}}const ae=(e,l)=>d=>{const a=z(e),n=_(e),h=([m,y,b])=>[m*n+y*a,y*n-m*a,b],{quad:s,rod:r,bead:v,limb:p,curve:i}=d;l({block:(m,y,b,c,f,g,A)=>{const T=[-1,1].flatMap(G=>[-1,1].flatMap(H=>[-1,1].map(S=>h([m+S*c/2,y+H*f/2,b+G*g/2]))));for(const[G,H,S,O]of[[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,4,5,1],[2,6,7,3]])s(T[G],T[H],T[S],T[O],A)},rod:(m,y,b,c)=>r(h(m),h(y),b,c),bead:(m,y,b)=>v(...h(m),y,b),limb:(m,...y)=>p(m.map(h),...y),curve:(m,y,b,c)=>i(m,f=>h(y(f)),b,c)})};function Be({block:e,rod:l,bead:d}){const{r:a,half:n,deep:h,high:s}=he;e(0,a,s-.05,2*n,h,.11,19),e(0,a,s-.13,2*n+.06,h+.05,.04,0);for(let r=-2;r<=2;r++)e(r*.455,a+.33,s+.24,.43,.12,.46,19);e(0,a+.35,s+.5,2*n+.08,.1,.06,12),l([-n-.04,a+.31,s+.53],[n+.04,a+.31,s+.53],.014,0);for(const r of[-1,1])e(r*(n-.1),a,(s-.14)/2,.13,h-.06,s-.14,12),e(r*(n-.1),a,.03,.19,h,.06,0),d([r*(n+.03),a-.24,s-.05],.045,0)}function Se({block:e,bead:l,limb:d}){const a=Y.r,n=Y.spring;e(0,a-.1,.16,.5,.28,.32,1),e(0,a-.07,1.3,.34,.14,2,1);for(const h of[-.1,0,.1])e(h,a-.145,1.3,.04,.016,1.84,2);e(0,a-.09,n-.22,.46,.22,.09,0),e(0,a-.11,n-.1,.54,.28,.15,1),d([[0,a-.26,1.6],[0,a-.26,1.68],[0,a-.26,1.84],[0,a-.26,1.92]],[.02,.055,.05,.015],5,8),d([[0,a-.26,1.52],[0,a-.26,1.6]],[.012,.065],0,8),l([0,a-.2,1.56],.03,0)}const Ue=[0,1,2,4,5,7,8,10,11,12].map(e=>(e+.5)*P/13+I);export const pilasterTurns=Ue.filter(e=>ne(Math.atan2(z(e-I),_(e-I)))>.5);function Fe(e){Re(11,e),De(e),ae(ie,Ne)(e);for(const l of he.turns)ae(l,Be)(e);for(const l of pilasterTurns)ae(l,Se)(e)}const q=`
uniform vec4 eye;
uniform float stature, lift, house, clockTime;
uniform vec2 scale;
vec4 seen(vec3 world) {
  vec2 delta=world.xy-eye.xy;
  float z=dot(delta,eye.zw);
  return vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),world.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,Le=`#version 300 es
void main() { gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.); }`,Ve=`#version 300 es
precision highp float;
${q}
uniform vec2 extent;
out vec4 color;
const float R=${u(Y.r)}, spring=${u(Y.spring)};
float squared(float v) { return v*v; }
float hash(vec2 p) { p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float cloud(vec2 p) { return .55*noise(p)+.28*noise(p*2.1+7.)+.17*noise(p*4.3+19.); }
${Ee("dome")}
// The dome, and the drum of wall it stands on, from a place on them. glow is what the finishing pass spreads.
vec3 sky(vec3 p, out float glow) {
  float az=atan(p.x,p.y), h=(p.z-spring)/R;
  // The projected night: dusk behind a ring of high peaks, and the Milky Way where it stands in September.
  vec4 night=heavens((p-vec3(0.,0.,spring))/R);
  vec3 rgb=night.rgb;
  // Fine rings part the layers, as the circles on a star chart do.
  float ring=abs(fract((h-${u(.055)})/${u((.985-.055)/J)}+.5)-.5)*${u((.985-.055)/J)}*R, thick=fwidth(h)*R;
  rgb+=vec3(.42,.33,.22)*.13*(1.-smoothstep(thick*.4,thick*1.4,ring))*smoothstep(.16,.30,h);
  rgb+=vec3(.42,.24,.14)*house*(.16+.5*exp(-h*4.));
  glow=night.a*.6;
  return rgb;
}
vec3 wall(vec3 p, out float glow) {
  float az=atan(p.x,p.y), z=p.z;
  vec3 rgb, blue=vec3(.050,.082,.190);
  // Plaster stencilled with small stars, over a walnut dado.
  vec2 cell=vec2(az*R/.46,z/.46), at=fract(cell+vec2(.5*mod(floor(cell.y),2.),0.))-.5;
  float ray=min(abs(at.x),abs(at.y)), star=(1.-smoothstep(.008,.022,ray*(1.+9.*length(at))))*step(length(at),.13);
  rgb=blue*(.85+.3*noise(vec2(az*40.,z*9.)))+vec3(.42,.27,.10)*star*.85;
  float grain=noise(vec2(az*160.,z*3.));
  float plank=smoothstep(0.,.02,abs(fract(az*R/.62)-.5));
  if (z<.95) rgb=vec3(.155,.072,.036)*(.62+.6*grain)*(.7+.3*plank);
  rgb=mix(rgb,vec3(.62,.36,.12),step(abs(z-.97),.028)+step(abs(z-.10),.02));
  rgb=mix(rgb,vec3(.50,.42,.36),step(z,.08));
  // The cornice, with the lamps behind it that wash the foot of the sky.
  float crown=smoothstep(spring-.17,spring-.165,z);
  rgb=mix(rgb,vec3(.66,.40,.14),crown);
  float lamps=exp(-squared((z-spring+.02)*16.));
  float light=.42+.62*house+.55*exp(-(spring-z)*2.6);
  // The small lamps on the pilasters.
  float near=0.;
  for (int k=0;k<${pilasterTurns.length};k++) {
    const float turns[${pilasterTurns.length}]=float[${pilasterTurns.length}](${pilasterTurns.map(u).join(",")});
    vec3 to=vec3((R-.26)*vec2(sin(turns[k]),cos(turns[k])),1.76)-p;
    near+=.10/(.09+dot(to,to));
  }
  rgb=rgb*(vec3(.42,.46,.66)*light+vec3(1.,.62,.30)*near*(.5+.9*house));
  rgb+=vec3(1.,.60,.28)*lamps*(.30+.6*house);
  glow=lamps*.35;
  return rgb;
}
vec3 enclosure(vec3 from, vec3 d, out float t, out float glow) {
  float a=dot(d.xy,d.xy), b=dot(from.xy,d.xy), c=dot(from.xy,from.xy)-R*R;
  t=(-b+sqrt(max(0.,b*b-a*c)))/max(a,1e-6);
  vec3 p=from+d*t;
  if (p.z<=spring) return wall(p,glow);
  vec3 u=from-vec3(0.,0.,spring);
  float A=dot(d,d), B=dot(u,d), C=dot(u,u)-R*R;
  t=(-B+sqrt(max(0.,B*B-A*C)))/A;
  return sky(from+d*t,glow);
}
void main() {
  vec2 ndc=gl_FragCoord.xy/extent*2.-1.;
  float side=ndc.x/scale.x;
  vec3 from=vec3(eye.xy,stature), d=vec3(eye.zw+vec2(eye.w,-eye.z)*side,(ndc.y-lift)/scale.y);
  float t, glow, down=d.z<-1e-4 ? -from.z/d.z : 1e6;
  vec3 rgb=enclosure(from,d,t,glow);
  vec3 p=from+d*down;
  if (d.z<0. && dot(p.xy,p.xy)<R*R) {
    // Black stone inlaid with brass: a ring for each layer, and a compass star under the projector.
    t=down;
    float r=length(p.xy), az=atan(p.x,p.y), wide=max(fwidth(r),.002), far;
    vec3 stone=vec3(.030,.036,.078)*(.8+.5*cloud(p.xy*2.3));
    vec2 tile=floor(vec2(az*R/1.05,r/.78));
    stone*=.82+.36*mod(tile.x+tile.y,2.);
    float ring=abs(fract(r/.78+.5)-.5)*.78;
    float inlay=1.-smoothstep(.010,.010+wide,ring);
    float point=abs(fract(az*${u(8/P)}+.5)-.5)*${u(P/8)}*r;
    inlay=max(inlay,step(r,2.9)*step(1.0,r)*(1.-smoothstep(0.,wide,point-.10*(2.9-r)/1.9)));
    vec3 brass=vec3(.50,.29,.10);
    vec3 look=normalize(d), up=vec3(d.xy,-d.z);
    float graze=1.-abs(look.z), shine, share=.10+.62*graze*graze*graze;
    vec3 mirrored=enclosure(p+vec3(0.,0.,.001),up,far,shine);
    float warm=.30*house+.10;
    rgb=mix(stone,brass,inlay)*(vec3(.30,.36,.58)*.9+vec3(1.,.62,.3)*warm);
    // The reading lamp makes a pool of light about the console.
    vec2 to=p.xy-vec2(${u($.x+.2)},${u($.y-.25)});
    rgb+=mix(stone*2.,brass,inlay)*vec3(1.,.66,.34)*.5/(.5+2.*dot(to,to));
    rgb=mix(rgb,mirrored,share*(1.-.35*inlay));
    glow=shine*share*.6;
  }
  color=vec4(rgb,glow);
  gl_FragDepth=clamp(.5*(t*1.002-.1)/t+.5,0.,.99999);
}`,me=[`#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 normal;
${q}
uniform float pose[5];
out vec3 world;
out vec3 facing;
flat out int material;
const float slope=${u($.slope)};
vec3 about(vec3 v, vec3 axis, float a) { float c=cos(a), s=sin(a); return v*c+cross(axis,v)*s+axis*dot(axis,v)*(1.-c); }
void main() {
  int code=int(point.w), piece=code>>5;
  material=code&31;
  vec3 p=point.xyz*.001, n=normal.xyz;
  const vec3 out_=vec3(0.,-sin(slope),cos(slope)), across=vec3(1.,0.,0.);
  if (piece==1) {
    const vec3 hub=vec3(${oe(W[0][1],0,.08).map(u).join(",")});
    p=hub+about(p-hub,out_,pose[0]); n=about(n,out_,pose[0]);
  } else if (piece>1 && piece<5) {
    const float at[3]=float[3](${W.slice(1).map(([,e])=>u(e)).join(",")});
    vec3 hub=vec3(${u($.x)}+at[piece-2],${oe(0,0,.05).slice(1).map(u).join(",")});
    p=hub+about(p-hub,across,pose[piece-1]); n=about(n,across,pose[piece-1]);
  } else if (piece==5) {
    const vec3 hub=vec3(0.,0.,${u(te.z)}), axis=vec3(${u(z(.52)*_(ie))},${u(-z(.52)*z(ie))},${u(_(.52))});
    p=hub+about(p-hub,axis,pose[4]); n=about(n,axis,pose[4]);
  }
  world=p;
  facing=n;
  gl_Position=seen(p);
}`,`#version 300 es
precision highp float;
float squared(float v) { return v*v; }
${q}
in vec3 world;
in vec3 facing;
flat in int material;
uniform vec3 tone;
uniform float flare;
out vec4 color;
void main() {
  vec3 to=vec3(eye.xy,stature)-world, view=normalize(to), n=normalize(facing);
  if (dot(n,view)<0.) n=-n;
  vec3 base=material==0 ? vec3(.86,.50,.17) : material==1 ? vec3(.74,.66,.60) : material==2 ? vec3(.045,.060,.13) : material==3 ? vec3(.03,.24,.24) :
    material==12 ? vec3(.30,.135,.065)*(.88+.12*sin((world.x-world.y)*95.+sin(world.z*6.+world.x*9.)*1.6)+.06*sin((world.x+world.y)*41.+sin(world.z*11.))) : material==19 ? vec3(.44,.045,.050) : material==21 ? vec3(.030,.034,.060) : vec3(.5);
  // The sky lights it from above, the cove from all round, and the reading lamp and the chosen star from where they are.
  vec3 light=vec3(.20,.25,.46)*(.55+.45*n.z)+vec3(1.,.58,.28)*(.20+.55*house)*(.55-.25*n.z);
  vec3 lamp=vec3(${u($.x+.6)},${u($.y+.12)},1.50)-world;
  float far=dot(lamp,lamp);
  light+=vec3(1.,.68,.36)*max(0.,dot(n,lamp*inversesqrt(far)))*.42/(.10+far)*smoothstep(-.02,.10,lamp.z);
  light+=tone*flare*(.35+.5*max(0.,n.z));
  // The pilasters' own lamps.
  float out_=length(world.xy);
  light+=vec3(1.,.60,.28)*smoothstep(5.6,7.1,out_)*(.35+.5*house)*exp(-squared((world.z-1.75)*1.5));
  vec3 rgb=base*light;
  // Brass and enamel give the room back: a warm ring at the cornice, and the night above it.
  vec3 r=reflect(-view,n);
  float graze=pow(max(0.,1.-max(0.,dot(n,view))),4.);
  vec3 mirrored=mix(vec3(.05,.07,.18),vec3(.02,.03,.10),smoothstep(0.,.9,r.z))+vec3(1.,.60,.26)*exp(-squared((r.z-.16)*7.))*(.30+.55*house)+vec3(1.,.72,.42)*pow(max(0.,dot(r,normalize(lamp))),60.)*1.3/(1.+far*.5);
  if (material==0) rgb=rgb*.55+mirrored*vec3(1.,.70,.36)*.95;
  if (material==21) rgb+=mirrored*(.14+.6*graze);
  if (material==1 || material==12 || material==19) rgb+=mirrored*(.03+.22*graze);
  float glow=0.;
  if (material==5) { rgb=vec3(1.,.80,.50)*(.62+.38*house); glow=.6; }
  if (material==4) { rgb=vec3(.42,.80,.92)*(.55+.55*dot(n,view)); glow=.35; }
  if (material==13) { rgb=vec3(.92,.32,.52)*(.55+.55*dot(n,view)); glow=.35; }
  color=vec4(rgb,glow);
}`],ue=[`#version 300 es
${q}
out vec2 uv;
void main() {
  uv=vec2(gl_VertexID&1,gl_VertexID>>1);
  vec2 q=(uv*2.-1.)*vec2(${u($.half-.02)},${u($.deep-.02)});
  const float s=${u(z($.slope))}, c=${u(_($.slope))}, w=.034;
  gl_Position=seen(vec3(${u($.x)}+q.x,${u($.y)}+q.y*c-w*s,${u($.z)}+q.y*s+w*c));
}`,`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D engraving;
uniform float house;
out vec4 color;
void main() {
  vec4 ink=texture(engraving,vec2(uv.x,1.-uv.y));
  color=vec4(ink.rgb*(1.05+.25*house),ink.a);
}`],ve=[`#version 300 es
layout(location=0) in vec4 star;
${q}
uniform float sift, high, mirror, since, strength;
uniform vec3 origin;
uniform int chosen;
out vec3 tint;
out float rays;
const float R=${u(Y.r-.03)}, spring=${u(Y.spring)};
void main() {
  int layer=gl_VertexID>>10;
  float az=star.x+(${u(re(0))}-${u(re(0)-re(1))}*float(layer))*clockTime, h=star.y, wide=sqrt(1.-h*h);
  vec3 p=vec3(R*wide*sin(az),R*wide*cos(az),spring+R*h);
  float best=star.w, own=sift<=1. ? 1.-sift*step(best,.5) : step(.5,best)*(1.-(sift-1.)*step(best,1.5));
  float few=min(1.,sift)*step(.5,best);
  // Most stars are faint and a few are bright, as in any sky. Here a bright one outdoes more random pushes.
  float share=max(0.,star.z), bright=.07+.42*share*share*share+.62*pow(max(0.,star.z),22.);
  float beat=.86+.14*sin(clockTime*(1.1+fract(star.x*7.3)*1.9)+star.x*40.);
  // A push sends a ring of light out from its star across the sky.
  float away=distance(normalize(p-vec3(0.,0.,spring)),origin), front=away-since*.62;
  float wave=since<0. ? 0. : strength*exp(-front*front*150.)*exp(-since*.55)*2.2;
  bool one=gl_VertexID==chosen;
  own=one ? 1. : own;
  tint=mix(vec3(1.,.74,.48),vec3(.56,.74,1.),(float(layer)+.5)/${u(J)});
  tint=mix(tint,vec3(1.),.22);
  if (few>0.) tint=mix(tint,best>1.5 ? vec3(1.,.86,.56) : vec3(.72,.86,1.),few);
  float size=(.95+3.4*bright+few*(best>1.5 ? 5.2 : 3.6)+(one ? 5. : 0.)+wave*1.6)*max(1.,high/820.);
  tint*=own*beat*(bright+few*1.1+(one ? 1.2 : 0.)+wave)*(1.-.45*house);
  rays=max(few,one ? 1. : 0.);
  gl_Position=seen(p);
  if (mirror>0.) {
    // In the floor: below it by as much as it stands above, and seen only where the line to it crosses the floor.
    p.z=-p.z;
    float t=stature/(stature-p.z);
    vec2 cross_=mix(eye.xy,p.xy,t);
    gl_Position=seen(p);
    float depth=dot(cross_-eye.xy,eye.zw), graze=1.-stature/length(vec3(cross_-eye.xy,stature));
    gl_Position.z=(depth*1.002-.1)/max(depth,1e-3)*gl_Position.w-.0006*gl_Position.w;
    tint*=(.10+.55*graze*graze*graze)*step(dot(cross_,cross_),R*R);
    size*=.9;
  } else gl_Position.z-=.0004*gl_Position.w;
  if (own*bright<.004 && !one && wave<.01) gl_Position=vec4(2.,2.,2.,1.);
  gl_PointSize=size*2.6;
}`,`#version 300 es
precision highp float;
in vec3 tint;
in float rays;
out vec4 color;
void main() {
  vec2 q=gl_PointCoord*2.-1.;
  float d=dot(q,q);
  float light=exp(-d*9.)+.22*exp(-d*2.6)*(1.-d);
  light+=rays*.5*(exp(-abs(q.x)*26.)*(1.-abs(q.y))+exp(-abs(q.y)*26.)*(1.-abs(q.x)))*(1.-d);
  if (d>1.) discard;
  color=vec4(tint*max(0.,light),dot(tint,vec3(.25))*max(0.,light));
}`],de=[`#version 300 es
${q}
uniform vec3 target;
uniform vec2 extent;
uniform highp int kind;
out vec2 uv;
void main() {
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  const vec3 from=vec3(0.,0.,${u(te.z+.35)});
  if (kind==0) {
    // A flat ribbon that always faces the eye, narrow at the lens and wider at the dome.
    vec3 p=mix(from,target,uv.y*.5+.5), view=p-vec3(eye.xy,stature), side=normalize(cross(target-from,view));
    gl_Position=seen(p+side*uv.x*(.020+.050*(uv.y*.5+.5)));
  } else {
    gl_Position=seen(target);
    gl_Position.xy+=uv*vec2(extent.y/extent.x,1.)*.042*gl_Position.w;
  }
  gl_Position.z-=.0008*gl_Position.w;
}`,`#version 300 es
precision highp float;
in vec2 uv;
uniform vec3 tone;
uniform float strength, clockTime;
uniform highp int kind;
out vec4 color;
void main() {
  float light;
  if (kind==0) light=(1.-uv.x*uv.x)*(1.-uv.x*uv.x)*(.05+.30*(1.-smoothstep(.0,.75,uv.y*.5+.5)));
  else {
    float r=length(uv), a=atan(uv.y,uv.x)+clockTime*.35;
    light=(1.-smoothstep(.02,.07,abs(r-.74)))*(.35+.65*smoothstep(.15,.30,abs(fract(a*.6366)-.5)))*.9;
  }
  color=vec4(tone*light*strength,light*strength*.35);
}`],xe=[`#version 300 es
${q}
uniform vec3 middle;
uniform vec4 way;
uniform vec2 margin;
out vec2 at;
out vec2 size;
void main() {
  // way: the way to the right along the pane, and half its width and height. margin: the glass about the lettering.
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  size=way.zw;
  at=q*(size+margin);
  gl_Position=seen(middle+vec3(way.xy*at.x,at.y));
}`,`#version 300 es
precision highp float;
in vec2 at;
in vec2 size;
uniform sampler2D writing;
uniform vec3 tone;
uniform vec2 margin, shown;
out vec4 color;
void main() {
  // shown: how much of the page there is, and how far it is written.
  vec2 past=max(vec2(0.),abs(at)-size)/margin;
  float glass=(1.-smoothstep(0.,1.,length(past)))*.74*shown.x;
  // Red is the ink, green when it is written, and blue what was given rather than made up.
  vec3 sheet=texture(writing,at*vec2(.5,-.5)/size+.5).rgb;
  float inside=step(abs(at.x),size.x)*step(abs(at.y),size.y);
  float ink=sheet.r*inside*shown.x*smoothstep(sheet.g,sheet.g+.03,shown.y);
  color=vec4(mix(tone,vec3(.86,.90,.98),sheet.b)*ink+vec3(.004,.006,.020)*glass*(1.-ink),max(glass,ink));
}`];export const domeSources=[[Le,Ve],me,ue,ve,de,xe];const we=[[.7,.86,1],[1,.93,.74],[1,.76,.85]],ye=(e,l)=>l?"600 "+e+"px Inter, system-ui, sans-serif":"500 "+e+"px Newsreader, Georgia, 'Times New Roman', serif";function Me(e,l,d,a){const n=e.getContext("2d"),s=$e(l,d,a,(p,i,x)=>(n.font=ye(i,x),n.measureText(p).width)),r=B(2,1500/V(s.wide,s.high)),v=s.wide+4;e.width=Math.ceil(v*r),e.height=Math.ceil(s.high*r),n.scale(r,r),n.fillStyle="#000",n.fillRect(0,0,v,s.high),n.textAlign="center",n.textBaseline="middle";for(const{text:p,part:i,y:x,tall:m,size:y}of s.rows){const b=n.createLinearGradient(0,0,v,0),c=i===2?0:255;for(const f of[0,1])b.addColorStop(f,"rgb(0,"+Math.round(247*(x-m/2+m*f)/s.high)+","+c+")");n.globalCompositeOperation="source-over",n.fillStyle=b,n.fillRect(0,x-m/2,v,m),n.globalCompositeOperation="lighter",n.fillStyle=i?"#f00":"#c80000",n.font=ye(y,!i),n.fillText(p,v/2,x)}return{w:v,h:s.high,size:s.size}}function qe(){const e=Object.assign(document.createElement("canvas"),{width:1024,height:424}),l=e.getContext("2d"),d=n=>(n/($.half-.02)+1)*512,a="#f0b866";l.strokeStyle=a,l.lineWidth=3,l.strokeRect(14,14,996,396),l.lineWidth=1.5,l.strokeRect(24,24,976,376),l.fillStyle=a,l.textAlign="center",l.textBaseline="middle",l.font="600 30px Inter, system-ui, sans-serif";for(const[n,h]of W)l.fillText({star:"STAR",push:"PUSH",random:"RANDOM",sift:"LEFT"}[n],d(h),364);return l.font="italic 30px Georgia, 'Times New Roman', serif",l.fillText("The Neuron Atlas",d(.04),62),l.font="500 20px Inter, system-ui, sans-serif",["ALL","41","21"].forEach((n,h)=>l.fillText(n,d(.7),262-h*64)),e}const j=19,se=.14,ce=(e,l,d,a)=>e+(l-e)*(1-pe(-d*a));export function domePass(e,l){const d=([o,w],R)=>{const E=_e(e,o,w),k={program:E};for(const U of["eye","stature","lift","scale","house","clockTime",...R])k[U]=e.getUniformLocation(E,U);return k},a=(o,w)=>{e.activeTexture(e.TEXTURE0+o),e.bindTexture(e.TEXTURE_2D,w)},n=d(domeSources[0],["extent","turned","vista","galaxy","vantage","pixel","drifting"]),h=d(me,["pose","tone","flare"]),s=d(ue,["engraving"]),r=d(ve,["sift","high","mirror","since","strength","origin","chosen"]),v=d(de,["target","extent","kind","tone","strength"]),p=d(xe,["middle","way","margin","shown","tone","writing"]);function i(o,w){const R=e.createTexture();a(j,R);for(const E of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,E,e.CLAMP_TO_EDGE);return e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,w?e.LINEAR_MIPMAP_LINEAR:e.LINEAR),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,o),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),w&&e.generateMipmap(e.TEXTURE_2D),R}const x=Ae(Fe),m=Te(x),y=x.length/4,b=e.createVertexArray(),c=e.getParameter(e.ARRAY_BUFFER_BINDING),f=o=>{e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,o,e.STATIC_DRAW)};e.bindVertexArray(b),f(x),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.FLOAT,!1,0,0),f(m),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,4,e.BYTE,!0,0,0);const g=e.createVertexArray(),A=e.createVertexArray();e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,c);const T=[0,1].map(()=>Object.assign(document.createElement("canvas"),{width:16,height:16})),G=T.map(o=>i(o,!0)),H=i(qe(),!0);let S=null,O=null,C=0;const t={house:1,sift:0,wanted:0,chosen:-1,pose:[0,0,0,-.42,0],tips:[0,0,0],spin:0,written:-9,page:null,old:null,pushed:-9,origin:[0,0,1],tone:0,strength:1},Q=[0,-9,-9];function ge(o,w){t.house=ce(t.house,se,w,.55);const R=t.wanted-t.sift;t.sift+=Math.sign(R)*B(ne(R),w*.42),t.pose[0]=ce(t.pose[0],t.spin,w,6);for(const E of[1,2]){const k=o-Q[E];t.pose[E]=k<0||k>1.4?-.3:-.3+.75*z(B(1,k/.28)*I/2)*(1-V(0,B(1,(k-.45)/.9)))}t.pose[3]=ce(t.pose[3],.42-.42*t.wanted,w,7),t.pose[4]=o*.05}const be=(o,w)=>o?V(0,B(1,(w-o)/.6)):0;function X(o,{camera:w,zoom:R,lift:E,time:k}){e.useProgram(o.program),e.uniform4f(o.eye,...w.slice(0,4)),e.uniform1f(o.stature,w[4]),e.uniform1f(o.lift,E),e.uniform2f(o.scale,...R),e.uniform1f(o.house,t.house),e.uniform1f(o.clockTime,k)}function fe({middle:o,facing:w,reach:R,half:E,margin:k,tone:U,sheet:F},N,M,D){const[L,ee]=D.camera,ze=B(1.2,.95*R),le=V(0,B(1,(((o[0]-L)*w[0]+(o[1]-ee)*w[1])/ze-.42)/.58));N*le<=0||(X(p,D),e.uniform3f(p.middle,...o),e.uniform4f(p.way,w[1],-w[0],...E),e.uniform2f(p.margin,...k),e.uniform2f(p.shown,N*le,M),e.uniform3f(p.tone,...U),e.uniform1i(p.writing,j),a(j,G[F]),e.drawArrays(e.TRIANGLE_STRIP,0,4))}return{state:t,fill(o){S=o;const w=e.getParameter(e.ARRAY_BUFFER_BINDING);e.bindVertexArray(g),f(o),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.FLOAT,!1,0,0),e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,w)},get stars(){return S},enter(o){t.house=o?se:1,O=null},finish(o){t.house=se,t.sift=t.wanted,t.page&&(t.page.from=o-60),t.old=null,t.pose[0]=t.spin,t.pushed=o-60,t.pose[3]=.42-.42*t.wanted,Q.fill(-9)},choose(o){t.chosen=o,t.spin+=P/8},write(o,w,{w:R,h:E,middle:k,facing:U,reach:F,across:N,up:M}){t.page&&(t.old={...t.page,since:w}),C=1-C;const{w:D,h:L,size:ee}=Me(T[C],o,R,E);a(j,G[C]),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,T[C]),e.generateMipmap(e.TEXTURE_2D),e.activeTexture(e.TEXTURE0),t.tone=o.tone,t.page={sheet:C,middle:k,facing:U,reach:F,size:ee,pixels:[D,L],half:[D/2*N,L/2*M],margin:[48*N,48*M],tone:we[o.tone],from:w+.35}},push(o,w,R,E){t.pushed=o,t.origin=w,t.strength=R,Q[E]=o},sift(o){t.wanted=o},quiet(o){t.page&&(t.old={...t.page,since:o}),t.page=null,t.chosen=-1},clear(){t.page=t.old=null,t.chosen=-1,t.wanted=t.sift=0,t.pushed=-9,t.tone=0},draw(o,w){const{time:R,w:E,h:k}=o,U=O===null?0:V(0,B(.15,R-O));O=R,ge(R,U);const{page:F,old:N}=t,M=we[t.tone],D=R-t.pushed;if(e.bindFramebuffer(e.FRAMEBUFFER,w),e.viewport(0,0,E,k),e.clear(e.DEPTH_BUFFER_BIT),e.depthFunc(e.ALWAYS),X(n,o),e.uniform2f(n.extent,E,k),l.bind(n,"dome",{...o,camera:[0,0,0,1,0]}),e.bindVertexArray(A),e.drawArrays(e.TRIANGLES,0,3),e.depthFunc(e.LESS),X(h,o),e.uniform1fv(h.pose,t.pose),e.uniform3f(h.tone,...M),e.uniform1f(h.flare,D>=0?1.1*pe(-D*1.4)*B(1,D*6):0),e.bindVertexArray(b),e.drawArrays(e.TRIANGLES,0,y),e.bindVertexArray(A),e.enable(e.BLEND),e.depthMask(!1),e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE),X(s,o),e.uniform1i(s.engraving,j),a(j,H),e.drawArrays(e.TRIANGLE_STRIP,0,4),e.blendFunc(e.ONE,e.ONE),S){X(r,o),e.uniform1f(r.sift,t.sift),e.uniform1f(r.high,k),e.uniform1f(r.since,D>12?-1:D),e.uniform1f(r.strength,t.strength),e.uniform3f(r.origin,...t.origin),e.uniform1i(r.chosen,t.chosen),e.bindVertexArray(g);for(const L of[1,0])e.uniform1f(r.mirror,L),e.drawArrays(e.POINTS,0,J*Pe);if(t.chosen>=0){e.bindVertexArray(A),X(v,o),e.uniform3f(v.target,...ke(S,t.chosen,R)),e.uniform2f(v.extent,E,k),e.uniform3f(v.tone,...M),e.uniform1f(v.strength,1);for(const L of[0,1])e.uniform1i(v.kind,L),e.drawArrays(e.TRIANGLE_STRIP,0,4)}}e.disable(e.DEPTH_TEST),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.bindVertexArray(A),N&&fe(N,V(0,1-(R-N.since)/.5),9,o),F&&fe(F,be(F.from,R),V(0,(R-F.from)*.36),o),e.enable(e.DEPTH_TEST),e.depthMask(!0),e.disable(e.BLEND),e.bindVertexArray(null),e.activeTexture(e.TEXTURE0)}}}
