import{compile as Te}from"./render-passes.js?v=c0db2028b4";import{firmament as O}from"./firmament.js?v=23f184e55d";import*as r from"./portico.js?v=e3840f32d8";import{stonework as S}from"./stonework.js?v=7bf25b3520";import{inscribed as Re,engraved as _e,bands as I}from"./carving.js?v=61b04083b4";import{pathSheet as Ae}from"./inlays.js?v=9bcbe17682";import{entrance as y}from"./bays.js?v=1ee287537c";import{lustreMesh as ie,plainFrom as ze,lustreSources as $e,candles as ke}from"./lustre.js?v=83641ee6d7";import{pool as Ie,sheet as Fe,lowered as De,southernmost as Le}from"./basin.js?v=3817cf2515";import{runs as ge,before as Ue}from"./afar.js?v=5f85061b6f";import{clipped as Ne,leafSources as qe,leafMesh as Be,leafUnit as ne,reliefUnit as se}from"./leafage.js?v=2efeec1c1a";const{max:ce,min:le,exp:Pe}=Math;export const lightUnit=23,namingUnit=24,insideUnit=25,pathwayUnit=28,plaqueUnit=27,grownUnit=12,mirroredUnit=29;const a=c=>"("+Number(c).toFixed(4)+")",l=(...c)=>"("+c.map(d=>"m=="+d).join(" || ")+")",v=`#version 300 es
precision highp float;
precision highp int;
uniform vec4 eye;
uniform float stature, lift, clockTime, open, portrait;
uniform vec2 scale, extent;`,F=`
vec4 lensed(vec3 p) {
  vec3 q=p-vec3(eye.xy,stature);
  float z=dot(q.xy,eye.zw);
  return vec4(vec2(dot(q.xy,vec2(eye.w,-eye.z)),q.z)*scale+vec2(0.,lift*z),z*1.002-.2,z);
}`,V=`
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54); }
float noise(vec2 p) {
  vec2 f=fract(p), i=floor(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}`,Oe=`${v}
layout(location=0) in vec3 at;
layout(location=1) in vec4 normal;
layout(location=2) in float kind;
layout(location=3) in float along_;
uniform highp sampler2D daylight;
uniform int half_;
out vec3 world, facing, lamps, towards;
out float sky, along, sunk, inset;
flat out int m;
${F}
void main() {
  m=int(kind+.5); along=along_; sunk=normal.w;
  int k=gl_VertexID, third=k/3;
  // The lamps' light on this corner, where it comes from, and the corner's share of the sky (make-entrance.mjs).
  vec3 c=texelFetch(daylight,ivec2(k%512,k/512),0).rgb;
  lamps=c*c*3.;
  towards=texelFetch(daylight,ivec2(k%512,half_+k/512),0).rgb*2.-1.;
  sky=texelFetch(daylight,ivec2(third%512,2*half_+third/512),0)[k%3];
  world=at; facing=normal.xyz;
  // How deep in its frame a panel of the doors lies.
  inset=clamp((at.y-${a(r.door.y+.42-.07)})/.07,0.,1.);
  if (${l(r.leftDoor,r.rightDoor,r.leftGrille,r.rightGrille)}) {
    // The leaves turn inward on their hinges.
    float s=${l(r.leftDoor,r.leftGrille)} ? -1. : 1., a=-s*open*1.52;
    vec2 hinge=vec2(s*${a(r.door.half)},${a(r.door.y+.52)}), q=at.xy-hinge;
    mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
    world.xy=hinge+r*q; facing.xy=r*normal.xy; towards.xy=r*towards.xy;
  }
  // The pools' picture of the building leaves out what stands in the court.
  gl_Position=portrait>.5 && at.y<${a(Le)} ? vec4(2.,2.,2.,1.) : lensed(world);
}`,Se=`${v}
uniform sampler2D grains, naming, plaque_, inside_;
in vec3 world, facing, lamps, towards;
in float sky, along, sunk, inset;
flat in int m;
out vec4 color;
${V}`,G=`
vec3 shown(vec3 c) { c*=.94; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(.4545)); }
// The hall seen through the doors: its own picture, on a ball about its middle.
vec3 hallSeen(vec3 d, float soft) {
  vec3 c=vec3(0.,${a(r.door.y+r.door.deep+8.4)},${a(r.podium+1.75)}), o=world-c;
  float b=dot(o,d), t=-b+sqrt(max(0.,b*b-dot(o,o)+81.));
  vec3 s=normalize(o+d*t);
  return textureLod(inside_,vec2(.5+atan(s.x,s.y)*.1591549,.5-asin(clamp(s.z,-1.,1.))*.3183099),soft).rgb;
}
`,Ve=`#define NO_GRILLE
#define PATHWAY
${S}
// The stone and metal of the register.
vec3 worked(vec3 view, vec3 n, vec3 from, vec3 light, vec3 low, float wide, inout float glow) {
  Place at=placed(m,world,n,along,sunk,wide);
  vec3 t=n, base=quarried(at.id,at.cut,at.p,abs(n),wide,t)*at.tone;
  if (at.inlaid>0.) { vec3 flat_=n; base=mix(base,quarried(IVORY,1,at.p,abs(n),wide,flat_)*1.05,at.inlaid); }
  // The edges of a block are worn round, along the wall and up it.
  if (abs(at.lean.x)+abs(at.lean.y)>0.) t=normalize(t+normalize(vec3(-n.y,n.x,1e-5))*at.lean.x*.7+vec3(0.,0.,at.lean.y*.7));
  light*=tilted(n,t,from)*(1.-.58*at.joint);
  // Rain and dust settle where nothing shelters the stone.
  if (at.id==IVORY && abs(n.z)<.7) base*=1.-.14*smoothstep(-.6,.8,sin(along*2.3+sin(along*5.1+world.z*.4)))*smoothstep(.1,.5,sky);
  vec2 sheen=finishes[at.id].yz;
  // Out of doors bronze is left to darken.
  if (at.id==BRONZE) base*=.64;
  if (at.id==GILT) glow=.08*min(1.,max(light.r,light.g));
  if (${l(r.leftDoor,r.rightDoor)}) base*=mix(1.10,.62,inset);
  vec3 rgb=metals[at.id] ? metal(base,view,t,from,light,low,sheen) : polished(base,view,t,from,light,low,sheen);
  // Light goes a little way into travertine: its shadows are never cold.
  if (at.id==IVORY) rgb+=base*vec3(.012,.007,.004);
  if (at.line>0.) rgb=mix(rgb,metal(grounds[BRONZE]*1.15,view,n,from,light,low,vec2(40.,.5)),at.line*.9);
  // It rained earlier: the court's stone is dark and shines where it lies low.
  if (${l(r.paving)} && world.z<1.9) {
    float wet=smoothstep(.40,.72,soft(world.xy*.45)), graze=pow(1.-clamp(-dot(view,n),0.,1.),4.);
    rgb=rgb*(1.-.28*wet)+(low*.55+light*vec3(.10,.09,.08))*graze*(.25+.75*wet)*.5;
  }
  return rgb;
}
`,Ge=`
${S}
// Lit rooms behind glass. Bronze bars hold the panes, and the room lies some way behind them, so it moves as the visitor does.
vec3 window_(vec3 view, vec3 n, vec3 light, float wide, inout float glow) {
  vec3 side=normalize(vec3(-n.y,n.x,1e-5));
  float across=dot(world.xy,side.xy), own=hash(floor(world.xy*.34)+11.), deep=.9/max(.25,abs(dot(view,n)));
  vec2 pane=vec2(across,world.z)/vec2(.34,.42), b=min(fract(pane),1.-fract(pane))*vec2(.34,.42), q=vec2(across,world.z)+vec2(dot(view,side),view.z)*deep;
  float bar=max(ruled(b.x,.016,wide),ruled(b.y,.016,wide)), edge=1.-smoothstep(0.,.05,min(b.x,b.y)-.016);
  vec3 warm=mix(vec3(1.,.47,.13),vec3(1.,.62,.27),own);
  // A lamp hangs in each room, and its walls fall off into shade.
  float lamp=.42+.62*exp(-pow(abs(fract(q.y*.24+own)-.55)*2.6,2.))*(.75+.25*cos(q.x*1.9+own*40.));
  lamp*=.86+.20*soft(q*vec2(7.,.8)+own*30.);
  vec3 rgb=warm*lamp*(.62+.22*own)*(1.-.30*edge)*(.94+.10*hash(floor(pane)+own));
  glow=.18*(1.-bar);
  return mix(rgb,vec3(.12,.075,.04)*(light+.15),bar);
}
${Ne}
// Ridged bark, darker in its furrows.
vec3 barked(vec3 n, vec3 from, vec3 light, float wide) {
  float a=atan(n.y,n.x), deep=soft(vec2(a*2.6,world.z*1.3))*.6+soft(vec2(a*7.,world.z*4.1))*.4;
  return mix(vec3(.018,.013,.010),vec3(.115,.088,.064),smoothstep(.28,.72,deep))*(light*(.25+.75*max(0.,dot(n,from)))+.008);
}
vec3 burning(vec3 view, vec3 n) {
  float edge=abs(dot(view,n));
  if (abs(abs(world.x)-9.32)>=.5 || world.z<=3.9) {
    // Opal glass: bright where one looks through the thin of it at the flame, amber where it curves away, with the night's sheen on top.
    vec3 c=mix(vec3(.46,.25,.10),vec3(1.22,.98,.68),pow(edge,.85));
    c*=.90+.16*noise(vec2(world.z*9.,(world.x+world.y)*7.));
    return c+vec3(.05,.07,.11)*pow(max(0.,1.-edge),3.)*max(0.,n.z);
  }
  // Coals, glowing where the air gets at them.
  float f=noise(world.xy*13.+clockTime*.35)*.6+noise(world.xy*31.-clockTime*.5)*.4;
  return mix(vec3(.10,.018,.006),vec3(1.45,.52,.10),smoothstep(.30,.72,f));
}
`,Me=`
${O(y)}
${S}
// Letters in relief: how high the metal stands at a place on a sheet, and how its face leans there.
vec3 raised(sampler2D sheet, vec2 uv, vec2 size) {
  vec2 e=vec2(1.2)/size, p=vec2(uv.x,1.-uv.y);
  float h=texture(sheet,p).r;
  return vec3(h,texture(sheet,p+vec2(e.x,0.)).r-texture(sheet,p-vec2(e.x,0.)).r,texture(sheet,p-vec2(0.,e.y)).r-texture(sheet,p+vec2(0.,e.y)).r);
}
// The two lines on the front: the name gilded on green marble, and under it the museum's words let into the travertine in bronze.
vec3 lettered(vec3 view, vec3 n, vec3 from, vec3 light, vec3 low, float wide, inout float glow) {
  bool name=${l(r.letters)};
  float foot=name ? ${a(r.words.name.low)} : ${a(r.words.thesis.low)}, tall=name ? ${a(r.words.name.tall)} : ${a(r.words.thesis.tall)}, up=(world.z-foot)/tall;
  vec2 uv=vec2((world.x+${a(r.words.name.half)})/${a(2*r.words.name.half)},name ? ${a(1-I.split)}+${a(I.split)}*up : ${a(1-I.split)}*up);
  vec3 cut=raised(naming,uv,vec2(${a(I.wide)},${a(I.high)}));
  if (name) {
    vec2 rim=min(vec2(world.x+${a(r.words.name.half)},world.z-foot),vec2(${a(r.words.name.half)}-world.x,foot+tall-world.z));
    cut.x=max(cut.x,ruled(min(rim.x,rim.y)-.030,.011,wide));
  }
  vec3 t=normalize(n-vec3(cut.y,0.,cut.z)*.85), tone=name ? vec3(1.,.70,.28) : vec3(.085,.055,.034);
  vec3 let=name ? metal(tone,view,t,from,light*tilted(n,t,from)*1.15,low,vec2(30.,.5))+tone*.10 : tone*light*tilted(n,t,from)*1.2;
  glow=name ? cut.x*.10 : 0.;
  int id=name ? VERDE : IVORY;
  vec2 p=vec2(along,world.z);
  vec3 plain=n, base=quarried(id,0,p,abs(n),wide,plain)*(name ? .66 : 1.);
  vec3 ground=polished(base,view,plain,from,light,low,finishes[id].yz);
  return mix(ground,let,smoothstep(.15,.75,cut.x));
}
// The plaque: words standing in polished bronze on a darker ground.
vec3 read(vec3 view, vec3 n, vec3 from, vec3 light, vec3 low) {
  vec2 uv=vec2(world.x-${a(r.sign.x-r.sign.wide/2)},world.z-${a(r.sign.z-r.sign.tall/2)})/vec2(${a(r.sign.wide)},${a(r.sign.tall)});
  vec3 cut=raised(plaque_,uv,vec2(textureSize(plaque_,0))), t=normalize(n-vec3(cut.y,0.,cut.z)*.5);
  vec3 ground=vec3(.050,.040,.030)*(.8+.4*texture(grains,uv*3.).b);
  return mix(metal(ground,view,n,from,light*.8,low,vec2(20.,.1)),vec3(.98,.76,.46)*light*tilted(n,t,from)*.95,smoothstep(.2,.8,cut.x));
}
// Bronze grown into a maze, with what lies behind it showing between.
vec3 pierced(vec3 view, vec3 n, vec3 from, vec3 light, vec3 low, float wide, inout float glow) {
  bool leaf=!${l(r.grille)};
  vec2 p=vec2(along,world.z)*(leaf ? .42 : .40)+.17;
  vec3 t=n, tone=quarried(GRILLE,0,p,abs(n),wide,t);
  float solid=texture(grown,p*finishes[GRILLE].x).b, e=max(fwidth(solid),.02), bar=mix(smoothstep(.5-e,.5+e,solid),.52,smoothstep(.006,.030,wide*.6));
  vec3 bronze=metal(grounds[BRONZE]*(.75+.4*texture(grains,p).r),view,t,from,light*tilted(n,t,from)*(leaf ? .55 : 1.),low,finishes[GRILLE].yz);
  vec3 behind=leaf ? vec3(1.,.60,.26)*(.34+.60*dot(hallSeen(view,4.),vec3(.3,.5,.2))) : vec3(.016,.018,.024)+light*.02;
  glow=leaf ? .10*(1.-bar) : 0.;
  return mix(behind,bronze,bar);
}
// A mosaic of glazed night, with a star here and there. Every tile lies a little out of true, so each catches the lamps by itself.
vec3 mosaic(vec3 view, vec3 n, vec3 from, vec3 light, vec3 low, float wide, inout float glow) {
  vec2 q=abs(n.z)>.7 ? world.xy : world.xz, g=q*9.5, c=floor(g), b=.5-abs(fract(g)-.5), s=q*2.1, k=floor(s);
  float near=1.-smoothstep(.02,.06,wide), grout=ruled(min(b.x,b.y),.035,wide*9.5), own=hash(c);
  vec2 lean=(vec2(own,hash(c+5.))-.5)*.16+sign(fract(g)-.5)*(1.-smoothstep(.04,.16,b))*.35*near;
  vec3 t=normalize(n+(abs(n.z)>.7 ? vec3(lean,0.) : vec3(lean.x,0.,lean.y)));
  vec3 base=quarried(GLAZE,0,q+own*3.,abs(n),wide,t)*(.55+.95*own)*(.75+.5*soft(q*.9));
  vec2 o=fract(s)-.3-.4*vec2(hash(k),hash(k+3.));
  float lit=step(.45,hash(k+8.))*(1.-smoothstep(.02,.05,star(o,5.,.035,.10)));
  vec3 rgb=polished(base,view,t,from,light*tilted(n,t,from)*1.25,low,finishes[GLAZE].yz);
  rgb=mix(rgb,vec3(.10,.10,.11)*light,grout*.85);
  glow=.10*lit;
  return mix(rgb,grounds[GILT]*(light*1.1+.03),lit);
}
`,Ce=`
${O(y)}
${Ie}`,Xe=c=>`
void main() {
  vec3 view=world-vec3(eye.xy,stature), n=normalize(facing), from=normalize(towards+1e-4);
  float far=length(view);
  view/=far;
  // Which wall it is seen from does not matter: thin pieces are lit alike on both sides.
  if (dot(n,view)>.35) n=-n;
  float wide=far*pixel, glow=0.;
  vec3 low=vec3(.070,.098,.180), ambient=vec3(.030,.042,.082)*sky*(.75+.35*n.z), light=lamps+ambient, rgb;
  // The hall's light falls out through the open doors.
  if (open>0. && world.z>1.9 && world.y<${a(r.door.y+.2)}) {
    vec3 q=world-vec3(0.,${a(r.door.y)},${a(r.podium+2.6)});
    float r=length(q);
    light+=open*vec3(1.,.66,.36)*2.3*max(0.,-q.y/r)*max(.12,dot(n,-q/r))/(1.+r*r*.10)*(1.-smoothstep(1.,2.6,abs(q.x)/(1.-q.y*.7)));
  }
  ${c}
  // The night air between.
  rgb=mix(rgb,low*low*1.2,1.-exp(-far*.0022));
  color=vec4(shown(rgb),portrait>.5 ? 1. : glow);
}`,M=[{own:Ve,pixel:!0,surface:"rgb=worked(view,n,from,light,low,wide,glow);"},{own:Ge,pixel:!0,kinds:[r.leaf,r.lawn,r.bark,r.glass,r.lamp,r.within],surface:`if (${l(r.within)}) { vec3 c=hallSeen(view,0.); color=vec4(c*1.08+vec3(.05,.03,.015),.10+.25*smoothstep(.7,1.,c.r)); return; }
  vec3 air=vec3(.045,.062,.110)*sky;
  if (${l(r.lawn)}) rgb=mown(from,view,lamps,air);
  else if (${l(r.leaf)}) rgb=clippedHedge(n,from,view,lamps,air);
  else if (${l(r.bark)}) rgb=barked(n,from,light,wide);
  else if (${l(r.glass)}) rgb=window_(view,n,light,wide,glow);
  else { rgb=burning(view,n); glow=.85; }`},{own:Me,kinds:[r.letters,r.thesis,r.plaque,r.lapis,r.grille,r.leftGrille,r.rightGrille],surface:`if (${l(r.lapis)}) rgb=mosaic(view,n,from,light,low,wide,glow);
  else if (${l(r.plaque)}) rgb=read(view,n,from,light,low);
  else if (${l(r.letters,r.thesis)}) rgb=lettered(view,n,from,light,low,wide,glow);
  else rgb=pierced(view,n,from,light,low,wide,glow);`},{own:Ce,kinds:[r.water],surface:"color=pool(view,n); return;"}],Ye=({own:c,pixel:d,surface:T})=>[Oe,Se+(d?`
uniform float pixel;
`:"")+G+c+Xe(T)],He=(c=>(M.forEach(({kinds:d=[]},T)=>d.forEach(R=>c[R]=T)),d=>c[d]))(new Uint8Array(128)),We=[`${v}
out vec2 ndc;
void main() { ndc=vec2(gl_VertexID==1 ? 3. : -1.,gl_VertexID==2 ? 3. : -1.); gl_Position=vec4(ndc,1.,1.); }`,`${v}
uniform sampler2D grains;
in vec2 ndc;
out vec4 color;
${V}
${O(y)}
void main() {
  vec2 q=(ndc-vec2(0.,lift))/scale;
  color=heavens(normalize(vec3(eye.zw+vec2(eye.w,-eye.z)*q.x,q.y)));
}`],je=[`${v}
layout(location=0) in vec4 at;
layout(location=1) in vec3 hue;
out vec2 q;
out vec3 tone;
flat out float fire;
${F}
void main() {
  q=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;
  // A flame stands on its place, and a glow lies round its own.
  fire=hue.z<0. ? at.x+1. : 0.;
  vec4 p=lensed(at.xyz+vec3(0.,0.,fire==0. ? 0. : at.w*.86));
  float flick=1.-.10*step(3.9,at.z)*step(at.z,5.)*sin(clockTime*9.+at.x*3.)*sin(clockTime*5.3+at.x);
  tone=hue*flick;
  // Drawn a little nearer than its lamp, so the lamp does not cut it.
  gl_Position=p+vec4(q*at.w*scale,fire==0. ? -.5 : 0.,0.);
}`,`${v}
in vec2 q;
in vec3 tone;
flat in float fire;
out vec4 color;
${V}
// Tongues of flame: a body that narrows as it climbs, torn by two layers of rising air.
vec4 flames(vec2 p, float own) {
  float h=p.y*.5+.5, t=clockTime, a=noise(vec2(p.x*2.1+own,h*2.3-t*1.9)), b=noise(vec2(p.x*5.3-own,h*5.1-t*3.7));
  float aside=p.x+(a-.5)*.95*h+(b-.5)*.38*h, wide=.60*pow(max(0.,1.-h),.62)*(.62+.55*smoothstep(0.,.16,h))*(.80+.50*a);
  float body=1.-smoothstep(wide*.35,wide+.02,abs(aside)), tongue=smoothstep(.22,.62,body*(1.18-h*.55)+(b-.5)*.75*h);
  float core=smoothstep(.55,1.,body)*(1.-smoothstep(.10,.62,h));
  return vec4(mix(mix(vec3(.62,.13,.018),vec3(1.05,.46,.085),smoothstep(.15,.8,body*(1.-h*.6))),vec3(1.2,.92,.48),core)*tongue,0.);
}
void main() { if (fire!=0.) { color=flames(q,fire); return; } float r=length(q); if (r>1.) discard; float k=1.-r; color=vec4(tone*(.15*k*k*k+.05*exp(-r*r*22.)),0.); }`],D=130,fe=10,U=26,C=D+fe*U,X=.44,Ze=[`${v}
out vec2 q;
out vec3 tone;
${F}
const vec2 JETS[${r.jets.length}]=vec2[](${r.jets.map(([c,d])=>`vec2(${a(c)},${a(d)})`).join(",")});
float hash1(float k) { return fract(sin(k*91.73+3.1)*47453.5); }
void main() {
  int of=gl_InstanceID/${C}, k=gl_InstanceID%${C};
  float own=float(gl_InstanceID), level=-.16, t, wide, bright;
  vec3 start=vec3(JETS[of],${a(X)}), throw_, p;
  if (k<${D}) {
    // A head of water that breathes a little, thick at the nozzle and torn apart as it falls.
    float breath=1.+.05*sin(clockTime*1.7+float(of)*2.1)+.03*sin(clockTime*4.3+float(of));
    float fast=(3.9+.55*hash1(own+7.))*breath, out_=.02+.26*hash1(own+9.)*hash1(own+4.), a=6.28318*hash1(own+2.), life=(fast+sqrt(fast*fast+${a(2*9.81*(X+.16))}))/9.81;
    throw_=vec3(cos(a)*out_,sin(a)*out_,fast); t=fract(clockTime/life+hash1(own+.5))*life; wide=.0085+.010*hash1(own+1.); bright=1.;
  } else {
    // The streams hold together nearly all the way.
    int s=(k-${D})/${U}, i=(k-${D})%${U};
    float a=(float(s)+.5)*${a(2*Math.PI/fe)}+JETS[of].x, fast=2.05, life=(fast+sqrt(fast*fast+${a(2*9.81*(X-.1+.16))}))/9.81;
    start.z-=.10; start.xy+=vec2(cos(a),sin(a))*.10; throw_=vec3(vec2(cos(a),sin(a))*${a(.46)}/life,fast);
    t=fract(clockTime/life+(float(i)+.3*hash1(own))/${a(U)})*life; wide=.0062+.0025*sin(float(i)*2.4); bright=.8;
  }
  p=start+throw_*t-vec3(0.,0.,4.905*t*t);
  vec3 way=throw_-vec3(0.,0.,9.81*t);
  vec4 here=lensed(p), there=lensed(p+way*(k<${D} ? .020 : .026));
  q=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;
  vec2 along=(there.xy/max(.2,there.w)-here.xy/max(.2,here.w))*extent, d=length(along)>1e-3 ? normalize(along) : vec2(0.,1.);
  // Never thinner than a point of the picture: what it lacks in width it loses in light.
  float size=wide*scale.y*extent.y*.5/max(.2,here.w), drawn=max(size,.75), long_=length(along)*.5*.5+drawn;
  gl_Position=p.z<level ? vec4(2.,2.,2.,1.) : vec4(here.xy+(d*q.y*long_+vec2(-d.y,d.x)*q.x*drawn)*2./extent*here.w,here.zw);
  float below=p.z-level;
  tone=(vec3(.34,.60,.66)*exp(-below*1.1)+vec3(.30,.25,.19))*bright*min(1.,size/drawn*1.15)*(1.-.30*t);
}`,`${v}
in vec2 q;
in vec3 tone;
out vec4 color;
// Clear water: bright along its edges and in one glint, and between them one looks through it.
void main() { float r=length(q*vec2(1.,.98)); if (r>1.) discard; float rim=smoothstep(.25,.85,r)*(1.-smoothstep(.85,1.,r)), glint=exp(-dot(q-vec2(-.3,.3),q-vec2(-.3,.3))*9.); color=vec4(tone*(.30*(1.-r*r)+.65*rim+.9*glint),0.); }`];export const facadePass=({light:c,hall:d,leaves:T,sky:R})=>e=>{const p=(t,o=[])=>{const i=Te(e,...t),s={program:i};for(const n of["eye","stature","lift","scale","extent","clockTime","open","portrait","grains",...o])s[n]=e.getUniformLocation(i,n);return s},Y=["turned","vista","galaxy","vantage","pixel","drifting"],de=["daylight","half_","naming","pathway","plaque_","grown","inside_","foliage","shapes","mirrored",...Y],he=G.slice(0,G.indexOf("// The hall seen")),me=M.map(t=>p(Ye(t),de)),b=p(qe(v,F,he),["daylight","half_","first","framing","many","foliage","shapes"]),H=p(We,Y),ve=p(je),we=p(Ze),ue=p($e(v,F)),_=(t,o,i,s=e.RGBA)=>{e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_2D,e.createTexture()),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.NONE),e.texImage2D(e.TEXTURE_2D,0,s===e.RED?e.R8:s,s,e.UNSIGNED_BYTE,o),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),i&&e.generateMipmap(e.TEXTURE_2D),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,i?e.LINEAR_MIPMAP_LINEAR:e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,i?e.LINEAR:e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),o.close?.(),e.activeTexture(e.TEXTURE0)},h=r.entranceModel(),{index:pe,near:be}=ge(h,He),A=Be(),W=Math.ceil((h.count+A.count)/512);T.forEach(t=>t(e)),_(lightUnit,c,!1),_(namingUnit,Re(),!0,e.RED),_(plaqueUnit,_e(),!0,e.RED),_(insideUnit,d,!0),_(pathwayUnit,Ae(),!0);const xe=e.getParameter(e.ARRAY_BUFFER_BINDING),L=t=>{e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,t,e.STATIC_DRAW)},j=e.createVertexArray(),Z=e.createVertexArray(),J=e.createVertexArray(),N=new Int8Array(4*h.count);for(let t=0;t<h.count;t++)N.set(h.normal.subarray(3*t,3*t+3),4*t),N[4*t+3]=h.sunk[t];e.bindVertexArray(j),[[h.at,3,e.FLOAT,!1],[N,4,e.BYTE,!0],[h.material,1,e.UNSIGNED_BYTE,!1],[h.along,1,e.FLOAT,!1]].forEach(([t,o,i,s],n)=>{L(t),e.enableVertexAttribArray(n),e.vertexAttribPointer(n,o,i,s,0,0)}),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ELEMENT_ARRAY_BUFFER,pe,e.STATIC_DRAW);const K=e.createVertexArray(),z=ie(),q=ie(!0),B=new Float32Array(z.length+q.length);B.set(z),B.set(q,z.length),e.bindVertexArray(K),L(B),[[4,0],[3,16]].forEach(([t,o],i)=>{e.enableVertexAttribArray(i),e.vertexAttribPointer(i,t,e.FLOAT,!1,28,o)});const Q=e.createVertexArray();e.bindVertexArray(Q),L(A.data);const Ee=e.getParameter(e.ARRAY_BUFFER_BINDING),ee=t=>{for(let o=0;o<4;o++)e.vertexAttribPointer(o,4,e.FLOAT,!1,64,64*t+16*o)};for(let t=0;t<4;t++)e.enableVertexAttribArray(t),e.vertexAttribDivisor(t,1);ee(0);const{lustre:x}=r,te=[...r.halos(),...r.fires.map(([t,o,i])=>[t,o,i,.62,1,1,-1]),...ke().map(([t,o,i])=>[x.x+x.size*t,x.y+x.size*o,x.top+x.size*i,.38,1,.74,.42])];e.bindVertexArray(J),L(new Float32Array(te.flat())),[[4,0],[3,16]].forEach(([t,o],i)=>{e.enableVertexAttribArray(i),e.vertexAttribPointer(i,t,e.FLOAT,!1,28,o),e.vertexAttribDivisor(i,1)}),e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,xe);const $={open:0,wanted:0};let P=null;function E(t,{camera:o,zoom:i,lift:s,time:n,w:m,h:w}){e.useProgram(t.program),e.uniform4f(t.eye,...o.slice(0,4)),e.uniform1f(t.stature,o[4]),e.uniform1f(t.lift,s),e.uniform2f(t.scale,...i),e.uniform2f(t.extent,m,w),e.uniform1f(t.clockTime,n),e.uniform1f(t.open,$.open),e.uniform1i(t.grains,5),e.uniform1f(t.portrait,0)}function re(t,o,i=0){const s=be(t.camera[0],t.camera[1]);me.forEach((n,m)=>{if(o(m)){E(n,t),R.bind(n,y,t),e.uniform1f(n.portrait,i);for(const[w,u]of[["daylight",lightUnit],["naming",namingUnit],["pathway",pathwayUnit],["inside_",insideUnit],["plaque_",plaqueUnit],["grown",grownUnit],["foliage",ne],["shapes",se],["mirrored",mirroredUnit]])e.uniform1i(n[w],u);e.uniform1i(n.half_,W),e.bindVertexArray(j);for(const[w,u,k]of s)k===m&&e.drawElements(e.TRIANGLES,w,e.UNSIGNED_INT,u)}})}function oe(t,o=0){E(b,t);const i=!o&&e.getParameter(e.SAMPLES)>1;for(const[f,g]of[["daylight",lightUnit],["foliage",ne],["shapes",se]])e.uniform1i(b[f],g);if(e.uniform1i(b.half_,W),e.uniform1f(b.framing,o),e.uniform1f(b.many,i?1:0),e.bindVertexArray(Q),i&&e.enable(e.SAMPLE_ALPHA_TO_COVERAGE),!o){const f=e.getParameter(e.COLOR_CLEAR_VALUE);e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.clearColor(...f),e.colorMask(!0,!0,!0,!1)}const s=e.getParameter(e.ARRAY_BUFFER_BINDING),n=A.rows.at(-1).to,[m,w,u,k]=t.camera;e.bindBuffer(e.ARRAY_BUFFER,Ee);for(const[f,g]of o?[[0,n]]:[Ue(A.rows,m,w,u,k),[n,A.count]])g<=f||(ee(f),e.uniform1i(b.first,h.count+f),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,g-f));e.bindBuffer(e.ARRAY_BUFFER,s),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.colorMask(!0,!0,!0,!0)}function ye(t){const o=e.createFramebuffer(),i=e.createRenderbuffer(),{wide:s,high:n,eye:m,scale:w}=Fe,u={camera:[m[0],m[1],0,1,m[2]],zoom:w,lift:De,time:t,w:s,h:n/2};e.activeTexture(e.TEXTURE0+mirroredUnit),e.bindTexture(e.TEXTURE_2D,e.createTexture()),e.texStorage2D(e.TEXTURE_2D,5,e.RGBA8,s,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR);for(const f of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,f,e.CLAMP_TO_EDGE);e.bindFramebuffer(e.FRAMEBUFFER,o),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,e.getParameter(e.TEXTURE_BINDING_2D),0),e.bindRenderbuffer(e.RENDERBUFFER,i),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT24,s,n),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,i),e.viewport(0,0,s,n);const k=e.getParameter(e.COLOR_CLEAR_VALUE);e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.clearColor(...k),oe(u,1),e.viewport(0,0,s,n/2),re(u,f=>f<M.length-1,1),e.deleteFramebuffer(o),e.deleteRenderbuffer(i),e.activeTexture(e.TEXTURE0+mirroredUnit),e.generateMipmap(e.TEXTURE_2D),e.activeTexture(e.TEXTURE0)}let ae=!1;return{state:$,sheen:.34,raised:t=>-.34*ce(0,le(1,(3-t)/14)),halved:({camera:t})=>({eye:[t[0]/2,t[1]/2,t[2],t[3],t[4]/2],pools:!1}),draw(t,o){const i=P===null?0:ce(0,le(.15,(performance.now()-P)/1e3));P=performance.now(),$.open+=($.wanted-$.open)*(1-Pe(-i*1.7)),e.disable(e.BLEND),e.enable(e.DEPTH_TEST),e.depthFunc(e.LEQUAL),ae||(ae=!0,ye(t.time)),e.bindFramebuffer(e.FRAMEBUFFER,o),e.viewport(0,0,t.w,t.h),e.clear(e.DEPTH_BUFFER_BIT),oe(t),re(t,()=>!0),E(ue,t),e.bindVertexArray(K),ze(t.camera[0],t.camera[1])?e.drawArrays(e.TRIANGLES,z.length/7,q.length/7):e.drawArrays(e.TRIANGLES,0,z.length/7),E(H,t),R.bind(H,y,t),e.bindVertexArray(Z),e.drawArrays(e.TRIANGLES,0,3),R.draw(y,t,void 0,t.still),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE),e.depthMask(!1),E(ve,t),e.bindVertexArray(J),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,te.length),E(we,t),e.bindVertexArray(Z),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,r.jets.length*C),e.depthMask(!0),e.disable(e.BLEND),e.depthFunc(e.LESS),e.bindVertexArray(null),e.activeTexture(e.TEXTURE0)}}};
