import{compile as Ee}from"./render-passes.js?v=4662126ad3";import{meshed as Te}from"./rooms.js?v=4b9768cf90";import{creased as $e,faces as ze}from"./surfaces.js?v=6ae514c871";import{joiner as ae,panelStand as Re}from"./casework.js?v=7530d751fd";import{printPass as ke}from"./prints.js?v=74f146ea79";import{lift as oe,turned as te,cabin as _e,liftPass as Ae,paned as ge,byLift as Fe}from"./lift.js?v=9a9f746dbf";import{cellar as qe,arch as D,bay as z,vaultAt as Ue,archAt as fe,openingAt as le,sites as me}from"./undercroft.js?v=5f71d05963";import{pieces as Ne,closed as Be,island as pe,lamps as Se,stuff as a}from"./worksites.js?v=77d9702e68";import{boards as Pe,stands as De,noticeBack as Oe}from"./siteboards.js?v=880ff0deb5";import{gateway as Me,courses as Ie,collarRound as Le}from"./foundations.js?v=d51d27d58b";import{field as Q}from"./inlays.js?v=43e1682ab5";import{librarySource as Xe,made as se}from"./materials.js?v=54bcc9dbd9";const{sin:B,cos:U,tan:Ce,PI:T,min:ie,max:Z,hypot:re}=Math,We=T*2,V=[-1,1],b=e=>e.toFixed(4),{wall:l,eighth:j,south:C,spring:O,crown:A,well:x,pier:ne}=qe,F=e=>e*Ce(j),u=l+D.thick,J=9.6,H=se("ivory"),K={wide:1.12,deep:.81,from:Q.to-3*.81},de=Array.from({length:29},(e,m)=>{const i=m*T/56;return[x+(l-x)*B(i),O+(A-O)*U(i)]});function Ve({quad:e,tri:m}){m([0,0,0],[-F(l),l,0],[F(l),l,0],a.paving),de.slice(1).forEach(([s,p],n)=>{const[c,r]=de[n];e([-F(c),c,r],[F(c),c,r],[F(s),s,p],[-F(s),s,p],a.vault)});const i=(s,p)=>[[-F(s),s,p],[F(s),s,p]],o=(s,p,n,c,r)=>{const[R,t]=i(s,p),[E,y]=i(n,c);e(R,t,y,E,r)};o(x,A+.1,x,J,a.brick);for(const[s,p,n,c]of[[x,A+.1,x,A-.16],[x,A-.16,x+.05,A-.2],[x+.05,A-.2,x+.24,A-.2],[x+.24,A-.2,x+.28,A-.15],[x+.28,A-.15,x+.28,A+.02]])o(s,p,n,c,H)}const je=e=>m=>{const{quad:i}=m,o=ae(m),s=fe(D),p=F(l),n=O+.02,c=z.half,r=u+z.deep;for(const t of V)i([t*D.half,l,0],[t*p,l,0],[t*p,l,n],[t*D.half,l,n],a.brick);s.slice(1).forEach(([t,E],y)=>{const[h,d]=s[y];i([h,l,d],[t,l,E],[t,l,n],[h,l,n],a.brick),i([h,l-.04,d],[t,l-.04,E],[t,u,E],[h,u,d],a.stone)});for(const t of V)i([t*D.half,l-.04,0],[t*D.half,u,0],[t*D.half,u,D.spring],[t*D.half,l-.04,D.spring],a.stone);Me(m,e);const R=fe(z,20);i([-c,u,0],[c,u,0],[c,r,0],[-c,r,0],a.screed);for(const t of V)i([t*c,u,0],[t*c,r,0],[t*c,r,z.spring],[t*c,u,z.spring],a.brick),o.block(t*(c-.02),(u+r)/2,z.spring,.09,z.deep,.09,a.stone,.012);R.slice(1).forEach(([t,E],y)=>{const[h,d]=R[y];i([h,u,d],[t,u,E],[t,r,E],[h,r,d],a.barrel),i([h,r,0],[t,r,0],[t,r,E],[h,r,d],a.brick),i([h,u,Z(0,le(h))],[t,u,Z(0,le(t))],[t,u,E],[h,u,d],a.brick)})};function He(e){const{quad:m}=e,i=ae(e),o=.6,s=ne;Ie(e,o),i.block(0,s-.02,O-.19,2*o,.1,.07,se("bronze"),.012),i.block(0,s-.05,O-.08,2*o+.05,.15,.13,H,.016),i.block(0,s-.075,O+.02,2*o+.08,.21,.07,H,.014),i.block(0,(s+1.35)/2,.002,.034,s-1.35,.007,a.brass,.002);const p=34,n=U(j),c=h=>{const d=h*T/(2*p);return[(x+.1+(l-x-.1)*B(d))/n,Ue(x+.1+(l-x-.1)*B(d))]},r=[[-.1,0],[-.1,.09],[-.058,.145],[.058,.145],[.1,.09],[.1,0]],R=h=>{const[d,N]=[c(Z(0,h-1)),c(ie(p,h+1))],k=re(N[0]-d[0],N[1]-d[1]),[ee,f]=c(h),v=[(N[1]-d[1])/k,-(N[0]-d[0])/k];return r.map(([$,w])=>[$,ee+v[0]*w,f+v[1]*w])};for(let h=0;h<p;h++){const[d,N]=[R(h),R(h+1)];for(let k=0;k<5;k++)m(d[k],d[k+1],N[k+1],N[k],H)}const t=s-.2,E=2.5,y=h=>h.map(([d,N,k])=>[d,E+N,k]);i.block(0,s-.012,E-.02,.17,.035,.3,a.brass,.01),i.limb([[0,s-.02,E-.14],[0,s-.12,E-.17],[0,t,E-.13]],[.014,.013,.016],a.brass,10),i.turned(0,t,y([[0,-.14],[.062,-.135],[.07,-.115],[.07,-.1],[.058,-.09]]),a.brass,26),i.turned(0,t,y([[.05,-.09],[.06,-.04],[.056,.03],[.034,.075],[0,.085]]),a.glow,26),i.turned(0,t,y([[0,.135],[.03,.125],[.078,.095],[.082,.088],[.03,.1]]),a.brass,26);for(let h=0;h<6;h++){const d=h*We/6+.3;i.limb([[.068*B(d),t+.068*U(d),E-.1],[.073*B(d),t+.073*U(d),E],[.072*B(d),t+.072*U(d),E+.092]],[.0045,.0045,.0045],a.brass,5)}i.ring([0,t,E-.01],(h,d)=>[h,d,0],[0,0,1],.074,.004,a.brass,26,5)}function Ge(e){const{quad:m}=e,i=ae(e),o=l/U(j),s=5*j;m([-o-.1,C,0],[o+.1,C,0],[o+.1,C,A+.3],[-o-.1,C,A+.3],a.brick),i.block(0,C+.012,.16,2*o,.05,.32,se("verde",2),.012),i.block(0,C+.02,.345,2*o,.06,.05,H,.012);for(const p of V){const n=(c,r)=>[p*(l*B(s)+c*U(s)),l*U(s)-c*B(s),r];m(n(-F(l),0),n(F(l),0),n(F(l),O+.02),n(-F(l),O+.02),a.brick)}}const{r:G,shaft:S,tall:M,door:g}=oe;function Ye(e){const{rod:m,box:i}=e,{at:o,hoop:s,band:p,disc:n}=te(e);p(0,.035,0,S+.07),s(.035,.022,0,S+.05),n(.012,S+.06,2),p(0,.05,1,S+.2),n(.008,S+.2,1,40);for(const c of[T-g,T/2,.55].flatMap(r=>[r,-r])){m(o(c,0),o(c,J),.026,0);const[r,R]=o(c,0);i(r,R,.09,.11,.11,.18,0),i(r,R,.21,.08,.08,.06,1)}for(const c of[3.6,6.4,8.4])s(c,.02,0),s(c+.09,.012,0);p(M,M+.1,0,S+.012),s(M,.02,0,S+.02),s(M+.1,.02,0,S+.02);for(const c of V){for(let r=0;r<9;r++){const R=c*(T-g)*r/9,t=c*(T-g)*(r+1)/9;m(o(R,.06),o(t,.92),.007,0),m(o(t,.06),o(R,.92),.007,0)}s(.92,.016,0,S,c>0?0:-T+g,c>0?T-g:0)}}const he=e=>m=>{const{rod:i}=m,{at:o,hoop:s}=te(m),p=S-.045,n=T,c=T+e*g,[r,R]=[ie(n,c),Z(n,c)];for(const t of[n+e*.02,c-e*.02])i(o(t,.05,p),o(t,M-.03,p),.016,0);for(const t of[.06,.92,1.02,M-.04])s(t,t===.06?.024:.013,0,p,r,R);for(let t=1;t<5;t++)i(o(n+e*.02,1.02,p),o(n+e*g*t/5,1.02+.62*B(T/2*(1-t/6)),p),.006,0);i(o(n+e*.07,1.06,p-.03),o(n+e*.07,1.4,p-.03),.013,0)};function Qe(){const e=[],m=ge(e);return m(-T+g,T-g,.04,J,0),m(T-g,T+g,M+.1,J,0),[4,5].forEach((i,o)=>m(T,T+(o?g:-g),.06,M-.04,i,S-.045)),new Float32Array(e)}const Ze=`
uniform vec4 eye;
uniform float stature, lift;
uniform vec2 scale;
vec4 seen(vec3 p) {
  vec2 delta=p.xy-eye.xy;
  float z=dot(delta,eye.zw);
  return vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),p.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,ve=`
layout(location=0) in vec4 point;
layout(location=1) in vec4 normal;
// place: the turn of the slice it is in, how far out it is set, and how high.
uniform vec4 place;
vec3 set(vec3 p) { return vec3(p.xy*mat2(place.x,place.y,-place.y,place.x),p.z); }`,be=`
uniform vec3 lamp, lampSide, lampUp, lampWay;
const float opens=1.52, near=.25, far=6.;
vec3 inBeam(vec3 p) { vec3 d=p-lamp; float z=dot(d,lampWay); return vec3(vec2(dot(d,lampSide),dot(d,lampUp))/(z*opens),z); }`,ue=[`#version 300 es
${ve}
${be}
uniform vec4 tile;
void main() {
  vec3 at=inBeam(point.xyz*.001+vec3(0.,place.z,place.w));
  gl_Position=vec4((at.xy*tile.xy+tile.zw)*at.z,((at.z-near)/(far-near)*2.-1.)*at.z,at.z);
}`,`#version 300 es
precision mediump float;
void main() {}`],we=[`#version 300 es
${Ze}
${ve}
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
${be}
out vec4 color;
float hash(vec2 p) { vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f*=f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
${ze}
${Xe}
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
  if (m>=256) {
    int id=(m-256)&15;
    base=quarried(id,(m-256)>>4,q,flatN,wide,n);
    // Under these lamps the beds of the travertine would look like the grain of a plank.
    if (id==IVORY) base=mix(base,vec3(.700,.590,.465),.55);
    // A metal that lies in the floor has only the dark vault to mirror, so it shows more of its own colour.
    metal=metals[id] ? mix(.85,.58,smoothstep(.7,.95,n.z)) : 0.; sharp=finishes[id].y; gloss=metals[id] ? 0. : finishes[id].z*.9;
  }
  else if (m>=64) {
    // Ivory as it was broken from the rock: the grain stands out in lumps and chisel marks.
    vec2 at_=q+float(m)*.37; vec4 broad=texture(grains,at_*.31), fine=texture(grains,at_*1.7);
    base=vec3(.690,.585,.460)*(.62+.50*broad.r+.22*fine.r)*(1.-.30*smoothstep(.62,.9,fine.b));
    n=relief(n,flatN,at_,1.15,vec4(.7,.5,.3,0.),1.05,wide);
  }
  else if (m==${a.brick}) { base=bricks(q,up); }
  else if (m==${a.vault}) { float a=acos(clamp((at.y-${b(x)})/${b(l-x)},0.,1.)); base=bricks(vec2(at.x+.05,a*${b((l-x+A-O)/2*1.12)}),up); }
  else if (m==${a.barrel}) { base=bricks(vec2(at.y,atan(at.x,at.z-(${b(z.spring+z.rise-(z.half**2+z.rise**2)/(2*z.rise))}))*${b((z.half**2+z.rise**2)/(2*z.rise))}),up); }
  else if (m==${a.stone}) { base=vec3(.560,.515,.450)*(.84+.24*cloudy(q*5.)+.10*noise(q*46.)); base*=1.-.10*smoothstep(.62,.80,noise(q*vec2(9.,21.)+5.)); gloss=.05; }
  else if (m==${a.paving}) {
    // Honed slate in courses round the lift, every one laid from the middle of its side outward. Where a hall's pattern is let in
    // (foundations.js) the stone is whole.
    const vec2 size=vec2(${b(K.wide)},${b(K.deep)});
    vec2 g=at.xy/size+vec2(0.,${b(-K.from/K.deep)}); float row=floor(g.y); g.x+=.5*mod(row,2.); vec2 id=floor(g), f=fract(g);
    vec2 off=min(f,1.-f)*size;
    bool whole=world.y>0. && abs(at.x)<${b(Q.half+.06)} && at.y>${b(Q.from-.05)} && at.y<${b(Q.to+.05)};
    float a=whole ? .5 : hash(abs(id+vec2(.5*mod(row,2.),0.))*vec2(1.,3.)+3.), line=whole ? 0. : (1.-smoothstep(.0022,.0022+max(wide,.0012),min(off.x,off.y)))*min(1.,.006/wide);
    base=quarried(SLATE,whole ? 2 : int(a*9.99),at.xy,flatN,wide,n)*vec3(1.55,1.50,1.62)*(.86+.28*a);
    base*=1.-.55*line; gloss=.55; sharp=60.;
  }
  else if (m==${a.screed}) { base=vec3(.345,.325,.300)*(.74+.40*cloudy(at.xy*1.7)+.12*noise(at.xy*38.)); base*=1.-.16*smoothstep(.55,.75,noise(at.xy*vec2(1.3,5.)+2.)); }
  else if (m==${a.asphalt}) { base=vec3(.095,.097,.108)*(.78+.5*noise(at.xy*95.))*(.85+.3*cloudy(at.xy*2.)); }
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
    vec2 p=at.xy-vec2(${b(pe.x)},${b(u+pe.y)}); float a=atan(p.y,p.x), r=length(p/vec2(1.13,.79))/(1.+.07*sin(3.*a+.6)+.05*sin(5.*a+2.)+.03*sin(8.*a))+.022*(noise(at.xy*26.)-.5), w=fwidth(r);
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
  float inside=smoothstep(${b(l-.1)},${b(l+1.1)},at.y), open=1.;
  if (m==${a.brick} || m==${a.stone} || m==${a.cloth} || m==${a.walnut}) open*=.62+.38*smoothstep(-.05,.55,at.z);
  if (m==${a.paving}) open*=.50+.50*(1.-smoothstep(${b(l-1)},${b(l+.05)},at.y))*smoothstep(1.0,1.9,length(world.xy));
  if (m==${a.vault}) open*=.55+.45*smoothstep(${b(x)},${b(x+1.6)},at.y);
  if (world.z>${b(A)}) open*=.22;
  if (m==${a.screed}) open*=.55+.45*(1.-smoothstep(${b(z.half-.7)},${b(z.half)},abs(at.x)))*(1.-smoothstep(${b(u+z.deep-.8)},${b(u+z.deep)},at.y));
  vec3 light=mix(vec3(.310,.262,.252),vec3(.400,.368,.410),n.z*.5+.5)*mix(1.,.60,inside)*open;
  // Whole slices are lit where they stand, so the lamps are weighed in the room's measure.
  vec3 N=vec3(n.xy*mat2(place.x,place.y,-place.y,place.x),n.z), V=vec3(view.xy*mat2(place.x,place.y,-place.y,place.x),view.z), shine=vec3(0.);
  for (int i=-2;i<3;i++) {
    float a=float(i)*${b(T/4)};
    vec3 d=vec3(sin(a)*${b(ne-.2)},cos(a)*${b(ne-.2)},2.50)-world; float f=dot(d,d); d*=inversesqrt(f);
    float k=1./(.42+f)*mix(1.,.10,inside);
    light+=vec3(1.,.69,.39)*k*2.05*max(0.,(dot(N,d)+wrap)/(1.+wrap)+.10);
    shine+=vec3(1.,.72,.44)*k*1.4*pow(max(0.,dot(N,normalize(d+V))),sharp);
  }
  { vec3 d=vec3(0.,0.,cab+2.15)-world; float f=dot(d,d); d*=inversesqrt(f); float k=smoothstep(-.35,.15,d.z+.55)/(.5+f)*(1.-inside); light+=vec3(1.,.76,.48)*k*1.9*max(0.,dot(N,d)*.8+.2); shine+=vec3(1.,.76,.48)*k*.8*pow(max(0.,dot(N,normalize(d+V))),sharp); }
  if (site>=0) {
    vec3 d=lamp-at; float f=dot(d,d); d*=inversesqrt(f);
    vec3 beam=inBeam(at+n*.012);
    float k=beam.z>near ? (1.-smoothstep(.45,1.,length(beam.xy)))/(.62+f)*step(${b(l-.02)},at.y) : 0.;
    if (k>.001) {
      k*=shaded(beam);
      light+=vec3(1.,.86,.66)*k*8.2*max(0.,(dot(n,d)+wrap)/(1.+wrap));
      shine+=vec3(1.,.90,.74)*k*4.2*pow(max(0.,dot(n,normalize(d+view))),sharp);
    }
    // The lamp's light comes back off the floor and the walls of its bay.
    light+=vec3(.36,.29,.22)*inside*(.55+.45*max(0.,-n.z))*1.05*open;
    if (site==3) {
      vec3 p=vec3(-.55,${b(u+3.18)},2.1)-at; float g=dot(p,p); p*=inversesqrt(g);
      light+=vec3(1.,.16,.46)*(.18+.82*max(0.,dot(n,p)))*1.05/(.45+g)*inside;
      vec3 c=vec3(-1.1,${b(u+3.18)},1.72)-at; float h=dot(c,c); c*=inversesqrt(h);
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
  if (m==${a.bulb}) { float face=pow(ndv,.6), beat=at.y>${b(u+1.8)} ? .5+.5*sin(clockTime*2.1-at.x*3.4+at.z*2.) : .5+.5*sin(clockTime*1.5+float(site)*1.9); rgb=mix(vec3(.98,.45,.12),vec3(1.,.90,.64),face)*mix(.62,1.,beat); glow=.42*face*mix(.35,1.,beat); }
  if (m==${a.pink}) { rgb=mix(vec3(1.,.12,.42),vec3(1.,.80,.88),pow(ndv,2.2)); glow=.62*(.93+.07*sin(clockTime*2.7)); }
  if (m==${a.cyan}) { rgb=mix(vec3(.05,.62,.95),vec3(.80,.98,1.),pow(ndv,2.2)); glow=.52; }
  color=vec4(rgb,glow);
}`];export const cellarSources=[we,ue];const ye=(e,m)=>[e[1]*m[2]-e[2]*m[1],e[2]*m[0]-e[0]*m[2],e[0]*m[1]-e[1]*m[0]],xe=e=>{const m=re(...e);return e.map(i=>i/m)},Je=Se.map(({at:e,toward:m})=>{const i=[e[0],e[1]+u,e[2]],o=xe(m.map((p,n)=>p-e[n])),s=xe(ye(o,[0,0,1]));return{from:i.map((p,n)=>p+o[n]*.05),way:o,side:s,up:ye(s,o)}}),ce=18,I=2048,Ke=[[.5,.5,-.5,-.5],[.5,.5,.5,-.5],[.5,.5,-.5,.5],[.5,.5,.5,.5]];export function cellarPass(e){const m=([f,v],$)=>{const w=Ee(e,f,v);return Object.fromEntries([["program",w],...$.map(q=>[q,e.getUniformLocation(w,q)])])},i=["lamp","lampSide","lampUp","lampWay","tile","place"],o=m(we,[...i,"eye","stature","lift","scale","cab","clockTime","site","fine","shadows","grains"]),s=m(ue,i),p=e.getParameter(e.ARRAY_BUFFER_BINDING),n=f=>{const v=Te(f),$=e.createVertexArray();if(f===c)for(let w=3;w<v.length;w+=4)v[w]%=32,v[w]===13&&(v[w]=a.rose),v[w]===5&&(v[w]=a.glow);return e.bindVertexArray($),[[v,4,e.FLOAT,!1],[$e(v),4,e.BYTE,!0]].forEach(([w,q,P,L],X)=>{e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,w,e.STATIC_DRAW),e.enableVertexAttribArray(X),e.vertexAttribPointer(X,q,P,L,0,0)}),{made:$,corners:v.length/4}},c=f=>_e({...f,...te(f)}),r={slice:n(Ve),fronts:me.map((f,v)=>n(je(v))),post:n(He),rear:n(Ge),cage:n(Ye),stands:n(f=>{De.forEach(v=>Re(f,v)),Oe(f),Le(f)}),cab:n(c),left:n(he(-1)),right:n(he(1)),closed:n(Be)},R=Ne.map(n);e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,p);const t=ke(e,{program:null},{13:Pe}),E=Ae(e,{program:null},Qe());function y(f,{made:v,corners:$},w=0,q=0,P=0){e.uniform4f(f.place,U(w),B(w),q,P),e.bindVertexArray(v),e.drawArrays(e.TRIANGLES,0,$)}function h(f,v){const{from:$,way:w,side:q,up:P}=Je[v];e.uniform3f(f.lamp,...$),e.uniform3f(f.lampWay,...w),e.uniform3f(f.lampSide,...q),e.uniform3f(f.lampUp,...P),e.uniform4f(f.tile,...Ke[v])}let d;function N(){d=e.createTexture(),e.activeTexture(e.TEXTURE0+ce),e.bindTexture(e.TEXTURE_2D,d),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT16,I,I);for(const[v,$]of[[e.TEXTURE_MIN_FILTER,e.LINEAR],[e.TEXTURE_MAG_FILTER,e.LINEAR],[e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE],[e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE],[e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE],[e.TEXTURE_COMPARE_FUNC,e.LEQUAL]])e.texParameteri(e.TEXTURE_2D,v,$);const f=e.createFramebuffer();e.bindFramebuffer(e.FRAMEBUFFER,f),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,d,0),e.viewport(0,0,I,I),e.clear(e.DEPTH_BUFFER_BIT),e.useProgram(s.program),e.enable(e.SCISSOR_TEST),R.forEach((v,$)=>{e.scissor($%2*I/2,($>>1)*I/2,I/2,I/2),h(s,$),y(s,v,0,u),y(s,r.closed,0,l)}),e.disable(e.SCISSOR_TEST),e.bindFramebuffer(e.FRAMEBUFFER,null),e.deleteFramebuffer(f),e.activeTexture(e.TEXTURE0)}const k={cab:0,doors:1};function ee({camera:f,zoom:v,lift:$,time:w},q){e.useProgram(o.program),e.uniform4f(o.eye,...f.slice(0,4)),e.uniform1f(o.stature,f[4]),e.uniform1f(o.lift,$),e.uniform2f(o.scale,...v),e.uniform1f(o.cab,k.cab),e.uniform1f(o.clockTime,w),e.uniform1i(o.fine,+q),e.uniform1i(o.shadows,ce),e.uniform1i(o.grains,5),e.activeTexture(e.TEXTURE0+ce),e.bindTexture(e.TEXTURE_2D,d),e.activeTexture(e.TEXTURE0),e.uniform1i(o.site,-1);const P=Math.atan2(f[2],f[3]),L=Math.atan(1/v[0])+.55,X=_=>U(_-P)>U(ie(T,L+T/8));for(let _=0;_<8;_++)y(o,r.slice,(2*_-3)*j);for(let _=-2;_<3;_++)y(o,r.post,_*T/4);y(o,r.rear),y(o,r.stands),y(o,r.cage,0,-G),y(o,r.cab,0,-G,k.cab);const W=k.doors*(g+.03);y(o,r.left,W,-G),y(o,r.right,-W,-G),me.forEach(({turn:_},Y)=>{!X(_)&&re(f[0],f[1])<l-2.6||(e.uniform1i(o.site,Y),h(o,Y),y(o,r.fronts[Y],_),y(o,r.closed,_,l),y(o,R[Y],_,u))})}return{state:k,sheen:.42,draw(f,v,$){d||N(),e.bindFramebuffer(e.FRAMEBUFFER,v),e.viewport(0,0,f.w,f.h),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.disable(e.BLEND),ee(f,$),t.draw(f),e.enable(e.BLEND),e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE),e.depthMask(!1);const[w,q,P,L,X]=f.camera,W=B(oe.turn),_=U(oe.turn);E([...Fe(w,q+G),P*_+L*W,L*_-P*W,X],f.zoom,f.lift,[k.cab,0,k.doors]),e.depthMask(!0),e.disable(e.BLEND),e.bindVertexArray(null),e.activeTexture(e.TEXTURE0)}}}
