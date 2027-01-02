// The museum from outside: its plan and its stone. A flight of steps leads up from a court with two long pools to a portico of
// eight Corinthian columns. Behind it stand a drum ringed with columns and a copper dome, and a wing runs out on either side to
// a domed pavilion. Everything is measured in metres, with y running north, in through the door. facade.js draws it and
// forecourt.js says what a visitor does here. Its light is worked out beforehand (scripts/build/make-entrance.mjs).
import { rhombs, lie } from "./penrose.js";
import { mason } from "./mason.js";
import { trees, hedges, wood } from "./grove.js";
import { names, lampstand, fountain, lantern, brazier, armillary } from "./fittings.js";
const { sin, cos, PI, hypot, abs, min, max, floor, ceil, atan2, sqrt } = Math;
const tau = 2*PI;

// What each corner belongs to. From tiles on, they are the floor's rhombs: one number for each of their two shapes and ten ways to lie.
export const stone = 1, ashlar = 2, paving = 3, tread = 4, bronze = 5, gilt = 6, copper = 7, glass = 8, lamp = 9, water = 10, leaf = 11, lawn = 12,
  leftDoor = 13, rightDoor = 14, letters = 15, within = 16, dark = 17, relief = 18, lapis = 19, shaft = 20, verde = 21, thesis = 22, plaque = 23, grille = 24,
  leftGrille = 25, rightGrille = 26, bark = 27, tiles = 64;
// What each is made of, by its name in the museum's register (materials.js). What grows, burns or flows is not in it.
export const materials = { [stone]:"ivory", [ashlar]:"ivory", [shaft]:"ivory", [thesis]:"ivory", [paving]:"ivory", [tread]:"ivory", [verde]:"verde", [letters]:"verde",
  [bronze]:"bronze", [leftDoor]:"bronze", [rightDoor]:"bronze", [plaque]:"bronze", [grille]:"grille", [leftGrille]:"grille", [rightGrille]:"grille",
  [gilt]:"gilt", [relief]:"gilt", [copper]:"copper", [dark]:"slate", [lapis]:"glaze" };
export const living = [glass,lamp,water,leaf,lawn,bark,within];
export const made = kind => kind >= tiles ? kind%2 ? "verde" : "ivory" : materials[kind];

// --- The plan ---
export const steps = { foot:-1.9, count:14, rise:.15, deep:.36, half:8.6 };
export const podium = steps.count*steps.rise, stairHead = steps.foot+steps.count*steps.deep;
export const door = { y:10.2, half:1.62, high:6.3, deep:.9 };
export const pools = { inner:5.1, outer:9.3, south:-25, north:-4.6, coping:.42, high:.20 };
// Where the fountains stand: six in each pool.
export const jets = [-1,1].flatMap(s => Array.from({ length:6 },(_,k) => [s*(pools.inner+pools.outer)/2,pools.south+2.2+k*(pools.north-pools.south-4.4)/5]));
// How high the grass stands over the paving.
const turf = .11;
// The coals of the two fires on the stairs' walls.
export const fires = [-1,1].map(s => [s*(10.05+steps.half)/2,2.3,podium+.56+1.76]);
export const court = { start:-37, stop:-29.5, south:-43, half:4.5 };
export const columns = [1.5,3.95,6.35,8.75].flatMap(x => [[-x,4.45],[x,4.45]]).concat([3.95,8.75].flatMap(x => [[-x,7.1],[x,7.1]]));
export const posts = [-26.6,-3].flatMap(y => [[-4.55,y],[4.55,y]]).concat([-20.5,-9.5].flatMap(y => [[-10.4,y],[10.4,y]]));
// The drum's columns stand at foot, and the dome springs from above their heads.
export const drum = { x:0, y:22.5, r:10.2, foot:19.4, head:25.4, crown:39.5 };

// How high the ground is where somebody stands: up the steps, and level on either side of them.
export const groundAt = (x, y) => podium*max(0,min(1,(y-steps.foot)/(stairHead-steps.foot)));
const near = (list, x, y, r) => list.some(([u,v]) => hypot(x-u,y-v) < r);
// Where one can walk: the court between the pools and round their south end, the steps, and the portico up to the doors.
export function entrancePath(x, y) {
  const a = abs(x);
  if (y < steps.foot) return y > court.south && !near(posts,x,y,.55) && (y < pools.south-.75 ? a < 10.8 : a < court.half || y > pools.north+.75 && a < steps.half-.5);
  if (y < stairHead) return a < steps.half-.35;
  if (y < door.y-.45) return a < 9.1 && !near(columns,x,y,.86);
  return a < door.half-.4 && y < door.y+2.6;
}
// The way in from anywhere: to the middle of the court, and straight up the steps.
export function entranceWay(x, y, u, v) {
  const straight = (a, b, c, d) => Array.from({ length:41 },(_,k) => k/40).every(t => entrancePath(a+(c-a)*t,b+(d-b)*t));
  if (straight(x,y,u,v)) return [[u,v]];
  const spots = [[0,y],[0,v],[0,-28],[0,-3.3],[0,3.4],[0,6],[x,-28],[u,-28],[x,-3.3],[u,-3.3],[x,5.8],[u,5.8],[x,8.8],[u,8.8]].filter(p => entrancePath(...p));
  const nodes = [[x,y],...spots,[u,v]], end = nodes.length-1, far = nodes.map((_,k) => k ? Infinity : 0), from = [], left = new Set(nodes.keys());
  while (left.size) {
    const k = [...left].reduce((a,b) => far[b] < far[a] ? b : a);
    left.delete(k);
    for (const j of left) {
      const long = far[k]+hypot(nodes[j][0]-nodes[k][0],nodes[j][1]-nodes[k][1]);
      if (long < far[j] && straight(...nodes[k],...nodes[j])) { far[j] = long; from[j] = k; }
    }
  }
  const way = [];
  for (let k=end;k;k=from[k]) { if (k===undefined) return [[u,v]]; way.unshift(nodes[k]); }
  return way;
}
// Whether a line of sight from an eye ends at the doors.
export function onDoors([x,y,z], [dx,dy,dz]) {
  if (dy <= 0) return false;
  const t = (door.y-y)/dy, u = x+dx*t, h = z+dz*t-podium;
  return abs(u) < door.half+.5 && h > -.2 && h < door.high+.9;
}

// --- The stone ---
// A Corinthian column: how thick it is at the foot, and how high. detail 1 cuts its flutes and leaves.
function column(kit, x, y, foot, r, high, detail) {
  shaftOf(kit,x,y,foot,r,high,detail);
  capital(kit,x,y,foot,r,high,detail);
}
// The square block of green marble under a column, its upper edge taken off.
function plinth({ carried, slab }, x, y, z, half, high) {
  carried(rect(x-half,y-half,x+half,y+half),[[0,z],[0,z+high-.022],[-.022,z+high]],verde,true,.7);
  slab([x-half+.022,y-half+.022,z+high],[2*half-.044,0,0],[0,2*half-.044,0],[0,0,1],verde,.5);
}
function shaftOf(kit, x, y, foot, r, high, detail) {
  const { turned, net } = kit;
  const round = detail ? 28 : 12, base = r, cap = r*2.3, top = foot+high;
  if (detail) plinth(kit,x,y,foot,r*1.42,r*.30);
  const torus = (out, z, h) => [0,1,2,3,4,5,6].map(k => [out-h*.5+h*.5*sin(k*PI/6),z+h*(1-cos(k*PI/6))/2]);
  turned(x,y,detail ? [...torus(r*1.40,foot+r*.30,r*.30),[r*1.22,foot+r*.60],[r*1.22,foot+r*.625],[r*1.15,foot+r*.66],[r*1.135,foot+r*.71],[r*1.17,foot+r*.765],[r*1.17,foot+r*.79],...torus(r*1.26,foot+r*.79,r*.17),[r*1.09,foot+r*.96],[r*1.09,foot+r*.985],[r*1.01,foot+base]] : [[r*1.35,foot],[r*1.35,foot+r*.5],[r*1.05,foot+base]],detail ? 36 : round,stone);
  // Twenty flutes, hollowed out between flat fillets and rounded off where they end.
  const flutes = 20, across = detail ? 5 : 1, n = detail ? flutes*across : 12, rows = detail ? 13 : 3, low = foot+base, tall = top-cap-low;
  const cut = [0,0,.78,1,.78], place = [0,.2,.38,.6,.82], tip = [0,.1,.72,0,-.72];
  const turn = i => detail ? (floor(i/across)+place[i%across])*tau/flutes : i*tau/n, height = j => detail ? [0,.012,.03,.1,.2,.32,.44,.56,.68,.8,.9,.985,1][j] : j/(rows-1);
  const deep = (j, i) => detail && j>0 && j<rows-1 ? cut[i%across] : 0;
  net(Array.from({ length:rows },(_,j) => Array.from({ length:n },(_,i) => {
    const t = height(j), a = turn(i), w = swell(r,t)*(1-.118*deep(j,i));
    return [x+w*sin(a),y+w*cos(a),low+tall*t];
  })),shaft,(j,i) => { const a = turn(i)+(deep(j,i) ? tip[i%across] : 0); return [sin(a),cos(a),0]; },true,deep);
}
// The shaft swells a little on its way up, and thins toward the top.
const swell = (r, t) => r*(1-.155*t**1.9);
function capital({ turned, net, bar }, x, y, foot, r, high, detail) {
  const top = foot+high, cap = r*2.3;
  // The capital: a bell in two rows of leaves, a scroll at each corner, and a slab hollowed on its four sides.
  const z = top-cap, s = swell(r,1), bell = [[s*1.12,z],[s*1.12,z+r*.10],[s*1.0,z+r*.12],[s*1.02,z+cap*.5],[s*1.22,z+cap*.78],[s*1.42,z+cap*.86]];
  turned(x,y,bell,detail ? 20 : 10,stone);
  if (detail) {
    for (const [row,count,tallLeaf,out] of [[0,8,.44,.34],[1,8,.70,.40]]) for (let k=0;k<count;k++) {
      const a = (k+row*.5)*tau/count, half = tau/count*.44, spine = 6;
      net(Array.from({ length:spine },(_,j) => { const t = j/(spine-1), curl = t**3, h = z+r*.12+cap*tallLeaf*(t-.14*curl*curl), w = s*(1.05+.10*t+out*curl), broad = half*(1-.62*t*t)*(j%2 ? 1 : .86);
        return [-1,0,1].map(i => [x+(w-(i ? .05*r : 0))*sin(a+i*broad),y+(w-(i ? .05*r : 0))*cos(a+i*broad),h]); }),stone,
      (j,i) => { const t = j/(spine-1), b = a+(i-1)*.5, up = -.55*t*t; return [sin(b)*sqrt(1-up*up),cos(b)*sqrt(1-up*up),up]; });
    }
    for (let k=0;k<4;k++) {
      const a = PI/4+k*PI/2, u = sin(a), v = cos(a);
      bar(Array.from({ length:15 },(_,i) => { const t = i/14, b = 4.6*t, q = r*.30*(1-t)*(t > .25 ? 1 : 1), far = s*1.18+r*.42*min(1,t*3); return [x+(far-q*sin(b)*.9)*u,y+(far-q*sin(b)*.9)*v,z+cap*.72+r*.12+q*cos(b)-r*.10*(1-t)]; }),t => r*(.085-.03*t),5,stone);
      const c = k*PI/2, e = sin(c), f = cos(c);
      turned(x+e*s*1.42,y+f*s*1.42,[[0,z+cap*.88],[r*.13,z+cap*.91],[r*.16,z+cap*.955],[r*.10,z+cap],[0,z+cap]],8,stone);
    }
  }
  const w = r*1.42, h = cap*.86, sag = r*.20, edge = 6, ring = [];
  for (let k=0;k<4;k++) for (let i=0;i<edge;i++) { const t = i/edge*2-1, d = w-sag*(1-t*t), c = k*PI/2; ring.push([x+d*sin(c)+t*w*cos(c),y+d*cos(c)-t*w*sin(c)]); }
  net([ring.map(([a,b]) => [a,b,z+h]),ring.map(([a,b]) => [a,b,top])],stone,(_,i) => { const [a,b] = ring[i], l = hypot(a-x,b-y); return [(a-x)/l,(b-y)/l,0]; },true);
}

// An arched window: warm glass behind a moulded frame. It faces the way that turn says, from a point on the wall at its foot.
function window_({ corner, index, net }, x, y, z, turn, half, spring, frame = .22, keyed = true) {
  const u = [cos(turn),-sin(turn)], o = [sin(turn),cos(turn)], n = 12;
  const at = (a, h, out) => [x+u[0]*a+o[0]*out,y+u[1]*a+o[1]*out,z+h];
  const line = wide => [[-half-wide,0],...Array.from({ length:n+1 },(_,i) => { const a = PI-i*PI/n; return [(half+wide)*cos(a),spring+(half+wide)*sin(a)]; }),[half+wide,0]];
  const inner = line(0), first = corner(at(0,spring*.5,.03),[...o,0],glass);
  inner.forEach(([a,h]) => corner(at(a,h,.03),[...o,0],glass));
  for (let i=0;i<inner.length;i++) index.push(first,first+1+i,first+1+(i+1)%inner.length);
  // The frame, from the glass out to the wall.
  const lines = [[0,.03],[0,.16],[frame*.35,.22],[frame*.62,.17],[frame,.17],[frame,0]].map(([wide,out]) => ({ points:line(wide), out }));
  for (let j=0;j<lines.length-1;j++) {
    const [a,b] = [lines[j],lines[j+1]], rise = b.out-a.out, wide = [0,frame*.35,frame*.27,frame*.38,0][j], l = hypot(rise,wide) || 1;
    net([a,b].map(({ points, out }) => points.map(([p,h]) => at(p,h,out))),stone,(_,i) => {
      const c = i===0 || i===1 ? [-1,0] : i>=n+1 ? [1,0] : [cos(PI-(i-1)*PI/n),sin(PI-(i-1)*PI/n)], side = -rise/l, face = wide/l || 0;
      return [u[0]*c[0]*side+o[0]*face,u[1]*c[0]*side+o[1]*face,c[1]*side];
    });
  }
  if (keyed) {
    // A keystone, and a sill on two brackets.
    const key = (a, b, c, d) => net([[at(-a,spring+half-.02,c),at(a,spring+half-.02,c)],[at(-b,spring+half+frame*1.7,d),at(b,spring+half+frame*1.7,d)]],stone,() => [...o,0]);
    key(frame*.34,frame*.52,.26,.32);
    net([[at(-half-frame*1.4,-.02,.34),at(half+frame*1.4,-.02,.34)],[at(-half-frame*1.4,-.02,0),at(half+frame*1.4,-.02,0)]],stone,() => [0,0,1]);
    net([[at(-half-frame*1.4,-.22,.30),at(half+frame*1.4,-.22,.30)],[at(-half-frame*1.4,-.02,.34),at(half+frame*1.4,-.02,.34)]],stone,() => [...o,0]);
  }
}

// The entablature: architrave in two bands, frieze, and a cornice. low is where it starts and high how tall it is.
const crowned = (low, high, out = 1) => { const h = k => low+high*k; return [[0,h(0)],[0,h(.14)],[.05*out,h(.14)],[.05*out,h(.29)],[.12*out,h(.32)],[.02*out,h(.34)],[.02*out,h(.66)],[.14*out,h(.70)],[.14*out,h(.76)],[.62*out,h(.79)],[.62*out,h(.88)],[.72*out,h(.92)],[.80*out,h(.99)],[.80*out,h(1)],[0,h(1.03)]]; };
function rect(x0, y0, x1, y1) { return [[x0,y0],[x1,y0],[x1,y1],[x0,y1]]; }
// Small blocks under a cornice, along a straight line that faces south, west or east.
function dentils({ block }, from, to, y, z, size = .15) {
  const n = floor((to-from)/(size*1.75)+1e-6), gap = (to-from)/n;
  for (let i=0;i<n;i++) block([from+gap*(i+.2),y-size*1.25,z],[from+gap*(i+.2)+size,y,z+size*1.15],stone,1,"wesb");
}

// The path of the Lorenz equations, as the relief in the gable: two wings about their still points.
export function butterfly(count = 1900) {
  let x = -7.2, y = -7.9, z = 25;
  const out = [];
  for (let i=-3600;i<count;i++) {
    for (let k=0;k<2;k++) { const h = .0032, dx = 10*(y-x), dy = x*(28-z)-y, dz = x*y-8/3*z, a = x+h/2*dx, b = y+h/2*dy, c = z+h/2*dz; x += h*10*(b-a); y += h*(a*(28-c)-b); z += h*(a*b-8/3*c); }
    if (i>=0) out.push([x/20,(z-25)/25,y/27]);
  }
  return out;
}

const ceiling = 10.7, high = 2.0, eaves = ceiling+high, half = 9.45, front = 3.72;
// The two lines of words on the front: the name in the frieze, and under it what the museum says, in the upper band of the architrave.
export const words = { name:{ text:"MVSEVM · OF · EMERGENCE", half:8.4, low:ceiling+high*.35, tall:high*.30 }, thesis:{ text:"EMERGENCE IS A PATTERN THAT SIMPLE RULES MAKE TOGETHER", half:8.4, low:ceiling+high*.14, tall:high*.15 } };
function portico(kit) {
  const { slab, block, carried, net } = kit, wall = door.y;
  for (const [x,y] of columns) column(kit,x,y,podium,.50,ceiling-podium,1);
  // Flat columns answer them on the wall behind.
  for (const x of [-8.75,-3.95,3.95,8.75]) {
    block([x-.46,wall-.16,podium],[x+.46,wall,ceiling-1.0],stone,.6,"wes");
    block([x-.60,wall-.26,podium],[x+.60,wall,podium+.15],verde,.6,"west");
    carried([[x-.46,wall],[x-.46,wall-.16],[x+.46,wall-.16],[x+.46,wall]],[[.10,podium+.15],[.10,podium+.24],[.06,podium+.28],[.06,podium+.33],[.02,podium+.38],[0,podium+.42]],stone,false,.6);
    carried([[x-.46,wall],[x-.46,wall-.16],[x+.46,wall-.16],[x+.46,wall]],[[0,ceiling-1.12],[.035,ceiling-1.10],[.045,ceiling-1.07],[.035,ceiling-1.04],[0,ceiling-1.02],[0,ceiling-.62],[.03,ceiling-.60],[.03,ceiling-.56],[.01,ceiling-.54],[.025,ceiling-.42],[.06,ceiling-.31],[.12,ceiling-.22],[.14,ceiling-.20],[.14,ceiling-.15],[.20,ceiling-.13],[.20,ceiling]],stone,false,.6);
  }
  carried([[-half,wall],[-half,front],[half,front],[half,wall]],crowned(ceiling,high),stone,false,.7);
  slab([-half,front,ceiling],[2*half,0,0],[0,.95,0],[0,0,-1],stone,.6);
  coffers(kit);
  dado(kit);
  dentils(kit,-half-.1,half+.1,front-.14,eaves-.60);
  const { name, thesis:said } = words;
  slab([-name.half,front-.035,name.low],[2*name.half,0,0],[0,0,name.tall],[0,-1,0],letters,.7);
  slab([-said.half,front-.0505,said.low],[2*said.half,0,0],[0,0,said.tall],[0,-1,0],thesis,.7);
  gable(kit);
  lanterns(kit);
}
// The ceiling between the beams: eight coffers by three, each stepped twice, with a field of night tiles and a gilded star. A lamp
// behind the lip of the inner step washes each field and is never seen (lamps()).
const deepest = ceiling+.92, across = [-half,...Array.from({ length:7 },(_,i) => (i-3)*2*half/8),half], rows = [[front+.95,6.17],[6.43,8.17],[8.43,door.y]];
export const coffered = across.slice(1).flatMap((x,i) => rows.map(([a,b]) => [(x+across[i])/2,(a+b)/2,(x-across[i])/2-.14,(b-a)/2]));
function coffers({ slab, block, carried, turned }) {
  const wall = door.y;
  slab([-half,front+.95,ceiling],[2*half,0,0],[0,0,.92],[0,1,0],stone,.8);
  for (const x of across) block([x-.14,front+.95,ceiling+.10],[x+.14,wall,deepest],stone,.6,"web");
  for (const y of [6.3,8.3]) block([-half,y-.13,ceiling+.10],[half,y+.13,deepest],stone,.6,"snb");
  for (const [x,y,a,b] of coffered) {
    // Going round against the sun, out is toward the beams; each step runs inward and up.
    const plan = rect(x-a,y-b,x+a,y+b);
    carried(plan,[[-.04,deepest],[-.04,ceiling+.60],[-.26,ceiling+.60],[-.26,ceiling+.54],[-.22,ceiling+.50],[-.14,ceiling+.50],[-.14,ceiling+.38],[-.09,ceiling+.32],[0,ceiling+.32]],stone,true,.6);
    slab([x-a+.04,y-b+.04,deepest],[2*a-.08,0,0],[0,2*b-.08,0],[0,0,-1],lapis,.3);
    turned(x,y,[[.0,deepest-.15],[.05,deepest-.14],[.09,deepest-.10],[.07,deepest-.06],[.17,deepest-.05],[.20,deepest-.02],[.20,deepest]],12,gilt);
  }
}
// The foot of the wall behind the columns: green marble under a moulding, from the door to the flat columns and on to the corners.
function dado({ carried }) {
  for (const s of [-1,1]) for (const [a,b] of [[door.half+.42,3.35],[4.55,8.15]]) {
    const line = s<0 ? [[-b,door.y],[-a,door.y]] : [[a,door.y],[b,door.y]];
    carried(line,[[.07,podium],[.07,podium+.46]],verde,false,.5);
    carried(line,[[.07,podium+.46],[.10,podium+.48],[.10,podium+.53],[.06,podium+.56],[.03,podium+.62],[0,podium+.64]],stone,false,.5);
  }
}

function gable({ bar, ball, turned, net, hoop }) {
  // Its face is set back and reaches up behind the cornice that climbs both sides of it.
  const rise = 3.55, wide = half+.80, tympan = front+.12, slope = atan2(rise,wide), n = 14;
  net(Array.from({ length:6 },(_,j) => Array.from({ length:2*n+1 },(_,i) => { const t = i/n-1, top = rise*(1-abs(t))+.12; return [t*wide,tympan,eaves+.02+top*j/5]; })),lapis,() => [0,-1,0]);
  for (const s of [-1,1]) {
    const from = [s*(wide+.06),eaves], to = [0,eaves+rise+.02], shape = [[.14,.02,0],[-.52,.02,-.30],[-.52,.16,-.30],[-.66,.22,-.30],[-.76,.40,-.30],[-.76,.44,-.30],[8.2,.44,0]];
    const u = [(to[0]-from[0])/hypot(to[0]-from[0],rise),rise/hypot(to[0]-from[0],rise)], up = [-u[1]*Math.sign(u[0]),abs(u[0])];
    for (let k=0;k<shape.length-1;k++) {
      const [a,b] = [shape[k],shape[k+1]], d = [b[0]-a[0],b[1]-a[1]], l = hypot(...d), face = [-d[1]/l,d[0]/l].map((c,i) => i ? c : c), parts = 16, deep = k===shape.length-2 ? 8 : 1;
      const m = k===shape.length-2 ? copper : stone, sign = k===0 ? -1 : 1;
      net(Array.from({ length:deep+1 },(_,j) => Array.from({ length:parts+1 },(_,i) => { const t = i/parts, o = a[0]+d[0]*j/deep, h = a[1]+d[1]*j/deep; return [from[0]+(to[0]-from[0])*t+up[0]*h,front+o,from[1]+rise*t+up[1]*h]; })),m,
        () => k===0 ? [-up[0],0,-up[1]] : k===shape.length-2 ? [up[0],0,up[1]] : [up[0]*face[1]*sign,face[0],up[1]*face[1]*sign]);
    }
  }
  // In the gable, the butterfly of the Eternal Return: gilded bronze before a disc of rays.
  const flight = butterfly();
  bar(flight.map(([a,h,d]) => [a*4.6,tympan-.17+d*.09,eaves+1.16+h*.98]),.030,4,relief);
  hoop(0,tympan-.10,eaves+1.32,1.36,.060,gilt,[PI/2,0],56);
  for (let i=0;i<=24;i++) { const a = PI*i/24, r = i%2 ? 1.56 : 1.80, k = max(0,cos(a)), top = p => rise*.90*(1-abs(p)/wide); const e = [r*cos(a),1.32+r*sin(a)]; if (e[1] < top(e[0])-.12) bar([[1.42*cos(a),tympan-.07,eaves+1.32+1.42*sin(a)],[e[0],tympan-.06,eaves+e[1]]],.030,5,gilt); }
  // Bronze ornaments stand on its three corners.
  const crest = eaves+rise+.42;
  turned(0,front-.1,[[.42,crest],[.42,crest+.22],[.26,crest+.30],[.20,crest+.52]],12,stone);
  for (const [p,q] of [[0,0],[PI/2,0],[PI/2,PI/2],[PI/2,.6]]) hoop(0,front-.1,crest+1.08,.54,.028,gilt,[p,q],32);
  ball(0,front-.1,crest+1.08,.15,gilt,10);
  for (const s of [-1,1]) {
    turned(s*wide*.985,front-.1,[[.34,eaves+.42],[.34,eaves+.60],[.20,eaves+.66],[.16,eaves+.80],[.34,eaves+1.02],[.40,eaves+1.24],[.26,eaves+1.40],[.10,eaves+1.50],[0,eaves+1.72]],12,gilt);
  }
}

// The chandelier (lustre.js) hangs in the middle of their row, from the beam between the coffers: where it is, how
// large it is made, and its highest and lowest points.
export const lustre = { x:0, y:7, size:1.15, top:ceiling+.10, tip:ceiling+.10-1.15*3.68 };
// Sets a piece modelled in Blender (fittings.js) in its place, turned about its upright axis.
const made_ = { bronze, gilt, verde, lamp, stone };
function set({ corner, pieces }, { at, normal, material, index, few }, x, y, z, turn = 0) {
  const c = cos(turn), s = sin(turn), first = [];
  for (let i=0;i<material.length;i++) {
    const [u,v,w] = at.subarray(3*i,3*i+3), [p,q,r] = normal.subarray(3*i,3*i+3);
    first.push(corner([x+(u*c+v*s)/4000,y+(v*c-u*s)/4000,z+w/4000],[(p*c+q*s)/127,(q*c-p*s)/127,r/127],made_[names[material[i]]]));
  }
  pieces.push({ x, y, fine:Array.from(index,i => first[i]), few:Array.from(few,i => first[i]) });
}
// The lanterns that hang in the portico.
const hung = [-6.35,-2.72,2.72,6.35];
function lanterns(kit) {
  for (const x of hung) set(kit,lantern,x,7,8.30);
}

// Where the plaque hangs, at the height of a reader's eyes, and how large it is.
export const sign = { x:2.76, z:podium+1.58, wide:.84, tall:1.12 };
function doorway(kit) {
  doorWall(kit); surround(kit);
  for (const s of [-1,1]) leaf_(kit,s);
  const { x, z, wide, tall } = sign, y = door.y;
  kit.block([x-wide/2-.035,y-.05,z-tall/2-.035],[x+wide/2+.035,y,z+tall/2+.035],bronze,.5,"wesbt");
  kit.slab([x-wide/2,y-.056,z-tall/2],[wide,0,0],[0,0,tall],[0,-1,0],plaque,.3);
}
function doorWall(kit) {
  const { slab } = kit, y = door.y, w = door.half, top = podium+door.high, wallTop = 10.7;
  for (const s of [-1,1]) {
    slab(s<0 ? [-9.6,y,podium] : [w,y,podium],[9.6-w,0,0],[0,0,wallTop+.75-podium],[0,-1,0],ashlar,.42);
    slab([s*w,y,podium],[0,door.deep,0],[0,0,door.high],[-s,0,0],stone,.45);
    window_(kit,s*6.35,y,podium+1.35,PI,.82,2.75,.26);
    window_(kit,s*6.35,y,podium+6.0,PI,.62,.62,.2,false);
  }
  slab([-w,y,top],[2*w,0,0],[0,0,wallTop+.75-top],[0,-1,0],ashlar,.42);
  slab([-w,y,top],[2*w,0,0],[0,door.deep,0],[0,0,-1],stone,.45);
}
// The frame of the doors: two mouldings of travertine with a band of green marble between them, a frieze of the same marble, and a
// cornice on two scrolled brackets. The threshold is green too.
function surround(kit) {
  const { slab, block, carried } = kit, y = door.y, w = door.half, top = podium+door.high;
  const round_ = out => [[-w-out,y],[-w-out,y-.001],[w+out,y-.001],[w+out,y]];
  for (const s of [-1,1]) {
    const from = (a, b) => s<0 ? [-w-b,-w-a] : [w+a,w+b];
    for (const [a,b,out,m] of [[0,.10,.10,stone],[.10,.28,.13,verde],[.28,.42,.18,stone]]) { const [x0,x1] = from(a,b); block([x0,y-out,podium],[x1,y,top+b],m,.4,"wes"); }
    scroll(kit,s*(w+.60),y,top+.99,.15);
  }
  for (const [a,b,out,m] of [[0,.10,.10,stone],[.10,.28,.13,verde],[.28,.42,.18,stone]]) block([-w-b,y-out,top+a],[w+b,y,top+b],m,.4,"stb");
  block([-w-.42,y-.11,top+.42],[w+.42,y,top+.95],verde,.4,"wes");
  carried(round_(.46),[[0,top+.92],[.10,top+.95],[.12,top+1.0],[.50,top+1.03],[.50,top+1.13],[.56,top+1.16],[.62,top+1.24],[.62,top+1.27],[0,top+1.33]],stone,false,.5);
  slab([-w,y-.10,podium+.006],[2*w,0,0],[0,door.deep+.12,0],[0,0,1],verde,.4);
  // What is seen through the open doors is the hall itself (facade.js).
  slab([-w,y+door.deep+.02,podium],[2*w,0,0],[0,0,door.high],[0,-1,0],within,1.2);
}
// A bracket in the shape of an S, curling out under the cornice it holds and in at its foot.
function scroll({ net, turned, bar }, x, y, top, half_) {
  const line = Array.from({ length:25 },(_,i) => { const t = i/24; return [.09+.33*(1-t)**1.6+.055*sin(t*2*PI*.92+.5),top-1.12*t]; });
  const way = i => { const [a,b] = [line[max(0,i-1)],line[min(24,i+1)]], u = b[0]-a[0], v = b[1]-a[1], l = hypot(u,v); return [-v/l,u/l]; };
  net(line.map(([o,z]) => [-half_,half_].map(w => [x+w,y-o,z])),stone,j => { const [o,z] = way(j); return [0,-o,z]; });
  for (const s of [-1,1]) {
    net(line.map(([o,z]) => [0,o].map(d => [x+s*half_,y-d,z])),stone,() => [s,0,0]);
    // The eye of each curl.
    for (const [d,z,r] of [[.30,top-.15,.085],[.13,top-.98,.055]]) bar(Array.from({ length:22 },(_,i) => { const t = i/21, a = t*3.6*PI, q = r*(1-.8*t); return [x+s*(half_+.006),y-d-q*cos(a),z+q*sin(a)]; }),.012,5,stone);
  }
  // A raised rib runs down its face.
  net(line.map(([o,z],j) => [-.05,-.03,.03,.05].map((w,i) => [x+w,y-o-(i%3 ? .018 : 0)*way(j)[0],z+(i%3 ? .018 : 0)*way(j)[1]])),stone,(j,i) => { const [o,z] = way(j), e = [-.7,0,0,.7][i], k = sqrt(1-e*e); return [e,-o*k,z*k]; });
}
// One leaf of the doors: a cast rosette at the foot, and above it two tall panels of pierced bronze, with the hall's light behind them.
function leaf_(kit, s) {
  const { net, bar, slab, block, turned } = kit, w = door.half, face = door.y+.42, m = s<0 ? leftDoor : rightDoor, pierced = s<0 ? leftGrille : rightGrille;
  const x0 = s<0 ? -w+.01 : .012, wide = w-.022, high_ = door.high-.04, edge = .15, z0 = podium+.02, sill = [0,1.34,3.66,high_-edge];
  const piece = (a, b, c, d, out, sides) => block([x0+a,face-out,z0+c],[x0+b,face,z0+d],m,.6,sides);
  slab([x0,face+.10,podium],[wide,0,0],[0,0,door.high-.02],[0,1,0],m,.6);
  slab([s<0 ? x0+wide : x0,face,podium],[0,.10,0],[0,0,door.high-.02],[-s,0,0],m,.9);
  for (const a of [0,wide-edge]) piece(a,a+edge,0,high_,.075,"wes");
  for (const c of sill) piece(edge,wide-edge,c,c+edge,.075,"stb");
  for (let k=0;k<3;k++) {
    const a = x0+edge, b = x0+wide-edge, c = z0+sill[k]+edge, d = z0+sill[k+1];
    // A moulding steps down from the frame to the panel.
    const inset = [[0,.060],[.022,.066],[.050,.050],[.062,.022],[.075,.016]], ring = q => [[a+q,c+q],[b-q,c+q],[b-q,d-q],[a+q,d-q]];
    for (let j=0;j<4;j++) {
      const [q,o] = inset[j], [u,v] = inset[j+1], l = hypot(u-q,v-o), lean = (o-v)/l, out = (u-q)/l, [p,r] = [ring(q),ring(u)];
      [[0,1],[-1,0],[0,-1],[1,0]].forEach(([x,z],side) => { const t = (side+1)%4, n = [x*lean,-out,z*lean]; net([[p[side],p[t]],[r[side],r[t]]].map((line,g) => line.map(([x,z]) => [x,face-(g ? v : o),z])),m,() => n); });
    }
    slab([a+.07,face-.016,c+.07],[b-a-.14,0,0],[0,0,d-c-.14],[0,-1,0],k ? pierced : m,.5);
    if (!k) rosette(kit,(a+b)/2,face-.016,(c+d)/2,min(b-a,d-c)*.36,m);
  }
  // Studs where the rails cross, and a ring to pull.
  for (const c of sill) for (const a of [edge/2,wide-edge/2]) net([[.042,.075],[.036,.094],[.020,.106],[0,.110]].map(([r,o]) => Array.from({ length:10 },(_,k) => [x0+a+r*cos(k*tau/10),face-o,z0+c+edge/2+r*sin(k*tau/10)])),m,(l,k) => { const e = [.9,.7,.4,0][l]; return [e*cos(k*tau/10),-sqrt(1-e*e),e*sin(k*tau/10)]; },true);
  const hx = s*.115, hz = z0+sill[1]+edge/2;
  bar(Array.from({ length:24 },(_,k) => [hx+s*.03+.115*sin(k*tau/24),face-.13,hz-.115+.115*cos(k*tau/24)]),.016,8,m,true);
  bar([[hx+s*.03,face-.06,hz],[hx+s*.03,face-.15,hz]],.024,8,m);
}
// Sixteen petals in two rows round a boss.
function rosette({ net }, x, y, z, r, m) {
  const around = 64, rings = [[1,0],[.975,.022],[.93,.030],[.885,.022],[.86,.004],[.82,.006],[.66,.034],[.50,.022],[.47,.012],[.40,.040],[.27,.052],[.20,.034],[.17,.052],[.09,.068],[0,.072]];
  const petal = (k, t) => k > .46 && k < .86 ? [8,.5+.5*abs(cos(4*t))] : k > .2 && k <= .46 ? [8,.5+.5*abs(sin(4*t))] : [0,1];
  const at = (l, k) => { const [q,o] = rings[max(0,min(rings.length-1,l))], t = k*tau/around, [,h] = petal(q,t), w = r*q; return [x+w*cos(t),y-o*h*r/.24*.6,z+w*sin(t)]; };
  const up = (l, k) => { const a = at(l-1,k), b = at(l+1,k), c = at(l,k-1), d = at(l,k+1), p = b.map((v,i) => v-a[i]), q = d.map((v,i) => v-c[i]), n = [p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]], e = hypot(...n); return e < 1e-9 ? [0,-1,0] : n.map(v => v/e*(n[1] > 0 ? -1 : 1)); };
  net(rings.map((_,l) => Array.from({ length:around },(_,k) => at(l,k))),m,up,true);
}

function court_(kit) {
  paved(kit); grounds(kit); planting(kit); posted(kit); stairs(kit);
}

function paved({ slab, block }) {
  const { inner, outer, south, north, coping } = pools;
  // The court's floor, in finer pieces where the lamps' light falls.
  const xs = [-46,-38,-30,-24,-19,-15.4,-12,-outer-coping,-inner+coping,inner-coping,outer+coping,12,15.4,19,24,30,38,46], ys = [-50,-44,-38,-34,-30,south-coping,north+coping,steps.foot];
  for (let i=0;i<xs.length-1;i++) for (let j=0;j<ys.length-1;j++) {
    const under = j===5 && (i===7 || i===9), far = max(abs(xs[i]),abs(xs[i+1])) > 16, m = max(abs(xs[i]),abs(xs[i+1])) > 12.1 && j>2 ? lawn : paving;
    if (!under) slab([xs[i],ys[j],m===lawn ? turf : 0],[xs[i+1]-xs[i],0,0],[0,ys[j+1]-ys[j],0],[0,0,1],m,far ? 3 : .62);
  }
  // A kerb of travertine between the paving and the grass.
  for (const s of [-1,1]) {
    block([s<0 ? -12.16 : 12,-34.16,0],[s<0 ? -12 : 12.16,steps.foot,turf+.03],stone,1.2,"wesntb");
    block([s<0 ? -46 : 12.16,-34.16,0],[s<0 ? -12.16 : 46,-34,turf+.03],stone,3,"sntb");
  }
}

function grounds(kit) {
  const { slab, block, carried } = kit;
  for (const [x,y] of jets) set(kit,fountain,x,y,0,x);
  const { inner, outer, south, north, coping, high } = pools;
  for (const s of [-1,1]) {
    slab([s<0 ? -46 : 12,steps.foot,turf],[34,0,0],[0,14,0],[0,0,1],lawn,1.8);
    slab([s<0 ? -12 : 10.05,steps.foot,turf],[1.95,0,0],[0,14,0],[0,0,1],lawn,.8);
    // A long pool with a low rim.
    const [a,b] = s<0 ? [-outer,-inner] : [inner,outer];
    slab([a-.02,south-.02,-.16],[b-a+.04,0,0],[0,north-south+.04,0],[0,0,1],water,.8);
    const rim = [[coping,0],[coping,high-.05],[coping-.04,high],[.04,high],[0,high-.05],[0,-.2]];
    carried(rect(a,south,b,north),rim,stone,true,.6);
    // A clipped hedge beside it. Its leaves stand out of the cut (grove.js).
    block([s<0 ? -hedges.outer : hedges.inner,hedges.south,0],[s<0 ? -hedges.inner : hedges.outer,hedges.north,hedges.high],leaf,.5);
  }
}

// The trees' wood, and the ring of travertine that each cypress stands in. Their leaves are cards of their own (leafage.js).
function planting({ turned, bar }) {
  wood(bar,bark);
  for (const { x, y, kind } of trees) if (kind==="cypress") {
    turned(x,y,[[.78,0],[.78,.06],[.74,.09],[.72,.17],[.76,.20],[.76,.25],[.73,.28],[.56,.28],[.54,.16]],28,stone);
    turned(x,y,[[.55,.17],[0,.21]],12,bark);
  }
}

// Lamp standards, each with a globe at its head and four on scrolled arms: where the globes are.
export const globes = [[0,0,3.86],[.52,0,3.42],[-.52,0,3.42],[0,.52,3.42],[0,-.52,3.42]];
function posted(kit) {
  for (const [x,y] of posts) set(kit,lampstand,x,y,0);
}

// The steps, between walls that carry a sphere of rings and an urn of fire. Each tread is rounded at its edge and throws a line of shade
// on the riser under it.
function stairs(kit) {
  const { slab, block, turned, bar, ball, hoop, net } = kit, { foot, count, rise, deep, half:wide } = steps, edge = [[0,-.034],[-.020,-.031],[-.026,-.018],[-.020,-.005],[-.004,0]];
  for (let k=0;k<count;k++) {
    const y = foot+k*deep, z = k*rise, n = ceil(2*wide/.7);
    slab([-wide,y,z],[2*wide,0,0],[0,0,rise-.034],[0,-1,0],tread,.7);
    net(edge.map(([o,h]) => Array.from({ length:n+1 },(_,i) => [-wide+2*wide*i/n,y+o,z+rise+h])),tread,j => [[0,-.1,-.99],[0,-.8,-.6],[0,-1,0],[0,-.75,.66],[0,-.2,.98]][j]);
    slab([-wide,y-.004,z+rise],[2*wide,0,0],[0,deep+.004,0],[0,0,1],tread,.7);
  }
  for (const s of [-1,1]) { handrail(kit,s*(wide-.17)); balustrade(kit,s*9.82,stairHead+.72,door.y-.10); }
  for (const s of [-1,1]) {
    const a = s<0 ? -10.05 : steps.half, b = s<0 ? -steps.half : 10.05, mid = (a+b)/2;
    block([a,steps.foot-.9,0],[b,1.0,1.18],ashlar,.5); block([a-.08,steps.foot-.98,1.18],[b+.08,1.0,1.32],stone,.5,"wesntb");
    block([a,1.0,0],[b,stairHead+.6,podium+.42],ashlar,.5); block([a-.08,.92,podium+.42],[b+.08,stairHead+.6,podium+.56],stone,.5,"wesntb");
    // The rings of the heavens: horizon, meridian, equator and the sun's path.
    const y = steps.foot-.15, z = 1.32;
    set(kit,armillary,mid,y,z);
    // Higher up, a fire on a tripod. Its flames are drawn with the lamps' glow (facade.js).
    const v = 2.3, w = podium+.56;
    set(kit,brazier,mid,v,w);
  }
}

// The portico's floor is a Penrose tiling, grown by the same rule as the medallion in the hall (penrose.js), inside a border that the
// shader draws. A tile is fanned from its middle, which lies one whole tile deep, so the shader can tell how far its edge is.
export const pavement_ = { west:-8.1, east:8.1, south:3.92, north:9.60, side:.46 };
function pavement({ slab, corner, index }) {
  const { west, east, south, north, side } = pavement_, z = podium, mid = [0,(south+north)/2+.9], up = [0,0,1];
  for (const [x,y,w,h] of [[-10.05,stairHead,20.10,south-stairHead],[-10.05,north,20.10,door.y-north],[-10.05,south,west+10.05,north-south],[east,south,10.05-east,north-south]]) slab([x,y,z],[w,0,0],[0,h,0],up,paving,.45);
  for (const tile of rhombs(9.5,side)) {
    const all = tile.corners.map(([x,y]) => [x+mid[0],y+mid[1]]), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    // A rhomb can lie over the edge with none of its corners inside.
    if (max(...xs) <= west || min(...xs) >= east || max(...ys) <= south || min(...ys) >= north) continue;
    const m = tiles+2*lie(tile)+(tile.thin ? 1 : 0), first = corner([(all[0][0]+all[2][0])/2,(all[0][1]+all[2][1])/2,z],up,m,0,1);
    for (const [x,y] of all) corner([x,y,z],up,m);
    for (let k=0;k<4;k++) index.push(first,first+1+k,first+1+(k+1)%4);
  }
}
// A bronze rail beside the steps, for whoever wants a hand on the way up. It ends in a turned-down curl at either end.
function handrail({ bar, turned }, x) {
  const { foot, count, rise, deep } = steps, over = y => .92+rise*(1+(y-foot)/deep), last = foot+(count-1)*deep, end = (y, z, out) => [[x,y+out*.20,z-.16],[x,y+out*.30,z-.12],[x,y+out*.32,z-.03],[x,y+out*.22,z]];
  bar([...end(foot,over(foot),-1),[x,foot,over(foot)],[x,last,over(last)],...end(last,over(last),1).reverse()],.030,8,bronze);
  for (let k=0;k<count;k+=3) {
    const y = foot+(k+.5)*deep, z = (k+1)*rise, top = over(y)-.02;
    turned(x,y,[[.055,z],[.055,z+.02],[.030,z+.05],[.020,z+.12],[.018,z+.42],[.034,z+.46],[.034,z+.50],[.018,z+.54],[.016,top]],10,bronze);
  }
}
// Bronze uprights between two rails along the open side of the portico, where the ground is two metres down.
function balustrade({ bar, turned, ball }, x, from, to) {
  const z = podium, count = 36, step = (to-from)/count;
  for (const [h,r] of [[.10,.018],[.84,.018],[1.0,.032]]) bar([[x,from,z+h],[x,(from+to)/2,z+h],[x,to,z+h]],r,8,bronze);
  for (let k=0;k<=count;k++) {
    const y = from+k*step;
    if (k%12) turned(x,y,[[.013,z+.10],[.013,z+.40],[.026,z+.44],[.026,z+.50],[.013,z+.54],[.013,z+.84]],6,bronze);
    else { turned(x,y,[[.06,z],[.06,z+.04],[.035,z+.07],[.035,z+.98],[.055,z+1.02],[.055,z+1.05],[.02,z+1.07]],10,bronze); ball(x,y,z+1.12,.055,bronze,10); }
  }
}

function body(kit) {
  const { slab, block, carried, turned, net, bar, hoop } = kit, top = 12.7, x = 12.4, wall = door.y;
  // The podium, and the great block behind the portico.
  pavement(kit);
  for (const s of [-1,1]) slab([s*10.05,stairHead+.6,0],[0,wall-stairHead-.6,0],[0,0,podium],[s,0,0],ashlar,.7);
  const shell = [[-9.6,wall],[-x,wall],[-x,38],[x,38],[x,wall],[9.6,wall]].reverse();
  const plinth = [[.16,0],[.16,podium-.18],[.22,podium-.10],[.22,podium],[0,podium+.10]];
  carried(shell,plinth,stone,false,.8); carried(shell,[[0,podium+.10],[0,10.7]],ashlar,false,.8); carried(shell,crowned(10.7,2.0),stone,false,.8);
  carried(rect(-x,wall+.6,x,38),[[-.15,top],[-.15,top+1.15],[-.05,top+1.22],[-.05,top+1.40],[-.4,top+1.42]],stone,true,1.2);
  slab([-x,wall+.6,top+1.38],[2*x,0,0],[0,28,0],[0,0,1],dark,1.5);
  for (const s of [-1,1]) { window_(kit,s*11,wall,podium+1.35,PI,.62,2.75,.2); block([s<0 ? -12.4 : 12.0,wall-.14,podium],[s<0 ? -12.0 : 12.4,wall,10.7],stone,.7,"wes"); }
  // The drum: a step, a ring of columns, and tall windows behind them.
  const { x:u, y:v, r, foot, head } = drum, base = top+1.4, count = 24;
  // It rises from a square block with its corners cut, set back behind the parapet.
  const attic = [[-11.2,16],[-7.6,12.6],[7.6,12.6],[11.2,16],[11.2,29],[7.6,32.4],[-7.6,32.4],[-11.2,29]];
  carried(attic,[[.12,base],[.12,base+.5],[0,base+.6],[0,17.35]],ashlar,true,.8); carried(attic,crowned(17.35,1.0,.7),stone,true,.8);
  slab([-11.2,12.6,18.3],[22.4,0,0],[0,19.8,0],[0,0,1],dark,1.6);
  for (const s of [-1,0,1]) screen(kit,s*4.9,12.5,16.1);
  turned(u,v,[[r+1.15,18.2],[r+1.15,foot-.45],[r+.95,foot-.38],[r+.95,foot],[r-1.7,foot]],64,stone);
  turned(u,v,[[r-1.65,foot],[r-1.65,head]],72,ashlar);
  for (let i=0;i<count;i++) {
    const a = (i+.5)*tau/count;
    column(kit,u+r*sin(a),v+r*cos(a),foot,.36,head-foot,0);
    const b = i*tau/count;
    if (cos(b) < .35) window_(kit,u+(r-1.65)*sin(b),v+(r-1.65)*cos(b),foot+.85,b,.60,3.05,.17,false);
  }
  const ring = crowned(head,1.35,.8);
  turned(u,v,[[r-.45,head],...ring.map(([o,z]) => [r+.42+o,z]),[r-1.2,head+1.42]],72,stone);
  turned(u,v,[[r-.45,head],[r-1.65,head]].reverse(),48,dark);
  for (let i=0;i<72;i++) { const a = i*tau/72; if (cos(a) > .3) continue; const q = r+.56; net([[-.10,0],[.10,0]].map(([w]) => [0,.17].map(h => [u+q*sin(a)+w*cos(a),v+q*cos(a)-w*sin(a),head+.90+h])),stone,() => [sin(a),cos(a),0]); }
  dome(kit);
}

// A raised panel with a screen of pierced bronze in a rounded frame, like those under the murals in the hall.
function screen({ block, slab, bar }, x, y, z) {
  block([x-1.55,y,z-.75],[x+1.55,y+.1,z+.75],stone,.5,"wesb");
  slab([x-1.28,y-.012,z-.50],[2.56,0,0],[0,0,1],[0,-1,0],grille,.5);
  for (const e of [-.5,.5]) { bar([[x-1.315,y-.02,z+e],[x+1.315,y-.02,z+e]],.035,6,bronze); bar([[x+2.56*e,y-.02,z-.5],[x+2.56*e,y-.02,z+.5]],.035,6,bronze); }
}

// A balustrade, then the dome on its own low drum.
function dome({ turned, net, bar, ball, hoop }) {
  const { x:u, y:v, r, head, crown:crown_ } = drum, deck = head+1.38;
  turned(u,v,[[r+.10,deck],[r+.10,deck+.16],[r-.14,deck+.16]],72,stone); turned(u,v,[[r-.14,deck+.80],[r+.14,deck+.80],[r+.14,deck+.96],[r-.14,deck+.96]],72,stone);
  for (let i=0;i<120;i++) { const a = i*tau/120; if (cos(a) > .35) continue; turned(u+(r-.02)*sin(a),v+(r-.02)*cos(a),[[.05,deck+.16],[.095,deck+.34],[.045,deck+.60],[.06,deck+.80]],5,stone); }
  const R = 8.9, spring = deck+1.75, rise = crown_-deck-1.75;
  turned(u,v,[[R+.55,deck],[R+.55,deck+.95],[R+.70,deck+1.05],[R+.70,deck+1.22],[R+.30,deck+1.34],[R+.12,spring]],72,stone);
  const shape = t => { const a = t*PI/2*.915; return [R*cos(a),spring+rise*sin(a)]; };
  // Between its ribs the copper swells a little.
  const ribs = 24, per = 5, rows = 30, all = ribs*per;
  net(Array.from({ length:rows+1 },(_,j) => Array.from({ length:all },(_,i) => { const [q,z] = shape(j/rows), a = i*tau/all, b = q*(1+.012*sin(PI*(i%per)/per)); return [u+b*sin(a),v+b*cos(a),z]; })),copper,
    (j,i) => { const e = j/rows*PI/2*.915, a = i*tau/all+.16*((i%per)/per-.5)*(i%per ? 1 : 0), c = cos(e)*rise, d = sin(e)*R, l = hypot(c,d); return [c/l*sin(a),c/l*cos(a),d/l]; },true);
  for (let i=0;i<ribs;i++) { const a = i*tau/ribs; if (cos(a) > .5) continue; bar(Array.from({ length:19 },(_,j) => { const [q,z] = shape(j/18); return [u+(q+.02)*sin(a),v+(q+.02)*cos(a),z]; }),t => .105-.05*t,6,i%2 ? copper : gilt); }
  // Round windows at its foot, and the lantern at its crown.
  for (let i=0;i<12;i++) {
    const a = (i+.5)*tau/12; if (cos(a) > .3) continue;
    const [q,z] = shape(.17), at = (o, w, h) => [u+(q+o)*sin(a)+w*cos(a),v+(q+o)*cos(a)-w*sin(a),z+h];
    bar(Array.from({ length:18 },(_,k) => at(.12,.44*cos(k*tau/18),.44*sin(k*tau/18))),.085,6,gilt,true);
    net([1,0].map(k => Array.from({ length:18 },(_,l) => at(.16,.42*k*cos(l*tau/18),.42*k*sin(l*tau/18)))),glass,() => [sin(a),cos(a),0],true);
  }
  const [q,z] = shape(1), crown = z-.1;
  turned(u,v,[[q+.35,crown-.15],[q+.42,crown+.18],[q+.20,crown+.26],[q+.20,crown+.62],[q+.34,crown+.68],[q+.34,crown+.80],[.2,crown+.80]],32,stone);
  turned(u,v,[[.62,crown+.80],[.62,crown+2.72]],16,lamp);
  for (let i=0;i<8;i++) { const a = (i+.5)*tau/8; turned(u+.98*sin(a),v+.98*cos(a),[[.12,crown+.80],[.09,crown+.92],[.085,crown+2.55],[.13,crown+2.72]],8,stone); }
  turned(u,v,[[.7,crown+2.70],[1.18,crown+2.72],[1.18,crown+2.90],[1.30,crown+2.98],[1.30,crown+3.08],[1.05,crown+3.12]],28,stone);
  turned(u,v,Array.from({ length:9 },(_,j) => { const a = j*PI/16; return [1.04*cos(a),crown+3.10+1.12*sin(a)]; }),24,gilt);
  turned(u,v,[[.16,crown+4.15],[.10,crown+4.34],[.16,crown+4.44],[.05,crown+4.60],[.03,crown+5.0]],10,gilt);
  for (const [p,w] of [[0,0],[PI/2,0],[PI/2,PI/2],[.41,0]]) hoop(u,v,crown+5.42,.44,.028,gilt,[p,w],28);
  ball(u,v,crown+5.42,.13,lamp,10);
}

function wings(kit) {
  const { slab, block, carried, turned, net, bar, ball } = kit;
  for (const s of [-1,1]) {
    // Five bays between half columns, under a balustrade.
    const from = 12.4, to = 26.4, y = 13.6, top = 7.6, X = a => s*a, lo = min(X(from),X(to)), hi = max(X(from),X(to));
    const plan = s<0 ? [[-to,y],[-from,y]] : [[from,y],[to,y]];
    carried(plan,[[.30,0],[.30,.95],[.36,1.02],[.36,1.12],[0,1.20]],stone,false,.8);
    carried(plan,[[0,1.20],[0,top]],ashlar,false,.7); carried(plan,crowned(top,1.35),stone,false,.7);
    dentils(kit,lo,hi,y-.14,top+.95,.12);
    slab([lo,y,top+1.36],[to-from,0,0],[0,9,0],[0,0,1],dark,1.6);
    for (let i=0;i<5;i++) window_(kit,X(from+1.4+i*2.8),y,1.95,PI,.72,2.55,.22);
    for (let i=0;i<=5;i++) column(kit,X(from+i*2.8+(i ? i===5 ? -.35 : 0 : .35)),y-.22,1.12,.29,top-1.12,0);
    const rail = top+1.38;
    block([lo,y-.42,rail],[hi,y-.10,rail+.16],stone,.9); block([lo,y-.44,rail+.84],[hi,y-.08,rail+1.0],stone,.9,"wesntb");
    for (let i=0;i<=5;i++) block([X(from+i*2.8)-.24,y-.46,rail],[X(from+i*2.8)+.24,y-.06,rail+1.06],stone,.9);
    for (let i=0;i<50;i++) if (i%10) turned(X(from+i*.28),y-.26,[[.045,rail+.16],[.085,rail+.36],[.04,rail+.62],[.055,rail+.84]],5,stone);
    for (let i=1;i<5;i++) turned(X(from+i*2.8),y-.26,[[.15,rail+1.06],[.10,rail+1.14],[.22,rail+1.36],[.25,rail+1.54],[.12,rail+1.62],[.05,rail+1.78],[0,rail+1.86]],8,stone);
    // The pavilion at the end: an arched front in a frame of its own, and a small dome.
    const px = X(30.4), h = 4.0, py = 9.4, back = 20, roof = 9.0, shell = rect(px-h,py,px+h,back);
    carried(shell,[[.30,0],[.30,.95],[.36,1.02],[.36,1.12],[0,1.20]],stone,true,.8); carried(shell,[[0,1.20],[0,roof]],ashlar,true,.7); carried(shell,crowned(roof,1.5),stone,true,.7);
    dentils(kit,px-h,px+h,py-.14,roof+1.04,.13);
    window_(kit,px,py,1.7,PI,1.35,3.7,.34); window_(kit,px-s*h,py+2.1,1.95,-s*PI/2,.72,3.2,.22);
    for (const [a,b] of [[-3.55,0],[-2.35,0],[2.35,0],[3.55,0]]) column(kit,px+a,py-.42,1.12,.33,roof-1.12,0);
    block([px-h,py-.95,0],[px+h,py,1.12],stone,.6,"west"); carried([[px-h,py],[px-h,py-.80],[px+h,py-.80],[px+h,py]],crowned(roof,1.5),stone,false,.7);
    slab([px-h,py-.8,roof],[2*h,0,0],[0,.8,0],[0,0,-1],stone,.7);
    const cx = px, cy = (py+back)/2-.6, z = roof+1.52;
    slab([px-h,py-.8,z],[2*h,0,0],[0,back-py+.8,0],[0,0,1],dark,1.4);
    turned(cx,cy,[[3.35,z],[3.35,z+.35],[3.05,z+.40],[3.05,z+1.75],[3.30,z+1.86],[3.30,z+2.04],[2.95,z+2.12]],36,stone);
    for (let i=0;i<10;i++) { const a = (i+.5)*tau/10; if (cos(a) < .4) window_(kit,cx+3.05*sin(a),cy+3.05*cos(a),z+.62,a,.30,.52,.10,false); }
    turned(cx,cy,Array.from({ length:13 },(_,j) => { const a = j*PI/24*.94; return [2.92*cos(a),z+2.12+2.75*sin(a)]; }),40,copper);
    for (let i=0;i<10;i++) { const a = i*tau/10; if (cos(a) < .5) bar(Array.from({ length:11 },(_,j) => { const e = j*PI/20*.94; return [cx+2.94*cos(e)*sin(a),cy+2.94*cos(e)*cos(a),z+2.12+2.77*sin(e)]; }),.055,5,gilt); }
    const t = z+2.12+2.72;
    turned(cx,cy,[[.42,t],[.42,t+.14],[.26,t+.18],[.26,t+.70],[.36,t+.76],[.30,t+.90],[.12,t+1.16],[.05,t+1.3],[.02,t+1.9],[0,t+1.92]],14,gilt);
  }
}

// Everything, with the corners of each triangle. What stands in front is built first, so that less is drawn to be covered over.
export function entranceModel() {
  // pieces: the fittings' own triangles, for near by and from afar (afar.js), and where each stands.
  const kit = Object.assign(mason(),{ pieces:[] });
  portico(kit); doorway(kit); court_(kit); wings(kit); body(kit);
  const { at, normal, material, index, along, sunk, pieces } = kit, whole = v => Math.round(127*max(-1,min(1,v)));
  return { at:Float32Array.from(at), normal:Int8Array.from(normal,whole), sunk:Int8Array.from(sunk,whole), along:Float32Array.from(along), material:Uint8Array.from(material), index:Uint32Array.from(index), pieces, count:material.length };
}

// The lamps that light it, for the light's own calculation: place, colour, how strong, and for a beam the way it points and how narrow.
const warm = [1,.72,.45], amber = [1,.64,.36], pale = [1,.86,.68], cool = [.70,.86,1];
export function lamps() {
  const list = [], add = (at, colour, power, aim, narrow = 1) => list.push({ at, colour, power, aim:aim ?? null, narrow });
  lightFront(add); lightDome(add); lightCourt(add);
  return list;
}
function lightFront(add) {
  // Between the columns and behind them, washing up the shafts and the wall.
  for (const [x,y] of columns.slice(0,8)) { add([x,y+.95,podium+.10],warm,5.4,[0,-.16,1],3); add([x,y-.92,podium+.06],pale,2.3,[0,.20,1],4); }
  for (const x of [-8.75,-6.35,-3.95,-2.5,2.5,3.95,6.35,8.75]) add([x,door.y-.95,podium+.10],amber,1.9,[0,.34,1],3);
  for (const x of hung) add([x,7.0,8.3],warm,5.6);
  // The chandelier's fifteen candles, as five lights: what hangs between them lets the light by.
  for (let k=0;k<5;k++) { const a = PI/2+k*tau/5; add([lustre.x+.9*cos(a),lustre.y+.9*sin(a),lustre.top-2.4],warm,2.6); }
  for (const [x,y,a] of coffered) for (const s of [-1,1]) add([x+s*(a-.12),y,ceiling+.68],amber,.16);
  // Floodlights in the court light the gable and the front of the frieze.
  for (const x of [-9.4,-4.8,4.8,9.4]) add([x,-3.4,.35],pale,150,[-.18*x/9,7.2,13.6],26);
  for (const x of [-7,-3.5,0,3.5,7]) add([x,3.0,12.86],pale,2.6,[-.06*x,.5,1],3);
}
function lightDome(add) {
  const { x, y, r, foot, head, crown } = drum;
  for (let i=0;i<24;i++) { const a = i*tau/24; if (cos(a) > .4) continue; add([x+(r-.85)*sin(a),y+(r-.85)*cos(a),foot+.12],amber,5.2,[-.22*sin(a),-.22*cos(a),1],3); }
  for (let i=0;i<24;i++) { const a = (i+.5)*tau/24; if (cos(a) > .4) continue; add([x+(r+2.3)*sin(a),y+(r+2.3)*cos(a),18.75],pale,9,[-.42*sin(a),-.42*cos(a),1],3); }
  for (let i=0;i<16;i++) { const a = (i+.5)*tau/16; if (cos(a) > .45) continue; add([x+(r-.35)*sin(a),y+(r-.35)*cos(a),head+1.75],cool,13,[-.42*sin(a),-.42*cos(a),1],3); }
  for (const [u,v] of [[0,-1.6],[-1.6,0],[1.6,0]]) add([x+u,y+v,crown+1.9],warm,15);
  // Floodlights on the roofs of the wings and over the portico wash the dome.
  for (const [u,v,w,power] of [[-27,12,13,780],[27,12,13,780],[-13,3.6,14.5,360],[13,3.6,14.5,360]]) add([u,v,w],cool,power,[x-u,y-v,head+8.5-w],26);
  // The block under the drum, from behind the parapet.
  for (const u of [-9.6,-6,-2,2,6,9.6]) add([u,abs(u)>8 ? 13 : 11.6,14.5],pale,5,[0,.3,1],3);
}
function lightCourt(add) {
  for (const [u,v] of posts) for (const [a,b,h] of globes) add([u+a,v+b,h],pale,3.4);
  for (const s of [-1,1]) {
    add([s*9.32,2.3,podium+2.7],amber,17); add([s*9.32,steps.foot-.15,2.74],warm,.55);
    for (let i=0;i<=5;i++) add([s*(12.6+i*2.75),12.35,.25],pale,12,[0,.16,1],4);
    for (let i=0;i<5;i++) add([s*(13.8+i*2.8),13.3,3.6],amber,3.2,[0,-1,-.3],1);
    for (const a of [-3.55,-1.4,1.4,3.55]) add([s*30.4+a,7.6,.25],pale,9,[0,.16,1],4);
    add([s*30.4,8.9,4.2],amber,11,[0,-1,-.3],1);
    for (const a of [-2.4,0,2.4]) add([s*30.4+a,9.6,10.9],cool,13,[-.1*a,.62,1],2.4);
    for (const w of [6.35]) add([s*w,door.y-.4,podium+2.8],amber,4.5,[0,-1,-.4],1);
  }
  // The lamps in the pools, as they light the rims and the fountains from the water.
  for (const [x,y] of jets) for (const a of [-.62,.62]) add([x+a,y,-.10],[.60,.90,.92],.55);
  for (const { x:u, y:v, kind } of trees) { const s = Math.sign(u); if (kind=="oak") { add([u-s*2.6,v-1.1,.25],[1,.84,.58],6.5,[s*.62,.22,1],2.2); continue; } add([u-s*1.75,v,.20],[.98,.86,.50],3.4,[s*.36,0,1],3); }
}

// The soft light round each lamp: where, how wide, and its colour.
export function halos() {
  const list = [], warm = [1,.62,.28], pale = [1,.80,.54];
  for (const [x,y] of posts) for (const [a,b,h] of globes) list.push([x+a,y+b,h,.95,...pale]);
  for (const x of hung) list.push([x,7,8.3,1.25,...warm]);
  list.push([lustre.x,lustre.y,lustre.top-2.65,2.6,1,.70,.40]);
  for (const s of [-1,1]) list.push([s*9.32,2.3,podium+2.75,1.9,1,.48,.16],[s*9.32,steps.foot-.15,2.74,.9,...pale]);
  list.push([drum.x,drum.y,drum.crown+1.9,3.4,...pale]);
  return list;
}

// A short name for the shape of it all, which the picture of its light carries: whoever changes a corner has to light it again.
export function litFor({ at, normal, count }, leaves) {
  let sum = 2166136261;
  const take = v => { sum = Math.imul(sum^Math.round(v*500),16777619)>>>0; };
  at.forEach(take); normal.forEach(take);
  for (const leaf of leaves) { for (const v of [leaf.at,leaf.up,leaf.out]) v.forEach(take); take(leaf.tall); }
  return count+"+"+leaves.length+"-"+sum.toString(16);
}
