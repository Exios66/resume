// Draws the museum's entrance: the stone of portico.js in the light worked out for it beforehand, under tonight's sky (firmament.js).
// The walk's lens sees fifty metres and the building is larger than that, so it is drawn at half its size, from half as high.
import { compile } from "./render-passes.js";
import { firmament } from "./firmament.js";
import * as plan from "./portico.js";
import { stonework } from "./stonework.js";
import { inscribed, engraved, bands } from "./carving.js";
import { pathSheet } from "./inlays.js";
import { entrance } from "./bays.js";
import { lustreMesh, plainFrom, lustreSources, candles } from "./lustre.js";
import { pool, sheet, lowered, southernmost } from "./basin.js";
import { runs, before as standing } from "./afar.js";
import { clipped, leafSources, leafMesh, layered, leafUnit, reliefUnit } from "./leafage.js";
const { max, min, exp } = Math;

// Texture units nothing else in the museum uses.
export const lightUnit = 23, namingUnit = 24, insideUnit = 25, pathwayUnit = 28, plaqueUnit = 27, grownUnit = 12, mirroredUnit = 29;
const n = v => "("+Number(v).toFixed(4)+")", is = (...kinds) => "("+kinds.map(k => "m=="+k).join(" || ")+")";
const shared = `#version 300 es
precision highp float;
precision highp int;
uniform vec4 eye;
uniform float stature, lift, clockTime, open, portrait;
uniform vec2 scale, extent;`;
// The point of the picture where a place in the court is seen.
const lens = `
vec4 lensed(vec3 p) {
  vec3 q=p-vec3(eye.xy,stature);
  float z=dot(q.xy,eye.zw);
  return vec4(vec2(dot(q.xy,vec2(eye.w,-eye.z)),q.z)*scale+vec2(0.,lift*z),z*1.002-.2,z);
}`;
const chance = `
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54); }
float noise(vec2 p) {
  vec2 f=fract(p), i=floor(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}`;

const corners = `${shared}
layout(location=0) in vec3 at;
layout(location=1) in vec4 normal;
layout(location=2) in float kind;
layout(location=3) in float along_;
uniform highp sampler2D daylight;
uniform int half_;
out vec3 world, facing, lamps, towards;
out float sky, along, sunk, inset;
flat out int m;
${lens}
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
  inset=clamp((at.y-${n(plan.door.y+.42-.07)})/.07,0.,1.);
  if (${is(plan.leftDoor,plan.rightDoor,plan.leftGrille,plan.rightGrille)}) {
    // The leaves turn inward on their hinges.
    float s=${is(plan.leftDoor,plan.leftGrille)} ? -1. : 1., a=-s*open*1.52;
    vec2 hinge=vec2(s*${n(plan.door.half)},${n(plan.door.y+.52)}), q=at.xy-hinge;
    mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
    world.xy=hinge+r*q; facing.xy=r*normal.xy; towards.xy=r*towards.xy;
  }
  // The pools' picture of the building leaves out what stands in the court.
  gl_Position=portrait>.5 && at.y<${n(southernmost)} ? vec4(2.,2.,2.,1.) : lensed(world);
}`;
// The building is drawn in four parts, each with a program of its own: the stone and metal, what lives or glows, the few pieces
// with a picture on them, and the water. A card that works through every branch of a program then pays only for the part it draws.
const front = `${shared}
uniform sampler2D grains, naming, plaque_, inside_;
in vec3 world, facing, lamps, towards;
in float sky, along, sunk, inset;
flat in int m;
out vec4 color;
${chance}`;
const built = `
vec3 shown(vec3 c) { c*=.94; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(.4545)); }
// The hall seen through the doors: its own picture, on a ball about its middle.
vec3 hallSeen(vec3 d, float soft) {
  vec3 c=vec3(0.,${n(plan.door.y+plan.door.deep+8.4)},${n(plan.podium+1.75)}), o=world-c;
  float b=dot(o,d), t=-b+sqrt(max(0.,b*b-dot(o,o)+81.));
  vec3 s=normalize(o+d*t);
  return textureLod(inside_,vec2(.5+atan(s.x,s.y)*.1591549,.5-asin(clamp(s.z,-1.,1.))*.3183099),soft).rgb;
}
`;
const laid = `#define NO_GRILLE
#define PATHWAY
${stonework}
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
  if (${is(plan.leftDoor,plan.rightDoor)}) base*=mix(1.10,.62,inset);
  vec3 rgb=metals[at.id] ? metal(base,view,t,from,light,low,sheen) : polished(base,view,t,from,light,low,sheen);
  // Light goes a little way into travertine: its shadows are never cold.
  if (at.id==IVORY) rgb+=base*vec3(.012,.007,.004);
  if (at.line>0.) rgb=mix(rgb,metal(grounds[BRONZE]*1.15,view,n,from,light,low,vec2(40.,.5)),at.line*.9);
  // It rained earlier: the court's stone is dark and shines where it lies low.
  if (${is(plan.paving)} && world.z<1.9) {
    float wet=smoothstep(.40,.72,soft(world.xy*.45)), graze=pow(1.-clamp(-dot(view,n),0.,1.),4.);
    rgb=rgb*(1.-.28*wet)+(low*.55+light*vec3(.10,.09,.08))*graze*(.25+.75*wet)*.5;
  }
  return rgb;
}
`;
const alive = `
${stonework}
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
${clipped}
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
`;
const pictured = `
${firmament(entrance)}
${stonework}
// Letters in relief: how high the metal stands at a place on a sheet, and how its face leans there.
vec3 raised(sampler2D sheet, vec2 uv, vec2 size) {
  vec2 e=vec2(1.2)/size, p=vec2(uv.x,1.-uv.y);
  float h=texture(sheet,p).r;
  return vec3(h,texture(sheet,p+vec2(e.x,0.)).r-texture(sheet,p-vec2(e.x,0.)).r,texture(sheet,p-vec2(0.,e.y)).r-texture(sheet,p+vec2(0.,e.y)).r);
}
// The two lines on the front: the name gilded on green marble, and under it the museum's words let into the travertine in bronze.
vec3 lettered(vec3 view, vec3 n, vec3 from, vec3 light, vec3 low, float wide, inout float glow) {
  bool name=${is(plan.letters)};
  float foot=name ? ${n(plan.words.name.low)} : ${n(plan.words.thesis.low)}, tall=name ? ${n(plan.words.name.tall)} : ${n(plan.words.thesis.tall)}, up=(world.z-foot)/tall;
  vec2 uv=vec2((world.x+${n(plan.words.name.half)})/${n(2*plan.words.name.half)},name ? ${n(1-bands.split)}+${n(bands.split)}*up : ${n(1-bands.split)}*up);
  vec3 cut=raised(naming,uv,vec2(${n(bands.wide)},${n(bands.high)}));
  if (name) {
    vec2 rim=min(vec2(world.x+${n(plan.words.name.half)},world.z-foot),vec2(${n(plan.words.name.half)}-world.x,foot+tall-world.z));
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
  vec2 uv=vec2(world.x-${n(plan.sign.x-plan.sign.wide/2)},world.z-${n(plan.sign.z-plan.sign.tall/2)})/vec2(${n(plan.sign.wide)},${n(plan.sign.tall)});
  vec3 cut=raised(plaque_,uv,vec2(textureSize(plaque_,0))), t=normalize(n-vec3(cut.y,0.,cut.z)*.5);
  vec3 ground=vec3(.050,.040,.030)*(.8+.4*texture(grains,uv*3.).b);
  return mix(metal(ground,view,n,from,light*.8,low,vec2(20.,.1)),vec3(.98,.76,.46)*light*tilted(n,t,from)*.95,smoothstep(.2,.8,cut.x));
}
// Bronze grown into a maze, with what lies behind it showing between.
vec3 pierced(vec3 view, vec3 n, vec3 from, vec3 light, vec3 low, float wide, inout float glow) {
  bool leaf=!${is(plan.grille)};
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
`;
const flowing = `
${firmament(entrance)}
${pool}`;
const drawn = surface => `
void main() {
  vec3 view=world-vec3(eye.xy,stature), n=normalize(facing), from=normalize(towards+1e-4);
  float far=length(view);
  view/=far;
  // Which wall it is seen from does not matter: thin pieces are lit alike on both sides.
  if (dot(n,view)>.35) n=-n;
  float wide=far*pixel, glow=0.;
  vec3 low=vec3(.070,.098,.180), ambient=vec3(.030,.042,.082)*sky*(.75+.35*n.z), light=lamps+ambient, rgb;
  // The hall's light falls out through the open doors.
  if (open>0. && world.z>1.9 && world.y<${n(plan.door.y+.2)}) {
    vec3 q=world-vec3(0.,${n(plan.door.y)},${n(plan.podium+2.6)});
    float r=length(q);
    light+=open*vec3(1.,.66,.36)*2.3*max(0.,-q.y/r)*max(.12,dot(n,-q/r))/(1.+r*r*.10)*(1.-smoothstep(1.,2.6,abs(q.x)/(1.-q.y*.7)));
  }
  ${surface}
  // The night air between.
  rgb=mix(rgb,low*low*1.2,1.-exp(-far*.0022));
  color=vec4(shown(rgb),portrait>.5 ? 1. : glow);
}`;
const parts = [
  { own:laid, pixel:true, surface:"rgb=worked(view,n,from,light,low,wide,glow);" },
  { own:alive, pixel:true, kinds:[plan.leaf,plan.lawn,plan.bark,plan.glass,plan.lamp,plan.within], surface:`if (${is(plan.within)}) { vec3 c=hallSeen(view,0.); color=vec4(c*1.08+vec3(.05,.03,.015),.10+.25*smoothstep(.7,1.,c.r)); return; }
  vec3 air=vec3(.045,.062,.110)*sky;
  if (${is(plan.lawn)}) rgb=mown(from,view,lamps,air);
  else if (${is(plan.leaf)}) rgb=clippedHedge(n,from,view,lamps,air);
  else if (${is(plan.bark)}) rgb=barked(n,from,light,wide);
  else if (${is(plan.glass)}) rgb=window_(view,n,light,wide,glow);
  else { rgb=burning(view,n); glow=.85; }` },
  { own:pictured, kinds:[plan.letters,plan.thesis,plan.plaque,plan.lapis,plan.grille,plan.leftGrille,plan.rightGrille], surface:`if (${is(plan.lapis)}) rgb=mosaic(view,n,from,light,low,wide,glow);
  else if (${is(plan.plaque)}) rgb=read(view,n,from,light,low);
  else if (${is(plan.letters,plan.thesis)}) rgb=lettered(view,n,from,light,low,wide,glow);
  else rgb=pierced(view,n,from,light,low,wide,glow);` },
  { own:flowing, kinds:[plan.water], surface:`color=pool(view,n); return;` }
];
const sourceOf = ({ own, pixel, surface }) => [corners,front+(pixel ? "\nuniform float pixel;\n" : "")+built+own+drawn(surface)];
// Which of the parts draws a material.
const partOf = (of => (parts.forEach(({ kinds = [] },k) => kinds.forEach(kind => of[kind] = k)), kind => of[kind]))(new Uint8Array(128));

const above = [`${shared}
out vec2 ndc;
void main() { ndc=vec2(gl_VertexID==1 ? 3. : -1.,gl_VertexID==2 ? 3. : -1.); gl_Position=vec4(ndc,1.,1.); }`,`${shared}
uniform sampler2D grains;
in vec2 ndc;
out vec4 color;
${chance}
${firmament(entrance)}
void main() {
  vec2 q=(ndc-vec2(0.,lift))/scale;
  color=heavens(normalize(vec3(eye.zw+vec2(eye.w,-eye.z)*q.x,q.y)));
}`];

// A soft light round every lamp, turned to the visitor.
const haloed = [`${shared}
layout(location=0) in vec4 at;
layout(location=1) in vec3 hue;
out vec2 q;
out vec3 tone;
flat out float fire;
${lens}
void main() {
  q=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;
  // A flame stands on its place, and a glow lies round its own.
  fire=hue.z<0. ? at.x+1. : 0.;
  vec4 p=lensed(at.xyz+vec3(0.,0.,fire==0. ? 0. : at.w*.86));
  float flick=1.-.10*step(3.9,at.z)*step(at.z,5.)*sin(clockTime*9.+at.x*3.)*sin(clockTime*5.3+at.x);
  tone=hue*flick;
  // Drawn a little nearer than its lamp, so the lamp does not cut it.
  gl_Position=p+vec4(q*at.w*scale,fire==0. ? -.5 : 0.,0.);
}`,`${shared}
in vec2 q;
in vec3 tone;
flat in float fire;
out vec4 color;
${chance}
// Tongues of flame: a body that narrows as it climbs, torn by two layers of rising air.
vec4 flames(vec2 p, float own) {
  float h=p.y*.5+.5, t=clockTime, a=noise(vec2(p.x*2.1+own,h*2.3-t*1.9)), b=noise(vec2(p.x*5.3-own,h*5.1-t*3.7));
  float aside=p.x+(a-.5)*.95*h+(b-.5)*.38*h, wide=.60*pow(max(0.,1.-h),.62)*(.62+.55*smoothstep(0.,.16,h))*(.80+.50*a);
  float body=1.-smoothstep(wide*.35,wide+.02,abs(aside)), tongue=smoothstep(.22,.62,body*(1.18-h*.55)+(b-.5)*.75*h);
  float core=smoothstep(.55,1.,body)*(1.-smoothstep(.10,.62,h));
  return vec4(mix(mix(vec3(.62,.13,.018),vec3(1.05,.46,.085),smoothstep(.15,.8,body*(1.-h*.6))),vec3(1.2,.92,.48),core)*tongue,0.);
}
void main() { if (fire!=0.) { color=flames(q,fire); return; } float r=length(q); if (r>1.) discard; float k=1.-r; color=vec4(tone*(.15*k*k*k+.05*exp(-r*r*22.)),0.); }`];

// The fountains. Each throws one tall plume, and round it ten thin streams that arch over into the pool, where basin.js lets rings
// run out from them. A drop is drawn along its way, as far as it flies while the eye takes it in, and lit from the water below.
const plume = 130, streams = 10, each = 26, drops = plume+streams*each, nozzle = .44;
const jets = [`${shared}
out vec2 q;
out vec3 tone;
${lens}
const vec2 JETS[${plan.jets.length}]=vec2[](${plan.jets.map(([x,y]) => `vec2(${n(x)},${n(y)})`).join(",")});
float hash1(float k) { return fract(sin(k*91.73+3.1)*47453.5); }
void main() {
  int of=gl_InstanceID/${drops}, k=gl_InstanceID%${drops};
  float own=float(gl_InstanceID), level=-.16, t, wide, bright;
  vec3 start=vec3(JETS[of],${n(nozzle)}), throw_, p;
  if (k<${plume}) {
    // A head of water that breathes a little, thick at the nozzle and torn apart as it falls.
    float breath=1.+.05*sin(clockTime*1.7+float(of)*2.1)+.03*sin(clockTime*4.3+float(of));
    float fast=(3.9+.55*hash1(own+7.))*breath, out_=.02+.26*hash1(own+9.)*hash1(own+4.), a=6.28318*hash1(own+2.), life=(fast+sqrt(fast*fast+${n(2*9.81*(nozzle+.16))}))/9.81;
    throw_=vec3(cos(a)*out_,sin(a)*out_,fast); t=fract(clockTime/life+hash1(own+.5))*life; wide=.0085+.010*hash1(own+1.); bright=1.;
  } else {
    // The streams hold together nearly all the way.
    int s=(k-${plume})/${each}, i=(k-${plume})%${each};
    float a=(float(s)+.5)*${n(2*Math.PI/streams)}+JETS[of].x, fast=2.05, life=(fast+sqrt(fast*fast+${n(2*9.81*(nozzle-.10+.16))}))/9.81;
    start.z-=.10; start.xy+=vec2(cos(a),sin(a))*.10; throw_=vec3(vec2(cos(a),sin(a))*${n(.46)}/life,fast);
    t=fract(clockTime/life+(float(i)+.3*hash1(own))/${n(each)})*life; wide=.0062+.0025*sin(float(i)*2.4); bright=.8;
  }
  p=start+throw_*t-vec3(0.,0.,4.905*t*t);
  vec3 way=throw_-vec3(0.,0.,9.81*t);
  vec4 here=lensed(p), there=lensed(p+way*(k<${plume} ? .020 : .026));
  q=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;
  vec2 along=(there.xy/max(.2,there.w)-here.xy/max(.2,here.w))*extent, d=length(along)>1e-3 ? normalize(along) : vec2(0.,1.);
  // Never thinner than a point of the picture: what it lacks in width it loses in light.
  float size=wide*scale.y*extent.y*.5/max(.2,here.w), drawn=max(size,.75), long_=length(along)*.5*.5+drawn;
  gl_Position=p.z<level ? vec4(2.,2.,2.,1.) : vec4(here.xy+(d*q.y*long_+vec2(-d.y,d.x)*q.x*drawn)*2./extent*here.w,here.zw);
  float below=p.z-level;
  tone=(vec3(.34,.60,.66)*exp(-below*1.1)+vec3(.30,.25,.19))*bright*min(1.,size/drawn*1.15)*(1.-.30*t);
}`,`${shared}
in vec2 q;
in vec3 tone;
out vec4 color;
// Clear water: bright along its edges and in one glint, and between them one looks through it.
void main() { float r=length(q*vec2(1.,.98)); if (r>1.) discard; float rim=smoothstep(.25,.85,r)*(1.-smoothstep(.85,1.,r)), glint=exp(-dot(q-vec2(-.3,.3),q-vec2(-.3,.3))*9.); color=vec4(tone*(.30*(1.-r*r)+.65*rim+.9*glint),0.); }`];

// given: the light on the stone and the hall's own picture, both decoded, and the sky's renderer.
export const facadePass = ({ light, hall, leaves, sky }) => gl => {
  const set = (source, own = []) => { const program = compile(gl,...source), at = { program }; for (const name of ["eye","stature","lift","scale","extent","clockTime","open","portrait","grains",...own]) at[name] = gl.getUniformLocation(program,name); return at; };
  const heavenly = ["turned","vista","galaxy","vantage","pixel","drifting"];
  const pictures = ["daylight","half_","naming","pathway","plaque_","grown","inside_","foliage","shapes","mirrored",...heavenly], finish = built.slice(0,built.indexOf("// The hall seen"));
  const stones = parts.map(part => set(sourceOf(part),pictures)), leafy = set(leafSources(shared,lens,finish),["daylight","half_","first","framing","many","foliage","shapes"]), over = set(above,heavenly), halo = set(haloed), spray = set(jets), jewel = set(lustreSources(shared,lens));
  const picture = (unit, source, smooth, format = gl.RGBA) => {
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D,0,format===gl.RED ? gl.R8 : format,format,gl.UNSIGNED_BYTE,source);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.BROWSER_DEFAULT_WEBGL);
    if (smooth) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,smooth ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    source.close?.();
    gl.activeTexture(gl.TEXTURE0);
  };
  const model = plan.entranceModel(), { index, near } = runs(model,partOf), leafed = leafMesh(), rows = Math.ceil((model.count+leafed.count)/512);
  leaves.forEach(lay => lay(gl));
  picture(lightUnit,light,false); picture(namingUnit,inscribed(),true,gl.RED); picture(plaqueUnit,engraved(),true,gl.RED); picture(insideUnit,hall,true); picture(pathwayUnit,pathSheet(),true);
  const before = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
  const buffer = data => { gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW); };
  const body = gl.createVertexArray(), bare = gl.createVertexArray(), lights = gl.createVertexArray(), four = new Int8Array(4*model.count);
  for (let i=0;i<model.count;i++) { four.set(model.normal.subarray(3*i,3*i+3),4*i); four[4*i+3] = model.sunk[i]; }
  gl.bindVertexArray(body);
  [[model.at,3,gl.FLOAT,false],[four,4,gl.BYTE,true],[model.material,1,gl.UNSIGNED_BYTE,false],[model.along,1,gl.FLOAT,false]].forEach(([data,size,type,whole],k) => { buffer(data); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k,size,type,whole,0,0); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);
  // The chandelier: a place, a material and a direction to each corner. Its candles are the last of the halos.
  const jewels = gl.createVertexArray(), cut_ = lustreMesh(), plain = lustreMesh(true), cutting = new Float32Array(cut_.length+plain.length);
  cutting.set(cut_); cutting.set(plain,cut_.length);
  gl.bindVertexArray(jewels);
  buffer(cutting);
  [[4,0],[3,16]].forEach(([size,from],k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k,size,gl.FLOAT,false,28,from); });
  // The leaves: four lines of four numbers to each card (leafage.js).
  const foliage = gl.createVertexArray();
  gl.bindVertexArray(foliage);
  buffer(leafed.data);
  const planting = gl.getParameter(gl.ARRAY_BUFFER_BINDING), from_ = first => { for (let k=0;k<4;k++) gl.vertexAttribPointer(k,4,gl.FLOAT,false,64,64*first+16*k); };
  for (let k=0;k<4;k++) { gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k,1); }
  from_(0);
  const { lustre } = plan, halos = [...plan.halos(),...plan.fires.map(([x,y,z]) => [x,y,z,.62,1,1,-1]),...candles().map(([x,y,z]) => [lustre.x+lustre.size*x,lustre.y+lustre.size*y,lustre.top+lustre.size*z,.38,1,.74,.42])];
  gl.bindVertexArray(lights);
  buffer(new Float32Array(halos.flat()));
  [[4,0],[3,16]].forEach(([size,from],k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k,size,gl.FLOAT,false,28,from); gl.vertexAttribDivisor(k,1); });
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER,before);
  const state = { open:0, wanted:0 };
  let last = null;
  function common(at, { camera, zoom, lift, time, w, h }) {
    gl.useProgram(at.program);
    gl.uniform4f(at.eye,...camera.slice(0,4)); gl.uniform1f(at.stature,camera[4]); gl.uniform1f(at.lift,lift); gl.uniform2f(at.scale,...zoom);
    gl.uniform2f(at.extent,w,h); gl.uniform1f(at.clockTime,time); gl.uniform1f(at.open,state.open); gl.uniform1i(at.grains,5); gl.uniform1f(at.portrait,0);
  }
  function masonry(shot, drawn_, portrait = 0) {
    const seen = near(shot.camera[0],shot.camera[1]);
    stones.forEach((part,k) => {
      if (!drawn_(k)) return;
      common(part,shot); sky.bind(part,entrance,shot); gl.uniform1f(part.portrait,portrait);
      for (const [name,unit] of [["daylight",lightUnit],["naming",namingUnit],["pathway",pathwayUnit],["inside_",insideUnit],["plaque_",plaqueUnit],["grown",grownUnit],["foliage",leafUnit],["shapes",reliefUnit],["mirrored",mirroredUnit]]) gl.uniform1i(part[name],unit);
      gl.uniform1i(part.half_,rows);
      gl.bindVertexArray(body);
      for (const [count,from,of] of seen) if (of===k) gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,from);
    });
  }
  function planted(shot, framing = 0) {
    common(leafy,shot);
    const many = !framing && gl.getParameter(gl.SAMPLES) > 1;
    for (const [name,unit] of [["daylight",lightUnit],["foliage",leafUnit],["shapes",reliefUnit]]) gl.uniform1i(leafy[name],unit);
    gl.uniform1i(leafy.half_,rows); gl.uniform1f(leafy.framing,framing); gl.uniform1f(leafy.many,many ? 1 : 0);
    gl.bindVertexArray(foliage);
    if (many) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    // What a picture keeps as its fourth number is light that is given off, which leaves have none of (render-passes.js). Here
    // it only says how much of a point a leaf covers, so it is not written. The portraits keep it: the pools ask for it.
    if (!framing) { const clear = gl.getParameter(gl.COLOR_CLEAR_VALUE); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.clearColor(...clear); gl.colorMask(true,true,true,false); }
    // The trees before the visitor, and then the hedges. The portraits take them all.
    const held = gl.getParameter(gl.ARRAY_BUFFER_BINDING), last_ = leafed.rows.at(-1).to, [x,y,s,c] = shot.camera;
    gl.bindBuffer(gl.ARRAY_BUFFER,planting);
    for (const [from,to] of framing ? [[0,last_]] : [standing(leafed.rows,x,y,s,c),[last_,leafed.count]]) {
      if (to<=from) continue;
      from_(from); gl.uniform1i(leafy.first,model.count+from);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,to-from);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,held);
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.colorMask(true,true,true,true);
  }
  // What the pools mirror, taken once: the building from the middle of the court, and above it a portrait of every tree.
  function portraits(time) {
    const target = gl.createFramebuffer(), depth = gl.createRenderbuffer(), { wide, high, eye, scale } = sheet, shot = { camera:[eye[0],eye[1],0,1,eye[2]], zoom:scale, lift:lowered, time, w:wide, h:high/2 };
    gl.activeTexture(gl.TEXTURE0+mirroredUnit);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texStorage2D(gl.TEXTURE_2D,5,gl.RGBA8,wide,high);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    for (const side of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,side,gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,gl.getParameter(gl.TEXTURE_BINDING_2D),0);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,wide,high);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    gl.viewport(0,0,wide,high);
    const clear = gl.getParameter(gl.COLOR_CLEAR_VALUE);
    gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.clearColor(...clear);
    planted(shot,1);
    gl.viewport(0,0,wide,high/2);
    masonry(shot,k => k < parts.length-1,1);
    gl.deleteFramebuffer(target); gl.deleteRenderbuffer(depth);
    gl.activeTexture(gl.TEXTURE0+mirroredUnit);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE0);
  }
  let taken = false;
  return {
    state,
    sheen:.34,
    // How far the view is raised to take in the whole height of it: less, the nearer the visitor comes, and level under the portico.
    raised:y => -.34*max(0,min(1,(3-y)/14)),
    // What the finishing pass is told: everything stands at half its size. The pools mirror by themselves (basin.js).
    halved:({ camera }) => ({ eye:[camera[0]/2,camera[1]/2,camera[2],camera[3],camera[4]/2], pools:false }),
    draw(shot, target) {
      const dt = last===null ? 0 : max(0,min(.15,(performance.now()-last)/1000));
      last = performance.now();
      state.open += (state.wanted-state.open)*(1-exp(-dt*1.7));
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      if (!taken) { taken = true; portraits(shot.time); }
      gl.bindFramebuffer(gl.FRAMEBUFFER,target);
      gl.viewport(0,0,shot.w,shot.h);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      // The trees first: what they hide of the building is then not worked out at all.
      planted(shot);
      masonry(shot,() => true);
      common(jewel,shot);
      gl.bindVertexArray(jewels);
      if (plainFrom(shot.camera[0],shot.camera[1])) gl.drawArrays(gl.TRIANGLES,cut_.length/7,plain.length/7); else gl.drawArrays(gl.TRIANGLES,0,cut_.length/7);
      common(over,shot); sky.bind(over,entrance,shot);
      gl.bindVertexArray(bare);
      gl.drawArrays(gl.TRIANGLES,0,3);
      sky.draw(entrance,shot,undefined,shot.still);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE); gl.depthMask(false);
      common(halo,shot);
      gl.bindVertexArray(lights);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,halos.length);
      common(spray,shot);
      gl.bindVertexArray(bare);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,plan.jets.length*drops);
      gl.depthMask(true); gl.disable(gl.BLEND); gl.depthFunc(gl.LESS);
      gl.bindVertexArray(null);
      gl.activeTexture(gl.TEXTURE0);
    }
  };
};
