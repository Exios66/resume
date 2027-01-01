// The Digital Mailroom's sorting hall. Letters drop from the roof to a gate that reads each one. A letter it
// is sure of leaves at once by the tube of its kind; a doubtful one goes round for a second reading, and one
// that is still doubtful goes to a person's desk. The wall holds one pigeonhole for each document of the
// project's public dataset, in blocks as large as its five kinds are.
import { sortingClock, hourHand, minuteHand } from "./clock.js";
import { inPassage } from "./threshold.js";
const { sin, cos, atan2, hypot, min, max, floor, sqrt, PI, abs } = Math;
const tau = PI*2;

// The dataset's five kinds of document, in the order the wall keeps them, and how many it holds of each
// (projects/digital-mailroom/appendix.qmd). Together they fill 127 columns of 26 exactly.
export const kinds = [["Contracts",600],["Correspondence",1000],["Merger agreements",152],["Insurance claims",1100],["Corporate records",450]];
export const wall = { columns:127, rows:26, step:.175, low:.98, y:1.4, r:7.2 };
export const middleOf = k => middle(k);
const { y:cy, r:R } = wall, pitch = wall.step/R, top = wall.low+wall.rows*wall.step;
export const tints = [[.56,.93,1.],[1.,.74,.38],[1.,.42,.68],[.25,.80,.62],[.66,.52,1.]];
const starts = kinds.map((_,k) => kinds.slice(0,k).reduce((n,v) => n+v[1],0));
const bearing = column => (column-wall.columns/2)*pitch;
const middle = k => bearing((starts[k]+kinds[k][1]/2)/wall.rows);

// The desk where a person decides, and the gate the letters drop to.
export const desk = [2.75,-.15], gate = [0,cy,4.15];
// On the desk, the tray that doubtful letters come down to; before it the chair a visitor can sit on.
const tray = [desk[0]-.44,desk[1]+.13];
export const seat = { x:desk[0]+.05, y:desk[1]-.78, eye:1.20 };
const inlet = 9.5;
// The way from the gate to the end of each tube, and to the desk's tray, as four control points.
const ways = [...kinds.map((_,k) => {
  const a = middle(k), at = (r,z) => [r*sin(a),cy+r*cos(a),z];
  return [at(.25,4.05),at(1.5,6.1),at(4.4,5.7),at(5.5,3.3)];
}),[[.1,cy-.2,4.0],[.9,cy-.4,5.3],[tray[0],.35,3.9],[...tray,.93]]];
const bezier = (p,t) => { const s = 1-t; return [0,1,2].map(c => s*s*s*p[0][c]+3*s*s*t*p[1][c]+3*s*t*t*p[2][c]+t*t*t*p[3][c]); };

// What else stands on the floor (mailpieces.js): the middle of each piece and how far round it nobody can walk, both ways.
export const standing = { record:[-3.75,-1.55,1.05,.72] };
// Where a visitor may walk: the hall and the round of the wall, but not through the desk, its chair, the tree or the cases.
export function mailroomPath(x,y) {
  if (inPassage(8,x,y)) return true;
  if (y <= -5.86 || hypot(x,y-cy) < 1.45 || abs(x-desk[0]) < 1.15 && abs(y-desk[1]) < .9 ||
    hypot(x-seat.x,y-seat.y) < .45) return false;
  if (Object.values(standing).some(([u,v,w,d]) => abs(x-u) < w && abs(y-v) < d)) return false;
  return y < cy ? abs(x) < 6.2 : hypot(x,y-cy) < 6.2;
}

// The desk's chair: whether somebody is near enough to take it, and whether a point is on it, or on the desk before it.
export const chairBy = (x, y, within = 1.35) => hypot(x-seat.x,y-seat.y) < within ? { x:seat.x, y:seat.y+.02, eye:seat.eye, face:0, aim:.60 } : null;
export const onChair = (x, y) => hypot(x-seat.x,y-seat.y) < .34;
export const onDesk = (x, y) => abs(x-desk[0]) < .72 && abs(y-desk[1]) < .42;
// The way on foot from one place to another, round what stands between them: straight on if nothing does, and otherwise by
// one or two of the corners that can be turned.
const corners = [[0,-1],[0,-5.9],[-2.1,.2],[-1.6,3.4],[1.6,3.4],[1.35,-1.3],[4.3,-1.6],[4.2,1.2],[-2.2,-3],[-5.3,-1.6]];
export function mailroomWay(x, y, u, v) {
  const clear = ([a,b],[c,d]) => { for (let k=0;k<=40;k++) if (!mailroomPath(a+(c-a)*k/40,b+(d-b)*k/40)) return false; return true; };
  const long = stops => stops.reduce((sum,[a,b],i) => i ? sum+hypot(a-stops[i-1][0],b-stops[i-1][1]) : 0,0);
  const from = [x,y], to = [u,v];
  if (clear(from,to)) return [to];
  const near = corners.filter(p => clear(from,p)), far = corners.filter(p => clear(p,to));
  const ways = near.flatMap(p => far.map(q => p===q ? [p,to] : clear(p,q) ? [p,q,to] : null)).filter(Boolean);
  return ways.length ? ways.reduce((a,b) => long([from,...b]) < long([from,...a]) ? b : a) : null;
}

// --- The letters ---
// A round's two dozen, in the dataset's proportions, then the six that go by at any hour. 5 is a letter only
// a person can place.
const batch = 24, quiet = 34;
export const post = [3,1,0,3,1,4,3,1,0,3,2,1,3,4,0,3,1,5,3,4,1,0,3,1, 1,3,0,4,3,5];
const doubtful = new Set([5,12,17,26,29]);
const every = .36, fall = 1.5, round = 2.3, tube = 2.7, home = .85;
const gated = k => fall+(doubtful.has(k) ? round : 0);
export const sorting = { lasts:17.5, second:every*5+fall+.3, person:every*17+gated(17)+1.2 };
// The hole a letter goes to: somewhere within its own kind's block, above the tubes' ends or below.
export function hole(k) {
  const kind = post[k];
  if (kind > 4) return null;
  const n = starts[kind]+floor(kinds[kind][1]*((k*.618+.29)%1));
  return [floor(n/wall.rows),n%wall.rows];
}
// Letter k, s seconds after it was let go: x, y, z, heading, pitch, roll, size and glow in out[8k…].
function letter(k, s, out, hold) {
  const o = k*8, kind = post[k], loop = doubtful.has(k), sent = s-gated(k), arrives = tube+(kind<5 ? home : 0);
  out.fill(0,o,o+8);
  if (s < 0 || sent > arrives+(kind<5 ? 0 : hold)) return;
  let at, ahead, size = 1, glow = 0, roll = 0;
  if (s < fall) {
    const z = u => inlet+(gate[2]-inlet)*(u/fall)**1.6;
    at = [0,cy,z(s)]; ahead = [0,-.02,-1];
    size = min(1,s*5); roll = .25*sin(s*5+k);
  } else if (sent < 0) {
    // Once round the ring, out of the gate and back into it.
    const u = (s-fall)/round, e = u*u*(3-2*u), a = PI+tau*e, r = 1.0*min(1,sin(u*PI)*3), on = b => [r*sin(b),cy+r*cos(b),gate[2]+.02];
    at = on(a); ahead = on(a+.02).map((v,c) => v-at[c]);
    glow = 1; roll = -.35*min(1,sin(u*PI)*3);
  } else if (sent < tube) {
    const u = sent/tube, e = u<1 ? u*(.55+.45*u) : 1;
    at = bezier(ways[kind],e); ahead = bezier(ways[kind],min(1,e+.01)).map((v,c) => v-(e>.99 ? bezier(ways[kind],.99) : at)[c]);
    glow = max(0,1-sent*2.2);
  } else if (kind < 5) {
    // Out of the tube's end and across to its own hole.
    const u = (sent-tube)/home, [c,row] = hole(k), a = bearing(c+.5), from = ways[kind][3];
    const to = [(R-.05)*sin(a),cy+(R-.05)*cos(a),wall.low+(row+.5)*wall.step];
    at = from.map((v,q) => v+(to[q]-v)*u); at[2] += .35*sin(u*PI);
    ahead = to.map((v,q) => v-from[q]); ahead[2] += 1.1*cos(u*PI);
    size = 1-.35*u;
  } else {
    // It lies in the tray under the lamp, and is taken up when the round ends.
    at = [...tray,.93]; ahead = [.3,-1,0];
    glow = .4; size = min(1,(arrives+hold-sent)*3);
  }
  out.set([...at,atan2(ahead[0],ahead[1]),atan2(ahead[2],hypot(ahead[0],ahead[1])),roll,size,glow],o);
}
// Seconds since letter k was let go: in a round under way, or in the unhurried traffic that never stops.
const flown = (k,time,since) => k<batch ? since<0 ? -1 : since-k*every : (time+4+(k-batch)*quiet/(post.length-batch))%quiet;
// Every letter at a moment. since: seconds since the sorting was set going, or below 0 between rounds.
export function letters(time, since, out = new Float32Array(post.length*8)) {
  post.forEach((_,k) => letter(k,flown(k,time,since),out,k<batch ? sorting.lasts-every*k-gated(k)-tube-.1 : 5));
  return out;
}
// The last few holes to be filled: column, row, seconds since and the kind's number, for the light that spreads from them.
export function posted(time, since, out = new Float32Array(24)) {
  const list = post.map((kind,k) => [k,flown(k,time,since)-gated(k)-tube-home]).filter(([k,age]) => post[k]<5 && age>=0 && age<3.2);
  out.fill(0);
  list.sort((a,b) => a[1]-b[1]).slice(0,6).forEach(([k,age],i) => out.set([...hole(k),age,post[k]+1],i*4));
  return out;
}

const vec = v => "vec3("+v.map(c => c.toFixed(3)).join(",")+")";
// Moves a letter's own mesh to where it is. w: its material, whose fraction is its number.
export const carried = `
uniform vec4 mail[${2*post.length}];
vec3 delivered(vec3 p, float w) {
  int k = int(fract(w)*${post.length}.);
  vec4 at = mail[2*k], how = mail[2*k+1];
  p *= how.z;
  float cr = cos(how.y), sr = sin(how.y), cp = cos(how.x), sp = sin(how.x), ch = cos(at.w), sh = sin(at.w);
  p.xz = vec2(p.x*cr+p.z*sr, p.z*cr-p.x*sr);
  p.yz = vec2(p.y*cp-p.z*sp, p.y*sp+p.z*cp);
  p.xy = vec2(p.x*ch+p.y*sh, p.y*ch-p.x*sh);
  return at.xyz+p;
}`;
// The number on the strip of bronze under a hole: counted up each column in turn, as the kinds are.
export const numbered = (column, row) => column*wall.rows+row+1;
// The figures 0 to 9, each in three by five squares, from the top left.
const figures = ["111101101101111","010110010010111","111001111100111","111001111001111","101101111001001",
  "111100111001111","111100111101111","111001001001001","111101111101111","111101111001111"].map(rows => parseInt(rows,2));
// The wall of pigeonholes, looked into rather than modelled: a sight line is followed to the side, the back or
// the letter of the hole it enters.
export const pigeonholes = `
uniform vec4 posted[6];
uniform vec4 mail[${2*post.length}];
const vec3 inks[6] = vec3[6](${[...tints,[1,.95,.85]].map(vec).join(",")});
const int kindOf[${post.length}] = int[${post.length}](${post.join(",")});
const vec3 lampAt = vec3(${(desk[0]+.42).toFixed(2)},${(desk[1]+.16).toFixed(2)},1.36);
int kindAt(float n) { return n<${starts[1]}. ? 0 : n<${starts[2]}. ? 1 : n<${starts[3]}. ? 2 : n<${starts[4]}. ? 3 : 4; }
const int figures[10] = int[10](${figures.join(",")});
const float tens[4] = float[4](1.,10.,100.,1000.);
float numbered(vec2 cell) { return cell.x*${wall.rows}.+cell.y+1.; }
// How deep a number is cut at p, in squares from its middle.
float engraved(float n, vec2 p) {
  int count = n<10. ? 1 : n<100. ? 2 : n<1000. ? 3 : 4;
  float x = p.x+2.*float(count)-.5, slot = floor(x/4.);
  vec2 e = floor(vec2(x-4.*slot,2.5-p.y));
  if (slot<0. || slot>=float(count) || e.x>2. || e.y<0. || e.y>4.) return 0.;
  int figure = int(mod(floor(n/tens[count-1-int(slot)]+.0001),10.));
  return float((figures[figure]>>int(14.-e.x-3.*e.y))&1);
}
vec4 pigeonhole(vec3 at, vec3 ray, vec3 light) {
  float a = atan(at.x,at.y-${cy.toFixed(2)});
  vec2 g = vec2(a/${pitch.toFixed(6)}+${(wall.columns/2).toFixed(1)}, (at.z-${wall.low.toFixed(2)})/${wall.step.toFixed(3)});
  vec2 cell = floor(g), q = fract(g)-.5, wide = fwidth(vec2(at.x+at.y,at.z))/${wall.step.toFixed(3)};
  float s = sin(a), c = cos(a), blur = max(wide.x,wide.y);
  vec3 d = vec3(ray.x*c-ray.y*s, ray.z, max(.12,ray.x*s+ray.y*c));
  d.xy /= d.z;
  int kind = kindAt(cell.x*${wall.rows}.+cell.y);
  vec3 ink = inks[kind];
  float own = hash(cell+3.1), rim = .425, deep = 1.05;
  // Walnut between the holes, with a brass lip on its edge.
  float edge = max(abs(q.x),abs(q.y));
  vec3 wood = vec3(.30,.165,.09)*(.75+.5*noise(vec2(at.z*3.+cell.x*.7,a*220.)))*light;
  // Inside: how far the sight line runs before it meets a side or the back.
  vec2 side = (rim-sign(d.xy)*q)/(abs(d.xy)+1e-3);
  float run = min(min(side.x,side.y),deep);
  vec3 inside = vec3(.17,.09,.055)*light*(1.15-run/deep*.85)*(side.y<side.x && d.y<0. ? 1.5 : 1.);
  // The document: it stands on the floor of its hole, leaning a little, with its kind's colour along the top.
  float lean = (own-.5)*.22, tall = .58+.20*hash(cell+9.7);
  vec2 p = q+d.xy*(.20+.16*own);
  p.x += lean*p.y;
  float paper = step(abs(p.x),.33)*step(-rim,p.y)*step(p.y,tall-rim);
  float tab = step(tall-rim-.17,p.y);
  vec3 sheet = mix(mix(vec3(.95,.87,.74),ink,.34)*(.78+.22*own),ink*1.15,tab)*light*(.86+.14*step(.02,abs(fract(p.y*9.)-.5)));
  inside = mix(inside,sheet,paper*(run>.2 ? 1. : 0.));
  // Light spreads through the block from where a letter has just gone in.
  float lit = 0.;
  for (int i=0;i<6;i++) {
    if (posted[i].w < .5 || int(posted[i].w)-1 != kind) continue;
    float far = distance(cell,posted[i].xy), age = posted[i].z;
    lit += exp(-pow(abs(far-age*13.)*.33,2.))*exp(-age*1.1)*.8+step(far,.5)*exp(-age*.9)*1.4;
  }
  // A few holes glimmer on their own, as if someone had just looked in.
  lit += .30*smoothstep(.985,1.,sin(clockTime*(.12+.2*own)+own*61.));
  lit = min(lit,1.6);
  inside += ink*lit*(.35+.65*paper);
  float inner = (1.-smoothstep(rim-.5*blur,rim+.5*blur,edge));
  vec3 lip = vec3(.95,.62,.27)*light*1.25;
  vec3 near = mix(mix(wood,lip,(1.-smoothstep(.0,.035+blur,abs(edge-rim)))*.75),inside,inner);
  // A strip of bronze on the shelf before it, with its number.
  vec2 strip = vec2(q.x,q.y+.4325);
  float on = (1.-smoothstep(.0575-.5*blur,.0575+.5*blur,abs(strip.y)))*(1.-smoothstep(.19-.5*blur,.19+.5*blur,abs(strip.x)));
  if (on>0. && blur<.2) {
    float cut = mix(engraved(numbered(cell),strip/.017),.25,smoothstep(.009,.022,blur));
    near = mix(near,mix(vec3(1.10,.80,.40),vec3(.09,.05,.02),cut)*light*(1.5+5.*strip.y),on);
    inner *= 1.-on;
  }
  // Too far off to look into, a hole is the average of what it holds.
  vec3 whole = mix(wood,mix(vec3(.15,.085,.05)*light,mix(vec3(.80,.72,.60),ink,.50)*light,.50),.72)+ink*lit*.5;
  return vec4(mix(near,whole,smoothstep(.30,.75,blur)),.10+.55*min(1.,lit)*inner);
}`;

const sides = [-1,1], end = wall.columns/2*pitch, south = -7.05;
// Where the side openings are cut, from the round to the door, and the crown of the roof.
const bays = [cy,-1.4,-4.2,-6.98], crown = [0,cy,9.9];
// The enamel that marks each kind of document.
const studs = [4,26,8,15,17];

// What the hall is turned from, over the workshop's own tools (rooms.js).
function joinery({ quad, tri }) {
  const lathe = (x,y,rows,m,around=24) => rows.slice(1).forEach(([r,z,own],i) => {
    const [q,w] = rows[i];
    for (let j=0;j<around;j++) {
      const at = (k,s,h) => [x+s*cos(k*tau/around),y+s*sin(k*tau/around),h];
      if (q) tri(at(j,q,w),at(j+1,q,w),at(j+1,r,z),own ?? m);
      if (r) tri(at(j,q,w),at(j+1,r,z),at(j,r,z),own ?? m);
    }
  });
  // A moulding that runs round the wall: [radius, height] pairs, joined in order.
  const steps = 72;
  const sweep = (rows,m) => rows.slice(1).forEach(([r,z,own],i) => {
    const [q,w] = rows[i], at = (k,s,h) => { const a = -end+2*end*k/steps; return [s*sin(a),cy+s*cos(a),h]; };
    for (let k=0;k<steps;k++) quad(at(k,q,w),at(k+1,q,w),at(k+1,r,z),at(k,r,z),own ?? m);
  });
  // The same moulding along the straight sides, and across the south wall.
  const along = (rows,m) => rows.slice(1).forEach(([r,z,own],i) => {
    const [q,w] = rows[i];
    for (const s of sides) quad([s*q,south,w],[s*q,cy+.21,w],[s*r,cy+.21,z],[s*r,south,z],own ?? m);
  });
  return { lathe, sweep, along };
}

function counterAndCornice({ box, bud, sweep, along }) {
  // The counter: walnut doors under a marble top with a brass rail.
  const counter = [[6.72,0],[6.72,.10,2],[6.80,.10,0],[6.80,.80,12],[6.66,.80,0],[6.62,.84,1],[6.62,.92,1],[R,.92,1],[R,wall.low,12]];
  sweep(counter,12); along(counter,12);
  for (let k=0;k<=30;k++) { const a = -end+2*end*k/30; box(6.79*sin(a),cy+6.79*cos(a),.45,.05,.05,.68,0); }
  sweep([[R,wall.low],[R,top]],36);
  // The cornice above it, with an enamel stud for each kind over the middle of its block.
  const cornice = [[R,top],[R-.10,top,12],[R-.10,top+.12,0],[R-.22,top+.16,1],[R-.22,top+.34,1],[R-.34,top+.40,0],[R-.34,top+.46,0],[R,top+.46,1]];
  sweep(cornice,1); along(cornice,1);
  kinds.forEach((_,k) => {
    const a = middle(k), r = R-.27;
    bud(r*sin(a),cy+r*cos(a),top+.25,.085,studs[k]);
  });
}

// The sides are open to the night between fluted piers; the south wall is panelled round the door.
function pier({ quad, lathe }, x, y, r=.27) {
  const at = (j,w,z) => [x+w*cos(j*tau/20),y+w*sin(j*tau/20),z], flute = j => r*(j%2 ? .86 : 1);
  for (let j=0;j<20;j++) quad(at(j,flute(j),1.2),at(j+1,flute(j+1),1.2),at(j+1,flute(j+1)*.9,top-.35),at(j,flute(j)*.9,top-.35),1);
  lathe(x,y,[[0,.92],[r+.12,.92],[r+.12,1.06],[r+.05,1.10,0],[r+.05,1.16,0],[r,1.2]],1,16);
  lathe(x,y,[[r*.9,top-.35],[r+.03,top-.32,0],[r+.03,top-.26,0],[r+.16,top-.08],[r+.16,top+.02]],1,16);
}

function opening({ rod, curve }, s, i) {
  // A brass arch in each opening, with a round light at its crown.
  const mid = (bays[i]+bays[i+1])/2, half = (bays[i]-bays[i+1])/2-.3, spring = top-half-.12;
  const arch = (h,x) => t => { const a = t*PI; return [s*x,mid+h*cos(a),spring+h*sin(a)]; };
  curve(18,arch(half,R-.05),.035,0); curve(18,arch(half-.16,R-.05),.016,0);
  for (let k=1;k<8;k++) { const a = k*PI/8; rod(arch(half-.16,R-.05)(k/8),[s*(R-.05),mid+.42*cos(a),spring+.42*sin(a)],.012,0); }
  curve(12,arch(.42,R-.05),.018,0);
  for (const h of [half,-half]) rod([s*(R-.05),mid+h,.98],[s*(R-.05),mid+h,spring],.035,0);
  rod([s*(R-.05),mid-half,spring],[s*(R-.05),mid+half,spring],.022,0);
}

function side(kit, s) {
  const { box } = kit;
  for (const y of bays) pier(kit,s*(R-.12),y);
  for (let i=0;i<3;i++) opening(kit,s,i);
  for (let i=0;i<9;i++) {
    const x = s*(2.52+i*.52), w = .46;
    box(x,south-.05,2.75,.52,.1,5.5,12);
    for (const [z,h] of [[.62,.9],[2.35,2.2],[4.55,1.7]]) { box(x,south+.015,z,w,.03,h,12); box(x,south+.03,z,w-.12,.03,h-.12,2); }
    box(x,south+.03,1.17,.52,.06,.05,0);
  }
  box(s*4.6,south+.02,top+.23,5.2,.2,.46,1); box(s*4.6,south+.1,top+.02,5.2,.12,.08,0);
}

// Over the door, the sorters' clock.
function clock({ box, rod, curve, tri, bud }) {
  box(0,south-.05,4.93,4.52,.1,1.2,12); box(0,south+.02,top+.23,4.04,.2,.46,1); box(0,south+.1,top+.02,4.04,.12,.08,0);
  const at = (a,q,y=.12) => [q*sin(a),south+y,sortingClock.z+q*cos(a)];
  curve(36,t => at(t*tau,.40),.035,0);
  for (let j=0;j<24;j++) tri(at(0,0,.06),at((j+1)*tau/24,.39,.06),at(j*tau/24,.39,.06),18);
  for (let j=0;j<12;j++) rod(at(j*tau/12,.30,.07),at(j*tau/12,j%3 ? .34 : .26,.07),j%3 ? .008 : .013,2);
  rod(at(0,0,.09),at(0,.19,.09),.014,2+hourHand);
  rod(at(0,0,.10),at(0,.29,.10),.010,2+minuteHand);
  bud(0,south+.11,sortingClock.z,.028,0);
}

function roof({ rod, curve, lathe }) {
  // An iron and brass roof, open to the sky: ribs over the round, arches over the hall.
  const rib = a => t => { const u = t*PI/2, r = .75+(R-.9)*cos(u); return [r*sin(a),cy+r*cos(a),top+.4+(crown[2]-top-.5)*sin(u)]; };
  for (let k=0;k<=12;k++) curve(14,rib(-PI/2+k*PI/12),k%3 ? .035 : .06,k%3 ? 0 : 12);
  for (const t of [.22,.45,.68]) curve(40,v => rib(-PI/2+v*PI)(t),.022,0);
  for (const y of bays.slice(1)) curve(30,t => { const a = t*PI; return [(R-.15)*cos(a),y,top+.4+(crown[2]-top-.5)*sin(a)]; },.06,12);
  for (const t of [.12,.24,.37,.5,.63,.76,.88]) rod([(R-.15)*cos(t*PI),cy,top+.4+(crown[2]-top-.5)*sin(t*PI)],[(R-.15)*cos(t*PI),south,top+.4+(crown[2]-top-.5)*sin(t*PI)],.026,0);
  lathe(0,cy,[[.45,crown[2]-.25],[.78,crown[2]-.18],[.82,crown[2]],[.78,crown[2]+.14],[.45,crown[2]+.1],[.45,crown[2]-.25]],0,28);
}

// --- The sorting tree ---
function sortingTree({ box, rod, curve, tri, lathe }) {
  // A marble drum, a turned stem and the gate: a rose crystal in a brass cage, where every letter is read.
  lathe(0,cy,[[0,.0],[1.12,0],[1.12,.12],[1.02,.16,0],[1.02,.2,0],[.86,.22],[.80,.62],[.86,.70,0],[.86,.76,0],[.62,.80],[.30,.98,0],[.20,1.3,0]],2,32);
  lathe(0,cy,[[.20,1.3],[.13,1.7],[.12,2.5],[.19,2.6],[.12,2.7],[.11,3.3],[.24,3.52],[.30,3.6],[.12,3.66]],0,18);
  for (let j=0;j<8;j++) { const a = (j+.5)*tau/8; box(.84*cos(a),cy+.84*sin(a),.42,.05,.05,.34,0); }
  const [gx,gy,gz] = gate, r = .30, tips = [[gx,gy,gz+.42],[gx,gy,gz-.42]];
  for (let j=0;j<4;j++) for (const tip of tips) tri([gx+r*cos(j*PI/2),gy+r*sin(j*PI/2),gz],[gx+r*cos((j+1)*PI/2),gy+r*sin((j+1)*PI/2),gz],tip,8);
  for (let j=0;j<4;j++) {
    const a = j*PI/2+PI/4, p = [gx+.44*cos(a),gy+.44*sin(a),gz];
    for (const s of sides) rod(p,[gx,gy,gz+s*.60],.016,0);
    rod(p,[gx+.44*cos(a+PI/2),gy+.44*sin(a+PI/2),gz],.016,0);
  }
  // The ring for a second reading, carried on four stays.
  curve(56,t => [1.0*sin(t*tau),cy+1.0*cos(t*tau),gz-.09],.028,0);
  for (let j=0;j<4;j++) { const a = j*PI/2+PI/4; rod([.2*sin(a),cy+.2*cos(a),gz-.62],[1.0*sin(a),cy+1.0*cos(a),gz-.10],.014,0); }
}

// A tube is three rails in brass hoops; the letters show between them.
function tubeOf({ curve }, path, n, hoops, wide, rail, tip) {
  const unit = v => { const d = hypot(...v); return v.map(c => c/d); };
  const frame = t => {
    const p = path(t), q = path(min(1,t+.01)), o = path(max(0,t-.01)), f = unit(q.map((c,i) => c-o[i]));
    const side = unit(abs(f[2])>.995 ? [1,0,0] : [f[1],-f[0],0]), up = [side[1]*f[2]-side[2]*f[1],side[2]*f[0]-side[0]*f[2],side[0]*f[1]-side[1]*f[0]];
    return a => p.map((c,i) => c+wide*(cos(a)*side[i]+sin(a)*up[i]));
  };
  for (let j=0;j<3;j++) { const a = PI/2+j*tau/3; curve(n,t => frame(t)(a),rail,0); }
  for (let k=0;k<=hoops;k++) { const on = frame(k/hoops); curve(12,t => on(t*tau),k===hoops ? .030 : rail,k===hoops ? tip : 0); }
}

function tubes(kit) {
  const { box, rod, curve } = kit, gz = gate[2];
  tubeOf(kit,t => [0,cy,gz+.85+t*(crown[2]-gz-.9)],1,6,.21,.016,0);
  ways.forEach((way,k) => tubeOf(kit,t => bezier(way,k<5 ? .20+.80*t : .22+.67*t),k<5 ? 22 : 18,5,.17,k<5 ? .020 : .012,studs[k] ?? 5));
  // Slim brackets steady the tubes from the cornice.
  for (let k=0;k<5;k++) { const p = bezier(ways[k],.72), a = middle(k); rod([p[0],p[1],p[2]+.17],[(R-.3)*sin(a),cy+(R-.3)*cos(a),top+.3],.012,0); }
  // Brass in the floor runs from the tree to each kind's block.
  for (const q of [1.42,1.52]) curve(56,t => [q*sin(t*tau),cy+q*cos(t*tau),.002],.010,0);
  kinds.forEach((_,k) => {
    const a = middle(k);
    rod([1.52*sin(a),cy+1.52*cos(a),.002],[6.6*sin(a),cy+6.6*cos(a),.002],.012,0);
    for (const q of [2.6,3.9,5.2]) box(q*sin(a),cy+q*cos(a),.006,.09,.09,.012,studs[k]);
  });
  rod([.95,cy-1.18,.002],[desk[0]-.5,desk[1]+.4,.002],.012,0);
}

// --- The desk ---
function deskAndLamp({ box, quad, tri, lathe }) {
  const [dx,dy] = desk;
  box(dx,dy,.76,1.42,.80,.05,12); box(dx,dy,.79,1.10,.56,.012,3); box(dx,dy,.70,1.34,.72,.09,12);
  for (const s of sides) { box(dx+s*.50,dy,.34,.34,.68,.62,12); for (let j=0;j<3;j++) { box(dx+s*.50,dy-.345,.14+j*.19,.29,.02,.16,12); box(dx+s*.50,dy-.36,.14+j*.19,.08,.02,.02,0); } }
  // The tray, and the stamp and its pad. The paper under review lies in the middle (mailpieces.js), and the monitor stands
  // behind it with its keyboard pushed aside (mailscreen.js).
  const [tx,ty] = tray;
  box(tx,ty,.81,.40,.30,.015,0);
  for (const s of sides) { box(tx+s*.2,ty,.84,.012,.30,.06,0); box(tx,ty+s*.15,.84,.40,.012,.06,0); }
  for (let j=0;j<3;j++) box(tx-.01+j*.012,ty-j*.01,.828+j*.014,.29,.19,.010,18);
  box(dx+.42,dy-.24,.803,.17,.12,.018,2); box(dx+.42,dy-.24,.813,.14,.09,.004,13);
  lathe(dx+.285,dy-.17,[[.030,.796],[.030,.803,13],[.033,.806,0],[.033,.813,0],[.028,.818],[.012,.828],[.010,.842],[.017,.858],[.021,.872],[.018,.886],[.009,.894],[0,.896]],12,28);
  // A banker's lamp: a turned brass stem, a green glass shade with closed ends, and the light under it.
  const lx = dx+.42, ly = dy+.16;
  lathe(lx,ly,[[0,.79],[.105,.79],[.107,.80],[.098,.812],[.060,.822],[.034,.836],[.020,.860],[.013,.90],[.013,1.10],[.022,1.112],[.013,1.124],[.013,1.29],[.024,1.30],[.024,1.33],[0,1.345]],0,32);
  const shade = (u,a,q=1) => [lx+u,ly+q*.105*cos(a),1.315+q*.092*sin(a)], turns = 20, cap = .21;
  for (let j=0;j<turns;j++) {
    const a = -.12+j*(PI+.24)/turns, b = -.12+(j+1)*(PI+.24)/turns;
    quad(shade(-cap,a),shade(cap,a),shade(cap,b),shade(-cap,b),14);
    // The ends are rounded in three steps.
    for (const e of sides) for (const [u,q,v,r] of [[0,1,.018,.86],[.018,.86,.028,.55]]) quad(shade(e*(cap+u),a,q),shade(e*(cap+u),b,q),shade(e*(cap+v),b,r),shade(e*(cap+v),a,r),14);
    for (const e of sides) tri(shade(e*(cap+.028),a,.55),shade(e*(cap+.028),b,.55),[lx+e*(cap+.03),ly,1.325],14);
  }
  box(lx,ly,1.322,.36,.06,.02,5);
}

// Pushed back a little from the desk.
function chair({ rod, curve, lathe }) {
  const { x:sx, y:sy } = seat;
  lathe(sx,sy,[[0,.0],[.24,0],[.22,.03],[.03,.06],[.025,.42]],0,12); lathe(sx,sy,[[0,.42],[.22,.42],[.23,.47],[.20,.50],[0,.51]],3,18);
  for (let k=0;k<7;k++) { const a = PI+(k-3)*.32; rod([sx+.21*sin(a),sy+.21*cos(a),.46],[sx+.24*sin(a),sy+.24*cos(a),.84],.010,12); }
  curve(12,t => { const a = PI+(t-.5)*2.1; return [sx+.24*sin(a),sy+.24*cos(a),.85]; },.022,12);
}

// --- The letters, each about its own middle; the shader carries them (delivered, above) ---
function letterModels({ box, tri, bud }) {
  post.forEach((_,k) => {
    const w = (k+.5)/post.length, u = .15, v = .10, h = .006;
    // Seen from the front, a letter's length lies across its way; it flies face up.
    box(0,0,0,2*u,2*v,2*h,34+w);
    for (const s of sides) {
      const z = s*(h+.0015);
      tri([-u,v,z],[u,v,z],[0,-.012,z],35+w);
      tri([-u*.96,v*.98,z*1.2],[u*.96,v*.98,z*1.2],[0,.012,z*1.2],34+w);
      bud(0,.0,z*1.2,.020,35+w);
    }
  });
}

// --- The room ---
export function mailroom(tools) {
  const kit = { ...tools, ...joinery(tools) };
  counterAndCornice(kit);
  for (const s of sides) side(kit,s);
  for (const part of [clock,roof,sortingTree,tubes,deskAndLamp,chair,letterModels]) part(kit);
}

// The way in from the rotunda: a brass and glass letter chute on the west pier, as old lobbies had, with the
// post falling past the glass. It is meshed facing north from the centre and turned to its pier (walk.js).
export const chute = { turn:1.5*PI, r:6.02, size:1.06, z:2.30, stand:4.25 };
export function letterChute({ box, rod, quad, tri, bud, curve }) {
  const y = 6.20, front = y-.13, sides = [-1,1];
  // The shaft: a dark back, brass edges, and a rail across at every storey's height.
  box(0,y+.02,4.25,.30,.10,6.2,2);
  for (const s of sides) { box(s*.165,y-.03,4.25,.035,.20,6.2,0); box(s*.10,front+.01,4.25,.010,.012,6.2,0); }
  for (let z=1.42;z<7.2;z+=.62) box(0,front,z,.36,.03,.05,0);
  // At the top it turns into the wall under a stepped brass hood.
  box(0,y+.36,7.32,.44,1.0,.16,0); box(0,y+.38,7.44,.34,.90,.10,2); box(0,y+.40,7.53,.24,.80,.08,0);
  box(0,y+.40,7.10,.30,.80,.30,2);
  // Letters on their way down.
  [1.62,1.98,3.48,3.93,4.62,5.18,5.95,6.6].forEach((z,i) => {
    const x = .028*sin(i*2.3), a = .30*sin(i*4.1), c = cos(a), s = sin(a), at = (u,v,d=0) => [x+u*c-v*s,front+.045-d,z+u*s+v*c];
    quad(at(-.072,-.105),at(.072,-.105),at(.072,.105),at(-.072,.105),1);
    tri(at(-.072,.105,.004),at(.072,.105,.004),at(0,.005,.004),5);
    bud(...at(0,.012,.006),.013,8);
  });
  // The box that catches them: stepped brass on a marble shelf, a slot under a hood, and the gate's diamond.
  box(0,y-.10,.93,.74,.50,.06,1);
  box(0,y-.08,1.17,.60,.40,.42,0); box(0,y-.08,1.17,.52,.42,.34,2); box(0,y-.08,1.42,.50,.34,.08,0); box(0,y-.08,1.49,.38,.28,.06,0);
  box(0,y-.295,1.27,.34,.03,.035,3); box(0,y-.31,1.305,.40,.05,.025,0);
  const d = y-.305;
  for (const [r,m,o] of [[.095,0,0],[.062,8,.006]]) { tri([0,d-o,1.12+r],[-r,d-o,1.12],[r,d-o,1.12],m); tri([0,d-o,1.12-r],[r,d-o,1.12],[-r,d-o,1.12],m); }
  // A brass bracket each side carries the dial.
  for (const s of sides) curve(8,t => [s*(.17+.40*sin(t*PI)),y-.10,1.68+1.24*t],.018,0);
}
