// Draws the lower level (undercroft.js): the brick vault, the piers and their lamps, the four openings, the lift that comes
// down through the crown, and in each opening its site (worksites.js), lit by one working lamp that throws real shadows.
// The plan repeats, so a wall, a pier and a slice of the vault are each built once and drawn wherever they stand.
import { compile } from "./render-passes.js";
import { meshed } from "./rooms.js";
import { creased, faces } from "./surfaces.js";
import { joiner, panelStand } from "./casework.js";
import { printPass } from "./prints.js";
import { lift, turned, cabin, liftPass, paned, byLift } from "./lift.js";
import { cellar, arch, bay, vaultAt, archAt, openingAt, sites } from "./undercroft.js";
import { pieces, closed, island, lamps, stuff as m } from "./worksites.js";
import { boards, stands, noticeBack } from "./siteboards.js";
import { gateway, courses, collarRound } from "./foundations.js";
import { field } from "./inlays.js";
import { librarySource, made } from "./materials.js";
const { sin, cos, tan, PI, min, max, hypot } = Math;
const tau = PI*2, sides = [-1,1], number = v => v.toFixed(4);
const { wall:A, eighth, south, spring, crown, well, pier } = cellar, half = d => d*tan(eighth), inner = A+arch.thick;
// How far up the shaft can be seen from the cab as it comes down.
const shaftTop = 9.6;
const ivory = made("ivory");
// The slabs of the floor, and how far out their first course begins.
const slab = { wide:1.12, deep:.81, from:field.to-3*.81 };

// --- What the room is built of. A slice of it looks along y, away from the lift ---
const arcs = Array.from({ length:29 },(_,i) => { const a = i*PI/56; return [well+(A-well)*sin(a),spring+(crown-spring)*cos(a)]; });
// A slice of the floor, the vault and the shaft, as wide as one site.
function slice({ quad, tri }) {
  tri([0,0,0],[-half(A),A,0],[half(A),A,0],m.paving);
  arcs.slice(1).forEach(([d,z],i) => { const [e,y] = arcs[i]; quad([-half(e),e,y],[half(e),e,y],[half(d),d,z],[-half(d),d,z],m.vault); });
  const edge = (d,z) => [[-half(d),d,z],[half(d),d,z]], band = (d,z,e,y,w) => { const [a,b] = edge(d,z), [c,f] = edge(e,y); quad(a,b,f,c,w); };
  band(well,crown+.10,well,shaftTop,m.brick);
  for (const [d,z,e,y] of [[well,crown+.10,well,crown-.16],[well,crown-.16,well+.05,crown-.20],[well+.05,crown-.20,well+.24,crown-.20],[well+.24,crown-.20,well+.28,crown-.15],[well+.28,crown-.15,well+.28,crown+.02]]) band(d,z,e,y,ivory);
}
// The wall of a site with its arch, and the bay behind it.
const front = k => kit => {
  const { quad } = kit, own = joiner(kit), edge = archAt(arch), W = half(A), top = spring+.02, w = bay.half, back = inner+bay.deep;
  for (const s of sides) quad([s*arch.half,A,0],[s*W,A,0],[s*W,A,top],[s*arch.half,A,top],m.brick);
  edge.slice(1).forEach(([u,z],i) => {
    const [v,y] = edge[i];
    quad([v,A,y],[u,A,z],[u,A,top],[v,A,top],m.brick);
    quad([v,A-.04,y],[u,A-.04,z],[u,inner,z],[v,inner,y],m.stone);
  });
  for (const s of sides) quad([s*arch.half,A-.04,0],[s*arch.half,inner,0],[s*arch.half,inner,arch.spring],[s*arch.half,A-.04,arch.spring],m.stone);
  gateway(kit,k);
  // The bay, a barrel vault of its own.
  const over = archAt(bay,20);
  quad([-w,inner,0],[w,inner,0],[w,back,0],[-w,back,0],m.screed);
  for (const s of sides) { quad([s*w,inner,0],[s*w,back,0],[s*w,back,bay.spring],[s*w,inner,bay.spring],m.brick); own.block(s*(w-.02),(inner+back)/2,bay.spring,.09,bay.deep,.09,m.stone,.012); }
  over.slice(1).forEach(([u,z],i) => {
    const [v,y] = over[i];
    quad([v,inner,y],[u,inner,z],[u,back,z],[v,back,y],m.barrel);
    quad([v,back,0],[u,back,0],[u,back,z],[v,back,y],m.brick);
    // What of the wall can be seen from behind it.
    quad([v,inner,max(0,openingAt(v))],[u,inner,max(0,openingAt(u))],[u,inner,z],[v,inner,y],m.brick);
  });
}
// The ground that each part which is not always drawn stands on, as half its breadth and how far out it begins and ends.
export const reaches = { post:[1.3,.9,pier+.9], slice:[half(inner+bay.deep)+.2,0,inner+bay.deep+.2], front:[2.95,field.from-.1,inner+bay.deep+.1], works:[bay.half+.3,A-.5,inner+bay.deep+.1] };
// A pier where two walls meet, the rib that springs from it, its lamp, and the line of brass that runs from it to the lift.
function post(kit) {
  const { quad } = kit, own = joiner(kit), w = .60, r = pier;
  courses(kit,w);
  own.block(0,r-.02,spring-.19,2*w,.10,.07,made("bronze"),.012); own.block(0,r-.05,spring-.08,2*w+.05,.15,.13,ivory,.016); own.block(0,r-.075,spring+.02,2*w+.08,.21,.07,ivory,.014);
  own.block(0,(r+1.35)/2,.002,.034,r-1.35,.007,m.brass,.002);
  // The rib follows the vault, square to it all the way.
  const n = 34, k = cos(eighth), at = i => { const a = i*PI/(2*n); return [(well+.10+(A-well-.10)*sin(a))/k,vaultAt(well+.10+(A-well-.10)*sin(a))]; };
  const profile = [[-.10,0],[-.10,.09],[-.058,.145],[.058,.145],[.10,.09],[.10,0]];
  const row = i => {
    const [p,q] = [at(max(0,i-1)),at(min(n,i+1))], t = hypot(q[0]-p[0],q[1]-p[1]), [a,z] = at(i), side = [(q[1]-p[1])/t,-(q[0]-p[0])/t];
    return profile.map(([u,v]) => [u,a+side[0]*v,z+side[1]*v]);
  };
  for (let i=0;i<n;i++) { const [a,b] = [row(i),row(i+1)]; for (let j=0;j<5;j++) quad(a[j],a[j+1],b[j+1],b[j],ivory); }
  // The lamp: a globe in a cage of brass on a bracket.
  const y = r-.20, z = 2.50, turnedAt = rows => rows.map(([s,h,w2]) => [s,z+h,w2]);
  own.block(0,r-.012,z-.02,.17,.035,.30,m.brass,.010); own.limb([[0,r-.02,z-.14],[0,r-.12,z-.17],[0,y,z-.13]],[.014,.013,.016],m.brass,10);
  own.turned(0,y,turnedAt([[.0,-.14],[.062,-.135],[.070,-.115],[.070,-.10],[.058,-.09]]),m.brass,26);
  own.turned(0,y,turnedAt([[.050,-.09],[.060,-.04],[.056,.03],[.034,.075],[0,.085]]),m.glow,26);
  own.turned(0,y,turnedAt([[.0,.135],[.030,.125],[.078,.095],[.082,.088],[.030,.10]]),m.brass,26);
  for (let i=0;i<6;i++) { const a = i*tau/6+.3; own.limb([[.068*sin(a),y+.068*cos(a),z-.10],[.073*sin(a),y+.073*cos(a),z],[.072*sin(a),y+.072*cos(a),z+.092]],[.0045,.0045,.0045],m.brass,5); }
  own.ring([0,y,z-.01],(a,b) => [a,b,0],[0,0,1],.074,.004,m.brass,26,5);
}
// The wall behind the lift, and the two short ones that meet it.
function rear(kit) {
  const { quad } = kit, own = joiner(kit), W = A/cos(eighth), a = 5*eighth;
  quad([-W-.1,south,0],[W+.1,south,0],[W+.1,south,crown+.3],[-W-.1,south,crown+.3],m.brick);
  own.block(0,south+.012,.16,2*W,.05,.32,made("verde",2),.012); own.block(0,south+.02,.345,2*W,.06,.05,ivory,.012);
  for (const s of sides) {
    const at = (u,z) => [s*(A*sin(a)+u*cos(a)),A*cos(a)-u*sin(a),z];
    quad(at(-half(A),0),at(half(A),0),at(half(A),spring+.02),at(-half(A),spring+.02),m.brick);
  }
}
// The lift's own shaft here, whose one pair of doors opens north.
const { r:out, shaft:R, tall, door } = lift;
function cage(kit) {
  const { rod, box } = kit, { at, hoop, band, disc } = turned(kit);
  band(0,.035,0,R+.07); hoop(.035,.022,0,R+.05); disc(.012,R+.06,2); band(0,.05,1,R+.20); disc(.008,R+.20,1,40);
  for (const a of [PI-door,PI/2,.55].flatMap(a => [a,-a])) {
    rod(at(a,0),at(a,shaftTop),.026,0);
    const [x,y] = at(a,0);
    box(x,y,.09,.11,.11,.18,0); box(x,y,.21,.08,.08,.06,1);
  }
  for (const z of [3.6,6.4,8.4]) { hoop(z,.020,0); hoop(z+.09,.012,0); }
  band(tall,tall+.10,0,R+.012); hoop(tall,.020,0,R+.02); hoop(tall+.10,.020,0,R+.02);
  for (const s of sides) {
    for (let i=0;i<9;i++) { const a = s*(PI-door)*i/9, b = s*(PI-door)*(i+1)/9; rod(at(a,.06),at(b,.92),.007,0); rod(at(b,.06),at(a,.92),.007,0); }
    hoop(.92,.016,0,R,s>0 ? 0 : -PI+door,s>0 ? PI-door : 0);
  }
}
// One leaf of the doors, shut. s: which side of the middle it closes.
const leaf = s => kit => {
  const { rod } = kit, { at, hoop } = turned(kit), W = R-.045, a = PI, b = PI+s*door, [p,q] = [min(a,b),max(a,b)];
  for (const k of [a+s*.02,b-s*.02]) rod(at(k,.05,W),at(k,tall-.03,W),.016,0);
  for (const z of [.06,.92,1.02,tall-.04]) hoop(z,z===.06 ? .024 : .013,0,W,p,q);
  for (let i=1;i<5;i++) rod(at(a+s*.02,1.02,W),at(a+s*door*i/5,1.02+.62*sin(PI/2*(1-i/6)),W),.006,0);
  rod(at(a+s*.07,1.06,W-.03),at(a+s*.07,1.40,W-.03),.013,0);
};
function glazing() {
  const data = [], pane = paned(data);
  pane(-PI+door,PI-door,.04,shaftTop,0); pane(PI-door,PI+door,tall+.1,shaftTop,0);
  [4,5].forEach((part,k) => pane(PI,PI+(k ? door : -door),.06,tall-.04,part,R-.045));
  return new Float32Array(data);
}

// --- How it is lit and what it is made of ---
const seen = `
uniform vec4 eye;
uniform float stature, lift;
uniform vec2 scale;
vec4 seen(vec3 p) {
  vec2 delta=p.xy-eye.xy;
  float z=dot(delta,eye.zw);
  return vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),p.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`;
const setting = `
layout(location=0) in vec4 point;
layout(location=1) in vec4 normal;
// place: the turn of the slice it is in, how far out it is set, and how high.
uniform vec4 place;
vec3 set(vec3 p) { return vec3(p.xy*mat2(place.x,place.y,-place.y,place.x),p.z); }`;
// The lamp of a site: where it hangs, its three axes, and how wide it opens.
const cone = `
uniform vec3 lamp, lampSide, lampUp, lampWay;
const float opens=1.52, near=.25, far=6.;
vec3 inBeam(vec3 p) { vec3 d=p-lamp; float z=dot(d,lampWay); return vec3(vec2(dot(d,lampSide),dot(d,lampUp))/(z*opens),z); }`;
const shade = [`#version 300 es
${setting}
${cone}
uniform vec4 tile;
void main() {
  vec3 at=inBeam(point.xyz*.001+vec3(0.,place.z,place.w));
  gl_Position=vec4((at.xy*tile.xy+tile.zw)*at.z,((at.z-near)/(far-near)*2.-1.)*at.z,at.z);
}`,`#version 300 es
precision mediump float;
void main() {}`];
// It is drawn in three parts, each with a program of its own: what stands about, the dressed and the rough stone, and the brick with
// the paving. A card that works through every branch of a program then pays only for the part it draws. What stands in front comes first.
const things_ = 0, stones_ = 1, brick_ = 2, plain = [m.brick,m.vault,m.barrel,m.stone,m.paving,m.screed];
export const partOf = w => w >= 64 ? stones_ : plain.includes(w) ? brick_ : things_;
const solid = part => [`#version 300 es
${seen}
${setting}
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
#define PART ${part}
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
${cone}
out vec4 color;
float hash(vec2 p) { vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f*=f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
${faces}
${librarySource}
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
  if (m==${m.brick}) { base=bricks(q,up); }
  else if (m==${m.vault}) { float a=acos(clamp((at.y-${number(well)})/${number(A-well)},0.,1.)); base=bricks(vec2(at.x+.05,a*${number((A-well+crown-spring)/2*1.12)}),up); }
  else if (m==${m.barrel}) { base=bricks(vec2(at.y,atan(at.x,at.z-(${number(bay.spring+bay.rise-(bay.half**2+bay.rise**2)/(2*bay.rise))}))*${number((bay.half**2+bay.rise**2)/(2*bay.rise))}),up); }
  else if (m==${m.stone}) { base=vec3(.560,.515,.450)*(.84+.24*cloudy(q*5.)+.10*noise(q*46.)); base*=1.-.10*smoothstep(.62,.80,noise(q*vec2(9.,21.)+5.)); gloss=.05; }
  else if (m==${m.paving}) {
    // Honed slate in courses round the lift, every one laid from the middle of its side outward. Where a hall's pattern is let in
    // (foundations.js) the stone is whole.
    const vec2 size=vec2(${number(slab.wide)},${number(slab.deep)});
    vec2 g=at.xy/size+vec2(0.,${number(-slab.from/slab.deep)}); float row=floor(g.y); g.x+=.5*mod(row,2.); vec2 id=floor(g), f=fract(g);
    vec2 off=min(f,1.-f)*size;
    bool whole=world.y>0. && abs(at.x)<${number(field.half+.06)} && at.y>${number(field.from-.05)} && at.y<${number(field.to+.05)};
    float a=whole ? .5 : hash(abs(id+vec2(.5*mod(row,2.),0.))*vec2(1.,3.)+3.), line=whole ? 0. : (1.-smoothstep(.0022,.0022+max(wide,.0012),min(off.x,off.y)))*min(1.,.006/wide);
    // Each from another part of the quarry: cloud on cloud, and a pale vein here and there.
    vec2 cut=at.xy+a*vec2(37.1,19.3); vec4 broad=texture(grains,cut*.078+.3), fine_=texture(grains,cut*.21);
    base=mix(grounds[SLATE]*(.62+.62*broad.r+.18*fine_.b),veins[SLATE],clamp(broad.a*.8+fine_.a*.30*broad.g,0.,1.)*.5)*vec3(1.55,1.50,1.62)*(.86+.28*a);
    base*=1.-.55*line; gloss=.55; sharp=60.;
  }
  else if (m==${m.screed}) { base=vec3(.345,.325,.300)*(.74+.40*cloudy(at.xy*1.7)+.12*noise(at.xy*38.)); base*=1.-.16*smoothstep(.55,.75,noise(at.xy*vec2(1.3,5.)+2.)); }
#else
  if (m==${m.asphalt}) { base=vec3(.095,.097,.108)*(.78+.5*noise(at.xy*95.))*(.85+.3*cloudy(at.xy*2.)); }
  else if (m==${m.brass}) { base=vec3(.80,.62,.36); metal=.85; }
  else if (m==${m.inlay}) { base=vec3(.86,.58,.235)*(.84+.30*cloudy(q*7.)); gloss=.50; sharp=44.; }
  else if (m==${m.wire}) { base=vec3(.95,.70,.38); metal=.55; wrap=.5; own=vec3(.20,.13,.06); }
  else if (m==${m.chrome}) { base=vec3(.74,.77,.82); metal=.92; }
  else if (m==${m.steel}) { base=vec3(.085,.098,.125); gloss=.35; sharp=40.; }
  else if (m==${m.slate}) { base=vec3(.070,.085,.125)*(.9+.2*cloudy(q*9.)); gloss=.35; }
  else if (m==${m.teal}) { base=vec3(.040,.395,.420); gloss=.75; sharp=90.; }
  else if (m==${m.walnut}) { float a=(at.x*.6+at.y*1.)*90.+at.z*14.+4.*noise(vec2(at.x*3.+at.y*3.,at.z*7.)); base=vec3(.185,.095,.052)*(.80+.30*noise(vec2(a*.23,at.z*3.))+.12*sin(a)*(1.-smoothstep(.5,2.,fwidth(a)))); gloss=.22; }
  else if (m==${m.pine}) { vec2 p=flatN.z>.7 ? at.xy : vec2(at.x+at.y,at.z); float a=noise(vec2(p.x*3.,p.y*62.)), k=smoothstep(.93,.98,noise(p*vec2(7.,16.)+3.)); base=mix(vec3(.500,.345,.195),vec3(.620,.455,.275),a)*(1.-.45*k)*(.88+.24*cloudy(p*2.3)); gloss=.05; }
  else if (m==${m.card}) { base=vec3(.80,.775,.725); wrap=.15; }
  else if (m==${m.cream}) { base=vec3(.78,.72,.60)*(.93+.12*noise(q*30.)); }
  else if (m==${m.cloth}) {
    float a=noise(at.xy*5.+at.z*3.), weave=sin(at.x*1900.)*sin((at.y+at.z)*1900.)*.03*(1.-smoothstep(1.,2.5,away)); base=vec3(.500,.476,.430)*(.93+.10*a+weave); wrap=.22;
  }
  else if (m==${m.rubber}) { base=vec3(.045,.045,.050); gloss=.10; }
  else if (m==${m.red}) { base=vec3(.420,.032,.040); gloss=.80; sharp=80.; }
  else if (m==${m.lacquer}) { base=vec3(.022,.018,.038); gloss=.70; sharp=80.; }
  else if (m==${m.orange}) { base=vec3(.820,.235,.050); gloss=.20; }
  else if (m==${m.leaf}) { base=vec3(.105,.255,.120)*(.75+.5*noise(q*120.)); wrap=.2; }
  else if (m==${m.grass}) {
    // The beach runs round the island where shore() in worksites.js comes to .90, a little ragged where the grass stops.
    vec2 p=at.xy-vec2(${number(island.x)},${number(inner+island.y)}); float a=atan(p.y,p.x), r=length(p/vec2(1.13,.79))/(1.+.07*sin(3.*a+.6)+.05*sin(5.*a+2.)+.03*sin(8.*a))+.022*(noise(at.xy*26.)-.5), w=fwidth(r);
    vec3 lawn=vec3(.215,.335,.165)*(.80+.36*cloudy(at.xy*14.)), beach=mix(vec3(.720,.590,.395),vec3(.470,.375,.250),smoothstep(.975,1.0,r))*(.92+.14*noise(at.xy*80.));
    base=mix(lawn,beach,smoothstep(.90-w,.90+w,r)); wrap=.1;
  }
  else if (m==${m.sea}) { float a=cloudy(at.xy*3.+4.); base=mix(vec3(.018,.110,.170),vec3(.035,.235,.275),a); gloss=.95; sharp=140.; }
  else if (m==${m.rose}) { base=vec3(.720,.330,.320); }
  else if (m==${m.ochre}) { base=vec3(.800,.560,.190); }
  else if (m==${m.sky}) { base=vec3(.330,.545,.640); }
  else if (m==${m.roof}) { base=vec3(.500,.185,.115); }
  else if (m==${m.stripes}) {
    float a=(at.x+at.z)*6.6, w=fwidth(a), s=smoothstep(.5-w,.5+w,abs(fract(a)*2.-1.));
    base=mix(vec3(.560,.055,.050),vec3(.800,.745,.640),s)*(.92+.12*noise(q*24.)); gloss=.22;
  }
  else if (m==${m.dark}) { base=vec3(.185,.195,.225); gloss=.95; sharp=60.; }
  else if (m==${m.spent}) { base=vec3(.330,.325,.330); gloss=.9; sharp=60.; }
#endif
  float ndv=max(0.,dot(n,view)), graze=pow(1.-min(1.,ndv),4.);
  // The light that comes from everywhere: least in the bays, in the corners and high in the shaft.
  float inside=smoothstep(${number(A-.1)},${number(A+1.1)},at.y), open=1.;
  if (m==${m.brick} || m==${m.stone} || m==${m.cloth} || m==${m.walnut}) open*=.62+.38*smoothstep(-.05,.55,at.z);
  if (m==${m.paving}) open*=.50+.50*(1.-smoothstep(${number(A-1.)},${number(A+.05)},at.y))*smoothstep(1.0,1.9,length(world.xy));
  if (m==${m.vault}) open*=.55+.45*smoothstep(${number(well)},${number(well+1.6)},at.y);
  if (world.z>${number(crown)}) open*=.22;
  if (m==${m.screed}) open*=.55+.45*(1.-smoothstep(${number(bay.half-.7)},${number(bay.half)},abs(at.x)))*(1.-smoothstep(${number(inner+bay.deep-.8)},${number(inner+bay.deep)},at.y));
  vec3 light=mix(vec3(.310,.262,.252),vec3(.400,.368,.410),n.z*.5+.5)*mix(1.,.60,inside)*open;
  // Whole slices are lit where they stand, so the lamps are weighed in the room's measure.
  vec3 N=vec3(n.xy*mat2(place.x,place.y,-place.y,place.x),n.z), V=vec3(view.xy*mat2(place.x,place.y,-place.y,place.x),view.z), shine=vec3(0.);
  // Brick, cloth and rough stone give nothing back, and nothing is worked out for it.
  bool bright=gloss>0. || metal>0.;
  for (int i=-2;i<3;i++) {
    float a=float(i)*${number(PI/4)};
    vec3 d=vec3(sin(a)*${number(pier-.20)},cos(a)*${number(pier-.20)},2.50)-world; float f=dot(d,d); d*=inversesqrt(f);
    float k=1./(.42+f)*mix(1.,.10,inside);
    light+=vec3(1.,.69,.39)*k*2.05*max(0.,(dot(N,d)+wrap)/(1.+wrap)+.10);
    if (bright) shine+=vec3(1.,.72,.44)*k*1.4*pow(max(0.,dot(N,normalize(d+V))),sharp);
  }
  { vec3 d=vec3(0.,0.,cab+2.15)-world; float f=dot(d,d); d*=inversesqrt(f); float k=smoothstep(-.35,.15,d.z+.55)/(.5+f)*(1.-inside); light+=vec3(1.,.76,.48)*k*1.9*max(0.,dot(N,d)*.8+.2); if (bright) shine+=vec3(1.,.76,.48)*k*.8*pow(max(0.,dot(N,normalize(d+V))),sharp); }
  if (site>=0 && at.y>${number(A-.1)}) {
    vec3 d=lamp-at; float f=dot(d,d); d*=inversesqrt(f);
    vec3 beam=inBeam(at+n*.012);
    float k=beam.z>near ? (1.-smoothstep(.45,1.,length(beam.xy)))/(.62+f)*step(${number(A-.02)},at.y) : 0.;
    if (k>.001) {
      k*=shaded(beam);
      light+=vec3(1.,.86,.66)*k*8.2*max(0.,(dot(n,d)+wrap)/(1.+wrap));
      if (bright) shine+=vec3(1.,.90,.74)*k*4.2*pow(max(0.,dot(n,normalize(d+view))),sharp);
    }
    // The lamp's light comes back off the floor and the walls of its bay.
    light+=vec3(.36,.29,.22)*inside*(.55+.45*max(0.,-n.z))*1.05*open;
    if (site==3) {
      vec3 p=vec3(-.55,${number(inner+3.18)},2.1)-at; float g=dot(p,p); p*=inversesqrt(g);
      light+=vec3(1.,.16,.46)*(.18+.82*max(0.,dot(n,p)))*1.05/(.45+g)*inside;
      vec3 c=vec3(-1.1,${number(inner+3.18)},1.72)-at; float h=dot(c,c); c*=inversesqrt(h);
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
  if (m==${m.glow}) { float face=pow(ndv,.7); rgb=mix(vec3(1.,.62,.27),vec3(1.,.93,.76),face)*1.02; glow=.55*face; }
  // The lamps on the barriers glow and sink, each in its own time. Round the casino's sign the light runs along the bulbs.
  if (m==${m.bulb}) { float face=pow(ndv,.6), beat=at.y>${number(inner+1.8)} ? .5+.5*sin(clockTime*2.1-at.x*3.4+at.z*2.) : .5+.5*sin(clockTime*1.5+float(site)*1.9); rgb=mix(vec3(.98,.45,.12),vec3(1.,.90,.64),face)*mix(.62,1.,beat); glow=.42*face*mix(.35,1.,beat); }
  if (m==${m.pink}) { rgb=mix(vec3(1.,.12,.42),vec3(1.,.80,.88),pow(ndv,2.2)); glow=.62*(.93+.07*sin(clockTime*2.7)); }
  if (m==${m.cyan}) { rgb=mix(vec3(.05,.62,.95),vec3(.80,.98,1.),pow(ndv,2.2)); glow=.52; }
#endif
  color=vec4(rgb,glow);
}`];
// For the tests: the parts that are drawn only where they can be seen.
export const cellarParts = { post, slice, front };
export const cellarSources = [solid(things_),solid(stones_),solid(brick_),shade];

const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], unit = v => { const d = hypot(...v); return v.map(c => c/d); };
// The beam of each site's lamp, in the measure of its slice.
const beams = lamps.map(({ at, toward }) => {
  const from = [at[0],at[1]+inner,at[2]], way = unit(toward.map((v,k) => v-at[k])), side = unit(cross(way,[0,0,1]));
  return { from:from.map((v,k) => v+way[k]*.05), way, side, up:cross(side,way) };
});
const shadeUnit = 18, size = 2048, tiles = [[.5,.5,-.5,-.5],[.5,.5,.5,-.5],[.5,.5,-.5,.5],[.5,.5,.5,.5]];

export function cellarPass(gl) {
  const located = ([vertex,fragment], names) => { const program = compile(gl,vertex,fragment); return Object.fromEntries([["program",program],...names.map(name => [name,gl.getUniformLocation(program,name)])]); };
  const beam = ["lamp","lampSide","lampUp","lampWay","tile","place"];
  const things = [things_,stones_,brick_].map(part => located(solid(part),[...beam,"eye","stature","lift","scale","cab","clockTime","site","fine","shadows","grains"])), casting = located(shade,beam);
  const keep = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
  const body = build => {
    const mixed = meshed(build), raw = new Float32Array(mixed.length), made = gl.createVertexArray();
    // The cab and the hall's lift share a model; the parts that move there carry it in their material.
    if (build===lifted) for (let i=3;i<mixed.length;i+=4) { mixed[i] %= 32; if (mixed[i]===13) mixed[i] = m.rose; if (mixed[i]===5) mixed[i] = m.glow; }
    const runs = []; let filled = 0;
    for (const part of [things_,stones_,brick_]) {
      const first = filled;
      for (let i=0;i<mixed.length;i+=12) if (partOf(Math.floor(mixed[i+3]+.5))===part) { raw.set(mixed.subarray(i,i+12),filled); filled += 12; }
      runs.push([first/4,(filled-first)/4]);
    }
    gl.bindVertexArray(made);
    [[raw,4,gl.FLOAT,false],[creased(raw),4,gl.BYTE,true]].forEach(([data,count,type,whole],k) => {
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k,count,type,whole,0,0);
    });
    return { made, runs, corners:raw.length/4 };
  };
  const lifted = kit => cabin({ ...kit, ...turned(kit) });
  const parts = { slice:body(slice), fronts:sites.map((_,k) => body(front(k))), post:body(post), rear:body(rear), cage:body(cage), stands:body(kit => { stands.forEach(stand => panelStand(kit,stand)); noticeBack(kit); collarRound(kit); }), cab:body(lifted), left:body(leaf(-1)), right:body(leaf(1)), closed:body(closed) }, works = pieces.map(body);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER,keep);
  const prints = printPass(gl,{ program:null },{ 13:boards }), panes = liftPass(gl,{ program:null },glazing());

  function put(set, { made, corners }, turn = 0, inset = 0, high = 0, [first,count] = [0,corners]) {
    if (!count) return;
    gl.uniform4f(set.place,cos(turn),sin(turn),inset,high);
    gl.bindVertexArray(made);
    gl.drawArrays(gl.TRIANGLES,first,count);
  }
  function aim(set, k) {
    const { from, way, side, up } = beams[k];
    gl.uniform3f(set.lamp,...from); gl.uniform3f(set.lampWay,...way); gl.uniform3f(set.lampSide,...side); gl.uniform3f(set.lampUp,...up); gl.uniform4f(set.tile,...tiles[k]);
  }
  // The sites stand still, so what their lamps cast is drawn once.
  let shadows;
  function cast() {
    shadows = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+shadeUnit);
    gl.bindTexture(gl.TEXTURE_2D,shadows);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT16,size,size);
    for (const [name,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D,name,value);
    const target = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadows,0);
    gl.viewport(0,0,size,size);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(casting.program);
    gl.enable(gl.SCISSOR_TEST);
    works.forEach((work,k) => {
      gl.scissor((k%2)*size/2,(k>>1)*size/2,size/2,size/2);
      aim(casting,k);
      put(casting,work,0,inner); put(casting,parts.closed,0,A);
    });
    gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.deleteFramebuffer(target);
    gl.activeTexture(gl.TEXTURE0);
  }
  // How the lift stands: how high the cab's floor is, and how far its doors are open.
  const state = { cab:0, doors:1 };
  function opaque({ camera, zoom, lift:raise, time }, deep) {
    gl.activeTexture(gl.TEXTURE0+shadeUnit); gl.bindTexture(gl.TEXTURE_2D,shadows); gl.activeTexture(gl.TEXTURE0);
    // What lies wholly outside the view is not drawn. within: whether any of a turned box can be seen, from its breadth and its depth.
    const [ex,ey,fx,fy] = camera, edge = 1/zoom[0];
    const within = (turn, half, from, to) => {
      const c = cos(turn), s = sin(turn), at = [[-half,from],[half,from],[half,to],[-half,to]].map(([x,y]) => { const u = x*c+y*s-ex, v = y*c-x*s-ey; return [u*fy-v*fx,u*fx+v*fy]; });
      return at.some(([,z]) => z > 0) && at.some(([x,z]) => x < z*edge+.05) && at.some(([x,z]) => x > -z*edge-.05);
    };
    // What there is to draw, the nearest first, so that no light is worked out for the brick behind it: the part, its site or -1, and how
    // it is set.
    const swung = state.doors*(door+.03), list = [[parts.stands,-1],[parts.cage,-1,0,-out],[parts.cab,-1,0,-out,state.cab],[parts.left,-1,swung,-out],[parts.right,-1,-swung,-out]];
    sites.forEach(({ turn },k) => {
      if (within(turn,...reaches.works)) list.push([parts.closed,k,turn,A],[works[k],k,turn,inner]);
      if (within(turn,...reaches.front)) list.push([parts.fronts[k],k,turn]);
    });
    for (let k=-2;k<3;k++) if (within(k*PI/4,...reaches.post)) list.push([parts.post,-1,k*PI/4]);
    list.push([parts.rear,-1]);
    for (let k=0;k<8;k++) if (within((2*k-3)*eighth,...reaches.slice)) list.push([parts.slice,-1,(2*k-3)*eighth]);
    things.forEach((set,part) => {
      gl.useProgram(set.program);
      gl.uniform4f(set.eye,...camera.slice(0,4)); gl.uniform1f(set.stature,camera[4]); gl.uniform1f(set.lift,raise); gl.uniform2f(set.scale,...zoom);
      gl.uniform1f(set.cab,state.cab); gl.uniform1f(set.clockTime,time); gl.uniform1i(set.fine,+deep); gl.uniform1i(set.shadows,shadeUnit); gl.uniform1i(set.grains,5);
      let here;
      for (const [body,site,...where] of list) {
        if (!body.runs[part][1]) continue;
        if (site!==here) { here = site; gl.uniform1i(set.site,site); if (site>=0) aim(set,site); }
        put(set,body,where[0],where[1],where[2],body.runs[part]);
      }
    });
  }
  return {
    state, sheen:.42,
    draw(shot, target, deep) {
      if (!shadows) cast();
      gl.bindFramebuffer(gl.FRAMEBUFFER,target);
      gl.viewport(0,0,shot.w,shot.h);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND);
      opaque(shot,deep);
      prints.draw(shot);
      // The lift's glass, in the hall's measure, which it shares with the hall's own.
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
      gl.depthMask(false);
      const [x,y,s,c,high] = shot.camera, S = sin(lift.turn), C = cos(lift.turn);
      panes([...byLift(x,y+out),s*C+c*S,c*C-s*S,high],shot.zoom,shot.lift,[state.cab,0,state.doors]);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
      gl.activeTexture(gl.TEXTURE0);
    }
  };
}
