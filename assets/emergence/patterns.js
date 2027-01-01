// The pattern in the floor at a world's door, one for each room. Each is worked out from its rule, never drawn by eye. They are
// laid in the apron that threshold.js frames: half: how far it goes to either side. from, to: where it begins and ends.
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

function waves({ quad }, { half, from, to }) {
  const middle = (from+to)/2, end = (to-from)/2, steps = 18, at = i => -half+2*half*i/steps, within = s => min(end,max(-end,s));
  const field = (x, u, v, w, z, m) => quad([x,v,z],[u,v,z],[u,w,z],[x,w,z],m);
  field(-half,half,from,to,.015,made("ivory",1));
  const many = Math.ceil((end+2*waveGroup.speed*half)/waveGroup.length);
  for (let n=-many;n<=many;n++) for (let i=0;i<steps;i++) {
    const [t,u] = [at(i),at(i+1)], [a,b] = [swelling(n,t),swelling(n,u)];
    // Too fine to cut in stone.
    if (max(a,b) < .002) continue;
    const [low,high,far,near] = [crest(n,t)-a,crest(n,t)+a,crest(n,u)+b,crest(n,u)-b].map(within);
    if (high-low+far-near > 1e-4) quad([t,middle+low,.0155],[u,middle+near,.0155],[u,middle+far,.0155],[t,middle+high,.0155],made("verde"));
  }
  // The way of the group itself.
  const way = t => middle+waveGroup.speed*t, broad = .007;
  quad([-half,way(-half)-broad,.016],[half,way(half)-broad,.016],[half,way(half)+broad,.016],[-half,way(-half)+broad,.016],made("bronze"));
}
// A field of one stone, a stroke laid on it, and a flat shape.
const [low,mid,high] = [.015,.0155,.016], ivory = made("ivory",1), verde = made("verde"), bronze = made("bronze");
const field = ({ quad }, { half, from, to }, m) => quad([-half,from,low],[half,from,low],[half,to,low],[-half,to,low],m);
const stroke = ({ quad }, points, broad, z, m) => { for (const four of ribbon(points,broad)) quad(...four.map(([x,y]) => [x,y,z]),m); };
// Keeps the points of a path that lie at least so far apart, so that a stroke costs only what its length asks for.
const spaced = (path, far) => path.filter(((last) => p => !last || hypot(p[0]-last[0],p[1]-last[1])>=far ? (last = p,true) : false)(null));
// A flow, followed in steps of dt by the classical Runge-Kutta rule.
function flow(rate, start, steps, dt) {
  const path = [start], go = (p, k, h) => p.map((v,i) => v+h*k[i]);
  for (let n=0;n<steps;n++) { const p = path.at(-1), a = rate(p), b = rate(go(p,a,dt/2)), c = rate(go(p,b,dt/2)), d = rate(go(p,c,dt)); path.push(p.map((v,i) => v+dt/6*(a[i]+2*b[i]+2*c[i]+d[i]))); }
  return path;
}
// Twin orbits: two paths of the Lorenz system that start a fiftieth of a unit apart. They run as one, and then part.
const lorenz = ([x,y,z]) => [10*(y-x),x*(28-z)-y,x*y-8/3*z];
export const pair = [0,.02].map(d => flow(lorenz,[-7.6+d,-11.2,17.2],1500,.005));
function parting(kit, area) {
  field(kit,area,verde); const k = .0395, up = ([x,,z]) => [x*k*1.55,area.from+.02+z*k];
  stroke(kit,spaced(pair[1].map(up),.055),.0125,mid,ivory); stroke(kit,spaced(pair[0].map(up),.055),.0095,high,made("bronze",5));
}
// Flight deck: great circles between airports, on Mercator's map, where a straight line keeps one heading and the shortest way bends.
export const ports = { LHR:[51.5,-.5], LAX:[33.9,-118.4], NRT:[35.8,140.4], JFK:[40.6,-73.8], GRU:[-23.4,-46.5], DXB:[25.3,55.4], JNB:[-26.1,28.2], PER:[-31.9,116], SIN:[1.4,104] };
export const ways = [["LHR","LAX"],["LHR","NRT"],["JFK","DXB"],["GRU","JNB"],["JNB","PER"],["GRU","LHR"],["DXB","SIN"],["JFK","JNB"]];
const rad = PI/180, ball = ([a,b]) => [cos(a*rad)*cos(b*rad),cos(a*rad)*sin(b*rad),sin(a*rad)];
export const greatCircle = (a, b, n) => { const p = ball(a), q = ball(b), w = acos(p.reduce((s,v,i) => s+v*q[i],0)); return Array.from({ length:n+1 },(_,i) => { const t = i/n, v = p.map((c,j) => (sin((1-t)*w)*c+sin(t*w)*q[j])/sin(w)); return [asin(v[2])/rad,atan2(v[1],v[0])/rad]; }); };
function shortest(kit, area) {
  field(kit,area,verde); const k = .0101, rise = a => log(tan(PI/4+a*rad/2))/rad, up = ([a,b]) => [(b-11)*k,(area.from+area.to)/2+(rise(a)-34)*k], edge = .03;
  for (let b=-120;b<=140;b+=20) stroke(kit,[[up([0,b])[0],area.from+edge],[up([0,b])[0],area.to-edge]],.0022,mid,bronze);
  for (let a=-40;a<=70;a+=10) { const y = up([a,0])[1]; if (y>area.from+edge && y<area.to-edge) stroke(kit,[[-area.half+edge,y],[area.half-edge,y]],.0022,mid,bronze); }
  for (const [a,b] of ways) stroke(kit,greatCircle(ports[a],ports[b],22).map(up),.011,high,ivory);
  for (const at of Object.values(ports)) { const [x,y] = up(at), n = 8, on = j => [x+.030*cos(j*tau/n),y+.030*sin(j*tau/n),high+.0005]; for (let j=0;j<n;j++) kit.tri([x,y,high+.0005],on(j),on(j+1),bronze); }
}
// Axon grove: every branch forks in two, each .76 as long. Their breadths follow Rall's rule for the branches of a nerve cell:
// the powers of 3/2 of the two add up to that of the one they come from.
export const fork = { first:.50, shorter:.76, turn:.44, broad:.052, levels:8 };
export const thinner = 2**(-2/3);
function branches(kit, area) {
  field(kit,area,verde);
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
  field(kit,area,verde); const k = .098, up = ([x,y]) => [(x-1)*k*1.18,(area.from+area.to)/2+(y+1.4)*k];
  let run = [], thrown = winding[0][2]>1; const lay = () => { const path = spaced(run.map(up),.06); if (path.length>1) stroke(kit,path,thrown ? .024 : .013,thrown ? high : mid,thrown ? bronze : ivory); };
  for (const p of winding) { const t = p[2]>1; if (t!==thrown) { run.push(p); lay(); run = []; thrown = t; } run.push(p); }
  lay();
}
// The Lattice: Langton's ant. On a light cell it turns right, on a dark one left, and it turns the cell over as it leaves. For some
// ten thousand steps it makes no order anyone can see; then it builds a road, for ever.
export function ant(steps) { const dark = new Set(); let x=0,y=0,d=0; for (let i=0;i<steps;i++) { const k = x+","+y, was = dark.delete(k); if (!was) dark.add(k); d = (d+(was ? 3 : 1))%4; x += [1,0,-1,0][d]; y += [0,1,0,-1][d]; } return dark; }
function road(kit, area) {
  field(kit,area,ivory); const cells = [...ant(10900)].map(k => k.split(",").map(Number)).map(([x,y]) => [y,-x]);
  const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]), [l,r,b,t] = [min(...xs),max(...xs)+1,min(...ys),max(...ys)+1], k = min((2*area.half-.06)/(r-l),(area.to-area.from-.06)/(t-b));
  const at = (x,y) => [(x-(l+r)/2)*k,(area.from+area.to)/2+(y-(b+t)/2)*k], rows = new Map(); for (const [x,y] of cells) rows.set(y,[...rows.get(y) ?? [],x]);
  for (const [y,row] of rows) { row.sort((p,q) => p-q); for (let i=0,j;i<row.length;i=j) { for (j=i+1;j<row.length && row[j]===row[j-1]+1;) j++; const [u,v] = at(row[i],y), [w,z] = at(row[j-1]+1,y+1); kit.quad([u,v,mid],[w,v,mid],[w,z,mid],[u,z,mid],verde); } }
}
// Glass garden: seed after seed, each turned on from the last by the golden angle, and as far out as the root of its number.
export const golden = PI*(3-sqrt(5)), seed = n => [sqrt(n)*cos(n*golden),sqrt(n)*sin(n*golden)];
function seeds(kit, area) {
  field(kit,area,ivory); const k = .0745, mx = 0, my = (area.from+area.to)/2;
  for (let n=1;n<520;n++) { const [a,b] = seed(n).map(v => v*k), r = hypot(a,b), u = a/r, v = b/r, s = .036+.014*min(1,r), at = (p,q) => [mx+a+u*p-v*q,my+b+v*p+u*q,mid];
    if (Math.abs(a)>area.half-.05 || Math.abs(b)>(area.to-area.from)/2-.05) continue;
    kit.quad(at(-s*1.15,0),at(0,-s*.8),at(s*1.15,0),at(0,s*.8),n%13===0 ? bronze : verde); }
}
// Sorting hall: three questions, each with two answers, and the eight boxes they lead to. One letter's way is in bronze.
function decisions(kit, area) {
  field(kit,area,verde); const { half, from, to } = area, rows = [from+.14,from+.60,from+1.06,from+1.52], at = (n, i) => ((i+.5)/2**n-.5)*2*(half-.02), way = [0,1,2,5];
  const box = (x,y,w,h,z,m) => kit.quad([x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z],m);
  for (let n=0;n<3;n++) for (let i=0;i<2**n;i++) for (const k of [0,1]) {
    const on = way[n]===i && way[n+1]===2*i+k, x = at(n,i), u = at(n+1,2*i+k), mid_ = (rows[n]+rows[n+1])/2, line = [[x,rows[n]],[x,mid_],[u,mid_],[u,rows[n+1]]];
    stroke(kit,line,on ? .020 : .010,on ? high : mid,on ? ivory : bronze);
  }
  for (let n=0;n<3;n++) for (let i=0;i<2**n;i++) { const x = at(n,i), y = rows[n], r = .062-.01*n, m = way[n]===i ? ivory : bronze; kit.quad([x-r,y,high+.0003],[x,y-r,high+.0003],[x+r,y,high+.0003],[x,y+r,high+.0003],m); }
  for (let i=0;i<8;i++) { const x = at(3,i), on = i===way[3]; box(x,to-.30,.135,.19,high,on ? ivory : bronze); box(x,to-.30,.115,.17,high+.0003,verde); box(x,to-.36,.085,.055,high+.0006,on ? ivory : bronze); }
}
export const patterns = { 0:parting, 1:shortest, 2:branches, 3:waves, 4:folded, 5:road, 7:seeds, 8:decisions };
