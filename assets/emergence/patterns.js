// The pattern in the floor at a world's door, one for each room. Each is worked out from its rule, never drawn by eye. It has no
// ground and no frame of its own: it is inlaid in the floor that the room has, so that the two are one floor.
// threshold.js says where: half: how far to either side, clear of the columns' feet. from, to: where it begins and ends. The
// Lattice's (tiles.js) is the whole floor. wall: how far south that goes beside the sill. foot: how far the sill runs to either side.
import { made } from "./materials.js";
import { ribbon } from "./inscription.js";
import { chequer } from "./tiles.js";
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
const [mid,high] = [.0005,.0015], ivory = made("ivory",1), verde = made("verde");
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
// Planetarium: a field of stars, and the sky shared out among them. Every point belongs to its nearest star, and the lines are where two are as near.
export function starField({ half, from, to }, many = 34) {
  // Two irrational steps scatter them evenly, and a push of its own takes each out of line.
  return Array.from({ length:many },(_,n) => {
    const [u,v] = [.754877666,.569840291].map((step,k) => ((n+1)*step+.055*sin(n*(12.99+7*k))+1)%1);
    return [(2*u-1)*(half-.07),from+.07+v*(to-from-.14)];
  });
}
// The part of the floor that belongs to each star: what is left of the whole when the far side of every other star is cut away.
export function cells(stars, { half, from, to }) {
  return stars.map(([x,y],i) => stars.reduce((poly,[u,v],j) => {
    if (i===j) return poly;
    const a = u-x, b = v-y, c = (u*u+v*v-x*x-y*y)/2, off = ([p,q]) => a*p+b*q-c;
    return poly.flatMap((p,k) => { const q = poly[(k+1)%poly.length], s = off(p), t = off(q), cross = s*t<0 ? [p.map((e,n) => e+(q[n]-e)*s/(s-t))] : []; return s<=0 ? [p,...cross] : cross; });
  },[[-half,from],[half,from],[half,to],[-half,to]]));
}
// What lies on a floor that is worked out along each line of sight is a few millimetres clear of it.
const [under,over] = [.006,.0075];
export const chart = { half:1.33, from:-6.90, to:-4.90 };
function nearest(kit) {
  const stars = starField(chart), edge = new Set();
  for (const poly of cells(stars,chart)) poly.forEach((p,i) => {
    const q = poly[(i+1)%poly.length], key = [p,q].map(at => at.map(v => Math.round(v*1e4)).join()).sort().join("/");
    if (!edge.has(key) && hypot(p[0]-q[0],p[1]-q[1])>.001) { edge.add(key); stroke(kit,[p,q],.013,under,brass); }
  });
  stars.forEach(([x,y],n) => { const r = n%5===0 ? .085 : .050, w = r*.20;
    for (const [a,b] of [[r,w],[w,r]]) kit.quad([x-a,y,over],[x,y-b,over],[x+a,y,over],[x,y+b,over],ivory); });
}
// Hall of mirrors: one figure between two mirrors. Each image is the last one turned round, and where they meet they make one frieze.
// The figure is Euler's spiral, which bends more sharply by as much with every step: it unwinds from one curl and winds into the other.
// between: from the figure to either mirror.
export const between = .245;
const reach = 2.62, large = .600, scroll = (() => {
  const path = [[0,0]], steps = 220, ds = reach/steps;
  for (let i=0;i<steps;i++) { const s = (i+.5)*ds, a = PI/2*s*s+PI/4+.02, [x,y] = path.at(-1); path.push([x+ds*cos(a),y+ds*sin(a)]); }
  return [...path.slice(1).reverse().map(([x,y]) => [-x,-y]),...path].map(([x,y]) => [x*large,y*large]);
})();
// Image n, about the middle of the two mirrors: 0 is the figure itself. Its line, and the two ends of it.
export const reflected = n => [lean(scroll,.0015),[scroll[0],scroll.at(-1)]].map(part => part.map(([x,y]) => [(n%2 ? -1 : 1)*x+2*n*between,y]));
function images(kit) {
  const middle = -5.90, lay = ([x,y]) => [x,middle+y], high = .66;
  for (let n=-2;n<=2;n++) {
    // Old glass keeps a little of every image.
    const left = .86**Math.abs(n), [line,ends] = reflected(n);
    stroke(kit,line.map(lay),.026*left,over,ivory);
    for (const end of ends) disc(kit,lay(end),.030*left,over+.0004,brass,12);
  }
  for (let n=-3;n<3;n++) { const x = (2*n+1)*between, w = .0055, left = .86**Math.abs(n+.5);
    kit.quad([x-w,middle-high,under],[x+w,middle-high,under],[x+w,middle+high,under],[x-w,middle+high,under],brass);
    for (const y of [-high,0,high]) { const r = .030*left; kit.quad([x-r*.6,middle+y,over],[x,middle+y-r,over],[x+r*.6,middle+y,over],[x,middle+y+r,over],brass); } }
}
export const patterns = { 0:parting, 1:shortest, 2:branches, 3:waves, 4:folded, 5:chequer, 7:seeds, 8:decisions, 11:nearest, 12:images };
