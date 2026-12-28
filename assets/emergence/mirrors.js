// The hall of mirrors upstairs. Two mirrors at its end show a wooden figure as two machines guessed people to be: double,
// and the further apart the two images stand, the further out the guesses were on average. The numbers are the published
// averages of the owner's study (projects/psychometric-digital-twin.qmd). Nobody's own answers are here.
// This file is the room's plan and what it says. glasshouse.js draws it.
const { PI, hypot, abs, max, min } = Math;

// How far each wall is from the middle, where the vault springs, and the two ends.
export const hall = { half:2.9, spring:3.3, south:-7.05, north:7.2 };
// The mirrors along both sides, one to a bay: the middles of the bays, half a mirror's breadth, its foot, and where its arch springs.
export const bays = [-5.5,-2.75,0,2.75,5.5], side = { half:.93, foot:.56, spring:1.95 };
// The two at the end: how far each is from the middle.
export const ends = { at:1.44, half:1.10, foot:.16, spring:1.94 };
// The figure stands before them on a low round step.
export const figure = { x:0, y:4.35, clear:1.02 };
// Two plinths face each other halfway along: the abacus that stood in the gallery, and a branch of candles.
export const plinths = [-1,1].map(s => ({ x:s*2.36, y:0 }));
const benches = [-2.75,2.75].flatMap(y => [-1,1].map(s => ({ s, y }))), bench = { x:2.52, half:.86, deep:.46, high:.46 };
export const seats = { places:benches, ...bench };

export function hallPath(x, y) {
  if (abs(x) > 2.28 || y < -6.2 || y > 6.35) return false;
  if (hypot(x-figure.x,y-figure.y) < figure.clear) return false;
  return plinths.every(p => hypot(x-p.x,y-p.y) >= .78);
}
// The bench within reach. Whoever sits looks across the hall, and a little toward its end.
export function hallSeat(x, y, within = 1.9) {
  const near = benches.reduce((a,b) => hypot(b.s*bench.x-x,b.y-y) < hypot(a.s*bench.x-x,a.y-y) ? b : a);
  const u = near.s*(bench.x-.12), v = near.y+max(-bench.half+.45,min(bench.half-.45,y-near.y));
  return hypot(u-x,v-y) < within ? { x:u, y:v, eye:bench.high+.74, face:-near.s*(PI/2-.55), aim:-.02 } : null;
}
export const onHallSeat = (x, y) => benches.some(({ s, y:at }) => abs(y-at) < bench.half && s*x > bench.x-bench.deep/2-.1 && s*x < hall.half);
// The way on foot from one place to another: straight there, or round the figure on the nearer side.
export function hallWay(x, y, u, v) {
  const clear = (a,b,c,d) => { for (let k=1;k<30;k++) if (!hallPath(a+(c-a)*k/30,b+(d-b)*k/30)) return false; return true; };
  if (clear(x,y,u,v)) return [[u,v]];
  const spots = [-2.6,-1.3,1.3,2.6].map(b => [0,b]).concat([-1,1].flatMap(s => [3.1,4.35,5.6].map(b => [s*1.45,b])));
  // The shortest way through a few places that are always open.
  const nodes = [[x,y],...spots,[u,v]], end = nodes.length-1, far = nodes.map((_,k) => k ? Infinity : 0), from = [], left = new Set(nodes.keys());
  while (left.size) {
    const k = [...left].reduce((a,b) => far[b] < far[a] ? b : a);
    left.delete(k);
    for (const j of left) {
      const long = far[k]+hypot(nodes[j][0]-nodes[k][0],nodes[j][1]-nodes[k][1]);
      if (long < far[j] && clear(...nodes[k],...nodes[j])) { far[j] = long; from[j] = k; }
    }
  }
  const way = [];
  for (let k=end;k;k=from[k]) { if (k===undefined) return [[u,v]]; way.unshift(nodes[k]); }
  return way;
}

// --- What the mirrors show ---
// The average miss in points, on a scale from 6 to 30, when a guesser is told only somebody's age, sex, country and whether
// they are a student. always: how far out one is by giving everyone the average.
export const misses = { model:5.72, ai:5.05, always:4.93 };
// The two images part from the middle by the same distance each, drawn from zero on one scale: metres to a point.
export const metres = .13;
export const parted = miss => miss*metres/2;
export const names = [["A statistical model",misses.model],["The AI",misses.ai]];
// Where a mirror's images stand: this far behind the glass, one on each side of the mirror's middle.
export const beyond = 1.05;
export const images = [[-1,misses.model],[1,misses.ai]].flatMap(([s,miss]) => [-1,1].map(k => ({ x:s*ends.at+k*parted(miss), y:hall.north+beyond })));
