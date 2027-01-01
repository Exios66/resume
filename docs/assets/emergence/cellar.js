import{compile as be}from"./render-passes.js?v=d8f84de2c0";import{meshed as ue}from"./rooms.js?v=555e475ba4";import{creased as we}from"./surfaces.js?v=76a735b4b6";import{joiner as K,panelStand as ye}from"./casework.js?v=21b51a17f7";import{printPass as xe}from"./prints.js?v=c21a21c87a";import{lift as ee,turned as ae,cabin as Ee,liftPass as Te,paned as $e,byLift as ke}from"./lift.js?v=58689d8413";import{cellar as ze,arch as g,bay as F,vaultAt as Re,archAt as Q,openingAt as re,sites as Ae}from"./undercroft.js?v=5f71d05963";import{pieces as _e,closed as Fe,island as ce,lamps as ge,stuff as a}from"./worksites.js?v=b028451b62";import{boards as Ue,stands as qe}from"./siteboards.js?v=9fcdf47052";const{sin:M,cos:D,tan:Ne,PI:z,min:oe,max:Z,hypot:te}=Math,Be=z*2,V=[-1,1],T=e=>e.toFixed(4),{wall:f,eighth:G,south:j,spring:O,crown:q,well:k,pier:se}=ze,S=e=>e*Ne(G),$=f+g.thick,J=9.6,ne=Array.from({length:29},(e,r)=>{const l=r*z/56;return[k+(f-k)*M(l),O+(q-O)*D(l)]});function Pe({quad:e,tri:r}){r([0,0,0],[-S(f),f,0],[S(f),f,0],a.paving),ne.slice(1).forEach(([s,h],i)=>{const[c,v]=ne[i];e([-S(c),c,v],[S(c),c,v],[S(s),s,h],[-S(s),s,h],a.vault)});const l=(s,h)=>[[-S(s),s,h],[S(s),s,h]],o=(s,h,i,c,v)=>{const[R,w]=l(s,h),[U,t]=l(i,c);e(R,w,t,U,v)};o(k,q+.1,k,J,a.brick);for(const[s,h,i,c]of[[k,q+.1,k,q-.16],[k,q-.16,k+.05,q-.2],[k+.05,q-.2,k+.24,q-.2],[k+.24,q-.2,k+.28,q-.15],[k+.28,q-.15,k+.28,q+.02]])o(s,h,i,c,a.stone)}function Se(e){const{quad:r}=e,l=K(e),o=Q(g),s=S(f),h=O+.02,i=F.half,c=$+F.deep;for(const t of V)r([t*g.half,f,0],[t*s,f,0],[t*s,f,h],[t*g.half,f,h],a.brick);o.slice(1).forEach(([t,p],n)=>{const[u,y]=o[n];r([u,f,y],[t,f,p],[t,f,h],[u,f,h],a.brick),r([u,f-.04,y],[t,f-.04,p],[t,$,p],[u,$,y],a.stone)});for(const t of V)r([t*g.half,f-.04,0],[t*g.half,$,0],[t*g.half,$,g.spring],[t*g.half,f-.04,g.spring],a.stone);const v=17,R=Q(g,v),w=Q(g,v,.2);for(let t=0;t<v;t++){const p=t===(v-1)/2,n=f-(p?.085:.055),u=(x,_,X)=>x.map((A,H)=>A+(_[H]-A)*X),y=p?.05:0,I=u(R[t],R[t+1],.03),m=u(R[t+1],R[t],.03),d=u(w[t+1],w[t],.03).map((x,_)=>_?x+y:x),E=u(w[t],w[t+1],.03).map((x,_)=>_?x+y:x),b=([x,_],X)=>[x,X,_],N=[0,1].map(x=>(I[x]+m[x]+d[x]+E[x])/4),B=x=>u(x,N,.07);r(...[I,m,d,E].map(x=>b(B(x),n)),a.stone),[[I,m],[m,d],[d,E],[E,I]].forEach(([x,_])=>{r(b(B(x),n),b(B(_),n),b(_,n+.012),b(x,n+.012),a.stone),r(b(x,n+.012),b(_,n+.012),b(_,f+.01),b(x,f+.01),a.stone)})}for(const t of V)for(let p=0;p<5;p++){const n=p%2?.24:.34,u=g.spring/5;l.block(t*(g.half+n/2),f-.02,(p+.5)*u,n,.07,u-.008,a.stone,.01)}for(const t of V){const p=g.half+.36,n=s-.02;l.block(t*(p+n)/2,f-.012,.16,n-p,.05,.32,a.stone,.012)}l.block(0,f+g.thick/2-.03,.006,2*g.half,g.thick+.1,.014,a.stone,.004);const U=Q(F,20);r([-i,$,0],[i,$,0],[i,c,0],[-i,c,0],a.screed);for(const t of V)r([t*i,$,0],[t*i,c,0],[t*i,c,F.spring],[t*i,$,F.spring],a.brick),l.block(t*(i-.02),($+c)/2,F.spring,.09,F.deep,.09,a.stone,.012);U.slice(1).forEach(([t,p],n)=>{const[u,y]=U[n];r([u,$,y],[t,$,p],[t,c,p],[u,c,y],a.barrel),r([u,c,0],[t,c,0],[t,c,p],[u,c,y],a.brick),r([u,$,Z(0,re(u))],[t,$,Z(0,re(t))],[t,$,p],[u,$,y],a.brick)})}function De(e){const{quad:r}=e,l=K(e),o=.6,s=se;r([-o,s,0],[o,s,0],[o,s,O],[-o,s,O],a.stone),l.block(0,s-.02,.17,2*o+.02,.1,.34,a.stone,.016),l.block(0,s-.015,.39,2*o,.07,.09,a.stone,.014),l.block(0,s-.02,O-.19,2*o,.08,.07,a.stone,.012),l.block(0,s-.05,O-.08,2*o+.05,.15,.13,a.stone,.016),l.block(0,s-.075,O+.02,2*o+.08,.21,.07,a.stone,.014),l.block(0,(s+1.35)/2,.002,.034,s-1.35,.007,a.brass,.002);const h=34,i=D(G),c=p=>{const n=p*z/(2*h);return[(k+.1+(f-k-.1)*M(n))/i,Re(k+.1+(f-k-.1)*M(n))]},v=[[-.1,0],[-.1,.09],[-.058,.145],[.058,.145],[.1,.09],[.1,0]],R=p=>{const[n,u]=[c(Z(0,p-1)),c(oe(h,p+1))],y=te(u[0]-n[0],u[1]-n[1]),[I,m]=c(p),d=[(u[1]-n[1])/y,-(u[0]-n[0])/y];return v.map(([E,b])=>[E,I+d[0]*b,m+d[1]*b])};for(let p=0;p<h;p++){const[n,u]=[R(p),R(p+1)];for(let y=0;y<5;y++)r(n[y],n[y+1],u[y+1],u[y],a.stone)}const w=s-.2,U=2.5,t=p=>p.map(([n,u,y])=>[n,U+u,y]);l.block(0,s-.012,U-.02,.17,.035,.3,a.brass,.01),l.limb([[0,s-.02,U-.14],[0,s-.12,U-.17],[0,w,U-.13]],[.014,.013,.016],a.brass,10),l.turned(0,w,t([[0,-.14],[.062,-.135],[.07,-.115],[.07,-.1],[.058,-.09]]),a.brass,26),l.turned(0,w,t([[.05,-.09],[.06,-.04],[.056,.03],[.034,.075],[0,.085]]),a.glow,26),l.turned(0,w,t([[0,.135],[.03,.125],[.078,.095],[.082,.088],[.03,.1]]),a.brass,26);for(let p=0;p<6;p++){const n=p*Be/6+.3;l.limb([[.068*M(n),w+.068*D(n),U-.1],[.073*M(n),w+.073*D(n),U],[.072*M(n),w+.072*D(n),U+.092]],[.0045,.0045,.0045],a.brass,5)}l.ring([0,w,U-.01],(p,n)=>[p,n,0],[0,0,1],.074,.004,a.brass,26,5)}function Me(e){const{quad:r}=e,l=K(e),o=f/D(G),s=5*G;r([-o-.1,j,0],[o+.1,j,0],[o+.1,j,q+.3],[-o-.1,j,q+.3],a.brick),l.block(0,j+.012,.16,2*o,.05,.32,a.stone,.012),l.block(0,j+.02,.34,2*o,.05,.05,a.stone,.012);for(const h of V){const i=(c,v)=>[h*(f*M(s)+c*D(s)),f*D(s)-c*M(s),v];r(i(-S(f),0),i(S(f),0),i(S(f),O+.02),i(-S(f),O+.02),a.brick)}}const{r:Y,shaft:L,tall:C,door:P}=ee;function Oe(e){const{rod:r,box:l}=e,{at:o,hoop:s,band:h,disc:i}=ae(e);h(0,.035,0,L+.07),s(.035,.022,0,L+.05),i(.012,L+.06,2),h(0,.05,1,L+.2),i(.008,L+.2,1,40);for(const c of[z-P,z/2,.55].flatMap(v=>[v,-v])){r(o(c,0),o(c,J),.026,0);const[v,R]=o(c,0);l(v,R,.09,.11,.11,.18,0),l(v,R,.21,.08,.08,.06,1)}for(const c of[3.6,6.4,8.4])s(c,.02,0),s(c+.09,.012,0);h(C,C+.1,0,L+.012),s(C,.02,0,L+.02),s(C+.1,.02,0,L+.02);for(const c of V){for(let v=0;v<9;v++){const R=c*(z-P)*v/9,w=c*(z-P)*(v+1)/9;r(o(R,.06),o(w,.92),.007,0),r(o(w,.06),o(R,.92),.007,0)}s(.92,.016,0,L,c>0?0:-z+P,c>0?z-P:0)}}const fe=e=>r=>{const{rod:l}=r,{at:o,hoop:s}=ae(r),h=L-.045,i=z,c=z+e*P,[v,R]=[oe(i,c),Z(i,c)];for(const w of[i+e*.02,c-e*.02])l(o(w,.05,h),o(w,C-.03,h),.016,0);for(const w of[.06,.92,1.02,C-.04])s(w,w===.06?.024:.013,0,h,v,R);for(let w=1;w<5;w++)l(o(i+e*.02,1.02,h),o(i+e*P*w/5,1.02+.62*M(z/2*(1-w/6)),h),.006,0);l(o(i+e*.07,1.06,h-.03),o(i+e*.07,1.4,h-.03),.013,0)};function Le(){const e=[],r=$e(e);return r(-z+P,z-P,.04,J,0),r(z-P,z+P,C+.1,J,0),[4,5].forEach((l,o)=>r(z,z+(o?P:-P),.06,C-.04,l,L-.045)),new Float32Array(e)}const Xe=`
uniform vec4 eye;
uniform float stature, lift;
uniform vec2 scale;
vec4 seen(vec3 p) {
  vec2 delta=p.xy-eye.xy;
  float z=dot(delta,eye.zw);
  return vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),p.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,le=`
layout(location=0) in vec4 point;
layout(location=1) in vec4 normal;
// place: the turn of the slice it is in, how far out it is set, and how high.
uniform vec4 place;
vec3 set(vec3 p) { return vec3(p.xy*mat2(place.x,place.y,-place.y,place.x),p.z); }`,me=`
uniform vec3 lamp, lampSide, lampUp, lampWay;
const float opens=1.52, near=.25, far=6.;
vec3 inBeam(vec3 p) { vec3 d=p-lamp; float z=dot(d,lampWay); return vec3(vec2(dot(d,lampSide),dot(d,lampUp))/(z*opens),z); }`,pe=[`#version 300 es
${le}
${me}
uniform vec4 tile;
void main() {
  vec3 at=inBeam(point.xyz*.001+vec3(0.,place.z,place.w));
  gl_Position=vec4((at.xy*tile.xy+tile.zw)*at.z,((at.z-near)/(far-near)*2.-1.)*at.z,at.z);
}`,`#version 300 es
precision mediump float;
void main() {}`],he=[`#version 300 es
${Xe}
${le}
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
precision highp float;
precision highp sampler2DShadow;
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
${me}
out vec4 color;
float hash(vec2 p) { vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f*=f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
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
  if (m==${a.brick}) { base=bricks(q,up); }
  else if (m==${a.vault}) { float a=acos(clamp((at.y-${T(k)})/${T(f-k)},0.,1.)); base=bricks(vec2(at.x+.05,a*${T((f-k+q-O)/2*1.12)}),up); }
  else if (m==${a.barrel}) { base=bricks(vec2(at.y,atan(at.x,at.z-(${T(F.spring+F.rise-(F.half**2+F.rise**2)/(2*F.rise))}))*${T((F.half**2+F.rise**2)/(2*F.rise))}),up); }
  else if (m==${a.stone}) { base=vec3(.560,.515,.450)*(.84+.24*cloudy(q*5.)+.10*noise(q*46.)); base*=1.-.10*smoothstep(.62,.80,noise(q*vec2(9.,21.)+5.)); gloss=.05; }
  else if (m==${a.paving}) {
    vec2 g=at.xy/vec2(.94,.60); float row=floor(g.y); g.x+=.5*mod(row,2.); vec2 id=floor(g), f=fract(g), w=fwidth(g);
    vec2 inn=vec2(smoothstep(.006-w.x*.5,.012+w.x,f.x)*smoothstep(.006-w.x*.5,.012+w.x,1.-f.x),smoothstep(.010-w.y*.5,.018+w.y,f.y)*smoothstep(.010-w.y*.5,.018+w.y,1.-f.y));
    float a=hash(id+3.);
    base=mix(vec3(.255,.258,.300),vec3(.360,.350,.365),a)*(.80+.36*cloudy(at.xy*3.1+id*7.))*(.94+.10*noise(at.xy*70.)); base=mix(vec3(.140,.130,.138),base,inn.x*inn.y); gloss=.34*(.6+.4*a); sharp=26.;
  }
  else if (m==${a.screed}) { base=vec3(.345,.325,.300)*(.74+.40*cloudy(at.xy*1.7)+.12*noise(at.xy*38.)); base*=1.-.16*smoothstep(.55,.75,noise(at.xy*vec2(1.3,5.)+2.)); }
  else if (m==${a.asphalt}) { base=vec3(.095,.097,.108)*(.78+.5*noise(at.xy*95.))*(.85+.3*cloudy(at.xy*2.)); }
  else if (m==${a.brass}) { base=vec3(.80,.62,.36); metal=.85; }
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
    vec2 p=at.xy-vec2(${T(ce.x)},${T($+ce.y)}); float a=atan(p.y,p.x), r=length(p/vec2(1.13,.79))/(1.+.07*sin(3.*a+.6)+.05*sin(5.*a+2.)+.03*sin(8.*a))+.022*(noise(at.xy*26.)-.5), w=fwidth(r);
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
  float ndv=max(0.,dot(n,view)), graze=pow(1.-min(1.,ndv),4.);
  // The light that comes from everywhere: least in the bays, in the corners and high in the shaft.
  float inside=smoothstep(${T(f-.1)},${T(f+1.1)},at.y), open=1.;
  if (m==${a.brick} || m==${a.stone} || m==${a.cloth} || m==${a.walnut}) open*=.62+.38*smoothstep(-.05,.55,at.z);
  if (m==${a.paving}) open*=.50+.50*(1.-smoothstep(${T(f-1)},${T(f+.05)},at.y))*smoothstep(1.0,1.9,length(world.xy));
  if (m==${a.vault}) open*=.55+.45*smoothstep(${T(k)},${T(k+1.6)},at.y);
  if (world.z>${T(q)}) open*=.22;
  if (m==${a.screed}) open*=.55+.45*(1.-smoothstep(${T(F.half-.7)},${T(F.half)},abs(at.x)))*(1.-smoothstep(${T($+F.deep-.8)},${T($+F.deep)},at.y));
  vec3 light=mix(vec3(.250,.205,.200),vec3(.330,.300,.345),n.z*.5+.5)*mix(1.,.60,inside)*open;
  // Whole slices are lit where they stand, so the lamps are weighed in the room's measure.
  vec3 N=vec3(n.xy*mat2(place.x,place.y,-place.y,place.x),n.z), V=vec3(view.xy*mat2(place.x,place.y,-place.y,place.x),view.z), shine=vec3(0.);
  for (int i=-2;i<3;i++) {
    float a=float(i)*${T(z/4)};
    vec3 d=vec3(sin(a)*${T(se-.2)},cos(a)*${T(se-.2)},2.50)-world; float f=dot(d,d); d*=inversesqrt(f);
    float k=1./(.42+f)*mix(1.,.10,inside);
    light+=vec3(1.,.69,.39)*k*2.05*max(0.,(dot(N,d)+wrap)/(1.+wrap)+.10);
    shine+=vec3(1.,.72,.44)*k*1.4*pow(max(0.,dot(N,normalize(d+V))),sharp);
  }
  { vec3 d=vec3(0.,0.,cab+2.15)-world; float f=dot(d,d); d*=inversesqrt(f); float k=smoothstep(-.35,.15,d.z+.55)/(.5+f)*(1.-inside); light+=vec3(1.,.76,.48)*k*1.9*max(0.,dot(N,d)*.8+.2); shine+=vec3(1.,.76,.48)*k*.8*pow(max(0.,dot(N,normalize(d+V))),sharp); }
  if (site>=0) {
    vec3 d=lamp-at; float f=dot(d,d); d*=inversesqrt(f);
    vec3 beam=inBeam(at+n*.012);
    float k=beam.z>near ? (1.-smoothstep(.45,1.,length(beam.xy)))/(.62+f)*step(${T(f-.02)},at.y) : 0.;
    if (k>.001) {
      k*=shaded(beam);
      light+=vec3(1.,.86,.66)*k*8.2*max(0.,(dot(n,d)+wrap)/(1.+wrap));
      shine+=vec3(1.,.90,.74)*k*4.2*pow(max(0.,dot(n,normalize(d+view))),sharp);
    }
    // The lamp's light comes back off the floor and the walls of its bay.
    light+=vec3(.36,.29,.22)*inside*(.55+.45*max(0.,-n.z))*1.05*open;
    if (site==3) {
      vec3 p=vec3(-.55,${T($+3.18)},2.1)-at; float g=dot(p,p); p*=inversesqrt(g);
      light+=vec3(1.,.16,.46)*(.18+.82*max(0.,dot(n,p)))*1.05/(.45+g)*inside;
      vec3 c=vec3(-1.1,${T($+3.18)},1.72)-at; float h=dot(c,c); c*=inversesqrt(h);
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
  rgb+=(given(r)*(.05+.75*graze)*.7+shine)*gloss*mix(.6,1.,open);
  if (m==${a.glow}) { float face=pow(ndv,.7); rgb=mix(vec3(1.,.62,.27),vec3(1.,.93,.76),face)*1.02; glow=.55*face; }
  // The lamps on the barriers glow and sink, each in its own time. Round the casino's sign the light runs along the bulbs.
  if (m==${a.bulb}) { float face=pow(ndv,.6), beat=at.y>${T($+1.8)} ? .5+.5*sin(clockTime*2.1-at.x*3.4+at.z*2.) : .5+.5*sin(clockTime*1.5+float(site)*1.9); rgb=mix(vec3(.98,.45,.12),vec3(1.,.90,.64),face)*mix(.62,1.,beat); glow=.42*face*mix(.35,1.,beat); }
  if (m==${a.pink}) { rgb=mix(vec3(1.,.12,.42),vec3(1.,.80,.88),pow(ndv,2.2)); glow=.62*(.93+.07*sin(clockTime*2.7)); }
  if (m==${a.cyan}) { rgb=mix(vec3(.05,.62,.95),vec3(.80,.98,1.),pow(ndv,2.2)); glow=.52; }
  color=vec4(rgb,glow);
}`];export const cellarSources=[he,pe];const ve=(e,r)=>[e[1]*r[2]-e[2]*r[1],e[2]*r[0]-e[0]*r[2],e[0]*r[1]-e[1]*r[0]],de=e=>{const r=te(...e);return e.map(l=>l/r)},Ie=ge.map(({at:e,toward:r})=>{const l=[e[0],e[1]+$,e[2]],o=de(r.map((h,i)=>h-e[i])),s=de(ve(o,[0,0,1]));return{from:l.map((h,i)=>h+o[i]*.05),way:o,side:s,up:ve(s,o)}}),ie=18,W=2048,Ce=[[.5,.5,-.5,-.5],[.5,.5,.5,-.5],[.5,.5,-.5,.5],[.5,.5,.5,.5]];export function cellarPass(e){const r=([m,d],E)=>{const b=be(e,m,d);return Object.fromEntries([["program",b],...E.map(N=>[N,e.getUniformLocation(b,N)])])},l=["lamp","lampSide","lampUp","lampWay","tile","place"],o=r(he,[...l,"eye","stature","lift","scale","cab","clockTime","site","fine","shadows"]),s=r(pe,l),h=e.getParameter(e.ARRAY_BUFFER_BINDING),i=m=>{const d=ue(m),E=e.createVertexArray();if(m===c)for(let b=3;b<d.length;b+=4)d[b]%=32,d[b]===13&&(d[b]=a.rose),d[b]===5&&(d[b]=a.glow);return e.bindVertexArray(E),[[d,4,e.FLOAT,!1],[we(d),4,e.BYTE,!0]].forEach(([b,N,B,x],_)=>{e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,b,e.STATIC_DRAW),e.enableVertexAttribArray(_),e.vertexAttribPointer(_,N,B,x,0,0)}),{made:E,corners:d.length/4}},c=m=>Ee({...m,...ae(m)}),v={slice:i(Pe),front:i(Se),post:i(De),rear:i(Me),cage:i(Oe),stands:i(m=>qe.forEach(d=>ye(m,d))),cab:i(c),left:i(fe(-1)),right:i(fe(1)),closed:i(Fe)},R=_e.map(i);e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,h);const w=xe(e,{program:null},{13:Ue}),U=Te(e,{program:null},Le());function t(m,{made:d,corners:E},b=0,N=0,B=0){e.uniform4f(m.place,D(b),M(b),N,B),e.bindVertexArray(d),e.drawArrays(e.TRIANGLES,0,E)}function p(m,d){const{from:E,way:b,side:N,up:B}=Ie[d];e.uniform3f(m.lamp,...E),e.uniform3f(m.lampWay,...b),e.uniform3f(m.lampSide,...N),e.uniform3f(m.lampUp,...B),e.uniform4f(m.tile,...Ce[d])}let n;function u(){n=e.createTexture(),e.activeTexture(e.TEXTURE0+ie),e.bindTexture(e.TEXTURE_2D,n),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT16,W,W);for(const[d,E]of[[e.TEXTURE_MIN_FILTER,e.LINEAR],[e.TEXTURE_MAG_FILTER,e.LINEAR],[e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE],[e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE],[e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE],[e.TEXTURE_COMPARE_FUNC,e.LEQUAL]])e.texParameteri(e.TEXTURE_2D,d,E);const m=e.createFramebuffer();e.bindFramebuffer(e.FRAMEBUFFER,m),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,n,0),e.viewport(0,0,W,W),e.clear(e.DEPTH_BUFFER_BIT),e.useProgram(s.program),e.enable(e.SCISSOR_TEST),R.forEach((d,E)=>{e.scissor(E%2*W/2,(E>>1)*W/2,W/2,W/2),p(s,E),t(s,d,0,$),t(s,v.closed,0,f)}),e.disable(e.SCISSOR_TEST),e.bindFramebuffer(e.FRAMEBUFFER,null),e.deleteFramebuffer(m),e.activeTexture(e.TEXTURE0)}const y={cab:0,doors:1};function I({camera:m,zoom:d,lift:E,time:b},N){e.useProgram(o.program),e.uniform4f(o.eye,...m.slice(0,4)),e.uniform1f(o.stature,m[4]),e.uniform1f(o.lift,E),e.uniform2f(o.scale,...d),e.uniform1f(o.cab,y.cab),e.uniform1f(o.clockTime,b),e.uniform1i(o.fine,+N),e.uniform1i(o.shadows,ie),e.activeTexture(e.TEXTURE0+ie),e.bindTexture(e.TEXTURE_2D,n),e.activeTexture(e.TEXTURE0),e.uniform1i(o.site,-1);const B=Math.atan2(m[2],m[3]),x=Math.atan(1/d[0])+.55,_=A=>D(A-B)>D(oe(z,x+z/8));for(let A=0;A<8;A++)t(o,v.slice,(2*A-3)*G);for(let A=-2;A<3;A++)t(o,v.post,A*z/4);t(o,v.rear),t(o,v.stands),t(o,v.cage,0,-Y),t(o,v.cab,0,-Y,y.cab);const X=y.doors*(P+.03);t(o,v.left,X,-Y),t(o,v.right,-X,-Y),Ae.forEach(({turn:A},H)=>{!_(A)&&te(m[0],m[1])<f-2.6||(e.uniform1i(o.site,H),p(o,H),t(o,v.front,A),t(o,v.closed,A,f),t(o,R[H],A,$))})}return{state:y,sheen:0,draw(m,d,E){n||u(),e.bindFramebuffer(e.FRAMEBUFFER,d),e.viewport(0,0,m.w,m.h),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.disable(e.BLEND),I(m,E),w.draw(m),e.enable(e.BLEND),e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE),e.depthMask(!1);const[b,N,B,x,_]=m.camera,X=M(ee.turn),A=D(ee.turn);U([...ke(b,N+Y),B*A+x*X,x*A-B*X,_],m.zoom,m.lift,[y.cab,0,y.doors]),e.depthMask(!0),e.disable(e.BLEND),e.bindVertexArray(null),e.activeTexture(e.TEXTURE0)}}}
