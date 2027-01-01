import{compile as X}from"./render-passes.js?v=4662126ad3";import{firmament as F}from"./firmament.js?v=c280352562";import*as t from"./portico.js?v=01ae7bf480";import{stonework as A}from"./stonework.js?v=bd0b80205d";import{inscribed as j,engraved as W,bands as x}from"./carving.js?v=9ceb5e26b0";import{pathSheet as Z}from"./inlays.js?v=43e1682ab5";import{entrance as y}from"./bays.js?v=2c3652b9d2";const{max:P,min:V,exp:H}=Math;export const lightUnit=23,namingUnit=24,insideUnit=25,pathwayUnit=28,plaqueUnit=27,grownUnit=12;const r=a=>"("+Number(a).toFixed(4)+")",l=(...a)=>"("+a.map(h=>"m=="+h).join(" || ")+")",w=`#version 300 es
precision highp float;
precision highp int;
uniform vec4 eye;
uniform float stature, lift, clockTime, open;
uniform vec2 scale, extent;`,$=`
vec4 lensed(vec3 p) {
  vec3 q=p-vec3(eye.xy,stature);
  float z=dot(q.xy,eye.zw);
  return vec4(vec2(dot(q.xy,vec2(eye.w,-eye.z)),q.z)*scale+vec2(0.,lift*z),z*1.002-.2,z);
}`,O=`
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54); }
float noise(vec2 p) {
  vec2 f=fract(p), i=floor(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}`,K=`${w}
layout(location=0) in vec3 at;
layout(location=1) in vec4 normal;
layout(location=2) in float kind;
layout(location=3) in float along_;
uniform highp sampler2D daylight;
uniform int half_;
out vec3 world, facing, lamps, towards;
out float sky, along, sunk, inset;
flat out int m;
${$}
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
  inset=clamp((at.y-${r(t.door.y+.42-.07)})/.07,0.,1.);
  if (${l(t.leftDoor,t.rightDoor,t.leftGrille,t.rightGrille)}) {
    // The leaves turn inward on their hinges.
    float s=${l(t.leftDoor,t.leftGrille)} ? -1. : 1., a=-s*open*1.52;
    vec2 hinge=vec2(s*${r(t.door.half)},${r(t.door.y+.52)}), q=at.xy-hinge;
    mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
    world.xy=hinge+r*q; facing.xy=r*normal.xy; towards.xy=r*towards.xy;
  }
  gl_Position=lensed(world);
}`,Q=`${w}
uniform sampler2D grains, naming, plaque_, inside_;
in vec3 world, facing, lamps, towards;
in float sky, along, sunk, inset;
flat in int m;
out vec4 color;
${O}`,J=`
vec3 shown(vec3 c) { c*=.94; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(.4545)); }
// The hall seen through the doors: its own picture, on a ball about its middle.
vec3 hallSeen(vec3 d, float soft) {
  vec3 c=vec3(0.,${r(t.door.y+t.door.deep+8.4)},${r(t.podium+1.75)}), o=world-c;
  float b=dot(o,d), t=-b+sqrt(max(0.,b*b-dot(o,o)+81.));
  vec3 s=normalize(o+d*t);
  return textureLod(inside_,vec2(.5+atan(s.x,s.y)*.1591549,.5-asin(clamp(s.z,-1.,1.))*.3183099),soft).rgb;
}
`,ee=`#define NO_GRILLE
#define PATHWAY
${A}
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
  if (${l(t.leftDoor,t.rightDoor)}) base*=mix(1.10,.62,inset);
  vec3 rgb=metals[at.id] ? metal(base,view,t,from,light,low,sheen) : polished(base,view,t,from,light,low,sheen);
  // Light goes a little way into travertine: its shadows are never cold.
  if (at.id==IVORY) rgb+=base*vec3(.012,.007,.004);
  if (at.line>0.) rgb=mix(rgb,metal(grounds[BRONZE]*1.15,view,n,from,light,low,vec2(40.,.5)),at.line*.9);
  // It rained earlier: the court's stone is dark and shines where it lies low.
  if (${l(t.paving)} && world.z<1.9) {
    float wet=smoothstep(.40,.72,soft(world.xy*.45)), graze=pow(1.-clamp(-dot(view,n),0.,1.),4.);
    rgb=rgb*(1.-.28*wet)+(low*.55+light*vec3(.10,.09,.08))*graze*(.25+.75*wet)*.5;
  }
  return rgb;
}
`,te=`
${A}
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
// Clipped sprays: clumps, and the points of leaves on them.
vec3 leaves(vec3 n, vec3 from, vec3 light, float wide) {
  vec3 w=n*n, t=pitted(n,world,7.5,1.1);
  vec2 p=world.yz, q=world.xz, r=world.xy;
  float near=1.-smoothstep(.01,.05,wide), clump=noise3(world*4.3)*.6+noise3(world*9.7)*.4;
  if (near>0.) t=normalize(mix(t,pitted(t,world,38.,.9),near));
  float tips=dot(w,vec3(soft(p*vec2(33.,21.)),soft(q*vec2(33.,21.)),soft(r*27.)));
  return mix(vec3(.010,.024,.013),vec3(.070,.112,.046),smoothstep(.22,.80,clump*.55+tips*.45))*(light*tilted(n,t,from)*1.25+.012)*(.45+.95*clump);
}
vec3 burning(vec3 view, vec3 n) {
  float edge=abs(dot(view,n));
  if (abs(abs(world.x)-9.32)>=.5 || world.z<=3.9) return mix(vec3(1.15,.72,.36),vec3(1.7,1.42,1.02),edge);
  float f=noise(vec2(atan(world.x,world.y)*9.+world.z*5.,world.z*4.-clockTime*3.1));
  return mix(vec3(1.5,.44,.08),vec3(1.7,1.05,.42),f*edge);
}
`,oe=`
${F(y)}
${A}
// Letters in relief: how high the metal stands at a place on a sheet, and how its face leans there.
vec3 raised(sampler2D sheet, vec2 uv, vec2 size) {
  vec2 e=vec2(1.2)/size, p=vec2(uv.x,1.-uv.y);
  float h=texture(sheet,p).r;
  return vec3(h,texture(sheet,p+vec2(e.x,0.)).r-texture(sheet,p-vec2(e.x,0.)).r,texture(sheet,p-vec2(0.,e.y)).r-texture(sheet,p+vec2(0.,e.y)).r);
}
// The two lines on the front: the name gilded on green marble, and under it the museum's words let into the travertine in bronze.
vec3 lettered(vec3 view, vec3 n, vec3 from, vec3 light, vec3 low, float wide, inout float glow) {
  bool name=${l(t.letters)};
  float foot=name ? ${r(t.words.name.low)} : ${r(t.words.thesis.low)}, tall=name ? ${r(t.words.name.tall)} : ${r(t.words.thesis.tall)}, up=(world.z-foot)/tall;
  vec2 uv=vec2((world.x+${r(t.words.name.half)})/${r(2*t.words.name.half)},name ? ${r(1-x.split)}+${r(x.split)}*up : ${r(1-x.split)}*up);
  vec3 cut=raised(naming,uv,vec2(${r(x.wide)},${r(x.high)}));
  if (name) {
    vec2 rim=min(vec2(world.x+${r(t.words.name.half)},world.z-foot),vec2(${r(t.words.name.half)}-world.x,foot+tall-world.z));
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
  vec2 uv=vec2(world.x-${r(t.sign.x-t.sign.wide/2)},world.z-${r(t.sign.z-t.sign.tall/2)})/vec2(${r(t.sign.wide)},${r(t.sign.tall)});
  vec3 cut=raised(plaque_,uv,vec2(textureSize(plaque_,0))), t=normalize(n-vec3(cut.y,0.,cut.z)*.5);
  vec3 ground=vec3(.050,.040,.030)*(.8+.4*texture(grains,uv*3.).b);
  return mix(metal(ground,view,n,from,light*.8,low,vec2(20.,.1)),vec3(.98,.76,.46)*light*tilted(n,t,from)*.95,smoothstep(.2,.8,cut.x));
}
// Bronze grown into a maze, with what lies behind it showing between.
vec3 pierced(vec3 view, vec3 n, vec3 from, vec3 light, vec3 low, float wide, inout float glow) {
  bool leaf=!${l(t.grille)};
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
// Black water that gives the sky back, with lamps under it.
vec4 pool(vec3 view, vec3 bounce) {
  vec2 p=world.xy;
  vec2 a=texture(grains,p*.09+vec2(.006,-.009)*clockTime).rg-.5, b=texture(grains,p*.31+vec2(-.017,.012)*clockTime).rg-.5, tip=(a*.6+b*.4)*.12;
  // Rings run out from each jet.
  float mid=abs(p.x)-${r((t.pools.inner+t.pools.outer)/2)}, step_=${r((t.pools.north-t.pools.south-4.4)/5)}, j=clamp(floor((p.y-${r(t.pools.south+2.2)})/step_+.5),0.,5.);
  vec2 q=vec2(mid,p.y-${r(t.pools.south+2.2)}-j*step_); float r=length(q);
  tip+=normalize(q+1e-4)*sin(r*17.-clockTime*6.)*.050*exp(-r*1.7);
  vec3 up=normalize(vec3(bounce.xy+tip*2.,abs(bounce.z)+.02));
  float graze=.05+.95*pow(1.-clamp(-view.z,0.,1.),4.);
  vec3 bed=vec3(.055,.15,.19)*(lamps*1.0+.02)*(.7+.6*texture(grains,p*.55+tip*2.).b);
  vec4 above=heavens(up);
  return vec4(shown(bed*(1.-graze))+above.rgb*(.30+.70*graze),above.a*.3);
}
`,re=a=>`
void main() {
  vec3 view=world-vec3(eye.xy,stature), n=normalize(facing), from=normalize(towards+1e-4);
  float far=length(view);
  view/=far;
  // Which wall it is seen from does not matter: thin pieces are lit alike on both sides.
  if (dot(n,view)>.35) n=-n;
  float wide=far*pixel, glow=0.;
  vec3 low=vec3(.070,.098,.180), ambient=vec3(.030,.042,.082)*sky*(.75+.35*n.z), light=lamps+ambient, rgb;
  // The hall's light falls out through the open doors.
  if (open>0. && world.z>1.9 && world.y<${r(t.door.y+.2)}) {
    vec3 q=world-vec3(0.,${r(t.door.y)},${r(t.podium+2.6)});
    float r=length(q);
    light+=open*vec3(1.,.66,.36)*2.3*max(0.,-q.y/r)*max(.12,dot(n,-q/r))/(1.+r*r*.10)*(1.-smoothstep(1.,2.6,abs(q.x)/(1.-q.y*.7)));
  }
  ${a}
  // The night air between.
  rgb=mix(rgb,low*low*1.2,1.-exp(-far*.0022));
  color=vec4(shown(rgb),glow);
}`,k=[{own:ee,pixel:!0,surface:"rgb=worked(view,n,from,light,low,wide,glow);"},{own:te,pixel:!0,kinds:[t.leaf,t.lawn,t.glass,t.lamp,t.within],surface:`if (${l(t.within)}) { vec3 c=hallSeen(view,0.); color=vec4(c*1.08+vec3(.05,.03,.015),.10+.25*smoothstep(.7,1.,c.r)); return; }
  if (${l(t.lawn)}) {
    float blade=soft(world.xy*vec2(23.,17.))*.5+soft(world.xy*61.)*.5, mown=step(.5,fract(world.x/2.4));
    rgb=vec3(.075,.130,.040)*(.55+.9*blade)*(.86+.24*mown)*(light*1.5+.010);
  }
  else if (${l(t.leaf)}) rgb=leaves(n,from,light,wide);
  else if (${l(t.glass)}) rgb=window_(view,n,light,wide,glow);
  else { rgb=burning(view,n); glow=.85; }`},{own:oe,kinds:[t.letters,t.thesis,t.plaque,t.lapis,t.grille,t.leftGrille,t.rightGrille,t.water],surface:`if (${l(t.water)}) { color=pool(view,reflect(view,n)); return; }
  if (${l(t.lapis)}) rgb=mosaic(view,n,from,light,low,wide,glow);
  else if (${l(t.plaque)}) rgb=read(view,n,from,light,low);
  else if (${l(t.letters,t.thesis)}) rgb=lettered(view,n,from,light,low,wide,glow);
  else rgb=pierced(view,n,from,light,low,wide,glow);`}],ie=({own:a,pixel:h,surface:v})=>[K,Q+(h?`
uniform float pixel;
`:"")+J+a+re(v)];function ae({index:a,material:h}){const v=new Uint8Array(128),e=k.map(()=>[]);k.forEach(({kinds:s=[]},u)=>s.forEach(g=>v[g]=u));for(let s=0;s<a.length;s+=3)e[v[h[a[s]]]].push(a[s],a[s+1],a[s+2]);let m=0;return{index:Uint32Array.from(e.flat()),runs:e.map(({length:s})=>{const u=[s,4*m];return m+=s,u})}}const ne=[`${w}
out vec2 ndc;
void main() { ndc=vec2(gl_VertexID==1 ? 3. : -1.,gl_VertexID==2 ? 3. : -1.); gl_Position=vec4(ndc,1.,1.); }`,`${w}
uniform sampler2D grains;
in vec2 ndc;
out vec4 color;
${O}
${F(y)}
void main() {
  vec2 q=(ndc-vec2(0.,lift))/scale;
  color=heavens(normalize(vec3(eye.zw+vec2(eye.w,-eye.z)*q.x,q.y)));
}`],se=[`${w}
layout(location=0) in vec4 at;
layout(location=1) in vec3 hue;
out vec2 q;
out vec3 tone;
${$}
void main() {
  q=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;
  vec4 p=lensed(at.xyz);
  float flick=1.-.10*step(3.9,at.z)*step(at.z,5.)*sin(clockTime*9.+at.x*3.)*sin(clockTime*5.3+at.x);
  tone=hue*flick;
  // Drawn a little nearer than its lamp, so the lamp does not cut it.
  gl_Position=p+vec4(q*at.w*scale,-.5,0.);
}`,`${w}
in vec2 q;
in vec3 tone;
out vec4 color;
void main() { float r=length(q); if (r>1.) discard; float k=1.-r; color=vec4(tone*(.34*k*k*k+.10*exp(-r*r*22.)),0.); }`],q=110,le=[`${w}
out float tone;
${$}
float hash1(float k) { return fract(sin(k*91.73+3.1)*47453.5); }
void main() {
  int jet=gl_VertexID/${q}, k=gl_VertexID%${q};
  float s=jet<6 ? -1. : 1., own=float(gl_VertexID), life=1.02+.10*hash1(own), t=fract(clockTime/life*.62+hash1(own+.5))*life;
  float out_=.05+.20*hash1(own+9.)*hash1(own+4.), a=6.28318*hash1(own+2.), fast=4.35+.55*hash1(own+7.);
  vec3 p=vec3(s*${r((t.pools.inner+t.pools.outer)/2)},${r(t.pools.south+2.2)}+float(jet%6)*${r((t.pools.north-t.pools.south-4.4)/5)},.17);
  p+=vec3(vec2(cos(a),sin(a))*out_*t*1.5,fast*t-4.9*t*t);
  gl_Position=p.z<-.16 ? vec4(2.,2.,2.,1.) : lensed(p);
  float size=.050*scale.y*extent.y/max(1.,gl_Position.w);
  gl_PointSize=clamp(size,1.,9.);
  tone=.42*min(1.,size)*(1.-.35*t/life)*(.5+.5*exp(-p.z*.7));
}`,`${w}
in float tone;
out vec4 color;
void main() { float r=length(gl_PointCoord*2.-1.); if (r>1.) discard; color=vec4(vec3(.72,.88,1.)*tone*(1.-r*r),tone*.12); }`];export const facadePass=({light:a,hall:h,sky:v})=>e=>{const m=(o,c=[])=>{const i=X(e,...o),n={program:i};for(const d of["eye","stature","lift","scale","extent","clockTime","open","grains",...c])n[d]=e.getUniformLocation(i,d);return n},s=["turned","vista","galaxy","vantage","pixel","drifting"],u=k.map(o=>m(ie(o),["daylight","half_","naming","pathway","plaque_","grown","inside_",...s])),g=m(ne,s),S=m(se),G=m(le),p=(o,c,i,n=e.RGBA)=>{e.activeTexture(e.TEXTURE0+o),e.bindTexture(e.TEXTURE_2D,e.createTexture()),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.NONE),e.texImage2D(e.TEXTURE_2D,0,n===e.RED?e.R8:n,n,e.UNSIGNED_BYTE,c),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),i&&e.generateMipmap(e.TEXTURE_2D),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,i?e.LINEAR_MIPMAP_LINEAR:e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,i?e.LINEAR:e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),c.close?.(),e.activeTexture(e.TEXTURE0)},f=t.entranceModel(),{index:M,runs:D}=ae(f),Y=Math.ceil(f.count/512);p(lightUnit,a,!1),p(namingUnit,j(),!0,e.RED),p(plaqueUnit,W(),!0,e.RED),p(insideUnit,h,!0),p(pathwayUnit,Z(),!0);const C=e.getParameter(e.ARRAY_BUFFER_BINDING),I=o=>{e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,o,e.STATIC_DRAW)},L=e.createVertexArray(),N=e.createVertexArray(),U=e.createVertexArray(),_=new Int8Array(4*f.count);for(let o=0;o<f.count;o++)_.set(f.normal.subarray(3*o,3*o+3),4*o),_[4*o+3]=f.sunk[o];e.bindVertexArray(L),[[f.at,3,e.FLOAT,!1],[_,4,e.BYTE,!0],[f.material,1,e.UNSIGNED_BYTE,!1],[f.along,1,e.FLOAT,!1]].forEach(([o,c,i,n],d)=>{I(o),e.enableVertexAttribArray(d),e.vertexAttribPointer(d,c,i,n,0,0)}),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ELEMENT_ARRAY_BUFFER,M,e.STATIC_DRAW);const B=t.halos();e.bindVertexArray(U),I(new Float32Array(B.flat())),[[4,0],[3,16]].forEach(([o,c],i)=>{e.enableVertexAttribArray(i),e.vertexAttribPointer(i,o,e.FLOAT,!1,28,c),e.vertexAttribDivisor(i,1)}),e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,C);const b={open:0,wanted:0};let z=null;function E(o,{camera:c,zoom:i,lift:n,time:d,w:T,h:R}){e.useProgram(o.program),e.uniform4f(o.eye,...c.slice(0,4)),e.uniform1f(o.stature,c[4]),e.uniform1f(o.lift,n),e.uniform2f(o.scale,...i),e.uniform2f(o.extent,T,R),e.uniform1f(o.clockTime,d),e.uniform1f(o.open,b.open),e.uniform1i(o.grains,5)}return{state:b,sheen:.34,raised:o=>-.34*P(0,V(1,(3-o)/14)),halved:({camera:o})=>({eye:[o[0]/2,o[1]/2,o[2],o[3],o[4]/2],pools:!0}),draw(o,c){const i=z===null?0:P(0,V(.15,(performance.now()-z)/1e3));z=performance.now(),b.open+=(b.wanted-b.open)*(1-H(-i*1.7)),e.bindFramebuffer(e.FRAMEBUFFER,c),e.viewport(0,0,o.w,o.h),e.clear(e.DEPTH_BUFFER_BIT),e.disable(e.BLEND),e.enable(e.DEPTH_TEST),e.depthFunc(e.LEQUAL),u.forEach((n,d)=>{E(n,o),v.bind(n,y,o);for(const[T,R]of[["daylight",lightUnit],["naming",namingUnit],["pathway",pathwayUnit],["inside_",insideUnit],["plaque_",plaqueUnit],["grown",grownUnit]])e.uniform1i(n[T],R);e.uniform1i(n.half_,Y),e.bindVertexArray(L),e.drawElements(e.TRIANGLES,D[d][0],e.UNSIGNED_INT,D[d][1])}),E(g,o),v.bind(g,y,o),e.bindVertexArray(N),e.drawArrays(e.TRIANGLES,0,3),v.draw(y,o,void 0,o.still),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE),e.depthMask(!1),E(S,o),e.bindVertexArray(U),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,B.length),E(G,o),e.bindVertexArray(N),e.drawArrays(e.POINTS,0,12*q),e.depthMask(!0),e.disable(e.BLEND),e.depthFunc(e.LESS),e.bindVertexArray(null),e.activeTexture(e.TEXTURE0)}}};
