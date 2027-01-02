// What grows in the museum's court: twelve Italian cypresses along the pools, holm oaks behind them, two clipped hedges of box and
// the young shoots at their feet. Each tree grows by its own chance numbers, so each has its own height, fullness, lean and broken
// outline. A crown is made of sprays and twigs modelled in Blender (scripts/build/make-foliage.py), a card for each, and facade.js
// draws them. The light on every card is worked out beforehand with the building's (scripts/build/make-entrance.mjs).
const { sin, cos, PI, hypot, min, max, floor, sqrt, exp, atan2 } = Math;
const tau = 2*PI, golden = PI*(3-sqrt(5));

// The pictures of foliage.webp from the top: three sprays and a shoot of cypress, two twigs of box, the clipped hedge and the turf.
export const pieces = 8, pictures = { spray:[0,1,2], shoot:3, twig:[4,5], hedge:6, turf:7 };
// The four-sided shape that holds each of the sprays, shoots and twigs, so that little of a card is empty: where its left side stands at
// the foot and at the top, where its right side does, from the middle of the picture, and how high up it ends. A picture is 1 wide and high.
export const outlines = [[-.055,-.388,.140,-.067,.946],[-.115,-.041,.070,.406,1],[-.115,-.100,.125,.183,.966],[-.040,-.277,.151,-.002,.954],[-.486,-.232,.180,.227,.868],[-.395,-.287,.340,.425,.831]];
const spans = outlines.map(([a,b,c,d]) => 2*max(-a,-b,c,d));
// Of the two hedges: how far out they stand, where they begin and end, and how high they are.
export const hedges = { inner:11.2, outer:12, south:-26.4, north:-4, high:.86 };

// Chance numbers that tell neighbouring seeds well apart.
const chances = seed => () => { seed = seed+0x6D2B79F5|0; let t = Math.imul(seed^seed>>>15,1|seed); t = t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const unit = v => { const l = hypot(...v) || 1; return v.map(c => c/l); };
const between = (a, b, t) => a+(b-a)*t;
const dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

// --- The trees ---
function cypress(x, y, seed) {
  const chance = chances(seed), pick = (a, b) => between(a,b,chance());
  return { kind:"cypress", x, y, seed, foot:.28, tall:pick(6.0,8.5), broad:pick(.74,1.14), widest:pick(.24,.46), blunt:pick(.62,1.05), lean:[pick(-.045,.045),pick(-.045,.045)],
    // Where boughs have grown out of the column, or have left a hollow in it.
    bulges:Array.from({ length:7 },() => ({ high:pick(.12,.86), way:pick(0,tau), out:pick(-.30,.44), long:pick(.07,.18), round:pick(.5,1.1) })),
    // Beside the leader stands a second one in some of them, and a third.
    heads:Array.from({ length:1+floor(chance()*2.7) },(_,i) => ({ way:pick(0,tau), off:i ? pick(.16,.34) : 0, high:i ? pick(.82,.95) : 1 })) };
}
function oak(x, y, seed) {
  const chance = chances(seed), pick = (a, b) => between(a,b,chance()), tall = pick(5.2,7.4), broad = pick(2.1,3.0), n = 7+floor(chance()*4), turn = pick(0,tau);
  const balls = Array.from({ length:n },(_,i) => {
    const a = turn+i*golden, out = i ? broad*pick(.38,.72) : 0, r = broad*pick(.40,.60);
    return { at:[out*cos(a),out*sin(a),between(tall*.46,tall-r*.9,i ? pick(0,.9) : 1)], r:[r*pick(.9,1.2),r*pick(.9,1.2),r*pick(.66,.86)] };
  });
  return { kind:"oak", x, y, seed, foot:0, tall, broad:broad*1.4, trunk:pick(.17,.25), lean:[pick(-.05,.05),pick(-.05,.05)], balls };
}
export const trees = [
  ...[-28.4,-24,-19.6,-15.2,-10.8,-6.4].flatMap((y,i) => [[-13.2,y,2*i],[13.2,y,2*i+1]]).map(([x,y,i]) => cypress(x,y,101+37*i)),
  ...[[-18.6,-31.5],[-20.9,-22.3],[-17.9,-13.4],[-22.4,-5.2],[19.4,-28.6],[18.1,-18.0],[21.8,-10.9],[17.6,-3.9]].map(([x,y],i) => oak(x,y,907+53*i)) ];

// How far a cypress reaches at a height from 0 to 1, in the direction a.
export function reach({ broad, widest, blunt, bulges }, t, a) {
  if (t <= 0 || t >= 1) return 0;
  const body = t < widest ? between(.62,1,sin(t/widest*PI/2)) : cos((t-widest)/(1-widest)*PI/2)**blunt;
  let more = 0;
  for (const { high, way, out, long, round } of bulges) { const turn = atan2(sin(a-way),cos(a-way)); more += out*exp(-(((t-high)/long)**2)-(turn/round)**2); }
  return broad*body*max(.45,1+more);
}
// How thick the leaves are at a place, by the metre of light's way.
function thick(tree, x, y, z) {
  if (tree.kind==="cypress") {
    const t = (z-tree.foot)/tree.tall, u = x-tree.x-tree.lean[0]*z, v = y-tree.y-tree.lean[1]*z, r = hypot(u,v);
    return t > 0 && t < 1 && r < reach(tree,t,atan2(v,u)) ? 3.4 : 0;
  }
  return tree.balls.some(({ at, r }) => ((x-tree.x-at[0])/r[0])**2+((y-tree.y-at[1])/r[1])**2+((z-at[2])/r[2])**2 < 1) ? 1.5 : 0;
}
// How much light passes the trees on its way from p in the direction d, as far as far.
export function passed(p, d, far) {
  let sum = 0;
  for (const tree of trees) {
    const u = tree.x-p[0], v = tree.y-p[1], flat = d[0]*d[0]+d[1]*d[1], t = flat < 1e-6 ? 0 : max(0,min(far,(u*d[0]+v*d[1])/flat)), r = tree.broad*1.45+.4;
    if (hypot(u-d[0]*t,v-d[1]*t) > r) continue;
    const half = flat < 1e-6 ? far : r/sqrt(flat), from = max(0,t-half), to = min(far,t+half), n = 24, step = (to-from)/n;
    for (let i=0;i<n;i++) { const s = from+(i+.5)*step; sum += step*thick(tree,p[0]+d[0]*s,p[1]+d[1]*s,p[2]+d[2]*s); }
  }
  return exp(-sum);
}

// --- Their leaves ---
// A card stands on its foot and points up. out: the way it faces, across its length.
function card(list, of, at, up, out, tall, piece, hue, sway) {
  up = unit(up); out = unit(out.map((c,k) => c-up[k]*dot(out,up)));
  list.push({ of, at, up, out, tall, wide:tall*spans[piece], piece, hue:max(-1,min(1,hue)), sway });
}
function leavesOfCypress(list, tree) {
  const chance = chances(tree.seed+5), pick = (a, b) => between(a,b,chance()), n = 840, { lean, tall, foot } = tree;
  // As many to each square metre of the crown, wherever it is.
  const steps = Array.from({ length:61 },(_,i) => reach(tree,min(.985,max(.01,i/60)),0)+.13), sums = steps.reduce((all,c) => [...all,all.at(-1)+c],[0]), whole = sums.at(-1);
  for (let k=0;k<n;k++) {
    const want = (k+.5)/n*whole, j = sums.findIndex(c => c > want)-1, t = (j+(want-sums[j])/steps[j])/61, a = k*golden+pick(-.3,.3), inner = k%4===0, r = reach(tree,t,a);
    const long = between(.70,.40,t)*pick(.70,1.25), deep = inner ? pick(.40,.70) : pick(.80,1.0), flare = pick(.10,.40)*(1-.6*t), z = foot+tall*t-long*.45;
    const way = [cos(a),sin(a)], yaw = a+pick(-.95,.95), q = max(.02,r*deep-long*flare*.5);
    card(list,tree,[tree.x+lean[0]*z+way[0]*q,tree.y+lean[1]*z+way[1]*q,max(.12,z)],[way[0]*flare+lean[0]+pick(-.10,.10),way[1]*flare+lean[1]+pick(-.10,.10),1],[cos(yaw),sin(yaw),.25],
      long,pictures.spray[floor(chance()*3)],(inner ? -.5 : .1)+pick(-.35,.35),.25+t);
  }
  // Shoots that have outgrown the rest since it was last cut, and the heads.
  for (let k=0;k<46;k++) {
    const t = pick(.08,.95), a = pick(0,tau), r = reach(tree,t,a), long = pick(.34,.66), z = foot+tall*t-long*.3, yaw = a+pick(-1.4,1.4), f = pick(.25,.60);
    card(list,tree,[tree.x+lean[0]*z+cos(a)*r*.93,tree.y+lean[1]*z+sin(a)*r*.93,max(.15,z)],[cos(a)*f,sin(a)*f,1],[cos(yaw),sin(yaw),.2],long,pictures.shoot,pick(.1,.8),.5+t);
  }
  for (const { way, off, high } of tree.heads) for (let k=0;k<7;k++) {
    const a = k*golden+way, long = pick(.50,.84)*(k ? 1 : 1.25), z = foot+tall*high-long*(k ? pick(.55,1.1) : .6), x = tree.x+lean[0]*z+cos(way)*off, y = tree.y+lean[1]*z+sin(way)*off;
    card(list,tree,[x+cos(a)*.04,y+sin(a)*.04,z],[cos(a)*.10+cos(way)*off*.2,sin(a)*.10+sin(way)*off*.2,1],[cos(a*2.1),sin(a*2.1),0],long,pictures.shoot,pick(-.1,.5),1.5);
  }
}
function leavesOfOak(list, tree) {
  const chance = chances(tree.seed+5), pick = (a, b) => between(a,b,chance()), whole = tree.balls.reduce((sum,{ r }) => sum+r[0]*r[1],0);
  for (const { at, r } of tree.balls) for (let k=0, n = Math.round(330*r[0]*r[1]/whole);k<n;k++) {
    const h = 1-2*(k+.5)/n, a = k*golden, f = sqrt(1-h*h), way = [f*cos(a),f*sin(a),h], deep = pick(.66,.96), p = [0,1,2].map(c => at[c]+way[c]*r[c]*deep);
    // What lies inside another bough is never seen.
    if (tree.balls.some(b => b.at!==at && [0,1,2].reduce((sum,c) => sum+((p[c]-b.at[c])/b.r[c])**2,0) < .55)) continue;
    const up = unit([way[0]+pick(-.5,.5),way[1]+pick(-.5,.5),way[2]*.6+.55+pick(-.3,.3)]), long = pick(.62,1.0);
    card(list,tree,[tree.x+p[0]-up[0]*long*.4,tree.y+p[1]-up[1]*long*.4,p[2]-up[2]*long*.4],up,[way[0]+pick(-.6,.6),way[1]+pick(-.6,.6),way[2]+.3+pick(-.3,.3)],long,pictures.twig[k%2],pick(-.6,.35),.5+.5*p[2]/tree.tall);
  }
}
// The hedges are cut flat, and leaves stand a finger's breadth out of the cut. Young box grows in the rings round the cypresses.
function undergrowth(list) {
  const chance = chances(4711), pick = (a, b) => between(a,b,chance()), { inner, outer, south, north, high } = hedges;
  for (const s of [-1,1]) {
    for (let k=0, n = 400;k<n;k++) {
      // Two in five along the two upper edges, the rest over the faces that are seen.
      const y = between(south,north,(k*.618034)%1), edge = k%5 < 2, side = k%2 ? inner : outer, way = k%2 ? -s : s, top = !edge && k%5===2;
      const at = top ? [s*pick(inner+.1,outer-.1),y,high-.10] : [s*side-way*.07,y,edge ? high-pick(.08,.13) : pick(.02,high-.2)], long = pick(.13,.22);
      card(list,null,at,[top ? pick(-.5,.5) : way*pick(.35,1.0),pick(-.7,.7),1],[way,pick(-.7,.7),top ? .9 : .35],long,pictures.twig[k%3 ? 0 : 1],pick(-.3,.7),.12);
    }
    for (const end of [south,north]) for (let k=0;k<16;k++) { const long = pick(.13,.22), way = end===south ? -1 : 1; card(list,null,[s*pick(inner,outer),end-way*.07,k%2 ? high-.1 : pick(.05,high-.2)],[pick(-.6,.6),way*.7,1],[pick(-.6,.6),way,.4],long,pictures.twig[k%2],pick(-.3,.7),.12); }
  }
  for (const tree of trees) if (tree.kind==="cypress") for (let k=0;k<12;k++) {
    const a = k*golden+tree.seed, r = pick(.20,.46), long = pick(.20,.34);
    card(list,null,[tree.x+r*cos(a),tree.y+r*sin(a),.14],[cos(a)*.7,sin(a)*.7,1],[cos(a),sin(a),.6],long,pictures.twig[k%2],pick(-.2,.6),.15);
  }
}
// Everything that has leaves, tree by tree.
export function grown() {
  const list = [];
  for (const tree of trees.slice().sort((a,b) => a.y-b.y)) {
    // Those on the side of the court come first, for they hide the rest.
    const own = [], before = ({ at }) => (tree.x < 0 ? -1 : 1)*(at[0]-tree.x);
    (tree.kind==="cypress" ? leavesOfCypress : leavesOfOak)(own,tree);
    list.push(...own.sort((a,b) => before(a)-before(b)));
  }
  undergrowth(list);
  return list;
}

// --- Their wood ---
// Trunks and limbs, for the mason: bar(points, how thick along them, how many sides, what it is made of).
export function wood(bar, bark) {
  for (const tree of trees) {
    const { x, y, lean, tall, foot } = tree, chance = chances(tree.seed+9), pick = (a, b) => between(a,b,chance());
    if (tree.kind==="cypress") {
      bar(Array.from({ length:5 },(_,i) => { const z = i/4*(foot+tall*.7); return [x+lean[0]*z,y+lean[1]*z,z]; }),t => .135*(1-.85*t)+.05*max(0,1-t*9),5,bark);
      continue;
    }
    const fork = tall*.30, bend = pick(-.15,.15);
    bar(Array.from({ length:6 },(_,i) => { const t = i/5; return [x+lean[0]*fork*t+bend*sin(t*PI),y+lean[1]*fork*t,fork*t]; }),t => tree.trunk*(1.45-.55*min(1,t*3)),9,bark);
    for (const { at } of tree.balls) {
      const a = [x+lean[0]*fork,y+lean[1]*fork,fork-.05], b = [x+at[0],y+at[1],at[2]];
      bar(Array.from({ length:6 },(_,i) => { const t = i/5; return [between(a[0],b[0],t**1.3),between(a[1],b[1],t**1.3),between(a[2],b[2],t**.8)]; }),t => tree.trunk*.55*(1-.8*t),6,bark);
    }
  }
}
