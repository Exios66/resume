// Patterns let into floors, each worked out from its rule and never drawn by eye. The first four lie before the halls of the lower
// level (foundations.js). With those in patterns.js and the four at the end here they also line the path to the museum
// (pathway() below, laid by facade.js), one for each room and hall that the building holds.
import { made } from "./materials.js";
import { ribbon } from "./inscription.js";
import { paid, filled } from "./undercroft.js";
import { patterns } from "./patterns.js";
import { apron } from "./threshold.js";
const { sin, cos, exp, log, PI, sqrt, min, max, hypot } = Math, tau = PI*2, sides = [-1,1];

// Something that looks thrown but is the same on every visit.
export const chance = seed => () => { seed = (seed*48271)%2147483647; return seed/2147483647; };

// --- The patterns in the floor: ivory and brass let into the slate before each portal ---
// Where there is room for one: half its breadth, from where to where. mid and high: how far what is inlaid lies clear of the slate.
export const field = { half:1.12, from:3.35, to:5.78 };
export const mid = .002, high = .003, inlay = 50;
const flat = ({ quad }, x, y, u, v, z, w) => quad([x,y,z],[u,y,z],[u,v,z],[x,v,z],w);
const outline = (kit, x, y, u, v, b, z, w) => { flat(kit,x,y,u,y+b,z,w); flat(kit,x,v-b,u,v,z,w); flat(kit,x,y+b,x+b,v-b,z,w); flat(kit,u-b,y+b,u,v-b,z,w); };
const pale = made("ivory",1), verde = made("verde"), gold = inlay;
// Loss Ledger: the run-off triangle of the worked example on its table. Years of accidents stand side by side, the oldest on the
// left, and the years since lead toward the hall. A square is as large as the share of the year's whole cost that is paid by
// then: filled where it is known, and an outline where it has to be worked out.
export const shares = filled(paid).map(row => row.map(sum => sum/row.at(-1)));
function runoff(kit) {
  const pitch = 2*field.half/10, start = (field.from+field.to)/2-5*pitch;
  shares.forEach((row,year) => row.forEach((share,age) => {
    const r = (pitch/2-.014)*sqrt(share), x = (year-4.5)*pitch, y = start+(age+.5)*pitch;
    if (age<paid[year].length) flat(kit,x-r,y-r,x+r,y+r,mid,pale); else outline(kit,x-r,y-r,x+r,y+r,.011,mid,gold);
  }));
}
// Telematics Risk Model: how far a car goes before it stands. Each strip is a speed, the fastest in the middle. Brass is the second
// that passes before the foot is on the brake, which grows as the speed does. Ivory is the braking, which grows with its square.
export const stopping = { each:5, strips:8, wait:1, slows:7 };
export const distances = v => [v*stopping.wait,v*v/(2*stopping.slows)];
function braking(kit) {
  const { strips, each } = stopping, wide = 2*field.half/(2*strips-1), long = (field.to-field.from)/distances(each*strips).reduce((a,b) => a+b);
  for (let i=1-strips;i<strips;i++) {
    const [think,brake] = distances((strips-Math.abs(i))*each).map(d => d*long), x = (i-.5)*wide+.018, u = (i+.5)*wide-.018;
    flat(kit,x,field.from,u,field.from+think-.008,mid,gold); flat(kit,x,field.from+think+.008,u,field.from+think+brake,mid,pale);
  }
}
// LLM Island: Thomas Schelling's town of 1971. Two kinds of neighbour live in it, and some plots are empty. All that anybody asks is
// that at least half of those next door are like themselves. Whoever is not content moves to the nearest empty plot where they would
// be. Nobody wants a divided town, and it divides. This is where it comes to rest.
export const town = { wide:23, deep:25, empty:.24, asks:.5 };
export const content = (plots, x, y, kind = plots[y][x], from = []) => {
  let same = 0, all = 0;
  for (let b=-1;b<=1;b++) for (let a=-1;a<=1;a++) {
    const near = a || b ? plots[y+b]?.[x+a] : 0;
    if (near && !(x+a===from[0] && y+b===from[1])) { all++; same += near===kind; }
  }
  return !all || same/all >= town.asks;
};
const count = town.wide*town.deep, plotsOf = list => Array.from({ length:town.deep },(_,y) => list.slice(y*town.wide,(y+1)*town.wide));
export const mixed = (() => {
  const throws = chance(1971), homes = Math.round(count*(1-town.empty)), list = Array.from({ length:count },(_,i) => i<homes ? 1+i%2 : 0);
  for (let i=count-1;i>0;i--) { const j = Math.floor(throws()*(i+1)); [list[i],list[j]] = [list[j],list[i]]; }
  return plotsOf(list);
})();
export const settled = (() => {
  const plots = mixed.map(row => [...row]), each = Array.from({ length:count },(_,i) => [i%town.wide,Math.floor(i/town.wide)]);
  for (let round=0, moved=1;moved && round<60;round++) {
    moved = 0;
    for (const [x,y] of each) {
      const kind = plots[y][x]; if (!kind || content(plots,x,y)) continue;
      const to = each.filter(([a,b]) => !plots[b][a] && content(plots,a,b,kind,[x,y])).sort(([a,b],[c,d]) => hypot(a-x,b-y)-hypot(c-x,d-y))[0];
      if (to) { plots[to[1]][to[0]] = kind; plots[y][x] = 0; moved++; }
    }
  }
  return plots;
})();
function neighbours(kit) {
  const pitch = min(2*field.half/town.wide,(field.to-field.from)/town.deep), r = pitch/2-.006, middle = (field.from+field.to)/2;
  settled.forEach((row,j) => row.forEach((kind,i) => { if (!kind) return; const x = (i-(town.wide-1)/2)*pitch, y = middle+(j-(town.deep-1)/2)*pitch; flat(kit,x-r,y-r,x+r,y+r,mid,kind>1 ? gold : pale); }));
}
// The Mandalay Bay: a fair game. Each ivory line is one visitor's chips, a step up or down for each round, from the same start. The
// two brass lines are where luck alone takes them, which grows with the square root of the rounds played.
// every: the line has a point after so many rounds.
export const game = { players:10, rounds:200, every:5 };
export const fortunes = (() => { const throws = chance(37); return Array.from({ length:game.players },() => { const sums = [0]; for (let i=0;i<game.rounds;i++) sums.push(sums.at(-1)+(throws()<.5 ? -1 : 1)); return sums; }); })();
function luck(kit) {
  const { rounds, every } = game, deep = (field.to-field.from)/rounds*every, wide = field.half/(2.2*sqrt(rounds)), y = i => field.from+i*deep, turns = Array.from({ length:rounds/every+1 },(_,i) => i*every);
  const line = (xs, z, w, b) => xs.slice(1).forEach((u,i) => { const x = xs[i], far = hypot(u-x,deep), p = b*deep/far, q = b*(u-x)/far; kit.quad([x-p,y(i)+q,z],[x+p,y(i)-q,z],[u+p,y(i+1)-q,z],[u-p,y(i+1)+q,z],w); });
  for (const sums of fortunes) line(turns.map(i => max(-field.half,min(field.half,sums[i]*wide))),mid,pale,.0085);
  for (const s of sides) line(turns.map(i => s*sqrt(i)*wide),high,gold,.014);
}
export const floors = [runoff,braking,neighbours,luck];


// --- The four rooms whose doors are cut in a wall. Each pattern lies about the middle of a circle one metre in radius ---
const stroke = ({ quad }, points, b, w) => { for (const four of ribbon(points,b)) quad(...four.map(([x,y]) => [x,y,mid]),w); };
const disc = ({ tri }, [x,y], r, w, n = 14) => { for (let j=0;j<n;j++) tri([x,y,mid],[x+r*cos(j*tau/n),y+r*sin(j*tau/n),mid],[x+r*cos((j+1)*tau/n),y+r*sin((j+1)*tau/n),mid],w); };
const arcOf = (x, y, r, n = 48) => Array.from({ length:n+1 },(_,i) => [x+r*cos(i*tau/n),y+r*sin(i*tau/n)]);
// Aquarium: a nautilus. The shell keeps its shape as it grows, so each turn is as many times as wide as the last, and the animal
// shuts off a chamber behind it each time it has grown by the same share.
export const shell = { grows:3, chambers:16, from:-2.4, size:1.20 };
export const shellAt = turn => shell.size*shell.grows**turn;
function nautilus(kit) {
  const at = t => { const r = shellAt(t), a = t*tau-.6; return [r*cos(a)-.10,r*sin(a)+.20]; }, n = 130;
  stroke(kit,Array.from({ length:n+1 },(_,i) => at(shell.from*(1-i/n))),.020,pale);
  for (let i=3;i<shell.chambers*1.45;i++) {
    const t = -i/shell.chambers, [a,b] = [at(t-1),at(t)];
    // A wall between two chambers bows toward the middle of the shell's older part.
    stroke(kit,Array.from({ length:7 },(_,k) => { const s = k/6, bow = .32*s*(1-s)*hypot(b[0]-a[0],b[1]-a[1]), u = b[0]-a[0], v = b[1]-a[1], d = hypot(u,v); return [a[0]+u*s+bow*v/d,a[1]+v*s-bow*u/d]; }),.008,gold);
  }
}
// Wave room: rings from two touches, drawn when both have spread as far. Where two crests cross, the water stands twice as high.
export const touches = { apart:.44, length:.145, rings:10 };
export function crossings() {
  const { apart, length, rings } = touches, found = [];
  for (let i=1;i<=rings;i++) for (let j=1;j<=rings;j++) {
    const [a,b] = [i*length,j*length], x = (a*a-b*b)/(4*apart), y = a*a-(x+apart)**2;
    if (y > 1e-6) for (const s of sides) found.push([x,s*sqrt(y)]);
  }
  return found;
}
function rings(kit) {
  for (const s of sides) for (let i=1;i<=touches.rings;i++) stroke(kit,arcOf(s*touches.apart,0,i*touches.length),.010,pale);
  for (const at of crossings()) if (hypot(...at)<1.05) disc(kit,at,.026,gold,8);
  for (const s of sides) disc(kit,[s*touches.apart,0],.045,gold);
}
// Planetarium: every place belongs to the star it is nearest to. The brass runs where two are equally near.
export const stars = (() => { const throws = chance(88), list = []; while (list.length<17) { const at = [2.3*throws()-1.15,2.3*throws()-1.15]; if (list.every(other => hypot(at[0]-other[0],at[1]-other[1])>.36)) list.push(at); } return list; })();
export const realms = stars.map(([x,y],k) => stars.reduce((shape,[u,v],j) => {
  if (j===k) return shape;
  // What is left of the shape on this star's side of the line half way to the other.
  const side = ([a,b]) => (a-(x+u)/2)*(u-x)+(b-(y+v)/2)*(v-y);
  return shape.flatMap((p,i) => { const q = shape[(i+1)%shape.length], a = side(p), b = side(q), cut = () => p.map((c,n) => c+(q[n]-c)*a/(a-b)); return a<=0 ? b<=0 ? [p] : [p,cut()] : b<0 ? [cut()] : []; });
},[[-1.3,-1.3],[1.3,-1.3],[1.3,1.3],[-1.3,1.3]]));
function nearest(kit) {
  realms.forEach((shape,k) => {
    shape.forEach((p,i) => stroke(kit,[p,shape[(i+1)%shape.length]],.011,gold));
    const [x,y] = stars[k], r = .050+.022*(k%3), at = i => { const q = i%2 ? r*.36 : r*1.5; return [x+q*sin(i*PI/4),y+q*cos(i*PI/4),mid]; };
    for (let i=0;i<8;i++) kit.tri([x,y,mid],at(i),at(i+1),pale);
  });
}
// Hall of mirrors: seven splinters of stone between two mirrors that meet at an eighth of a turn. The mirrors show them eight times,
// and every second time turned about. Of each corner: how far over it is, from one mirror (-1) to the other (1), and how far out.
export const copies = 8;
export const splinters = [[pale,[-1,.16],[-.1,.30],[-1,.47]],[gold,[1,.09],[.15,.21],[1,.35]],[pale,[1,.43],[.12,.36],[-.42,.57],[1,.68]],[gold,[-1,.55],[-.50,.66],[-1,.80]],
  [pale,[-.34,.68],[.45,.72],[.10,.97]],[gold,[1,.76],[.60,.88],[1,.99]],[pale,[-1,.88],[-.60,.80],[-.42,.94],[-1,.99]]];
export const shown = (k, [over,out]) => { const a = (k+(k%2 ? -1 : 1)*over/2)*tau/copies; return [out*sin(a),out*cos(a)]; };
function kaleidoscope({ tri }) {
  for (let k=0;k<copies;k++) for (const [w,...corners] of splinters) {
    const at = corners.map(c => [...shown(k,c),mid]);
    for (let i=2;i<at.length;i++) tri(at[0],at[i-1],at[i],w);
  }
}

// --- The path to the museum: sixteen inlays in eight pairs, in the order they are come to ---
// Of each: where it leads, the pattern, where its middle is, and how many of its metres make the radius of the stone.
const middle = (apron.from+apron.to)/2, below = (field.from+field.to)/2;
const indoors = (room, wide) => ({ room, draw:kit => patterns[room](kit,apron), middle:[0,middle], wide });
// The squares of The Lattice, whose own tiles the shader of that room lays (tiles.js).
const squares = kit => { for (let i=-4;i<=4;i++) for (let j=-4;j<=4;j++) flat(kit,(i-.5)*.27+.006,(j-.5)*.27+.006,(i+.5)*.27-.006,(j+.5)*.27-.006,mid,(i+j)%2 ? pale : 0); };
const own = (room, draw) => ({ room, draw, middle:[0,0], wide:1.03 });
export const pathway = [indoors(0,1.10),indoors(1,1.50),indoors(2,1.02),indoors(3,.95),indoors(4,1.08),{ room:5, draw:squares, middle:[0,0], wide:1.05 },own(6,nautilus),indoors(7,1.06),
  indoors(8,1.15),own(9,rings),own(11,nearest),own(12,kaleidoscope),...floors.map((draw,site) => ({ room:13, site, draw, middle:[0,below], wide:1.30 }))];
// They lie two by two, the first beyond the compass and the last before the steps (portico.js): aside: from the middle of the path.
export const laid = { first:-19.42, pitch:2.16, aside:1.34, radius:.90, rim:.13, room:1.06 };
export const placeOf = k => [(k%2 ? 1 : -1)*laid.aside,laid.first+(k>>1)*laid.pitch];
// They are drawn on one sheet, four by four from its upper left corner: red where the ivory is, green where the metal is and blue where
// the green marble is. room: how much wider than its stone each picture is.
export function pathSheet(size = 384) {
  const sheet = Object.assign(document.createElement("canvas"),{ width:4*size, height:4*size }), ctx = sheet.getContext("2d");
  ctx.fillStyle = "#000"; ctx.fillRect(0,0,4*size,4*size);
  pathway.forEach(({ draw, middle:[x,y], wide },k) => {
    const scale = size/2/(laid.room*wide), at = ([u,v]) => [(k%4+.5)*size+(u-x)*scale,((k>>2)+.5)*size-(v-y)*scale];
    ctx.save(); ctx.beginPath(); ctx.rect(k%4*size,(k>>2)*size,size,size); ctx.clip();
    const face = (points, m) => { if (m===0 && draw===squares) return; ctx.fillStyle = m===pale ? "#f00" : m===verde ? "#00f" : "#0f0"; ctx.beginPath(); points.forEach(p => ctx.lineTo(...at(p))); ctx.closePath(); ctx.fill(); };
    draw({ quad:(a,b,c,d,m) => face([a,b,c,d],m), tri:(a,b,c,m) => face([a,b,c],m), box() {} });
    ctx.restore();
  });
  return sheet;
}
