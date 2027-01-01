// The pattern in the floor at a world's door, one for each room. Each is worked out from its rule, never drawn by eye. It has no
// ground and no frame of its own: it is inlaid in the floor that the room has, so that the two are one floor.
// threshold.js says where: half: how far to either side, clear of the columns' feet. from, to: where it begins and ends. wall, sill:
// how far south the floor goes beside the sill and before it. foot: how far the sill runs to either side.
import { made } from "./materials.js";
import { ribbon } from "./inscription.js";
const { exp, min, max, sin, cos, tan, log, acos, atan2, asin, hypot, sqrt, PI } = Math, tau = PI*2;

// What the Wave Laboratory shows in the Tide hall: waves on deep water travel in groups, and each crest runs through its
// group at twice the group's speed. It comes up at the back, is tallest in the middle and dies away at the front. Time runs
// across the floor from left to right, and the way the waves go runs along it.
//   length: from crest to crest. speed: the group's. reach: how long the group is. widest: half the breadth of its tallest crest.
export const waveGroup = { length:.15, speed:.22, reach:.36, widest:.052 };
// Where crest n is at time t, and half its breadth there.
export const crest = (n, t) => n*waveGroup.length+2*waveGroup.speed*t;
export const swelling = (n, t) => waveGroup.widest*exp(-(((crest(n,t)-waveGroup.speed*t)/waveGroup.reach)**2));

// What is inlaid lies just clear of the boards or the stone of the room's own floor, and metal just clear of that.
const [low,mid,high] = [-.0010,.0005,.0015], ivory = made("ivory",1), verde = made("verde");
// Polished metal has nothing bright to give back on a dim floor, so what has to shine there is the brass of the older rooms, which does not mirror.
const brass = 0;
// breadth: from the middle of the pier to its rails.
const breadth = 1.72;
function waves({ quad }, { from, to }) {
  const half = breadth;
  const middle = (from+to)/2, end = (to-from)/2, steps = 18, at = i => -half+2*half*i/steps, within = s => min(end,max(-end,s));
  const many = Math.ceil((end+2*waveGroup.speed*half)/waveGroup.length);
  for (let n=-many;n<=many;n++) for (let i=0;i<steps;i++) {
    const [t,u] = [at(i),at(i+1)], [a,b] = [swelling(n,t),swelling(n,u)];
    // Too fine to cut in timber.
    if (max(a,b) < .002) continue;
    const [low,top,far,near] = [crest(n,t)-a,crest(n,t)+a,crest(n,u)+b,crest(n,u)-b].map(within);
    if (top-low+far-near > 1e-4) quad([t,middle+low,mid],[u,middle+near,mid],[u,middle+far,mid],[t,middle+top,mid],ivory);
  }
  // The way of the group itself.
  const way = t => middle+waveGroup.speed*t, broad = .009;
  quad([-half,way(-half)-broad,high],[half,way(half)-broad,high],[half,way(half)+broad,high],[-half,way(-half)+broad,high],brass);
}
// A stroke, and a round piece.
const stroke = ({ quad }, points, broad, z, m) => { for (const four of ribbon(points,broad)) quad(...four.map(([x,y]) => [x,y,z]),m); };
const disc = ({ tri }, [x,y], r, z, m, n = 10) => { const on = j => [x+r*cos(j*tau/n),y+r*sin(j*tau/n),z]; for (let j=0;j<n;j++) tri([x,y,z],on(j),on(j+1),m); };
// Keeps as few points of a path as leave every one of them within so many metres of it, so that a stroke costs what its bends ask.
export function lean(path, off) {
  const kept = [path[0]], strays = (i, j) => { const [a,b] = path[i], u = path[j][0]-a, v = path[j][1]-b, long = hypot(u,v) || 1; for (let k=i+1;k<j;k++) if (Math.abs((path[k][0]-a)*v-(path[k][1]-b)*u)/long>off || long<hypot(path[k][0]-a,path[k][1]-b)) return true; return false; };
  for (let i=0;i<path.length-1;) { let j = i+1; while (j<path.length-1 && !strays(i,j+1)) j++; kept.push(path[j]); i = j; }
  return kept;
}
// A flow, followed in steps of dt by the classical Runge-Kutta rule.
function flow(rate, start, steps, dt) {
  const path = [start], go = (p, k, h) => p.map((v,i) => v+h*k[i]);
  for (let n=0;n<steps;n++) { const p = path.at(-1), a = rate(p), b = rate(go(p,a,dt/2)), c = rate(go(p,b,dt/2)), d = rate(go(p,c,dt)); path.push(p.map((v,i) => v+dt/6*(a[i]+2*b[i]+2*c[i]+d[i]))); }
  return path;
}
// Twin orbits: two paths of the Lorenz system that start a fiftieth of a unit apart. They run as one, and then part:
// by the end they are at opposite wings, where a disc marks each.
const lorenz = ([x,y,z]) => [10*(y-x),x*(28-z)-y,x*y-8/3*z];
export const pair = [0,.02].map(d => flow(lorenz,[-7.6+d,-11.2,17.2],1715,.005));
function parting(kit, area) {
  const k = .0450, up = ([x,,z]) => [x*k*1.55,area.from+.02+z*k];
  stroke(kit,lean(pair[1].map(up),.0036),.0145,mid,ivory); stroke(kit,lean(pair[0].map(up),.0036),.0115,high,brass);
  disc(kit,up(pair[1].at(-1)),.045,high+.0004,ivory); disc(kit,up(pair[0].at(-1)),.045,high+.0004,brass);
}
// Flight deck: great circles between airports, on Mercator's map, where a straight line keeps one heading and the shortest way bends.
export const ports = { LHR:[51.5,-.5], LAX:[33.9,-118.4], NRT:[35.8,140.4], JFK:[40.6,-73.8], GRU:[-23.4,-46.5], DXB:[25.3,55.4], JNB:[-26.1,28.2], PER:[-31.9,116], SIN:[1.4,104] };
export const ways = [["LHR","LAX"],["LHR","NRT"],["JFK","DXB"],["GRU","JNB"],["JNB","PER"],["GRU","LHR"],["DXB","SIN"],["JFK","JNB"]];
const rad = PI/180, ball = ([a,b]) => [cos(a*rad)*cos(b*rad),cos(a*rad)*sin(b*rad),sin(a*rad)];
export const greatCircle = (a, b, n) => { const p = ball(a), q = ball(b), w = acos(p.reduce((s,v,i) => s+v*q[i],0)); return Array.from({ length:n+1 },(_,i) => { const t = i/n, v = p.map((c,j) => (sin((1-t)*w)*c+sin(t*w)*q[j])/sin(w)); return [asin(v[2])/rad,atan2(v[1],v[0])/rad]; }); };
function shortest(kit, area) {
  const k = .0185, rise = a => log(tan(PI/4+a*rad/2))/rad, up = ([a,b]) => [(b-11)*k,area.from+.62+(rise(a)+33)*k];
  for (const [a,b] of ways) stroke(kit,greatCircle(ports[a],ports[b],30).map(up),.020,high,ivory);
  for (const at of Object.values(ports)) disc(kit,up(at),.055,high+.0005,brass);
}
// Axon grove: every branch forks in two, each .76 as long. Their breadths follow Rall's rule for the branches of a nerve cell:
// the powers of 3/2 of the two add up to that of the one they come from.
export const fork = { first:.50, shorter:.76, turn:.44, broad:.052, levels:8 };
export const thinner = 2**(-2/3);
function branches(kit, area) {
  const grow = (x, y, a, long, broad, n) => {
    const u = x+long*sin(a), v = y+long*cos(a), p = broad, q = broad*thinner, c = cos(a), s = sin(a);
    if (Math.abs(u)>area.half-.03 || v>area.to-.03) return;
    kit.quad([x-p*c,y+p*s,mid],[x+p*c,y-p*s,mid],[u+q*c,v-q*s,mid],[u-q*c,v+q*s,mid],ivory);
    if (n>1) for (const k of [-1,1]) grow(u,v,a+k*fork.turn*(1+.12*sin(n*2+k)),long*fork.shorter,q,n-1);
    else kit.quad([u-.016,v,high],[u,v-.016,high],[u+.016,v,high],[u,v+.016,high],ivory);
  };
  grow(0,area.from+.02,0,fork.first,fork.broad,fork.levels);
}
// Spiral pavilion: the Rössler system, which winds outward in a plane until it is thrown up and folded back to the middle.
const rossler = ([x,y,z]) => [-y-z,x+.2*y,.2+z*(x-5.7)];
export const winding = flow(rossler,[0,-2.4,0],3900,.01);
function folded(kit, area) {
  const k = .098, up = ([x,y]) => [(x-1)*k*1.18,(area.from+area.to)/2+(y+1.4)*k];
  let run = [], thrown = winding[0][2]>1; const lay = () => { const path = lean(run.map(up),.003); if (path.length>1) stroke(kit,path,thrown ? .022 : .012,thrown ? high : mid,thrown ? brass : verde); };
  for (const p of winding) { const t = p[2]>1; if (t!==thrown) { run.push(p); lay(); run = []; thrown = t; } run.push(p); }
  lay();
}
// The Lattice: one stick, and then, step after step, a new one laid square across every end that no other stick touches. Nobody
// draws the whole, yet each half mirrors the other, across and along, and it closes into a block whenever the steps come to a power of two.
// A stick is two units long: [x, y of its middle, whether it lies along y, the step that laid it].
export function sticks(steps) {
  const touched = new Map(), all = [], key = (x, y) => x+","+y, ends = ([x,y,up]) => [-1,1].map(k => up ? [x,y+k] : [x+k,y]);
  let last = [[0,0,true,0]];
  for (let n=1;last.length && n<=steps;n++) {
    for (const stick of last) { all.push(stick); for (const at of [stick,...ends(stick)]) touched.set(key(at[0],at[1]),(touched.get(key(at[0],at[1])) ?? 0)+1); }
    last = last.flatMap(stick => ends(stick).filter(([x,y]) => touched.get(key(x,y))===1).map(([x,y]) => [x,y,!stick[2],n]));
  }
  return all;
}
// The steps that finish a block. Their sticks are in brass.
export const closing = [0,1,3,7,15,31,63];
// It is the whole floor of its room, from the door to the far end and from wall to wall, with its first stick in the middle.
// half: how far it is to a wall. to: where the room ends. cells: how many units reach a wall.
export const ground = { half:2.56, to:7, cells:15 };
function lattice({ quad }, { sill:from, wall, foot }) {
  const { half, to, cells } = ground, unit = half/(cells+.35), middle = (from+to)/2, far = Math.ceil((to-from)/2/unit), rows = new Map(), edges = new Set();
  const flat = (x, u, v, w, z, m) => { [x,u] = [max(-half,x),min(half,u)]; [v,w] = [max(from,v),min(to,w)]; if (u-x>1e-4 && w-v>1e-4) quad([x,v,z],[u,v,z],[u,w,z],[x,w,z],m); };
  flat(-half,half,from,to,low,verde);
  for (const s of [-1,1]) quad([s*foot,wall,low],[s*half,wall,low],[s*half,from,low],[s*foot,from,low],verde);
  // Sticks that lie end to end are one strip. edges holds every unit of every stick, to find the cells they close.
  for (const [x,y,up,n] of sticks(128)) for (const k of [-1,0]) {
    const shine = closing.includes(n), line = [up,up ? x : y,shine].join(), a = (up ? y : x)+k;
    if (Math.abs(x)>cells+1 || Math.abs(y)>far+1) continue;
    rows.set(line,(rows.get(line) ?? new Set()).add(a)); edges.add([up,up ? x : y,a].join());
  }
  for (const [line,cut] of rows) {
    const [up,across,shine] = line.split(",").map(v => v==="true" ? true : v==="false" ? false : Number(v)), w = shine ? .020 : .0095, z = shine ? high : mid, m = shine ? brass : ivory, sorted = [...cut].sort((a,b) => a-b);
    for (let i=0,j;i<sorted.length;i=j) {
      for (j=i+1;j<sorted.length && sorted[j]===sorted[j-1]+1;) j++;
      const [a,b,c] = [sorted[i]*unit-w,(sorted[j-1]+1)*unit+w,across*unit];
      if (up) flat(c-w,c+w,middle+a,middle+b,z,m); else flat(a,b,middle+c-w,middle+c+w,z,m);
    }
  }
  // Where four sticks close a single cell, a tile.
  const gap = .25;
  for (let x=-cells-1;x<=cells;x++) for (let y=-far-1;y<=far;y++) if (edges.has([true,x,y].join()) && edges.has([true,x+1,y].join()) && edges.has([false,y,x].join()) && edges.has([false,y+1,x].join()))
    flat((x+gap)*unit,(x+1-gap)*unit,middle+(y+gap)*unit,middle+(y+1-gap)*unit,mid,ivory);
}
// Glass garden: seed after seed, each turned on from the last by the golden angle, and as far out as the root of its number.
export const golden = PI*(3-sqrt(5)), seed = n => [sqrt(n)*cos(n*golden),sqrt(n)*sin(n*golden)];
function seeds(kit, area) {
  const many = 230, k = .088, middle = area.from+.02+k*sqrt(many);
  for (let n=1;n<many;n++) { const [a,b] = seed(n).map(v => v*k), r = hypot(a,b), u = a/r, v = b/r, s = .036+.014*min(1,r), at = (p,q) => [a+u*p-v*q,middle+b+v*p+u*q,mid];
    kit.quad(at(-s*1.15,0),at(0,-s*.8),at(s*1.15,0),at(0,s*.8),n%13===0 ? brass : verde); }
}
// Sorting hall: three questions, each with two answers, and the eight boxes they lead to. One letter's way is in ivory.
// Which of the places in each row it passes.
export const taken = [0,1,2,5];
function decisions(kit, area) {
  const { half, from, to } = area, rows = [from+.14,from+.60,from+1.06,from+1.52], at = (n, i) => ((i+.5)/2**n-.5)*2*(half-.02), way = taken;
  const box = (x,y,w,h,z,m) => kit.quad([x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z],m);
  for (let n=0;n<3;n++) for (let i=0;i<2**n;i++) for (const k of [0,1]) {
    const on = way[n]===i && way[n+1]===2*i+k, x = at(n,i), u = at(n+1,2*i+k), mid_ = (rows[n]+rows[n+1])/2, line = [[x,rows[n]],[x,mid_],[u,mid_],[u,rows[n+1]]];
    stroke(kit,line,on ? .020 : .010,on ? high : mid,on ? ivory : brass);
  }
  for (let n=0;n<3;n++) for (let i=0;i<2**n;i++) { const x = at(n,i), y = rows[n], r = .062-.01*n, m = way[n]===i ? ivory : brass; kit.quad([x-r,y,high+.0003],[x,y-r,high+.0003],[x+r,y,high+.0003],[x,y+r,high+.0003],m); }
  for (let i=0;i<8;i++) {
    const x = at(3,i), on = i===way[3], m = on ? ivory : brass, [w,low,top] = [.125,to-.48,to-.12];
    stroke(kit,[[x-w,low],[x+w,low],[x+w,top],[x-w,top],[x-w,low]],.010,high,m); box(x,to-.36,.085,.055,high,m);
  }
}
export const patterns = { 0:parting, 1:shortest, 2:branches, 3:waves, 4:folded, 5:lattice, 7:seeds, 8:decisions };
