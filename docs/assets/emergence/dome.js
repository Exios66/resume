import{compile as Re}from"./render-passes.js?v=fb2a4d2c5c";import{threshold as Te}from"./threshold.js?v=7168a2dc8f";import{patterns as Ee,chart as pe}from"./patterns.js?v=b97f2efeae";import{masonry as Pe,grainUnit as $e}from"./masonry.js?v=3223c723c7";import{door as te}from"./landmarks.js?v=71885a66bd";import{meshed as ke,spaces as Ie}from"./rooms.js?v=5f6090331e";import{creased as De}from"./surfaces.js?v=6ae514c871";import{firmament as Ne}from"./firmament.js?v=a89ac7482f";import{room as X,desk as k,controls as H,seats as me,projector as oe,onDesk as re,layers as J,neurons as Be,turning as ne,starAt as Se,laid as Ue}from"./planetarium.js?v=cd60151839";const{sin:z,cos:_,PI:I,max:V,min:B,exp:de,abs:ae}=Math,P=I*2,p=e=>e.toFixed(4),K=32,Fe=[64,96,128],Z=160;function Le({box:e,rod:l,quad:v,curve:i,bead:n,limb:h}){const{x:s,y:r,half:u,deep:m}=k;e(s,r+.02,.46,1.28,.44,.8,12),e(s,r+.02,.05,1.44,.58,.1,0),e(s,r+.02,.115,1.36,.52,.03,1);for(const c of[-.42,0,.42]){e(s+c,r-.205,.49,.36,.02,.6,2);for(const f of[-1,1])e(s+c+f*.18,r-.215,.49,.012,.02,.62,0),e(s+c,r-.215,.49+f*.3,.36,.02,.012,0)}const a=(c,f,b)=>re(c,f,b),x=[[-u,-m],[u,-m],[u,m],[-u,m]],d=(c,f)=>v(...x.map(([b,R])=>a(b,R,c)),f);d(.03,21),d(-.03,12),x.forEach(([c,f],b)=>{const[R,T]=x[(b+1)%4];v(a(c,f,-.03),a(R,T,-.03),a(R,T,.03),a(c,f,.03),12),l(a(c,f,.032),a(R,T,.032),.016,0),n(...a(c,f,.036),.024,0)});for(const c of[-1,1]){const f=[a(c*.62,-m+.05,-.03),a(c*.62,m-.05,-.03)];v(f[0],f[1],[f[1][0],f[1][1],.86],[f[0][0],f[0][1],.86],12)}const[,g]=H[0],y=(c,f,b,R)=>i(28,T=>a(g+c*_(T*P),c*z(T*P),f),b,R);y(.165,.045,.012,0),y(.12,.085,.018,K);for(let c=0;c<8;c++){const f=c*P/8,b=g+.12*_(f),R=.12*z(f);n(...a(b,R,.095),.017,K),l(a(g,0,.08),a(b,R,.085),.007,K)}n(...a(g,0,.09),.036,K),n(...a(g,.12,.105),.024,4+K),Fe.forEach((c,f)=>{const b=H[f+1][1],R=[4,13,5][f];for(const T of[-1,1])l(a(b+T*.028,-.14,.036),a(b+T*.028,.14,.036),.008,0);i(10,T=>a(b,.05*_(I*T),.035+.05*z(I*T)),.02,0),h([a(b,0,.05),a(b,0,.12),a(b,0,.24)],[.014,.01,.012],c,8),h([a(b,0,.235),a(b,0,.255),a(b,0,.285),a(b,0,.315),a(b,0,.332)],[.012,.036,.044,.032,.006],R+c,10)}),i(10,c=>[s+.7-.1*c,r+.3-.16*c,1.18+.4*z(c*I/2)],.012,0),h([[s+.6,r+.14,1.6],[s+.6,r+.13,1.57],[s+.6,r+.12,1.53]],[.02,.07,.1],0,10),n(s+.6,r+.12,1.535,.045,5)}const ie=.75;function Ve({limb:e,rod:l,curve:v,bead:i}){e([[0,0,0],[0,0,.1],[0,0,.11]],[.72,.72,.6],1,16),e([[0,0,.1],[0,0,.18],[0,0,.6],[0,0,.7]],[.52,.44,.36,.46],12,12),v(24,r=>[.46*_(r*P),.46*z(r*P),.7],.024,0),v(24,r=>[.56*_(r*P),.56*z(r*P),.12],.018,0),e([[0,0,.7],[0,0,.78],[0,0,.86],[0,0,1]],[.44,.2,.12,.1],0,14);const n=oe.z,h=.52,s=r=>[r*z(h),0,n+r*_(h)];for(const r of[-1,1])v(14,u=>{const m=-I/2+I*.62*u;return[.1*z(u*I),r*.62*_(m),n+.92*z(m)]},.028,0);l([0,-.62,n],[0,.62,n],.022,0);for(const r of[-1,1]){const u=r*.5,m=.3,a=12;e(Array.from({length:a+1},(x,d)=>s(u-m*_(I*d/a)*.999)),Array.from({length:a+1},(x,d)=>V(.004,m*z(I*d/a))),21+Z,18);for(let x=1;x<6;x++)for(let d=0,g=5+4*(3-ae(3-x));d<g;d++){const y=d*P/g+x*.4,c=-m*_(I*x/6),f=m*z(I*x/6)*1.02,[b,,R]=s(u+c*1.02);i([b+f*_(y)*_(h),f*z(y),R-f*_(y)*z(h)],.012+.006*((d*7+x)%3===0),(r>0?5:4)+Z)}for(const x of[-.02,.02]){const[d,,g]=s(u+x);v(26,y=>[d+(m+.012)*_(y*P)*_(h),(m+.012)*z(y*P),g-(m+.012)*_(y*P)*z(h)],.009,Z)}}for(let r=0;r<8;r++){const u=r*P/8,m=(a,x)=>{const[d,,g]=s(a);return[d+x*_(u)*_(h),x*z(u),g-x*_(u)*z(h)]};l(m(-.24,.17),m(.24,.17),.01,Z)}for(const r of[-.24,0,.24]){const[u,,m]=s(r);v(22,a=>[u+.17*_(a*P)*_(h),.17*z(a*P),m-.17*_(a*P)*z(h)],.012,Z)}}const se=(e,l)=>v=>{const i=z(e),n=_(e),h=([d,g,y])=>[d*n+g*i,g*n-d*i,y],{quad:s,rod:r,bead:u,limb:m,curve:a}=v;l({block:(d,g,y,c,f,b,R)=>{const T=[-1,1].flatMap(G=>[-1,1].flatMap(W=>[-1,1].map(S=>h([d+S*c/2,g+W*f/2,y+G*b/2]))));for(const[G,W,S,O]of[[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,4,5,1],[2,6,7,3]])s(T[G],T[W],T[S],T[O],R)},rod:(d,g,y,c)=>r(h(d),h(g),y,c),bead:(d,g,y)=>u(...h(d),g,y),limb:(d,...g)=>m(d.map(h),...g),curve:(d,g,y,c)=>a(d,f=>h(g(f)),y,c)})};function Me({block:e,rod:l,bead:v}){const{r:i,half:n,deep:h,high:s}=me;e(0,i,s-.05,2*n,h,.11,19),e(0,i,s-.13,2*n+.06,h+.05,.04,0);for(let r=-2;r<=2;r++)e(r*.455,i+.33,s+.24,.43,.12,.46,19);e(0,i+.35,s+.5,2*n+.08,.1,.06,12),l([-n-.04,i+.31,s+.53],[n+.04,i+.31,s+.53],.014,0);for(const r of[-1,1])e(r*(n-.1),i,(s-.14)/2,.13,h-.06,s-.14,12),e(r*(n-.1),i,.03,.19,h,.06,0),v([r*(n+.03),i-.24,s-.05],.045,0)}function qe({block:e,bead:l,limb:v}){const i=X.r,n=X.spring;e(0,i-.1,.16,.5,.28,.32,1),e(0,i-.07,1.3,.34,.14,2,1);for(const h of[-.1,0,.1])e(h,i-.145,1.3,.04,.016,1.84,2);e(0,i-.09,n-.22,.46,.22,.09,0),e(0,i-.11,n-.1,.54,.28,.15,1),v([[0,i-.26,1.6],[0,i-.26,1.68],[0,i-.26,1.84],[0,i-.26,1.92]],[.02,.055,.05,.015],5,8),v([[0,i-.26,1.52],[0,i-.26,1.6]],[.012,.065],0,8),l([0,i-.2,1.56],.03,0)}const Ge=[0,1,2,4,5,7,8,10,11,12].map(e=>(e+.5)*P/13+I);export const pilasterTurns=Ge.filter(e=>ae(Math.atan2(z(e-I),_(e-I)))>.5);export function furniture(e){Te({room:11,name:Ie[11][0],pattern:Ee[11]},e),Le(e),se(ie,Ve)(e);for(const l of me.turns)se(l,Me)(e);for(const l of pilasterTurns)se(l,qe)(e)}const q=`
uniform vec4 eye;
uniform float stature, lift, house, clockTime;
uniform vec2 scale;
vec4 seen(vec3 world) {
  vec2 delta=world.xy-eye.xy;
  float z=dot(delta,eye.zw);
  return vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),world.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,Oe=`#version 300 es
void main() { gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.); }`,je=`#version 300 es
precision highp float;
${q}
uniform vec2 extent;
out vec4 color;
const float R=${p(X.r)}, spring=${p(X.spring)};
float squared(float v) { return v*v; }
float hash(vec2 p) { p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float cloud(vec2 p) { return .55*noise(p)+.28*noise(p*2.1+7.)+.17*noise(p*4.3+19.); }
${Ne("dome")}
// The dome, and the drum of wall it stands on, from a place on them. glow is what the finishing pass spreads.
vec3 sky(vec3 p, out float glow) {
  float az=atan(p.x,p.y), h=(p.z-spring)/R;
  // The projected night: dusk behind a ring of high peaks, and the Milky Way where it stands in September.
  vec4 night=heavens((p-vec3(0.,0.,spring))/R);
  vec3 rgb=night.rgb;
  // Fine rings part the layers, as the circles on a star chart do.
  float ring=abs(fract((h-${p(.055)})/${p((.985-.055)/J)}+.5)-.5)*${p((.985-.055)/J)}*R, thick=fwidth(h)*R;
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
    const float turns[${pilasterTurns.length}]=float[${pilasterTurns.length}](${pilasterTurns.map(p).join(",")});
    vec3 to=vec3((R-.26)*vec2(sin(turns[k]),cos(turns[k])),1.76)-p;
    near+=.10/(.09+dot(to,to));
  }
  rgb=rgb*(vec3(.42,.46,.66)*light+vec3(1.,.62,.30)*near*(.5+.9*house));
  rgb+=vec3(1.,.60,.28)*lamps*(.30+.6*house);
  glow=lamps*.35;
  return rgb;
}
// Whether a place on the wall is behind the stone round the door, and whether it is in the opening.
bool stoned(vec3 p) { return p.y<0. && abs(p.x)<1.72 && p.z<4.05; }
bool ajar(vec3 p) { return p.y<0. && (p.z<${p(te.spring)} ? abs(p.x) : length(vec2(p.x,p.z-${p(te.spring)})))<${p(te.half+.01)}; }
vec3 enclosure(vec3 from, vec3 d, out float t, out float glow) {
  float a=dot(d.xy,d.xy), b=dot(from.xy,d.xy), c=dot(from.xy,from.xy)-R*R;
  t=(-b+sqrt(max(0.,b*b-a*c)))/max(a,1e-6);
  vec3 p=from+d*t;
  // From the passage, whatever lies to the south is stone.
  if (t<=0.) { t=1e3; glow=0.; return vec3(0.); }
  // The wall is open at the door: what stands there is a mesh. In the floor the lit doors show.
  if (stoned(p)) { glow=0.; if (ajar(p)) t=1e3; return ajar(p) ? vec3(1.,.72,.42)*.42 : vec3(.16,.14,.13); }
  if (p.z<=spring) return wall(p,glow);
  vec3 u=from-vec3(0.,0.,spring);
  float A=dot(d,d), B=dot(u,d), C=dot(u,u)-R*R;
  t=(-B+sqrt(max(0.,B*B-A*C)))/A;
  p=from+d*t;
  vec3 rgb=sky(p,glow);
  // The dome leans in over the door, and would hide the beam with the museum's name. It is counted as standing behind it.
  if (p.y<0. && abs(p.x)<2.8 && p.z<4.9) t+=1.6/sqrt(a);
  return rgb;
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
    // At the door the floor is a chart of its own (patterns.js), on one slab.
    bool charted=abs(p.x)<${p(pe.half)} && p.y<${p(pe.to)};
    if (charted) { inlay=0.; stone=vec3(.030,.036,.078)*(.8+.5*cloud(p.xy*2.3))*1.05; }
    float point=abs(fract(az*${p(8/P)}+.5)-.5)*${p(P/8)}*r;
    inlay=max(inlay,step(r,2.9)*step(1.0,r)*(1.-smoothstep(0.,wide,point-.10*(2.9-r)/1.9)));
    vec3 brass=vec3(.50,.29,.10);
    vec3 look=normalize(d), up=vec3(d.xy,-d.z);
    float graze=1.-abs(look.z), shine, share=.10+.62*graze*graze*graze;
    vec3 mirrored=enclosure(p+vec3(0.,0.,.001),up,far,shine);
    float warm=.30*house+.10;
    rgb=mix(stone,brass,inlay)*(vec3(.30,.36,.58)*.9+vec3(1.,.62,.3)*warm);
    // The reading lamp makes a pool of light about the console.
    vec2 to=p.xy-vec2(${p(k.x+.2)},${p(k.y-.25)});
    rgb+=mix(stone*2.,brass,inlay)*vec3(1.,.66,.34)*.5/(.5+2.*dot(to,to));
    rgb=mix(rgb,mirrored,share*(1.-.35*inlay));
    glow=shine*share*.6;
  }
  color=vec4(rgb,glow);
  gl_FragDepth=clamp(.5*(t*1.002-.1)/t+.5,0.,.99999);
}`,ue=[`#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 normal;
${q}
uniform float pose[5];
out vec3 world;
out vec3 facing;
flat out int material;
const float slope=${p(k.slope)};
vec3 about(vec3 v, vec3 axis, float a) { float c=cos(a), s=sin(a); return v*c+cross(axis,v)*s+axis*dot(axis,v)*(1.-c); }
void main() {
  int code=int(point.w), piece=code>>5;
  // The museum's own stone keeps its number, and never moves.
  if (code>=256) piece=0;
  material=code>=256 ? code : code&31;
  vec3 p=point.xyz*.001, n=normal.xyz;
  const vec3 out_=vec3(0.,-sin(slope),cos(slope)), across=vec3(1.,0.,0.);
  if (piece==1) {
    const vec3 hub=vec3(${re(H[0][1],0,.08).map(p).join(",")});
    p=hub+about(p-hub,out_,pose[0]); n=about(n,out_,pose[0]);
  } else if (piece>1 && piece<5) {
    const float at[3]=float[3](${H.slice(1).map(([,e])=>p(e)).join(",")});
    vec3 hub=vec3(${p(k.x)}+at[piece-2],${re(0,0,.05).slice(1).map(p).join(",")});
    p=hub+about(p-hub,across,pose[piece-1]); n=about(n,across,pose[piece-1]);
  } else if (piece==5) {
    const vec3 hub=vec3(0.,0.,${p(oe.z)}), axis=vec3(${p(z(.52)*_(ie))},${p(-z(.52)*z(ie))},${p(_(.52))});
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
${Pe(11,.2)}
void main() {
  vec3 to=vec3(eye.xy,stature)-world, view=normalize(to), n=normalize(facing);
  if (dot(n,view)<0.) n=-n;
  bool stone=isStone(material);
  float wide=max(length(fwidth(world.xy)),fwidth(world.z));
  vec3 base=stone ? masoned(material,world,wide,n) : material==0 ? vec3(.86,.50,.17) : material==1 ? vec3(.74,.66,.60) : material==2 ? vec3(.045,.060,.13) : material==3 ? vec3(.03,.24,.24) :
    material==12 ? vec3(.30,.135,.065)*(.88+.12*sin((world.x-world.y)*95.+sin(world.z*6.+world.x*9.)*1.6)+.06*sin((world.x+world.y)*41.+sin(world.z*11.))) : material==19 ? vec3(.44,.045,.050) : material==21 ? vec3(.030,.034,.060) : vec3(.5);
  // The sky lights it from above, the cove from all round, and the reading lamp and the chosen star from where they are.
  vec3 light=vec3(.20,.25,.46)*(.55+.45*n.z)+vec3(1.,.58,.28)*(.20+.55*house)*(.55-.25*n.z);
  vec3 lamp=vec3(${p(k.x+.6)},${p(k.y+.12)},1.50)-world;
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
  if (stone) rgb=metals[(material-256)&15] ? rgb*.75+mirrored*base*1.3 : rgb+mirrored*(.02+.10*graze);
  rgb=passaged(rgb,base,world,n);
  if (material==21) rgb+=mirrored*(.14+.6*graze);
  if (material==1 || material==12 || material==19) rgb+=mirrored*(.03+.22*graze);
  float glow=0.;
  if (material==5) { rgb=vec3(1.,.80,.50)*(.62+.38*house); glow=.6; }
  if (material==4) { rgb=vec3(.42,.80,.92)*(.55+.55*dot(n,view)); glow=.35; }
  if (material==13) { rgb=vec3(.92,.32,.52)*(.55+.55*dot(n,view)); glow=.35; }
  color=vec4(rgb,glow);
}`],ve=[`#version 300 es
${q}
out vec2 uv;
void main() {
  uv=vec2(gl_VertexID&1,gl_VertexID>>1);
  vec2 q=(uv*2.-1.)*vec2(${p(k.half-.02)},${p(k.deep-.02)});
  const float s=${p(z(k.slope))}, c=${p(_(k.slope))}, w=.034;
  gl_Position=seen(vec3(${p(k.x)}+q.x,${p(k.y)}+q.y*c-w*s,${p(k.z)}+q.y*s+w*c));
}`,`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D engraving;
uniform float house;
out vec4 color;
void main() {
  vec4 ink=texture(engraving,vec2(uv.x,1.-uv.y));
  color=vec4(ink.rgb*(1.05+.25*house),ink.a);
}`],xe=[`#version 300 es
layout(location=0) in vec4 star;
${q}
uniform float sift, high, mirror, since, strength;
uniform vec3 origin;
uniform int chosen;
out vec3 tint;
out float rays;
const float R=${p(X.r-.03)}, spring=${p(X.spring)};
void main() {
  int layer=gl_VertexID>>10;
  float az=star.x+(${p(ne(0))}-${p(ne(0)-ne(1))}*float(layer))*clockTime, h=star.y, wide=sqrt(1.-h*h);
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
  tint=mix(vec3(1.,.74,.48),vec3(.56,.74,1.),(float(layer)+.5)/${p(J)});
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
}`],we=[`#version 300 es
${q}
uniform vec3 target;
uniform vec2 extent;
uniform highp int kind;
out vec2 uv;
void main() {
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  const vec3 from=vec3(0.,0.,${p(oe.z+.35)});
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
}`],ge=[`#version 300 es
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
}`];export const domeSources=[[Oe,je],ue,ve,xe,we,ge];const be=[[.7,.86,1],[1,.93,.74],[1,.76,.85]],ye=(e,l)=>l?"600 "+e+"px Inter, system-ui, sans-serif":"500 "+e+"px Newsreader, Georgia, 'Times New Roman', serif";function Ce(e,l,v,i){const n=e.getContext("2d"),s=Ue(l,v,i,(m,a,x)=>(n.font=ye(a,x),n.measureText(m).width)),r=B(2,1500/V(s.wide,s.high)),u=s.wide+4;e.width=Math.ceil(u*r),e.height=Math.ceil(s.high*r),n.scale(r,r),n.fillStyle="#000",n.fillRect(0,0,u,s.high),n.textAlign="center",n.textBaseline="middle";for(const{text:m,part:a,y:x,tall:d,size:g}of s.rows){const y=n.createLinearGradient(0,0,u,0),c=a===2?0:255;for(const f of[0,1])y.addColorStop(f,"rgb(0,"+Math.round(247*(x-d/2+d*f)/s.high)+","+c+")");n.globalCompositeOperation="source-over",n.fillStyle=y,n.fillRect(0,x-d/2,u,d),n.globalCompositeOperation="lighter",n.fillStyle=a?"#f00":"#c80000",n.font=ye(g,!a),n.fillText(m,u/2,x)}return{w:u,h:s.high,size:s.size}}function Xe(){const e=Object.assign(document.createElement("canvas"),{width:1024,height:424}),l=e.getContext("2d"),v=n=>(n/(k.half-.02)+1)*512,i="#f0b866";l.strokeStyle=i,l.lineWidth=3,l.strokeRect(14,14,996,396),l.lineWidth=1.5,l.strokeRect(24,24,976,376),l.fillStyle=i,l.textAlign="center",l.textBaseline="middle",l.font="600 30px Inter, system-ui, sans-serif";for(const[n,h]of H)l.fillText({star:"STAR",push:"PUSH",random:"RANDOM",sift:"LEFT"}[n],v(h),364);return l.font="italic 30px Georgia, 'Times New Roman', serif",l.fillText("The Neuron Atlas",v(.04),62),l.font="500 20px Inter, system-ui, sans-serif",["ALL","41","21"].forEach((n,h)=>l.fillText(n,v(.7),262-h*64)),e}const Y=19,ce=.14,fe=(e,l,v,i)=>e+(l-e)*(1-de(-v*i));export function domePass(e,l){const v=([o,w],A)=>{const E=Re(e,o,w),$={program:E};for(const U of["eye","stature","lift","scale","house","clockTime",...A])$[U]=e.getUniformLocation(E,U);return $},i=(o,w)=>{e.activeTexture(e.TEXTURE0+o),e.bindTexture(e.TEXTURE_2D,w)},n=v(domeSources[0],["extent","turned","vista","galaxy","vantage","pixel","drifting"]),h=v(ue,["pose","tone","flare","grains"]),s=v(ve,["engraving"]),r=v(xe,["sift","high","mirror","since","strength","origin","chosen"]),u=v(we,["target","extent","kind","tone","strength"]),m=v(ge,["middle","way","margin","shown","tone","writing"]);function a(o,w){const A=e.createTexture();i(Y,A);for(const E of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,E,e.CLAMP_TO_EDGE);return e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,w?e.LINEAR_MIPMAP_LINEAR:e.LINEAR),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,o),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),w&&e.generateMipmap(e.TEXTURE_2D),A}const x=ke(furniture),d=De(x),g=x.length/4,y=e.createVertexArray(),c=e.getParameter(e.ARRAY_BUFFER_BINDING),f=o=>{e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,o,e.STATIC_DRAW)};e.bindVertexArray(y),f(x),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.FLOAT,!1,0,0),f(d),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,4,e.BYTE,!0,0,0);const b=e.createVertexArray(),R=e.createVertexArray();e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,c);const T=[0,1].map(()=>Object.assign(document.createElement("canvas"),{width:16,height:16})),G=T.map(o=>a(o,!0)),W=a(Xe(),!0);let S=null,O=null,j=0;const t={house:1,sift:0,wanted:0,chosen:-1,pose:[0,0,0,-.42,0],tips:[0,0,0],spin:0,written:-9,page:null,old:null,pushed:-9,origin:[0,0,1],tone:0,strength:1},Q=[0,-9,-9];function ze(o,w){t.house=fe(t.house,ce,w,.55);const A=t.wanted-t.sift;t.sift+=Math.sign(A)*B(ae(A),w*.42),t.pose[0]=fe(t.pose[0],t.spin,w,6);for(const E of[1,2]){const $=o-Q[E];t.pose[E]=$<0||$>1.4?-.3:-.3+.75*z(B(1,$/.28)*I/2)*(1-V(0,B(1,($-.45)/.9)))}t.pose[3]=fe(t.pose[3],.42-.42*t.wanted,w,7),t.pose[4]=o*.05}const _e=(o,w)=>o?V(0,B(1,(w-o)/.6)):0;function C(o,{camera:w,zoom:A,lift:E,time:$}){e.useProgram(o.program),e.uniform4f(o.eye,...w.slice(0,4)),e.uniform1f(o.stature,w[4]),e.uniform1f(o.lift,E),e.uniform2f(o.scale,...A),e.uniform1f(o.house,t.house),e.uniform1f(o.clockTime,$)}function le({middle:o,facing:w,reach:A,half:E,margin:$,tone:U,sheet:F},N,M,D){const[L,ee]=D.camera,Ae=B(1.2,.95*A),he=V(0,B(1,(((o[0]-L)*w[0]+(o[1]-ee)*w[1])/Ae-.42)/.58));N*he<=0||(C(m,D),e.uniform3f(m.middle,...o),e.uniform4f(m.way,w[1],-w[0],...E),e.uniform2f(m.margin,...$),e.uniform2f(m.shown,N*he,M),e.uniform3f(m.tone,...U),e.uniform1i(m.writing,Y),i(Y,G[F]),e.drawArrays(e.TRIANGLE_STRIP,0,4))}return{state:t,fill(o){S=o;const w=e.getParameter(e.ARRAY_BUFFER_BINDING);e.bindVertexArray(b),f(o),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.FLOAT,!1,0,0),e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,w)},get stars(){return S},enter(o){t.house=o?ce:1,O=null},finish(o){t.house=ce,t.sift=t.wanted,t.page&&(t.page.from=o-60),t.old=null,t.pose[0]=t.spin,t.pushed=o-60,t.pose[3]=.42-.42*t.wanted,Q.fill(-9)},choose(o){t.chosen=o,t.spin+=P/8},write(o,w,{w:A,h:E,middle:$,facing:U,reach:F,across:N,up:M}){t.page&&(t.old={...t.page,since:w}),j=1-j;const{w:D,h:L,size:ee}=Ce(T[j],o,A,E);i(Y,G[j]),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,T[j]),e.generateMipmap(e.TEXTURE_2D),e.activeTexture(e.TEXTURE0),t.tone=o.tone,t.page={sheet:j,middle:$,facing:U,reach:F,size:ee,pixels:[D,L],half:[D/2*N,L/2*M],margin:[48*N,48*M],tone:be[o.tone],from:w+.35}},push(o,w,A,E){t.pushed=o,t.origin=w,t.strength=A,Q[E]=o},sift(o){t.wanted=o},quiet(o){t.page&&(t.old={...t.page,since:o}),t.page=null,t.chosen=-1},clear(){t.page=t.old=null,t.chosen=-1,t.wanted=t.sift=0,t.pushed=-9,t.tone=0},draw(o,w){const{time:A,w:E,h:$}=o,U=O===null?0:V(0,B(.15,A-O));O=A,ze(A,U);const{page:F,old:N}=t,M=be[t.tone],D=A-t.pushed;if(e.bindFramebuffer(e.FRAMEBUFFER,w),e.viewport(0,0,E,$),e.clear(e.DEPTH_BUFFER_BIT),e.depthFunc(e.ALWAYS),C(n,o),e.uniform2f(n.extent,E,$),l.bind(n,"dome",{...o,camera:[0,0,0,1,0]}),e.bindVertexArray(R),e.drawArrays(e.TRIANGLES,0,3),e.depthFunc(e.LESS),C(h,o),e.uniform1i(h.grains,$e),e.uniform1fv(h.pose,t.pose),e.uniform3f(h.tone,...M),e.uniform1f(h.flare,D>=0?1.1*de(-D*1.4)*B(1,D*6):0),e.bindVertexArray(y),e.drawArrays(e.TRIANGLES,0,g),e.bindVertexArray(R),e.enable(e.BLEND),e.depthMask(!1),e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE),C(s,o),e.uniform1i(s.engraving,Y),i(Y,W),e.drawArrays(e.TRIANGLE_STRIP,0,4),e.blendFunc(e.ONE,e.ONE),S){C(r,o),e.uniform1f(r.sift,t.sift),e.uniform1f(r.high,$),e.uniform1f(r.since,D>12?-1:D),e.uniform1f(r.strength,t.strength),e.uniform3f(r.origin,...t.origin),e.uniform1i(r.chosen,t.chosen),e.bindVertexArray(b);for(const L of[1,0])e.uniform1f(r.mirror,L),e.drawArrays(e.POINTS,0,J*Be);if(t.chosen>=0){e.bindVertexArray(R),C(u,o),e.uniform3f(u.target,...Se(S,t.chosen,A)),e.uniform2f(u.extent,E,$),e.uniform3f(u.tone,...M),e.uniform1f(u.strength,1);for(const L of[0,1])e.uniform1i(u.kind,L),e.drawArrays(e.TRIANGLE_STRIP,0,4)}}e.disable(e.DEPTH_TEST),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.bindVertexArray(R),N&&le(N,V(0,1-(A-N.since)/.5),9,o),F&&le(F,_e(F.from,A),V(0,(A-F.from)*.36),o),e.enable(e.DEPTH_TEST),e.depthMask(!0),e.disable(e.BLEND),e.bindVertexArray(null),e.activeTexture(e.TEXTURE0)}}}
