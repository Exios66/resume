import{compile as ze}from"./render-passes.js?v=d8f84de2c0";import{doorway as _e}from"./landmarks.js?v=9468d7acb6";import{meshed as Re}from"./rooms.js?v=555e475ba4";import{creased as Ae}from"./surfaces.js?v=76a735b4b6";import{room as X,desk as I,controls as H,seats as le,projector as ee,onDesk as te,layers as Z,neurons as Te,turning as oe,starAt as Ee,laid as Pe}from"./planetarium.js?v=0be3e007c2";const{sin:g,cos:z,PI:$,max:M,min:B,exp:he,abs:re}=Math,P=$*2,v=e=>e.toFixed(4),W=32,ke=[64,96,128],K=160;function Ie({box:e,rod:s,quad:y,curve:f,bead:n,limb:h}){const{x:i,y:r,half:m,deep:u}=I;e(i,r+.02,.46,1.28,.44,.8,12),e(i,r+.02,.05,1.44,.58,.1,0),e(i,r+.02,.115,1.36,.52,.03,1);for(const c of[-.42,0,.42]){e(i+c,r-.205,.49,.36,.02,.6,2);for(const l of[-1,1])e(i+c+l*.18,r-.215,.49,.012,.02,.62,0),e(i+c,r-.215,.49+l*.3,.36,.02,.012,0)}const a=(c,l,d)=>te(c,l,d),b=[[-m,-u],[m,-u],[m,u],[-m,u]],p=(c,l)=>y(...b.map(([d,A])=>a(d,A,c)),l);p(.03,21),p(-.03,12),b.forEach(([c,l],d)=>{const[A,T]=b[(d+1)%4];y(a(c,l,-.03),a(A,T,-.03),a(A,T,.03),a(c,l,.03),12),s(a(c,l,.032),a(A,T,.032),.016,0),n(...a(c,l,.036),.024,0)});for(const c of[-1,1]){const l=[a(c*.62,-u+.05,-.03),a(c*.62,u-.05,-.03)];y(l[0],l[1],[l[1][0],l[1][1],.86],[l[0][0],l[0][1],.86],12)}const[,x]=H[0],_=(c,l,d,A)=>f(28,T=>a(x+c*z(T*P),c*g(T*P),l),d,A);_(.165,.045,.012,0),_(.12,.085,.018,W);for(let c=0;c<8;c++){const l=c*P/8,d=x+.12*z(l),A=.12*g(l);n(...a(d,A,.095),.017,W),s(a(x,0,.08),a(d,A,.085),.007,W)}n(...a(x,0,.09),.036,W),n(...a(x,.12,.105),.024,4+W),ke.forEach((c,l)=>{const d=H[l+1][1],A=[4,13,5][l];for(const T of[-1,1])s(a(d+T*.028,-.14,.036),a(d+T*.028,.14,.036),.008,0);f(10,T=>a(d,.05*z($*T),.035+.05*g($*T)),.02,0),h([a(d,0,.05),a(d,0,.12),a(d,0,.24)],[.014,.01,.012],c,8),h([a(d,0,.235),a(d,0,.255),a(d,0,.285),a(d,0,.315),a(d,0,.332)],[.012,.036,.044,.032,.006],A+c,10)}),f(10,c=>[i+.7-.1*c,r+.3-.16*c,1.18+.4*g(c*$/2)],.012,0),h([[i+.6,r+.14,1.6],[i+.6,r+.13,1.57],[i+.6,r+.12,1.53]],[.02,.07,.1],0,10),n(i+.6,r+.12,1.535,.045,5)}const ne=.75;function $e({limb:e,rod:s,curve:y,bead:f}){e([[0,0,0],[0,0,.1],[0,0,.11]],[.72,.72,.6],1,16),e([[0,0,.1],[0,0,.18],[0,0,.6],[0,0,.7]],[.52,.44,.36,.46],12,12),y(24,r=>[.46*z(r*P),.46*g(r*P),.7],.024,0),y(24,r=>[.56*z(r*P),.56*g(r*P),.12],.018,0),e([[0,0,.7],[0,0,.78],[0,0,.86],[0,0,1]],[.44,.2,.12,.1],0,14);const n=ee.z,h=.52,i=r=>[r*g(h),0,n+r*z(h)];for(const r of[-1,1])y(14,m=>{const u=-$/2+$*.62*m;return[.1*g(m*$),r*.62*z(u),n+.92*g(u)]},.028,0);s([0,-.62,n],[0,.62,n],.022,0);for(const r of[-1,1]){const m=r*.5,u=.3,a=12;e(Array.from({length:a+1},(b,p)=>i(m-u*z($*p/a)*.999)),Array.from({length:a+1},(b,p)=>M(.004,u*g($*p/a))),21+K,18);for(let b=1;b<6;b++)for(let p=0,x=5+4*(3-re(3-b));p<x;p++){const _=p*P/x+b*.4,c=-u*z($*b/6),l=u*g($*b/6)*1.02,[d,,A]=i(m+c*1.02);f([d+l*z(_)*z(h),l*g(_),A-l*z(_)*g(h)],.012+.006*((p*7+b)%3===0),(r>0?5:4)+K)}for(const b of[-.02,.02]){const[p,,x]=i(m+b);y(26,_=>[p+(u+.012)*z(_*P)*z(h),(u+.012)*g(_*P),x-(u+.012)*z(_*P)*g(h)],.009,K)}}for(let r=0;r<8;r++){const m=r*P/8,u=(a,b)=>{const[p,,x]=i(a);return[p+b*z(m)*z(h),b*g(m),x-b*z(m)*g(h)]};s(u(-.24,.17),u(.24,.17),.01,K)}for(const r of[-.24,0,.24]){const[m,,u]=i(r);y(22,a=>[m+.17*z(a*P)*z(h),.17*g(a*P),u-.17*z(a*P)*g(h)],.012,K)}}const ae=(e,s)=>y=>{const f=g(e),n=z(e),h=([p,x,_])=>[p*n+x*f,x*n-p*f,_],{quad:i,rod:r,bead:m,limb:u,curve:a}=y;s({block:(p,x,_,c,l,d,A)=>{const T=[-1,1].flatMap(j=>[-1,1].flatMap(S=>[-1,1].map(U=>h([p+U*c/2,x+S*l/2,_+j*d/2]))));for(const[j,S,U,F]of[[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,4,5,1],[2,6,7,3]])i(T[j],T[S],T[U],T[F],A)},rod:(p,x,_,c)=>r(h(p),h(x),_,c),bead:(p,x,_)=>m(...h(p),x,_),limb:(p,...x)=>u(p.map(h),...x),curve:(p,x,_,c)=>a(p,l=>h(x(l)),_,c)})};function De({block:e,rod:s,bead:y}){const{r:f,half:n,deep:h,high:i}=le;e(0,f,i-.05,2*n,h,.11,19),e(0,f,i-.13,2*n+.06,h+.05,.04,0);for(let r=-2;r<=2;r++)e(r*.455,f+.33,i+.24,.43,.12,.46,19);e(0,f+.35,i+.5,2*n+.08,.1,.06,12),s([-n-.04,f+.31,i+.53],[n+.04,f+.31,i+.53],.014,0);for(const r of[-1,1])e(r*(n-.1),f,(i-.14)/2,.13,h-.06,i-.14,12),e(r*(n-.1),f,.03,.19,h,.06,0),y([r*(n+.03),f-.24,i-.05],.045,0)}function Ne({block:e,bead:s,limb:y}){const f=X.r,n=X.spring;e(0,f-.1,.16,.5,.28,.32,1),e(0,f-.07,1.3,.34,.14,2,1);for(const h of[-.1,0,.1])e(h,f-.145,1.3,.04,.016,1.84,2);e(0,f-.09,n-.22,.46,.22,.09,0),e(0,f-.11,n-.1,.54,.28,.15,1),y([[0,f-.26,1.6],[0,f-.26,1.68],[0,f-.26,1.84],[0,f-.26,1.92]],[.02,.055,.05,.015],5,8),y([[0,f-.26,1.52],[0,f-.26,1.6]],[.012,.065],0,8),s([0,f-.2,1.56],.03,0)}const Be=[0,1,2,4,5,7,8,10,11,12].map(e=>(e+.5)*P/13+$);export const pilasterTurns=Be.filter(e=>re(Math.atan2(g(e-$),z(e-$)))>.5);function Se(e){_e(11,e),Ie(e),ae(ne,$e)(e);for(const s of le.turns)ae(s,De)(e);for(const s of pilasterTurns)ae(s,Ne)(e)}const O=`
uniform vec4 eye;
uniform float stature, lift, house, clockTime;
uniform vec2 scale;
vec4 seen(vec3 world) {
  vec2 delta=world.xy-eye.xy;
  float z=dot(delta,eye.zw);
  return vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),world.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,Ue=`#version 300 es
void main() { gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.); }`,Fe=`#version 300 es
precision highp float;
${O}
uniform vec2 extent;
out vec4 color;
const float R=${v(X.r)}, spring=${v(X.spring)};
float squared(float v) { return v*v; }
float hash(vec2 p) { p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float cloud(vec2 p) { return .55*noise(p)+.28*noise(p*2.1+7.)+.17*noise(p*4.3+19.); }
// The dome, and the drum of wall it stands on, from a place on them. glow is what the finishing pass spreads.
vec3 sky(vec3 p, out float glow) {
  float az=atan(p.x,p.y), h=(p.z-spring)/R;
  // Dusk about the horizon, night overhead, and a pale river of light across.
  vec3 night=mix(vec3(.020,.028,.085),vec3(.006,.009,.038),smoothstep(.1,.8,h));
  vec3 rgb=night+vec3(.24,.085,.20)*exp(-h*7.5)*.62+vec3(.55,.20,.10)*exp(-h*19.)*.42;
  vec3 q=p-vec3(0.,0.,spring);
  float band=dot(q/R,normalize(vec3(.62,-.38,.55)));
  float dust=cloud(q.xy*.9+q.z*.6);
  rgb+=vec3(.10,.105,.19)*exp(-band*band*26.)*(.25+1.1*dust*dust);
  // Fine rings part the layers, as the circles on a star chart do.
  float ring=abs(fract((h-${v(.055)})/${v((.985-.055)/Z)}+.5)-.5)*${v((.985-.055)/Z)}*R, thick=fwidth(h)*R;
  rgb+=vec3(.42,.33,.22)*.13*(1.-smoothstep(thick*.4,thick*1.4,ring))*step(.05,h);
  // Hills with pines along them, and a few windows still lit.
  float turn=az*9., hill=.018+.030*noise(vec2(turn*.45,3.))+.012*noise(vec2(turn*1.7,9.)), tree=az*62., stem=floor(tree);
  float tall=.024*hash(vec2(stem,5.))*step(.35,noise(vec2(stem*.13,1.)));
  hill+=tall*max(0.,1.-2.2*abs(fract(tree)-.5));
  float land=1.-smoothstep(hill-.0015,hill+.0015,h);
  rgb=mix(rgb,vec3(.010,.012,.030),land);
  vec2 cell=vec2(az*110.,h*150.), lit=fract(cell);
  float window=step(.965,hash(floor(cell)))*step(h,hill*.62)*step(.012,h)*step(.3,lit.x)*step(lit.x,.62)*step(.3,lit.y)*step(lit.y,.62);
  rgb+=vec3(1.,.66,.30)*window*.8;
  rgb+=vec3(.42,.24,.14)*house*(.16+.5*exp(-h*4.));
  glow=window*.4;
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
    const float turns[${pilasterTurns.length}]=float[${pilasterTurns.length}](${pilasterTurns.map(v).join(",")});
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
    float point=abs(fract(az*${v(8/P)}+.5)-.5)*${v(P/8)}*r;
    inlay=max(inlay,step(r,2.9)*step(1.0,r)*(1.-smoothstep(0.,wide,point-.10*(2.9-r)/1.9)));
    vec3 brass=vec3(.50,.29,.10);
    vec3 look=normalize(d), up=vec3(d.xy,-d.z);
    float graze=1.-abs(look.z), shine, share=.10+.62*graze*graze*graze;
    vec3 mirrored=enclosure(p+vec3(0.,0.,.001),up,far,shine);
    float warm=.30*house+.10;
    rgb=mix(stone,brass,inlay)*(vec3(.30,.36,.58)*.9+vec3(1.,.62,.3)*warm);
    // The reading lamp makes a pool of light about the console.
    vec2 to=p.xy-vec2(${v(I.x+.2)},${v(I.y-.25)});
    rgb+=mix(stone*2.,brass,inlay)*vec3(1.,.66,.34)*.5/(.5+2.*dot(to,to));
    rgb=mix(rgb,mirrored,share*(1.-.35*inlay));
    glow=shine*share*.6;
  }
  color=vec4(rgb,glow);
  gl_FragDepth=clamp(.5*(t*1.002-.1)/t+.5,0.,.99999);
}`,pe=[`#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 normal;
${O}
uniform float pose[5];
out vec3 world;
out vec3 facing;
flat out int material;
const float slope=${v(I.slope)};
vec3 about(vec3 v, vec3 axis, float a) { float c=cos(a), s=sin(a); return v*c+cross(axis,v)*s+axis*dot(axis,v)*(1.-c); }
void main() {
  int code=int(point.w), piece=code>>5;
  material=code&31;
  vec3 p=point.xyz*.001, n=normal.xyz;
  const vec3 out_=vec3(0.,-sin(slope),cos(slope)), across=vec3(1.,0.,0.);
  if (piece==1) {
    const vec3 hub=vec3(${te(H[0][1],0,.08).map(v).join(",")});
    p=hub+about(p-hub,out_,pose[0]); n=about(n,out_,pose[0]);
  } else if (piece>1 && piece<5) {
    const float at[3]=float[3](${H.slice(1).map(([,e])=>v(e)).join(",")});
    vec3 hub=vec3(${v(I.x)}+at[piece-2],${te(0,0,.05).slice(1).map(v).join(",")});
    p=hub+about(p-hub,across,pose[piece-1]); n=about(n,across,pose[piece-1]);
  } else if (piece==5) {
    const vec3 hub=vec3(0.,0.,${v(ee.z)}), axis=vec3(${v(g(.52)*z(ne))},${v(-g(.52)*g(ne))},${v(z(.52))});
    p=hub+about(p-hub,axis,pose[4]); n=about(n,axis,pose[4]);
  }
  world=p;
  facing=n;
  gl_Position=seen(p);
}`,`#version 300 es
precision highp float;
float squared(float v) { return v*v; }
${O}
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
  vec3 lamp=vec3(${v(I.x+.6)},${v(I.y+.12)},1.50)-world;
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
}`],me=[`#version 300 es
${O}
out vec2 uv;
void main() {
  uv=vec2(gl_VertexID&1,gl_VertexID>>1);
  vec2 q=(uv*2.-1.)*vec2(${v(I.half-.02)},${v(I.deep-.02)});
  const float s=${v(g(I.slope))}, c=${v(z(I.slope))}, w=.034;
  gl_Position=seen(vec3(${v(I.x)}+q.x,${v(I.y)}+q.y*c-w*s,${v(I.z)}+q.y*s+w*c));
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
${O}
uniform float sift, high, mirror, since, strength;
uniform vec3 origin;
uniform int chosen;
out vec3 tint;
out float rays;
const float R=${v(X.r-.03)}, spring=${v(X.spring)};
void main() {
  int layer=gl_VertexID>>10;
  float az=star.x+(${v(oe(0))}-${v(oe(0)-oe(1))}*float(layer))*clockTime, h=star.y, wide=sqrt(1.-h*h);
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
  tint=mix(vec3(1.,.74,.48),vec3(.56,.74,1.),(float(layer)+.5)/${v(Z)});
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
}`],ue=[`#version 300 es
${O}
uniform vec3 target;
uniform vec2 extent;
uniform highp int kind;
out vec2 uv;
void main() {
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  const vec3 from=vec3(0.,0.,${v(ee.z+.35)});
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
}`],de=[`#version 300 es
${O}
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
}`];export const domeSources=[[Ue,Fe],pe,me,ve,ue,de];const xe=[[.7,.86,1],[1,.93,.74],[1,.76,.85]],we=(e,s)=>s?"600 "+e+"px Inter, system-ui, sans-serif":"500 "+e+"px Newsreader, Georgia, 'Times New Roman', serif";function Le(e,s,y,f){const n=e.getContext("2d"),i=Pe(s,y,f,(u,a,b)=>(n.font=we(a,b),n.measureText(u).width)),r=B(2,1500/M(i.wide,i.high)),m=i.wide+4;e.width=Math.ceil(m*r),e.height=Math.ceil(i.high*r),n.scale(r,r),n.fillStyle="#000",n.fillRect(0,0,m,i.high),n.textAlign="center",n.textBaseline="middle";for(const{text:u,part:a,y:b,tall:p,size:x}of i.rows){const _=n.createLinearGradient(0,0,m,0),c=a===2?0:255;for(const l of[0,1])_.addColorStop(l,"rgb(0,"+Math.round(247*(b-p/2+p*l)/i.high)+","+c+")");n.globalCompositeOperation="source-over",n.fillStyle=_,n.fillRect(0,b-p/2,m,p),n.globalCompositeOperation="lighter",n.fillStyle=a?"#f00":"#c80000",n.font=we(x,!a),n.fillText(u,m/2,b)}return{w:m,h:i.high,size:i.size}}function Ve(){const e=Object.assign(document.createElement("canvas"),{width:1024,height:424}),s=e.getContext("2d"),y=n=>(n/(I.half-.02)+1)*512,f="#f0b866";s.strokeStyle=f,s.lineWidth=3,s.strokeRect(14,14,996,396),s.lineWidth=1.5,s.strokeRect(24,24,976,376),s.fillStyle=f,s.textAlign="center",s.textBaseline="middle",s.font="600 30px Inter, system-ui, sans-serif";for(const[n,h]of H)s.fillText({star:"STAR",push:"PUSH",random:"RANDOM",sift:"LEFT"}[n],y(h),364);return s.font="italic 30px Georgia, 'Times New Roman', serif",s.fillText("The Neuron Atlas",y(.04),62),s.font="500 20px Inter, system-ui, sans-serif",["ALL","41","21"].forEach((n,h)=>s.fillText(n,y(.7),262-h*64)),e}const Y=19,ie=.14,se=(e,s,y,f)=>e+(s-e)*(1-he(-y*f));export function domePass(e){const s=([o,w],R)=>{const E=ze(e,o,w),k={program:E};for(const L of["eye","stature","lift","scale","house","clockTime",...R])k[L]=e.getUniformLocation(E,L);return k},y=(o,w)=>{e.activeTexture(e.TEXTURE0+o),e.bindTexture(e.TEXTURE_2D,w)},f=s(domeSources[0],["extent"]),n=s(pe,["pose","tone","flare"]),h=s(me,["engraving"]),i=s(ve,["sift","high","mirror","since","strength","origin","chosen"]),r=s(ue,["target","extent","kind","tone","strength"]),m=s(de,["middle","way","margin","shown","tone","writing"]);function u(o,w){const R=e.createTexture();y(Y,R);for(const E of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,E,e.CLAMP_TO_EDGE);return e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,w?e.LINEAR_MIPMAP_LINEAR:e.LINEAR),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,o),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),w&&e.generateMipmap(e.TEXTURE_2D),R}const a=Re(Se),b=Ae(a),p=a.length/4,x=e.createVertexArray(),_=e.getParameter(e.ARRAY_BUFFER_BINDING),c=o=>{e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,o,e.STATIC_DRAW)};e.bindVertexArray(x),c(a),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.FLOAT,!1,0,0),c(b),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,4,e.BYTE,!0,0,0);const l=e.createVertexArray(),d=e.createVertexArray();e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,_);const A=[0,1].map(()=>Object.assign(document.createElement("canvas"),{width:16,height:16})),T=A.map(o=>u(o,!0)),j=u(Ve(),!0);let S=null,U=null,F=0;const t={house:1,sift:0,wanted:0,chosen:-1,pose:[0,0,0,-.42,0],tips:[0,0,0],spin:0,written:-9,page:null,old:null,pushed:-9,origin:[0,0,1],tone:0,strength:1},J=[0,-9,-9];function ye(o,w){t.house=se(t.house,ie,w,.55);const R=t.wanted-t.sift;t.sift+=Math.sign(R)*B(re(R),w*.42),t.pose[0]=se(t.pose[0],t.spin,w,6);for(const E of[1,2]){const k=o-J[E];t.pose[E]=k<0||k>1.4?-.3:-.3+.75*g(B(1,k/.28)*$/2)*(1-M(0,B(1,(k-.45)/.9)))}t.pose[3]=se(t.pose[3],.42-.42*t.wanted,w,7),t.pose[4]=o*.05}const be=(o,w)=>o?M(0,B(1,(w-o)/.6)):0;function C(o,{camera:w,zoom:R,lift:E,time:k}){e.useProgram(o.program),e.uniform4f(o.eye,...w.slice(0,4)),e.uniform1f(o.stature,w[4]),e.uniform1f(o.lift,E),e.uniform2f(o.scale,...R),e.uniform1f(o.house,t.house),e.uniform1f(o.clockTime,k)}function ce({middle:o,facing:w,reach:R,half:E,margin:k,tone:L,sheet:V},N,G,D){const[q,Q]=D.camera,ge=B(1.2,.95*R),fe=M(0,B(1,(((o[0]-q)*w[0]+(o[1]-Q)*w[1])/ge-.42)/.58));N*fe<=0||(C(m,D),e.uniform3f(m.middle,...o),e.uniform4f(m.way,w[1],-w[0],...E),e.uniform2f(m.margin,...k),e.uniform2f(m.shown,N*fe,G),e.uniform3f(m.tone,...L),e.uniform1i(m.writing,Y),y(Y,T[V]),e.drawArrays(e.TRIANGLE_STRIP,0,4))}return{state:t,fill(o){S=o;const w=e.getParameter(e.ARRAY_BUFFER_BINDING);e.bindVertexArray(l),c(o),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.FLOAT,!1,0,0),e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,w)},get stars(){return S},enter(o){t.house=o?ie:1,U=null},finish(o){t.house=ie,t.sift=t.wanted,t.page&&(t.page.from=o-60),t.old=null,t.pose[0]=t.spin,t.pushed=o-60,t.pose[3]=.42-.42*t.wanted,J.fill(-9)},choose(o){t.chosen=o,t.spin+=P/8},write(o,w,{w:R,h:E,middle:k,facing:L,reach:V,across:N,up:G}){t.page&&(t.old={...t.page,since:w}),F=1-F;const{w:D,h:q,size:Q}=Le(A[F],o,R,E);y(Y,T[F]),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,A[F]),e.generateMipmap(e.TEXTURE_2D),e.activeTexture(e.TEXTURE0),t.tone=o.tone,t.page={sheet:F,middle:k,facing:L,reach:V,size:Q,pixels:[D,q],half:[D/2*N,q/2*G],margin:[48*N,48*G],tone:xe[o.tone],from:w+.35}},push(o,w,R,E){t.pushed=o,t.origin=w,t.strength=R,J[E]=o},sift(o){t.wanted=o},quiet(o){t.page&&(t.old={...t.page,since:o}),t.page=null,t.chosen=-1},clear(){t.page=t.old=null,t.chosen=-1,t.wanted=t.sift=0,t.pushed=-9,t.tone=0},draw(o,w){const{time:R,w:E,h:k}=o,L=U===null?0:M(0,B(.15,R-U));U=R,ye(R,L);const{page:V,old:N}=t,G=xe[t.tone],D=R-t.pushed;if(e.bindFramebuffer(e.FRAMEBUFFER,w),e.viewport(0,0,E,k),e.clear(e.DEPTH_BUFFER_BIT),e.depthFunc(e.ALWAYS),C(f,o),e.uniform2f(f.extent,E,k),e.bindVertexArray(d),e.drawArrays(e.TRIANGLES,0,3),e.depthFunc(e.LESS),C(n,o),e.uniform1fv(n.pose,t.pose),e.uniform3f(n.tone,...G),e.uniform1f(n.flare,D>=0?1.1*he(-D*1.4)*B(1,D*6):0),e.bindVertexArray(x),e.drawArrays(e.TRIANGLES,0,p),e.bindVertexArray(d),e.enable(e.BLEND),e.depthMask(!1),e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE),C(h,o),e.uniform1i(h.engraving,Y),y(Y,j),e.drawArrays(e.TRIANGLE_STRIP,0,4),e.blendFunc(e.ONE,e.ONE),S){C(i,o),e.uniform1f(i.sift,t.sift),e.uniform1f(i.high,k),e.uniform1f(i.since,D>12?-1:D),e.uniform1f(i.strength,t.strength),e.uniform3f(i.origin,...t.origin),e.uniform1i(i.chosen,t.chosen),e.bindVertexArray(l);for(const q of[1,0])e.uniform1f(i.mirror,q),e.drawArrays(e.POINTS,0,Z*Te);if(t.chosen>=0){e.bindVertexArray(d),C(r,o),e.uniform3f(r.target,...Ee(S,t.chosen,R)),e.uniform2f(r.extent,E,k),e.uniform3f(r.tone,...G),e.uniform1f(r.strength,1);for(const q of[0,1])e.uniform1i(r.kind,q),e.drawArrays(e.TRIANGLE_STRIP,0,4)}}e.disable(e.DEPTH_TEST),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.bindVertexArray(d),N&&ce(N,M(0,1-(R-N.since)/.5),9,o),V&&ce(V,be(V.from,R),M(0,(R-V.from)*.36),o),e.enable(e.DEPTH_TEST),e.depthMask(!0),e.disable(e.BLEND),e.bindVertexArray(null),e.activeTexture(e.TEXTURE0)}}}
