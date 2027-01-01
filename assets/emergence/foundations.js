// The stone of the lower level (undercroft.js). It is the ivory of the rooms above before it was dressed: rough-faced, with deep
// joints, over green marble and under bronze. Each hall has a portal, whose columns and the pattern in the floor before it
// belong to what the hall will show. Every pattern is worked out from its rule. Everything is modelled as cellar.js models a
// slice: y leads away from the lift, and the wall of the hall is at y = cellar.wall.
import { made } from "./materials.js";
import { joiner } from "./casework.js";
import { along, length } from "./inscription.js";
import { cellar, arch, sites, paid, filled, tiers } from "./undercroft.js";
import { stuff as m } from "./worksites.js";
const { sin, cos, tan, PI, sqrt, asin, min, max, hypot } = Math;
const tau = PI*2, sides = [-1,1];
const { wall:A, pier, spring } = cellar;

// Rough-faced stone, by the turn of its grain. The library's own numbers (materials.js) are for stone that has been honed.
export const hewn = cut => 64+(cut%10+10)%10;
const ivory = cut => made("ivory",cut), verde = cut => made("verde",cut), bronze = made("bronze");
// Something that looks thrown but is the same on every visit.
export const chance = seed => () => { seed = (seed*48271)%2147483647; return seed/2147483647; };

// --- The portal ---
// The arch is part of a circle: its middle, its radius and how far it turns to either side.
const radius = (arch.half**2+arch.rise**2)/(2*arch.rise), middle = arch.spring+arch.rise-radius, open = asin(arch.half/radius);
// Over the opening a honed band carries the name, and round that stand the rough stones. front: how far each comes out of the wall.
export const portal = { band:.185, stones:.225, front:.24, rough:.27, x:1.965, y:A-.15, foot:.30, name:.108 };
const on = (a, r, y) => [r*sin(a),y,middle+r*cos(a)];
// A stone with a broken face: four corners of its outline, seen from the front, and how far its edges and its middle stand out.
function boulder({ quad, tri }, corners, face, back, stand, cut, deep = .035) {
  const mid = corners[0].map((_,k) => corners.reduce((sum,p) => sum+p[k],0)/4), toward = (p, t) => p.map((v,k) => v+(mid[k]-v)*t), put = ([u,z], y) => [u,y,z], w = hewn(cut);
  const edge = corners.map(p => put(toward(p,.035),face+deep)), rim = corners.map(p => put(toward(p,.16),face)), crown = put(mid,face-stand);
  for (let i=0;i<4;i++) {
    const j = (i+1)%4;
    tri(rim[i],rim[j],crown,w); quad(edge[i],edge[j],rim[j],rim[i],w);
    quad(edge[i],edge[j],put(toward(corners[j],.035),back),put(toward(corners[i],.035),back),w);
  }
}
export function gateway(kit, k) {
  const { quad } = kit, own = joiner(kit), { band, stones, front, rough, x, y, foot } = portal, F = A-front, n = 24, step = 2*open/n, throws = chance(97+k);
  // The honed band, its underside, and the bronze beads along both its edges.
  for (let i=0;i<n;i++) {
    const a = -open+i*step, b = a+step;
    quad(on(a,radius,F),on(b,radius,F),on(b,radius+band,F),on(a,radius+band,F),ivory(1));
    quad(on(a,radius,F),on(b,radius,F),on(b,radius,A),on(a,radius,A),ivory(1));
  }
  const bead = (r, w, out) => own.limb(Array.from({ length:n+1 },(_,i) => on(-open+i*step,r,out)),Array(n+1).fill(w),bronze,4);
  bead(radius+.006,.011,F-.002); bead(radius+band-.002,.009,F-.002);
  // The stones of the arch. Every other one is longer, and the middle one is the key.
  const many = 15, turn = 2*open/many;
  for (let i=0;i<many;i++) {
    const a = -open+i*turn, b = a+turn, key = i===(many-1)/2, high = stones+(key ? .06 : i%2 ? 0 : -.045), flat = ([u,,z]) => [u,z];
    boulder(kit,[on(a,radius+band,0),on(b,radius+band,0),on(b,radius+band+high,0),on(a,radius+band+high,0)].map(flat),A-rough-(key ? .03 : 0),A,.018+.022*throws(),i*3+k);
  }
  for (const s of sides) {
    // What the arch springs from: a stone cut to its slope, on the slab over the column.
    const out = on(open,radius+band+stones,0), corners = [[arch.half,arch.spring],[2.125,arch.spring],[2.125,out[2]],[out[0],out[2]]].map(([u,z]) => [s*u,z]);
    quad(...corners.map(([u,z]) => [u,F-.02,z]),ivory(9)); corners.forEach((p,i) => { const q = corners[(i+1)%4]; quad([p[0],F-.02,p[1]],[q[0],F-.02,q[1]],[q[0],A,q[1]],[p[0],A,p[1]],ivory(9)); });
    own.block(s*x,y,arch.spring-.045,foot+.03,foot+.02,.09,ivory(0),.012);
    own.block(s*x,y,arch.spring-.115,foot-.05,foot-.05,.05,bronze,.010);
    own.block(s*x,y,.10,foot,foot,.20,verde(k+(s>0 ? 3 : 0)),.014); own.block(s*x,y,.225,foot-.04,foot-.04,.05,bronze,.012);
    // The jamb behind the column.
    quad([s*arch.half,A-.05,0],[s*2.1,A-.05,0],[s*2.1,A-.05,arch.spring],[s*arch.half,A-.05,arch.spring],ivory(s>0 ? 1 : 9));
    shafts[k](kit,s*x,y,s);
  }
  // The name, cut in the band and again in the bronze of the sill.
  const name = sites[k].name.toUpperCase(), tall = portal.name;
  along(name,{ at:(u,v) => on(u/(radius+band/2),radius+(band-tall)/2+v,F-.003), tall, bold:.019, material:verde(0) },kit);
  own.block(0,A-.10,.009,2*arch.half,.36,.018,bronze,.006);
  own.block(0,A+.08+(arch.thick-.06)/2,.006,2*arch.half,arch.thick-.06,.014,ivory(9),.004);
  along(name,{ at:(u,v) => [u,A-.235+v,.0195], tall:.15, bold:.022, material:ivory(0) },kit);
  floors[k](kit);
}
// How wide a name is on its band, and how much room there is.
export const nameOn = k => [(length(sites[k].name.toUpperCase())-.22)*portal.name,2*open*(radius+portal.band/2)];

// --- The columns: what each hall is about, from the top of the foot to the slab under the arch ---
const low = .25, top = arch.spring-.14, tallness = top-low;
// Loss Ledger: a pile of discs. What has been paid is solid, and what is still to come is an outline. The left one is an older
// year than the right.
export const paidDiscs = { "-1":9, "1":5 }, discs = 12;
function ledgerColumn(kit, x, y, s) {
  const own = joiner(kit), h = tallness/discs;
  own.turned(x,y,[[.090,low],[.090,low+paidDiscs[s]*h],[0,low+paidDiscs[s]*h]],m.steel,12); own.turned(x,y,[[.016,low],[.016,top]],bronze,8);
  for (let i=0;i<discs;i++) {
    const z = low+i*h, r = .118;
    if (i<paidDiscs[s]) { own.turned(x,y,[[r-.03,z+.010],[r,z+.014],[r,z+h-.014],[r-.03,z+h-.004]],m.teal,14); }
    else own.ring([x,y,z+h*.5],(a,b) => [a,b,0],[0,0,1],r,.007,m.wire,14,3);
  }
}
// Telematics Risk Model: a steel shaft with a ring for each fifth of the drivers, as wide as what they pay.
export const collar = i => .105*Number(tiers[i].slice(1));
function steelColumn(kit, x, y) {
  const own = joiner(kit);
  own.turned(x,y,[[.072,low],[.066,(low+top)/2],[.060,top]],m.chrome,20);
  tiers.forEach((_,i) => {
    const z = low+tallness*(i+.5)/tiers.length, r = collar(i)+.012, dear = collar(i)>.105;
    own.turned(x,y,[[.062,z-.046],[r-.008,z-.042],[r,z-.030],[r,z+.030],[r-.008,z+.042],[.062,z+.046]],dear ? m.red : m.teal,18);
  });
}
// LLM Island: a mooring post of harbour timber, roped, with a lantern on the side of the opening.
function harbourColumn(kit, x, y, s) {
  const own = joiner(kit), { limb } = kit;
  own.turned(x,y,[[.108,low],[.112,low+.5],[.104,top-.1],[.098,top]],m.walnut,14);
  for (const z of [low+.05,top-.06]) own.turned(x,y,[[.112,z-.03],[.120,z-.024],[.120,z+.024],[.112,z+.03]],m.brass,16);
  limb(Array.from({ length:37 },(_,i) => { const t = i/36; return [x+.119*cos(s*t*tau*4),y+.119*sin(s*t*tau*4),low+.62+.18*t]; }),Array(37).fill(.021),m.cream,4);
  const u = x-s*.02, v = y-.20, z = low+1.18;
  limb([[x,y-.10,z+.20],[u,v+.03,z+.23],[u,v,z+.17]],[.010,.009,.007],m.brass,6);
  own.turned(u,v,[[0,z+.17],[.020,z+.165],[.056,z+.115],[.058,z+.105],[.044,z+.10]],m.brass,16);
  own.turned(u,v,[[.040,z+.10],[.045,z+.05],[.040,z]],m.glow,14); own.turned(u,v,[[.046,z],[.050,z-.012],[.030,z-.03],[0,z-.034]],m.brass,16);
  for (let i=0;i<4;i++) { const a = i*PI/2+PI/4; own.limb([[u+.048*cos(a),v+.048*sin(a),z-.005],[u+.050*cos(a),v+.050*sin(a),z+.105]],[.004,.004],m.brass,4); }
}
// The Mandalay Bay: red lacquer between brass, with rows of bulbs that climb round it.
export const bulbs = { rows:3, each:11 };
function lacquerColumn(kit, x, y, s) {
  const own = joiner(kit), r = .110;
  own.turned(x,y,[[r,low],[r,top]],m.red,22);
  for (const t of [0,.5,1]) { const z = low+.03+(tallness-.06)*t; own.turned(x,y,[[r,z-.03],[r+.012,z-.022],[r+.012,z+.022],[r,z+.03]],m.brass,22); }
  for (let j=0;j<bulbs.rows;j++) for (let i=0;i<bulbs.each;i++) {
    const t = (i+.5)/bulbs.each, a = s*(t*PI*1.5)+j*tau/bulbs.rows, z = low+.07+(tallness-.14)*t, q = r+.006;
    own.limb([[x+(q-.006)*cos(a),y+(q-.006)*sin(a),z],[x+(q+.012)*cos(a),y+(q+.012)*sin(a),z],[x+(q+.022)*cos(a),y+(q+.022)*sin(a),z]],[.018,.017,.004],m.bulb,4);
  }
}
export const shafts = [ledgerColumn,steelColumn,harbourColumn,lacquerColumn];

// --- The patterns in the floor: ivory and brass let into the slate before each portal ---
// Where there is room for one: half its breadth, from where to where. mid and high: how far what is inlaid lies clear of the slate.
export const field = { half:1.12, from:3.35, to:5.78 };
const mid = .002, high = .003;
const flat = ({ quad }, x, y, u, v, z, w) => quad([x,y,z],[u,y,z],[u,v,z],[x,v,z],w);
const outline = (kit, x, y, u, v, b, z, w) => { flat(kit,x,y,u,y+b,z,w); flat(kit,x,v-b,u,v,z,w); flat(kit,x,y+b,x+b,v-b,z,w); flat(kit,u-b,y+b,u,v-b,z,w); };
const pale = ivory(1), gold = m.inlay;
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

// --- What the halls share ---
// A pier of rough courses on a foot of green marble.
export function courses({ quad, tri }, w) {
  const own = joiner({ quad, tri }), r = pier, n = 6, from = .42, high = (spring-.24-from)/n, throws = chance(11);
  quad([-w,r,0],[w,r,0],[w,r,spring],[-w,r,spring],hewn(0));
  own.block(0,r-.02,.18,2*w+.04,.13,.36,verde(2),.018); own.block(0,r-.015,.39,2*w+.01,.10,.06,ivory(0),.014);
  for (let i=0;i<n;i++) {
    // One long stone, and then two.
    const cuts = i%2 ? [-w,(throws()-.5)*.3,w] : [-w,w], z = from+i*high;
    cuts.slice(1).forEach((v,j) => { const u = cuts[j]; boulder({ quad, tri },[[u+.005,z+.006],[v-.005,z+.006],[v-.005,z+high-.006],[u+.005,z+high-.006]],r-.035,r,.010+.012*throws(),i*3+j,.030); });
  }
}
// Green marble between bronze lines, in the floor round the lift.
export const ring = { from:1.06, to:1.52 };
export function collarRound({ quad }, n = 64) {
  const lay = (r, q, z, w) => { for (let i=0;i<n;i++) { const at = (j, s) => [s*sin(j*tau/n),s*cos(j*tau/n),z]; quad(at(i,r),at(i+1,r),at(i+1,q),at(i,q),typeof w==="function" ? w(i) : w); } };
  lay(ring.from,ring.to,mid,i => verde(i>>3)); lay(ring.from,ring.from+.03,high,bronze); lay(ring.to-.03,ring.to,high,bronze);
}
