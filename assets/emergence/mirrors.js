// The hall of mirrors upstairs. Two mirrors at its end show a wooden figure as two machines guessed people to be: double,
// and the further apart the two images stand, the further out the guesses were on average. The numbers are the published
// averages of the owner's study (projects/psychometric-digital-twin.qmd). Nobody's own answers are here.
// This file is the room's plan and what it says. glasshouse.js draws it.
import { data } from "./mirror-data.js";
import { inPassage } from "./threshold.js";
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

// What one walks round, and how far from its middle.
const round = [figure,...plinths.map(p => ({ ...p, clear:.78 }))];
export const hallPath = (x, y) => inPassage(12,x,y) || abs(x) <= 2.28 && y >= -6.2 && y <= 6.35 && round.every(o => hypot(x-o.x,y-o.y) >= o.clear);
// The bench within reach. Whoever sits looks across the hall, and a little toward its end.
export function hallSeat(x, y, within = 1.9) {
  const near = benches.reduce((a,b) => hypot(b.s*bench.x-x,b.y-y) < hypot(a.s*bench.x-x,a.y-y) ? b : a);
  const u = near.s*(bench.x-.12), v = near.y+max(-bench.half+.45,min(bench.half-.45,y-near.y));
  return hypot(u-x,v-y) < within ? { x:u, y:v, eye:bench.high+.74, face:-near.s*(PI/2-.55), aim:-.02 } : null;
}
export const onHallSeat = (x, y) => benches.some(({ s, y:at }) => abs(y-at) < bench.half && s*x > bench.x-bench.deep/2-.1 && s*x < hall.half);
// The way on foot from one place to another: straight there, or round the figure on the nearer side.
export function hallWay(x, y, u, v) {
  // Whether a straight line keeps clear of the figure and the plinths. Nothing else stands inside the four walls.
  const clear = (a,b,c,d) => hallPath(c,d) && round.every(o => {
    const dx = c-a, dy = d-b, t = max(0,min(1,((o.x-a)*dx+(o.y-b)*dy)/(dx*dx+dy*dy || 1)));
    return hypot(a+dx*t-o.x,b+dy*t-o.y) >= o.clear-1e-9;
  });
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

// Where one sees both end mirrors whole, and neither image hidden by the figure.
export const view = { x:0, y:.9, face:0 };
// Whether somebody sees them like that from here, even on a tall phone, whose picture is .75 of its depth to either side at the least.
export const seesMirrors = (x, y, angle) => abs(x) < .1 && y > -.8 && y < 1 && [-1,1].every(s => {
  const turn = Math.atan2(s*(ends.at+ends.half)-x,hall.north-y)-angle;
  return Math.cos(turn) > 0 && abs(Math.tan(turn)) < .66;
});

// --- What the mirrors show ---
// The average miss in points, on a scale from 6 to 30, at each of the four steps. always: how far out one is by giving
// everyone the average.
export const { steps, always, written, crowd } = data;
// The two images part from the middle by the same distance each, drawn from zero on one scale: metres to a point.
export const metres = .13;
export const parted = miss => miss*metres/2;
export const names = ["A statistical model","The AI"];
// Where a mirror's images stand: this far behind the glass, one on each side of the mirror's middle.
export const beyond = 1.05;
export const images = misses => misses.flatMap((miss,k) => [-1,1].map(s => ({ x:(2*k-1)*ends.at+s*parted(miss), y:hall.north+beyond })));
// The crowd: three columns of light in each mirror, from zero on one scale. Calm, in between and nervous, from left to right.
// They stand a little outside the middle of each mirror, clear of the figure for whoever looks from there.
export const columns = { at:ends.at+.14, apart:.62, half:.17, foot:.62, tall:.0105, y:hall.north+.35 };
export const bands = ["Calm","In between","Nervous"];
// Whether a line of sight from an eye meets the figure or one of the two mirrors.
export function onTwin([x,y,z], [dx,dy,dz]) {
  const flat = hypot(dx,dy) || 1e-6, t = ((figure.x-x)*dx+(figure.y-y)*dy)/flat**2;
  if (t > 0 && hypot(x+dx*t-figure.x,y+dy*t-figure.y) < .42 && z+dz*t > 0 && z+dz*t < 1.95) return true;
  const far = (hall.north-y)/dy, u = abs(x+dx*far)-ends.at, v = z+dz*far;
  return dy > 0 && (v > ends.spring ? hypot(u,v-ends.spring) < ends.half : abs(u) < ends.half && v > ends.foot);
}

// --- What it says ---
const points = steps.map(({ model, ai }) => [model.toFixed(2),ai.toFixed(2)]), [people, model, ai] = [crowd.people,crowd.model,crowd.ai].map(list => list.slice(0,2).join(", ")+" and "+list[2]);
export const told = [
  { name:"1 of 4: who they are", note:"Told age, sex, country and if they study. On a scale from 6 to 30, the model is "+points[0][0]+" points out on average and the AI "+points[0][1]+". Amber lines: always guessing the average, "+always+"." },
  { name:"2 of 4: their work", note:"Told their work as well, the model is "+points[1][0]+" points out and the AI "+points[1][1]+". Always guessing the average still does better: "+always+"." },
  { name:"3 of 4: where they answered", note:"Told the place as well, the model is "+points[2][0]+" points out and the AI "+points[2][1]+". Both are about level with always guessing the average: "+always+"." },
  { name:"4 of 4: how they travel", note:"The model gets to "+points[3][0]+", a little better than guessing the average, "+always+". The AI slips back to "+points[3][1]+". Two written answers did not help it either: "+written.toFixed(2)+"." }
];
export const gathered = { name:"The AI called no one nervous", note:"Calm, in between, nervous: the model said "+model+", the AI "+ai+", with one answer unreadable. Amber marks what people said of themselves: "+people+"." };
