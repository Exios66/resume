// What the entrance is built of, as its shader sees it: every surface of portico.js cut, laid and finished in the materials of the
// museum's register (materials.js), and lit by the light that was worked out for it (make-entrance.mjs). facade.js puts it together.
import { surfaces } from "./surfaces.js";
import { library, librarySource } from "./materials.js";
import * as plan from "./portico.js";
import { laid } from "./inlays.js";

const n = v => "("+Number(v).toFixed(4)+")", is = (...kinds) => "("+kinds.map(k => "m=="+k).join(" || ")+")";
const names = Object.keys(library), last = plan.rightGrille, { pavement_:floor_, steps, door, podium, words } = plan;
// The two kinds of rhomb: how far the middle of each is from its edges.
const inner = [72,36].map(turn => floor_.side*Math.sin(turn*Math.PI/180)/2);

export const stonework = `
#define SMOOTH_GRAIN
#define hall -1
// The register's number for each kind of corner, or -1 for what grows, burns or flows.
const int kinds[${last+1}]=int[${last+1}](${Array.from({ length:last+1 },(_,k) => names.indexOf(plan.made(k))).join(",")});
// Smooth noise, one cell to a unit, read from the grain that every room shares instead of worked out at each point.
float soft(vec2 p) { return smoothstep(.22,.78,texture(grains,p*.015625).b); }
float noise3(vec3 p) { float z=floor(p.z), f=p.z-z; return mix(soft(p.xy+z*vec2(37.,17.)),soft(p.xy+(z+1.)*vec2(37.,17.)),f*f*(3.-2.*f)); }
${surfaces}
${librarySource}
// How strongly a line w wide shows at a distance d from its middle, for a pixel p across.
float ruled(float d, float w, float p) { return (1.-smoothstep(w-p*.5,w+p*.7,abs(d)))*min(1.,w*1.6/p); }
float star(vec2 p, float points, float inner, float outer) {
  float a=atan(p.x,p.y)*points/6.28318, k=abs(fract(a+.5)-.5)*2.;
  return length(p)-mix(outer,inner,pow(k,.72));
}
// How much brighter or darker a face is for being tilted from n to t, when its light comes mostly from one way.
float tilted(vec3 n, vec3 t, vec3 from) { return clamp((max(0.,dot(t,from))+.30)/(max(0.,dot(n,from))+.30),.35,1.9); }

// One place on the building: what it is cut from, how it is turned in the saw, and how it was laid.
struct Place {
  // The register's number, the turn of the cut, and where on its block it lies, in metres.
  int id, cut;
  vec2 p;
  // How far its colour is from the quarry's, how much of a joint it is, and how much of a bronze line.
  float tone, joint, line;
  // How much of it is ivory let into the stone.
  float inlaid;
  // How the edge of a block leans, along the wall and upward.
  vec2 lean;
};
// An edge taken off a block by w metres, at a distance d inside it: 1 at the very edge.
float arris(float d, float w) { return 1.-smoothstep(0.,w,d); }

// Dressed blocks in courses, each from its own part of the quarry, with a sunk joint and a softened edge.
void ashlar(inout Place at, float along, float z, float wide) {
  float row=(z-.05)/.535, course=floor(row), block=along/1.18+.5*mod(course,2.), up=(fract(row)-.5)*.535, over=(fract(block)-.5)*1.18;
  float own=hash(vec2(floor(block),course)), high=.2675-abs(up), side=.59-abs(over), near=1.-smoothstep(.010,.030,wide);
  at.joint=max(ruled(high,.0045,wide),ruled(side,.004,wide));
  at.tone*=.88+.20*own;
  at.lean=vec2(sign(over)*arris(side-.004,.022),sign(up)*arris(high-.0045,.022))*near;
  at.p+=vec2(own*7.3,course*.37+own*3.1);
}
// A column is a stack of drums, each turned from a block of its own.
void drums(inout Place at, vec3 world, float sunk, float wide) {
  float which=floor(world.x/2.4)*2.+step(5.5,world.y), row=(world.z-${n(podium+.5)})/1.737, drum=floor(row), own=hash(vec2(which,drum));
  at.joint=ruled((.5-abs(fract(row)-.5))*1.737,.0025,wide)*.45;
  at.tone*=(.93+.12*own)*(1.-.34*sunk);
  at.p+=vec2(own*5.1,own*9.7);
}
// The two green bands, edged in bronze, that lead from the compass across the court, up the steps and to the floor before the doors.
bool banded(inout Place at, float a, float wide) {
  at.line=max(at.line,max(ruled(a-2.75,.016,wide),ruled(a-3.26,.016,wide)));
  if (a<2.75 || a>3.26) return false;
  at.id=VERDE; at.cut=5; at.tone=1.; at.joint=0.;
  return true;
}
void treads(inout Place at, vec3 world, bool top, float wide) {
  float row=floor((world.y-${n(steps.foot)})/${n(steps.deep)}+.08), block=world.x/1.72+.5*mod(row,2.), own=hash(vec2(floor(block),row));
  at.p=top ? world.xy : world.xz;
  at.joint=ruled((.5-abs(fract(block)-.5))*1.72,.004,wide)*.8;
  at.tone*=.90+.14*own;
  at.p+=own*4.7;
  banded(at,abs(world.x),wide);
}
// The compass of stars: sixteen points of two stones on a green ground, with the houses of the sky round it.
void compass(inout Place at, vec2 o, float r, float wide) {
  float t=atan(o.x,o.y), half_=step(0.,sin(t*8.));
  float small=star(vec2(o.x*cos(.3927)-o.y*sin(.3927),o.x*sin(.3927)+o.y*cos(.3927)),8.,.62,1.55), main=star(o,4.,.40,2.02), diag=star(vec2(o.x-o.y,o.x+o.y)*.7071,4.,.40,1.72);
  at.id=VERDE; at.cut=2; at.tone=.62; at.joint=0.; at.line=0.;
  if (small<0.) { at.id=half_>.5 ? SLATE : IVORY; at.cut=3; at.tone=half_>.5 ? 1.1 : .52; }
  if (diag<0.) { bool lit=sin(4.*t+3.14159)>0.; at.id=lit ? VERDE : IVORY; at.cut=lit ? 7 : 1; at.tone=lit ? 1.7 : .78; }
  if (main<0.) { bool lit=sin(4.*t)>0.; at.id=lit ? SLATE : IVORY; at.cut=lit ? 4 : 8; at.tone=1.05; }
  at.line=max(ruled(small,.010,wide)*step(0.,min(diag,main)),max(ruled(diag,.012,wide)*step(0.,main),ruled(main,.014,wide)));
  at.line=max(at.line,max(ruled(r-2.10,.018,wide),max(ruled(r-2.50,.020,wide),ruled(r-.34,.016,wide))));
  if (r>2.10 && r<2.50) at.line=max(at.line,ruled(abs(fract(t*24./6.28318+.5)-.5)*6.28318/24.*r,.010,wide));
  if (r<.34) at.line=1.;
}
// One of the sixteen round stones in the path, two by two: honed slate with a room's own pattern let in, in a rim of green marble
// between two bronze lines. The patterns are on one sheet (inlays.js).
#ifdef PATHWAY
uniform sampler2D pathway;
bool roundel(inout Place at, vec2 p, float wide) {
  float pair=floor((p.y-${n(laid.first)})/${n(laid.pitch)}+.5), side=step(0.,p.x);
  vec2 o=p-vec2(${n(laid.aside)}*(side*2.-1.),${n(laid.first)}+pair*${n(laid.pitch)});
  float r=length(o), k=pair*2.+side;
  if (pair<0. || pair>7. || r>${n(laid.radius+laid.rim+.012)}) return false;
  at.joint=0.; at.line=max(ruled(r-${n(laid.radius)},.012,wide),ruled(r-${n(laid.radius+laid.rim)},.012,wide));
  if (r>${n(laid.radius)}) { at.id=VERDE; at.cut=2; at.tone=1.; return true; }
  at.id=SLATE; at.cut=int(mod(k*3.,10.)); at.tone=.80; at.p+=k*1.7;
  // So many dots of the sheet to a metre of the court.
  const float dots=${n(384/2/laid.room/laid.radius)};
  // Seen along the ground a dot of the screen is long and narrow, so it takes the mean of five places one behind the other.
  vec2 way=p-eye.xy; float far=length(way), long_=wide*max(1.,length(vec2(far,stature))/stature), lod=max(0.,log2(wide*dots)+.3);
  vec3 c=vec3(0.);
  for (int i=-2;i<=2;i++) {
    vec2 s=(o+way*(float(i)*.2*long_/max(far,.01)))*${n(1/2/laid.room/laid.radius)}+.5;
    c+=.2*textureLod(pathway,(vec2(mod(k,4.),floor(k/4.))+clamp(vec2(s.x,1.-s.y),.01,.99))*.25,lod).rgb;
  }
  // Near to, an edge is as sharp as the saw left it.
  c=clamp((c-.5)*max(1.,.8/(long_*dots))+.5,0.,1.)*(1.-smoothstep(${n(laid.radius-.05)},${n(laid.radius-.03)},r));
  if (c.b>.5) { at.id=VERDE; at.tone=1.9; }
  at.inlaid=c.r; at.line=max(at.line,c.g);
  return true;
}
#endif
// The court: long slabs on either side of a way of eight-sided stones, which leads from the compass to the steps.
void court(inout Place at, vec2 p, float wide) {
  float a=abs(p.x);
  if (a>=3.3 || p.y<-37.) {
    vec2 s=p/vec2(1.24,.62), cell;
    cell.y=floor(s.y); s.x+=.5*mod(cell.y,2.); cell.x=floor(s.x);
    vec2 b=min(fract(s),1.-fract(s))*vec2(1.24,.62);
    at.tone=.46+.16*hash(cell);
    at.cut=int(hash(cell+7.)*9.99);
    at.joint=ruled(min(b.x,b.y),.006,wide);
    return;
  }
  vec2 o=p-vec2(0.,-23.4), q=p/.86, c=floor(q+.5), f=abs(fract(q+.5)-.5);
  float r=length(o), d=(1.-f.x-f.y)*.86;
  if (r<2.62) { compass(at,o,r,wide); return; }
#ifdef PATHWAY
  if (roundel(at,p,wide)) return;
#endif
  at.tone=mod(c.x+c.y,2.)<.5 ? .98 : .58;
  at.tone*=.92+.14*hash(c);
  at.cut=int(hash(c+3.)*9.99);
  at.joint=ruled((.5-max(f.x,f.y))*.86,.005,wide);
  // A small green stone where four corners meet.
  if (a<2.6) { if (d<.13) { at.id=VERDE; at.tone=1.; at.joint=0.; } at.line=ruled(d-.13,.006,wide); }
  banded(at,a,wide);
}
// How far outside the tiling a place on the portico's floor is.
float beyond(vec2 p) { vec2 far=max(vec2(${n(floor_.west)},${n(floor_.south)})-p,p-vec2(${n(floor_.east)},${n(floor_.north)})); return max(far.x,far.y); }
// Round the portico's tiling runs a border: green marble between two bronze lines, in a field of travertine slabs.
void border(inout Place at, vec2 p, float wide) {
  vec2 far=max(vec2(${n(floor_.west)},${n(floor_.south)})-p,p-vec2(${n(floor_.east)},${n(floor_.north)}));
  float d=beyond(p);
  at.line=max(ruled(d-.018,.016,wide),ruled(d-.30,.014,wide));
  if (d<.30) { at.id=VERDE; at.cut=far.x>far.y ? 5 : 0; return; }
  float block=(far.x>far.y ? p.y : p.x)/1.3;
  at.joint=ruled((.5-abs(fract(block)-.5))*1.3,.004,wide);
  at.tone*=.90+.12*hash(vec2(floor(block),step(far.y,far.x)));
}
// A rhomb of the tiling, sawn along its own length, in a bronze joint.
void rhomb(inout Place at, int m, float sunk, float wide) {
  bool thin=(m&1)==1;
  at.cut=(m-${plan.tiles})/2;
  at.line=ruled(sunk*(thin ? ${n(inner[1])} : ${n(inner[0])}),.0038,wide);
}
Place placed(int m, vec3 world, vec3 n, float along, float sunk, float wide) {
  bool level=abs(n.z)>.7;
  Place at=Place(m>=${plan.tiles} ? ((m&1)==1 ? VERDE : IVORY) : kinds[m],0,level ? world.xy : vec2(along,world.z),1.,0.,0.,0.,vec2(0.));
  if (m>=${plan.tiles}) { if (beyond(world.xy)>0.) { at.id=IVORY; border(at,world.xy,wide); } else rhomb(at,m,sunk,wide); }
  else if (${is(plan.ashlar)}) ashlar(at,world.z>18.5 ? along : dot(world.xy,normalize(vec2(-n.y,n.x)+1e-5)),world.z,wide);
  else if (${is(plan.shaft)}) drums(at,world,sunk,wide);
  else if (${is(plan.tread)}) treads(at,world,level,wide);
  else if (${is(plan.paving)}) { if (world.z>1.9) border(at,world.xy,wide); else court(at,world.xy,wide); }
  // Green marble is dark under a night sky.
  if (at.id==VERDE) at.tone*=.66;
  return at;
}

// What stands round a polished thing at night: the lit court below, the glow at the horizon and the dark above.
vec3 mirrored(vec3 way, vec3 light, vec3 low) {
  float up=way.z, flash=exp(-pow(abs(up+.10)*3.2,2.))*.85+.30*(1.-smoothstep(-.7,.15,up))+.10*max(0.,up);
  return light*(.42+1.35*flash)+low*.30*exp(-up*up*9.);
}
vec3 metal(vec3 tone, vec3 view, vec3 n, vec3 from, vec3 light, vec3 low, vec2 sheen) {
  vec3 way=reflect(view,n);
  float e=min(1.1,max(light.r,max(light.g,light.b))), rim=pow(1.-min(1.,abs(dot(view,n))),4.);
  return tone*mirrored(way,light,low)+mix(tone,vec3(1.),.35)*e*(rim*.45+pow(max(0.,dot(way,from)),sheen.x)*sheen.y*1.4);
}
// Stone keeps its own colour, and its polish lays a little of the surroundings over it.
vec3 polished(vec3 base, vec3 view, vec3 n, vec3 from, vec3 light, vec3 low, vec2 sheen) {
  vec3 way=reflect(view,n);
  float graze=pow(1.-clamp(-dot(view,n),0.,1.),4.), shine=sheen.y*(.10+.90*graze);
  return base*light*(1.-.5*shine)+mirrored(way,light,low)*shine*.55+light*pow(max(0.,dot(way,from)),sheen.x)*sheen.y*.45;
}
`;
