// The wave room: a tiled pool hall at rest, after the Poolrooms of the owner's Wave Gen films. A long pool is sunk
// in a white floor, round-topped alcoves line three walls, and a hidden cove light washes a stepped ceiling.
// This file is its plan: every measure the picture, the floor a visitor walks and the sound have in common.
const { abs, atan2, cos, hypot, max, min, sin, PI } = Math;

// The hall's inner walls, west to east, south to north, floor to ceiling. The door is in the south wall.
export const hall = { x:[-8,8], y:[-7.05,15.45], z:6.4 };
// The pool, its water and how it steps down at the near end: three treads, each so deep and so much lower.
export const pool = { x:[-2.6,6.2], y:[0,11.8], level:-.10, floor:-1.30, tread:.46, rise:.27, steps:3, coping:.30 };
// Alcoves cut into the walls. wall: n, w, e or s. at: the middle along that wall. Each opening is a round arch: half as
// wide, its curve starting at spring. All but the great one, where the sun goes down, have a bench across the back.
export const alcoves = [
  { wall:"n", at:0, half:3, spring:2.15, deep:2.4 },
  { wall:"n", at:-5.6, half:1.45, spring:2.75, deep:1.7, bench:true },
  { wall:"n", at:5.6, half:1.45, spring:2.75, deep:1.7, bench:true },
  ...["w","e"].flatMap(wall => [1.2,6.2,11.2].map(at => ({ wall, at, half:1.6, spring:2.75, deep:1.7, bench:true })))
];
export const bench = { deep:.62, high:.45 };
// The door back to the rotunda is cut like the alcoves.
export const doorway = { wall:"s", at:0, half:1.08, spring:2.15, deep:.36 };
// Round piers between the pool and the west walk.
export const piers = [[-3.66,3.4],[-3.66,8.9]], pierRadius = .52;
// The desk with the old computer on it, turned to face whoever comes in.
export const desk = { x:-2.55, y:-1.75, facing:[.62,-.785], half:[.72,.42], top:.74 };
// Across from it a second one, on which the owner's Wave Laboratory runs.
export const lab = { x:2.6, y:-1.8, facing:[-.62,-.785], half:desk.half, top:desk.top };
export const desks = [desk,lab];
// Where someone stands to use each, and the way they look.
export const keyboards = desks.map(({ x, y, facing:[a,b] }) => ({ x:x+1.36*a, y:y+1.36*b, face:Math.atan2(-a,-b) }));
export const keyboard = keyboards[0];

// The four hours the computer keeps. Colours are linear light, from Wave Gen's own presets of the same names.
const c = (...v) => v;
const base = {
  tile:c(.86,.87,.97), floor:c(.62,.64,.95), grout:c(.34,.42,.46), plaster:c(.36,.80,.90), ceiling:c(.48,.84,.94),
  basin:c(.34,.74,.78), water:c(.45,.95,.90), absorb:c(.45,.82,.80), warm:c(1,.72,.42), cool:c(.55,.88,1),
  accent:c(.86,.74,1), air:c(.38,.72,.92), haze:c(.78,.90,1), lamp:c(.35,.90,1), high:c(1,.72,.25), low:c(1,.08,.42),
  dusk:c(.05,.01,.16), glowing:c(.50,.05,.20), pink:c(1,.08,.50), blue:c(.08,.65,1), desk:c(.40,.30,.72), screen:c(.10,.30,.95),
  cove:.62, alcove:.92, sun:0, neon:0, lamps:.10, shimmer:.55, mist:.08, sky:.24, bright:1.02
};
export const hours = [
  { name:"Noon", said:"Noon. White tile, warm alcoves and clear water.", ...base },
  { name:"Dusk", said:"Dusk. The sun goes down in the great alcove and lies along the water.", ...base,
    tile:c(.90,.74,.72), floor:c(.70,.48,.60), grout:c(.42,.26,.32), plaster:c(.86,.50,.54), ceiling:c(.50,.26,.50),
    basin:c(.46,.42,.72), water:c(.85,.66,.86), absorb:c(.68,.52,.78), warm:c(1,.50,.20), cool:c(.95,.40,.80), accent:c(.5,.3,1),
    air:c(.50,.20,.40), haze:c(1,.72,.66), lamp:c(1,.30,.50), high:c(1,.58,.10), low:c(1,.05,.32), desk:c(.42,.20,.42), screen:c(.75,.16,.70),
    cove:.27, alcove:.62, sun:1, lamps:.26, shimmer:.60, mist:.24, sky:.20 },
  { name:"Neon", said:"Neon. The tubes come on, and the lamps under the water.", ...base,
    tile:c(.50,.52,.80), floor:c(.30,.30,.60), grout:c(.12,.13,.25), plaster:c(.17,.20,.52), ceiling:c(.12,.13,.40),
    basin:c(.20,.62,.80), water:c(.50,.85,1), absorb:c(.30,.75,.95), warm:c(1,.46,.18), cool:c(.30,.30,1), accent:c(1,.18,.72),
    air:c(.05,.06,.25), haze:c(.60,.60,1), lamp:c(.12,.75,1), desk:c(.16,.12,.40),
    cove:.22, alcove:.50, neon:1, lamps:1.5, shimmer:1, mist:.34, sky:.16 },
  { name:"Lavender", said:"Lavender. Somewhere between evening and sleep.", ...base,
    tile:c(.80,.74,.95), floor:c(.50,.42,.80), plaster:c(.50,.36,.82), ceiling:c(.40,.28,.74), basin:c(.42,.34,.85),
    water:c(.80,.74,1), absorb:c(.50,.42,.95), warm:c(1,.55,.60), cool:c(.66,.42,1), accent:c(.8,.4,1), air:c(.20,.12,.40), haze:c(.80,.72,1),
    lamp:c(.75,.35,1), high:c(1,.32,.34), low:c(.62,.05,.90), dusk:c(.03,.01,.16), glowing:c(.30,.04,.50), desk:c(.55,.46,.85), screen:c(.45,.20,.95),
    cove:.42, alcove:.55, sun:.75, lamps:.75, shimmer:.85, mist:.28, sky:.20 }
];
// The hour between two, u of the way from a to b.
export function between(a, b, u) {
  const out = {};
  for (const key of Object.keys(base)) out[key] = Array.isArray(a[key]) ? a[key].map((v,i) => v+(b[key][i]-v)*u) : a[key]+(b[key]-a[key])*u;
  return out;
}

// An alcove's own frame: along its wall from its middle, and into it from its mouth.
export const into = ({ wall, at }, x, y) => wall==="n" ? [x-at,y-hall.y[1]] : wall==="s" ? [x-at,hall.y[0]-y] :
  wall==="w" ? [y-at,hall.x[0]-x] : [y-at,x-hall.x[1]];
export const outOf = ({ wall, at }, u, v) => wall==="n" ? [at+u,hall.y[1]+v] : wall==="s" ? [at+u,hall.y[0]-v] :
  wall==="w" ? [hall.x[0]-v,at+u] : [hall.x[1]+v,at+u];
// The way out of an alcove. A visitor on its bench faces that way, turned a little toward the middle of the pool.
const facing = { n:PI, s:0, w:PI/2, e:-PI/2 };
function outlook({ wall }, x, y) {
  const pull = atan2((pool.x[0]+pool.x[1])/2-x,(pool.y[0]+pool.y[1])/2-y)-facing[wall];
  return facing[wall]+max(-.42,min(.42,atan2(sin(pull),cos(pull))));
}

const reach = .32;
export const overPool = (x, y, grow = 0) => x>pool.x[0]-grow && x<pool.x[1]+grow && y>pool.y[0]-grow && y<pool.y[1]+grow;
function byDesk({ x:u, y:v, facing:[a,b], half }, x, y, grow) {
  const dx = x-u, dy = y-v;
  return abs(dx*-b+dy*a) < half[0]+grow && abs(dx*a+dy*b) < half[1]+grow;
}
// Whether a visitor can stand here: on the floor round the pool, or in the front of an alcove.
export function wavePath(x, y) {
  if (y < -5.86 || overPool(x,y,.14) || desks.some(at => byDesk(at,x,y,.26))) return false;
  if (piers.some(([u,v]) => hypot(x-u,y-v) < pierRadius+reach-.04)) return false;
  if (x>hall.x[0]+reach && x<hall.x[1]-reach && y<hall.y[1]-reach) return true;
  return alcoves.some(nook => {
    const [u,v] = into(nook,x,y);
    return abs(u) < nook.half-reach && v > -reach-.01 && v < nook.deep-(nook.bench ? bench.deep+.28 : .6);
  });
}

// Seats: the edge of the pool over its steps, with the feet in the water, and the bench in each alcove. Gives the nearest
// place within reach: where, how high the eyes are there, and which way it looks.
const above = .75, brink = { y:-.02, from:pool.x[0]+.5, to:pool.x[1]-.5 };
export function waveSeat(x, y, within = 1.9) {
  const places = [{ x:max(brink.from,min(brink.to,x)), y:brink.y, eye:above+.08, face:0, aim:-.02 }];
  for (const nook of alcoves) {
    // Only from inside the alcove or in front of it. From beside its arch the way to the bench would go through the wall.
    const across = into(nook,x,y)[0];
    if (!nook.bench || abs(across) > nook.half-.3) continue;
    const along = max(-nook.half+.5,min(nook.half-.5,across)), [u,v] = outOf(nook,along,nook.deep-.34);
    places.push({ x:u, y:v, eye:bench.high+above, face:outlook(nook,u,v), aim:.03 });
  }
  const off = place => hypot(place.x-x,place.y-y), best = places.reduce((a,b) => off(b) < off(a) ? b : a);
  return off(best) < within ? best : null;
}
// The pool's edge straight ahead of someone on the floor before it, with nothing in between: a place to sit from the door on.
export function seatAhead(x, y) {
  const to = max(brink.from,min(brink.to,x));
  if (y > -.2 || abs(to-x) > .6) return null;
  for (let v=y; v<-.2; v+=.1) if (!wavePath(to,v)) return null;
  return { x:to, y:brink.y };
}
// Whether a point of the plan is on a seat a visitor could mean by tapping it.
export const onWaveSeat = (x, y) => y > -.34 && y < .06 && x > brink.from-.3 && x < brink.to+.3 ||
  alcoves.some(nook => { const [u,v] = into(nook,x,y); return nook.bench && abs(u) < nook.half && v > nook.deep-bench.deep-.1 && v < nook.deep+.4; });

const nookAt = (x, y) => alcoves.find(nook => { const [a,b] = into(nook,x,y); return b > 0 && abs(a) <= nook.half; });
// How near the straight line from x,y to u,v comes to the point p,q.
function passes(x, y, u, v, p, q) {
  const t = max(0,min(1,((p-x)*(u-x)+(q-y)*(v-y))/((u-x)**2+(v-y)**2 || 1)));
  return hypot(x+(u-x)*t-p,y+(v-y)*t-q);
}
// Whether someone at x,y can see the place u,v: in and out through the mouths of the alcoves, and past the piers.
export function sees(x, y, u, v) {
  const from = nookAt(x,y), to = nookAt(u,v);
  // From a place in an alcove the line has to go out through its mouth, to somewhere in front of its wall.
  const shut = (nook, [a,b], [c,d]) => d > 0 || abs(a+(c-a)*b/(b-d)) > nook.half;
  if (from !== to && (from && shut(from,into(from,x,y),into(from,u,v)) || to && shut(to,into(to,u,v),into(to,x,y)))) return false;
  return !piers.some(([p,q]) => passes(x,y,u,v,p,q) < pierRadius);
}
// The same for a place on the water, which a computer can hide too.
export const overlooks = (x, y, u, v) => sees(x,y,u,v) && desks.every(at => passes(x,y,u,v,at.x,at.y) >= .3);

// Whether a line of sight from an eye that many metres up, going (dx,dy,dz), comes down on a part of a desk's top that can
// be seen from there.
export function ontoDesk(x, y, dx, dy, dz, eye, at = desk) {
  const t = (at.top-eye)/dz, u = x+dx*t, v = y+dy*t;
  return t > 0 && byDesk(at,u,v,0) && sees(x,y,u,v);
}

// The water a little way ahead of a visitor, for someone with no pointer: where they face, or the nearest to it they can see.
export function waterAhead(x, y, angle) {
  const to = (v, [from,end]) => max(from+.8,min(end-.8,v));
  const u = to(x+2.6*Math.sin(angle),pool.x), v = to(y+2.6*Math.cos(angle),pool.y);
  for (let far=0;far<13;far+=.3) for (let a=0;a<6.28;a+=.35) {
    const p = to(u+far*Math.sin(a),pool.x), q = to(v+far*Math.cos(a),pool.y);
    if (overlooks(x,y,p,q)) return [p,q];
  }
  return [u,v];
}

// The way on foot from one place to another, round the pool: the points to walk through, the last one included. The turning
// points are the four corners of the walk, the floor by the door between the two computers, the front of each alcove, and
// the strip between the piers and the water.
const turnings = [[-5.6,-3.6],[.4,-4.2],[7,-3.6],[7,13.6],[-5.6,13.6],...alcoves.map(nook => outOf(nook,0,-1)),...piers.map(([,q]) => [pool.x[0]-.25,q+1])];
const open = ([x,y], [u,v]) => {
  const n = Math.ceil(hypot(u-x,v-y)/.01) || 1;
  for (let k=0;k<=n;k++) if (!wavePath(x+(u-x)*k/n,y+(v-y)*k/n)) return false;
  return true;
};
export function waveWay(x, y, u, v) {
  const at = [[x,y],...turnings,[u,v]], end = at.length-1, far = at.map((_,k) => k ? Infinity : 0), before = [], left = new Set(at.keys());
  while (left.size) {
    const k = [...left].reduce((a,b) => far[b] < far[a] ? b : a);
    left.delete(k);
    if (k === end || far[k] === Infinity) break;
    for (const n of left) {
      const long = far[k]+hypot(at[n][0]-at[k][0],at[n][1]-at[k][1]);
      if (long < far[n] && open(at[k],at[n])) { far[n] = long; before[n] = k; }
    }
  }
  if (far[end] === Infinity) return null;
  const way = [];
  for (let k=end;k;k=before[k]) way.unshift(at[k]);
  return way;
}

// A swell sets out from the far wall this often, in seconds, and rolls the length of the pool to the steps. There it
// laps, so many seconds after the water's clock has turned over.
export const swellEvery = 5.6, swellSpeed = 1.25, lapsAt = 2.8;
export const lapsBy = time => Math.floor((time-lapsAt)/swellEvery);
// Water gathers on the ceiling and lets go: which drop falls when, and where it lands.
export const drips = [[-1.2,4.4],[4.7,2.9],[1.1,7.7],[4.1,10.2],[-1.6,9.4]];
const dripEvery = 7.4;
export const dripsBy = time => Math.floor((time+2.2*sin(time/dripEvery*2.1))/dripEvery);
export const dripAt = n => ((n*n*3+n*2)%drips.length+drips.length)%drips.length;
// The water holds eight bells, two across and four along: a touch sounds the one under it.
export const bells = Array.from({ length:8 },(_,k) => [pool.x[0]+(pool.x[1]-pool.x[0])*(k%2 ? .74 : .26), pool.y[0]+(pool.y[1]-pool.y[0])*(.125+.25*(k>>1))]);
export const bellAt = (x, y) => (x > (pool.x[0]+pool.x[1])/2 ? 1 : 0)+2*max(0,min(3,Math.floor((y-pool.y[0])/(pool.y[1]-pool.y[0])*4)));
