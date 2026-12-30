// The gallery upstairs, on top of the hall's cornice and under the painted night: minds and machines. A walk goes all
// the way round behind the balustrade (lift.js), with benches that look over the hall, three bronzes, and the doorways to
// the planetarium and the hall of mirrors. It is meshed the first time someone goes up, in the hall's own materials.
import { drawings } from "./drawings.js?v=143b0dce9b";
import { lift, ring, galleryPath } from "./lift.js?v=8f4bf0d0a8";
const { sin, cos, PI, hypot, abs, max, min, atan2 } = Math;
const tau = PI*2, step = PI/6, floor = lift.up;

// The wall has twelve panels, one to an hour, clockwise from north. The lift comes up at one o'clock.
export const wallHigh = 3.5;
// The doors in it, each to a room of its own.
export const portals = [{ room:11, turn:PI/2 }, { room:12, turn:3*PI/2 }].map(door => ({ ...door, r:ring.outer, half:.92, spring:1.58, stand:8.9 }));
export const bronzes = [["gears",5],["neuron",7],["armillary",11]].map(([name,k]) => ({ name, turn:k*step, r:9.72, clear:.78 }));
const benches = [0,2,4,6,8,10].map(k => k*step), bench = { half:.95, deep:.52, high:.46, r:ring.outer-.30 };
const place = (turn, r) => [r*sin(turn),r*cos(turn)];

// Whether a visitor can stand here: clear of the bronzes, and of the benches along the wall.
export function upperPath(x, y) {
  if (!galleryPath(x,y)) return false;
  return bronzes.every(({ turn, r, clear }) => { const [u,v] = place(turn,r); return hypot(x-u,y-v) >= clear; });
}
// The bench within reach: where to sit on it, how high the eyes are there, and which way it looks.
const above = .75;
export function benchBy(x, y, within = 1.9) {
  const at = atan2(x,y), near = benches.reduce((a,b) => abs(swing(at,b)) < abs(swing(at,a)) ? b : a);
  const along = max(-bench.half+.45,min(bench.half-.45,hypot(x,y)*sin(swing(near,at)))), [u,v] = spot(near,along,bench.r-.10);
  return hypot(u-x,v-y) < within ? { x:u, y:v, eye:bench.high+above, face:near+PI, aim:.16 } : null;
}
const swing = (from, to) => atan2(sin(to-from),cos(to-from));
// A place by the wall: so far along a panel from its middle, and so far out from the middle of the hall.
const spot = (turn, along, out) => [out*sin(turn)+along*cos(turn),out*cos(turn)-along*sin(turn)];
export const onBench = (x, y) => benches.some(turn => {
  const out = x*sin(turn)+y*cos(turn), along = x*cos(turn)-y*sin(turn);
  return abs(along) < bench.half && out > bench.r-bench.deep/2-.1 && out < ring.outer;
});
// The way round on foot from one place to another, along the middle of the walk.
export function upperWay(x, y, u, v) {
  const from = atan2(x,y), turn = swing(from,atan2(u,v)), count = Math.floor(abs(turn)/.26);
  const middle = 8.55;
  return [...Array.from({ length:count },(_,k) => place(from+turn*(k+1)/(count+1),middle)),[u,v]];
}

// The names on the walls: where each hangs, its breadth, and what is lettered on it. Drawn as the exhibits' dials are.
export const plaques = [
  { turn:portals[0].turn, r:ring.outer-.36, z:floor+2.96, size:2.3, draw:plate("PLANETARIUM","THE NEURON ATLAS",.078) },
  { turn:portals[1].turn, r:ring.outer-.36, z:floor+2.96, size:2.3, draw:plate("HALL OF MIRRORS","THE PSYCHOMETRIC DIGITAL TWIN",.066) },
  { turn:lift.turn, r:ring.outer-.12, z:floor+2.02, size:1.5, draw:seal }
].map(sign => ({ ...sign, x:sign.r*sin(sign.turn), y:sign.r*cos(sign.turn) }));

const gilt = "#ffdc9c";
function spaced(ctx, text, x, y, size, apart) {
  ctx.font = "600 "+size+"px Georgia, 'Times New Roman', serif";
  const wide = [...text].map(c => ctx.measureText(c).width+apart), whole = wide.reduce((a,b) => a+b,-apart);
  let at = x-whole/2;
  [...text].forEach((c,i) => { ctx.fillText(c,at,y); at += wide[i]; });
}
// A name plate: the room's name, how tall its letters are, and the study it belongs to.
function plate(name, study, tall) {
  return (ctx, w) => {
    ctx.fillStyle = "#0b1230"; ctx.strokeStyle = "#c98d45"; ctx.lineWidth = w*.010;
    const h = w*.19, y = w/2-h/2, cut = h*.28;
    ctx.beginPath();
    for (const [u,v] of [[cut,0],[w-cut,0],[w,cut],[w,h-cut],[w-cut,h],[cut,h],[0,h-cut],[0,cut]]) ctx.lineTo(w*.01+u*.98,y+v);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = gilt; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    spaced(ctx,name,w/2,w/2-h*.10,w*tall,w*tall*.24);
    spaced(ctx,study,w/2,w/2+h*.27,w*.030,w*.010);
  };
}
// The floor's own seal: a head in profile would be somebody's. This is a lamp of thought, half gear and half branch.
function seal(ctx, w) {
  const c = w/2, disc = (r,style) => { ctx.beginPath(); ctx.arc(c,c,r*w,0,tau); ctx.fillStyle = style; ctx.fill(); };
  disc(.495,"#7a4c22"); disc(.480,gilt); disc(.466,"#0b1230"); disc(.335,"#c98d45"); disc(.328,"#101a40");
  ctx.save(); ctx.translate(c,c);
  // Half a gear on the left, and half a neuron's branches on the right.
  ctx.save(); ctx.beginPath(); ctx.rect(-w,-w,w,2*w); ctx.clip();
  ctx.fillStyle = "#e0a254"; ctx.beginPath();
  for (let k=0;k<96;k++) { const a = k*tau/96, r = w*(k%8<4 ? .262 : .218); ctx.lineTo(r*cos(a),r*sin(a)); }
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(0,0,w*.150,0,tau); ctx.fillStyle = "#101a40"; ctx.fill();
  ctx.strokeStyle = "#e0a254"; ctx.lineWidth = w*.026;
  for (let k=0;k<6;k++) { const a = k*tau/6+tau/12; ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(w*.17*cos(a),w*.17*sin(a)); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = "#9fe3ff"; ctx.lineCap = "round";
  const limb = (x,y,a,long,wide,n) => {
    const u = x+long*cos(a), v = y+long*sin(a);
    ctx.lineWidth = wide; ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x+long*.5*cos(a-.25),y+long*.5*sin(a-.25),u,v); ctx.stroke();
    if (n) { limb(u,v,a-.48,long*.72,wide*.66,n-1); limb(u,v,a+.42,long*.70,wide*.66,n-1); }
    else { ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(u,v,wide*1.1,0,tau); ctx.fill(); }
  };
  for (const a of [-1.05,0,1.05]) limb(0,0,a,w*.105,w*.017,2);
  ctx.beginPath(); ctx.arc(0,0,w*.056,0,tau); ctx.fillStyle = gilt; ctx.fill();
  // The name runs round the rim.
  ctx.fillStyle = gilt; ctx.font = "600 "+w*.074+"px Georgia, 'Times New Roman', serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const words = "MINDS · AND · MACHINES · ", apart = tau/words.length;
  [...words].forEach((letter,i) => { ctx.save(); ctx.rotate(-PI/2+(i-7)*apart+PI/2); ctx.translate(0,-w*.400); ctx.fillText(letter,0,0); ctx.restore(); });
  ctx.restore();
}

// --- The mesh ---
// Each piece is built looking outward along y, as the lectern is, and turned to its panel by set().
function set({ box, rod, curve, quad, tri, bead, bud, limb }, turn) {
  const s = sin(turn), c = cos(turn), go = ([x,y,z]) => [x*c+y*s,y*c-x*s,z];
  const block = (x,y,z,w,d,h,m) => {
    const p = [-1,1].flatMap(k => [-1,1].flatMap(j => [-1,1].map(i => go([x+i*w/2,y+j*d/2,z+k*h/2]))));
    for (const [a,b,e,f] of [[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,4,5,1],[2,6,7,3]]) quad(p[a],p[b],p[e],p[f],m);
  };
  return { block, box, rod:(a,b,r,m) => rod(go(a),go(b),r,m), curve:(n,f,r,m) => curve(n,t => go(f(t)),r,m), quad:(a,b,e,f,m) => quad(go(a),go(b),go(e),go(f),m),
    tri:(a,b,e,m) => tri(go(a),go(b),go(e),m), bead:(p,r,m) => bead(...go(p),r,m), bud:(p,r,m,tall) => bud(...go(p),r,m,tall), limb:(points,...rest) => limb(points.map(go),...rest) };
}
const arch = (half, spring, n = 16) => [[-half,0],...Array.from({ length:n+1 },(_,i) => { const a = PI-i*PI/n; return [half*cos(a),spring+half*sin(a)]; }),[half,0]];

function paving({ quad }) {
  // Chequered like the hall's floor below, between bands of brass.
  const rows = [7.25,7.35,8.05,8.10,8.90,8.95,9.75,9.80,ring.outer], n = 72;
  const at = (a,r) => [r*sin(a),r*cos(a),floor+.001];
  for (let j=0;j<rows.length-1;j++) for (let i=0;i<n;i++) {
    const a = i*tau/n, b = (i+1)*tau/n, thin = rows[j+1]-rows[j] < .11;
    const m = thin ? 0 : j>6 ? 1 : (Math.floor(i/3)+(j>>1))%2 ? 3 : 2;
    quad(at(a,rows[j]),at(b,rows[j]),at(b,rows[j+1]),at(a,rows[j+1]),m);
  }
}
function wall({ quad, curve }) {
  const R = ring.outer, n = 96, at = (a,r,z) => [r*sin(a),r*cos(a),floor+z];
  const band = (r0,z0,r1,z1,m) => { for (let i=0;i<n;i++) { const a = i*tau/n, b = (i+1)*tau/n; quad(at(a,r0,z0),at(b,r0,z0),at(b,r1,z1),at(a,r1,z1),m); } };
  // Skirting, a walnut dado and its rail, the wall, and a cornice whose lamps shine up into the vault.
  band(R-.08,0,R-.08,.16,1); band(R-.08,.16,R-.03,.20,0); band(R-.03,.20,R-.03,.92,12); band(R-.09,.92,R-.09,1.0,0); band(R-.09,1.0,R,1.0,0); band(R-.09,.92,R-.03,.92,0);
  band(R,1.0,R,2.92,3); band(R-.10,2.92,R-.10,3.02,0); band(R-.10,2.92,R,2.92,0); band(R-.10,3.02,R,3.02,1); band(R,3.02,R,3.16,2);
  band(R-.22,3.16,R,3.16,1); band(R-.22,3.16,R-.30,3.30,1); band(R-.34,3.30,R-.34,3.42,0); band(R-.34,3.30,R-.30,3.30,0); band(R-.34,3.42,R,3.42,2);
  curve(144,t => at(t*tau,R-.20,3.46),.035,5);
}
function pilaster(kit) {
  const { block, rod, bead, limb, tri } = kit, r = ring.outer;
  block(0,r-.14,floor+.14,.62,.34,.28,1); block(0,r-.12,floor+.31,.54,.28,.06,0);
  block(0,r-.08,floor+1.55,.42,.16,2.44,1);
  // Flutes, as on the hall's own columns.
  for (const x of [-.13,-.045,.045,.13]) block(x,r-.165,floor+1.52,.045,.02,2.24,2);
  block(0,r-.11,floor+2.80,.52,.24,.08,0); block(0,r-.13,floor+2.90,.60,.30,.12,1); block(0,r-.15,floor+3.06,.50,.30,.20,2); block(0,r-.17,floor+3.24,.58,.36,.14,0);
  // A lamp on a bracket, under a fan of brass.
  rod([0,r-.16,floor+1.86],[0,r-.34,floor+1.90],.016,0); limb([[0,r-.34,floor+1.80],[0,r-.34,floor+1.88],[0,r-.34,floor+1.93]],[.012,.07,.085],0,8);
  limb([[0,r-.34,floor+1.93],[0,r-.34,floor+2.08],[0,r-.34,floor+2.28],[0,r-.34,floor+2.36]],[.055,.082,.070,.02],5,8);
  bead([0,r-.34,floor+2.39],.022,0);
  for (let k=-3;k<=3;k++) { const a = k*.30; tri([.03*cos(a),r-.17,floor+2.42],[-.03*cos(a),r-.17,floor+2.42],[.30*sin(a),r-.17,floor+2.42+.27*cos(a)],0); }
}
// A blind arch in each panel, darker than the wall, in a frame of brass.
function panel(kit, half = 1.65, spring = 1.15) {
  const { quad, curve } = kit, r = ring.outer-.02, edge = arch(half,spring);
  const flat = (x,z) => { const a = x/ring.outer; return [r*sin(a),r*cos(a),floor+1.02+z*.98]; };
  const squash = z => z>spring ? spring+(z-spring)*.36 : z;
  // Upright strips, so that the night follows the wall's curve.
  for (let i=1;i<edge.length-2;i++) {
    const [[a,b],[c,d]] = [edge[i],edge[i+1]];
    quad(flat(a,0),flat(c,0),flat(c,squash(d)),flat(a,squash(b)),2);
  }
  for (const [grow,thick] of [[0,.022],[.07,.012]]) {
    const frame = arch(half+grow,spring).map(([x,z]) => flat(x,squash(z)+(z>spring ? grow*.6 : 0)));
    curve(frame.length-1,t => { const p = frame[Math.min(frame.length-1,Math.round(t*(frame.length-1)))]; return [p[0],p[1]-.02,p[2]]; },thick,0);
  }
}
// The drawing in an arch (drawings.js), a finger's breadth before its night.
function drawn(kit, drawing) {
  const at = ([x,z]) => { const a = x/ring.outer, r = ring.outer-.045; return [r*sin(a),r*cos(a),floor+1.02+z*.98]; };
  drawing({
    line(points, bold = 1) { for (let i=1;i<points.length;i++) kit.rod(at(points[i-1]),at(points[i]),.0125*(.45+.55*bold),0); },
    dot(point, wide = 1) { kit.bead(at(point),.028*wide,5); }
  });
}
function seat({ block, bead, rod }) {
  const { half, deep, high, r } = bench;
  block(0,r,floor+high-.05,2*half,deep,.10,19); block(0,r,floor+high-.12,2*half+.06,deep+.05,.04,0);
  for (const s of [-1,1]) {
    block(s*(half-.10),r,floor+(high-.14)/2,.12,deep-.08,high-.14,12); block(s*(half-.10),r,floor+.03,.18,deep-.02,.06,0);
    rod([s*(half+.01),r-deep/2+.02,floor+high],[s*(half+.01),r+deep/2-.04,floor+high],.045,19); bead([s*(half+.01),r-deep/2+.01,floor+high],.046,0);
  }
  // Buttons in the leather.
  for (let k=-3;k<=3;k++) bead([k*.24,r,floor+high+.002],.013,0);
}
function plinth({ block }, r) {
  block(0,r,floor+.06,.86,.86,.12,1); block(0,r,floor+.15,.74,.74,.06,0); block(0,r,floor+.50,.62,.62,.64,2); block(0,r,floor+.86,.74,.74,.08,1); block(0,r,floor+.915,.60,.60,.03,0);
  block(0,r-.325,floor+.50,.30,.02,.12,0);
}
const top = floor+.93;
const pieces = {
  // Three wheels that mesh: a machine's thought.
  gears({ quad, curve, rod, bead }, r) {
    const wheel = (x,z,y,R,teeth,turned,m) => {
      const n = teeth*4, deep = .035, rim = k => { const a = (k/n)*tau+turned, q = R*(k%4<2 ? 1.06 : .90); return [x+q*sin(a),z+q*cos(a)]; };
      for (let k=0;k<n;k++) {
        const [a,b] = rim(k), [c,d] = rim(k+1), a0 = (k/n)*tau+turned, a1 = ((k+1)/n)*tau+turned, i = R*.70;
        for (const s of [-1,1]) quad([x+i*sin(a0),y+s*deep,z+i*cos(a0)],[x+i*sin(a1),y+s*deep,z+i*cos(a1)],[c,y+s*deep,d],[a,y+s*deep,b],m);
        quad([a,y-deep,b],[c,y-deep,d],[c,y+deep,d],[a,y+deep,b],m);
      }
      curve(20,t => [x+R*.70*sin(t*tau),y,z+R*.70*cos(t*tau)],.018,m);
      for (let k=0;k<5;k++) { const a = k*tau/5+turned; rod([x,y,z],[x+R*.72*sin(a),y,z+R*.72*cos(a)],.020,m); }
      bead([x,y-.05,z],.055,0);
    };
    wheel(-.10,top+.42,r,.34,14,0,0); wheel(.36,top+.72,r+.01,.20,8,.2,1); wheel(-.38,top+.98,r-.01,.24,10,.1,0);
    rod([-.10,r+.06,top],[-.10,r+.06,top+.42],.026,0); rod([-.10,r+.06,top+.42],[.36,r+.06,top+.72],.016,0); rod([-.10,r+.06,top+.42],[-.38,r+.06,top+.98],.016,0);
  },
  // A nerve cell that grows like a tree.
  neuron({ limb, bud }, r) {
    let seed = 7;
    const random = () => (seed = seed*16807%2147483647)/2147483647;
    limb([[0,r,top],[.03,r,top+.16],[-.02,r,top+.34],[0,r,top+.50]],[.075,.040,.034,.06],0,8);
    for (let k=0;k<5;k++) { const a = k*tau/5; limb([[0,r,top+.05],[.10*cos(a),r+.10*sin(a),top+.03],[.22*cos(a),r+.22*sin(a),top+.005]],[.04,.022,.008],0,6); }
    bud([0,r,top+.60],.115,0,1.15); bud([0,r-.07,top+.61],.055,5);
    const grow = (p,way,long,wide,left) => {
      const q = p.map((v,i) => v+way[i]*long), mid = p.map((v,i) => (v+q[i])/2+(random()-.5)*long*.22);
      limb([p,mid,q],[wide,wide*.8,wide*.62],0,6);
      if (!left) return bud(q,.020,5);
      for (const s of [-1,1]) {
        const turn = s*(.45+.3*random()), c = cos(turn), d = sin(turn), sway = (random()-.5)*.5;
        grow(q,[way[0]*c-way[2]*d,way[1]*.8+sway,way[0]*d+way[2]*c],long*.70,wide*.62,left-1);
      }
    };
    for (let k=0;k<6;k++) { const a = -1.25+k*.5; grow([.09*sin(a),r,top+.60+.10*cos(a)],[sin(a),(k%2 ? .25 : -.25),cos(a)],.22,.026,3); }
  },
  // An armillary sphere: the sky, worked out in rings.
  armillary({ curve, limb, bead, rod }, r) {
    const z = top+.66, R = .44;
    limb([[0,r,top],[0,r,top+.05],[0,r,top+.12],[0,r,top+.20]],[.17,.10,.03,.04],0,10);
    const hoop = (radius,a,b,thick,m) => curve(36,t => {
      const u = radius*cos(t*tau), v = radius*sin(t*tau), y1 = v*cos(a), z1 = v*sin(a);
      return [u*cos(b)-z1*sin(b),r+y1,z+u*sin(b)+z1*cos(b)];
    },thick,m);
    hoop(R,PI/2,0,.020,0); hoop(R,0,.41,.016,0); hoop(R*.94,PI/2-.6,.41,.012,0); hoop(R*.94,PI/2+.6,.41,.012,0); hoop(R*.92,.41,.41,.020,1); hoop(R*1.10,0,0,.026,12);
    rod([-R*sin(.41),r,z+R*cos(.41)],[R*sin(.41),r,z-R*cos(.41)],.008,0);
    bead([0,r,z],.085,5); bead([.21,r-.10,z+.07],.030,3); bead([-.16,r-.20,z-.10],.022,13);
  }
};
function doorway(kit, room) {
  const { tri, quad, curve, rod, block, bead } = kit, { half, spring } = portals[0], r = ring.outer-.10;
  const at = (x,z,y = r) => [x,y,floor+z], inner = arch(half,spring), outer = arch(half+.24,spring), mid = at(0,spring);
  // The surround stands forward of the wall: a broad band of stone between two mouldings.
  for (let i=0;i<inner.length-1;i++) {
    const [a,b,c,d] = [inner[i],inner[i+1],outer[i+1],outer[i]];
    quad(at(...a,r-.12),at(...b,r-.12),at(...c,r-.12),at(...d,r-.12),1); quad(at(...a,r-.12),at(...b,r-.12),at(...b),at(...a),0); quad(at(...d,r-.12),at(...c,r-.12),at(...c,r+.2),at(...d,r+.2),1);
    tri(mid,at(...a),at(...b),2);
  }
  tri(mid,at(half,0),at(-half,0),2);
  for (const [edge,thick] of [[half+.015,.024],[half+.235,.018]]) { const line = arch(edge,spring); curve(line.length-1,t => at(...line[Math.round(t*(line.length-1))],r-.13),thick,0); }
  // Two leaves of walnut, each with a tall panel, and over them a half moon of night with stars in it.
  for (const s of [-1,1]) {
    block(s*half/2,r-.02,floor+.92,half-.03,.05,1.80,12); block(s*half/2,r-.05,floor+.50,half-.30,.02,.66,3); block(s*half/2,r-.05,floor+1.34,half-.30,.02,.72,3);
    for (const [z,h] of [[.50,.70],[1.34,.76]]) for (const q of [-1,1]) { block(s*half/2+q*(half-.28)/2,r-.055,floor+z,.02,.03,h,0); block(s*half/2,r-.055,floor+z+q*h/2,half-.26,.03,.02,0); }
    rod(at(s*.09,.86,r-.09),at(s*.09,1.18,r-.09),.016,0); bead(at(s*.09,1.02,r-.10),.026,5);
    if (room===11) star(kit,s*half/2,1.34,r-.07,.13);
    else looking(kit,s*half/2,r-.075);
  }
  block(0,r-.05,floor+spring+.10,2*half,.08,.07,0);
  for (let k=1;k<8;k++) { const a = k*PI/8; rod(at(.20*cos(a),spring+.14+.20*sin(a),r-.03),at((half-.05)*cos(a),spring+.06+(half-.05)*sin(a),r-.03),.009,0); }
  for (const [x,z,R] of [[-.52,.30,.022],[-.30,.55,.030],[.02,.42,.020],[.28,.66,.026],[.55,.34,.030],[.62,.52,.016],[-.12,.74,.018],[.16,.28,.016],[-.66,.16,.018]]) bead(at(x,spring+.10+z*.92,r-.02),R,5);
  // Two steps before it.
  block(0,r-.24,floor+.012,2*half+.7,.40,.03,0);
}
function star({ tri }, x, z, y, size) {
  for (let k=0;k<8;k++) {
    const a = k*PI/4, long = size*(k%2 ? .55 : 1), side = size*.13;
    tri([x+side*cos(a),y,floor+z-side*sin(a)],[x-side*cos(a),y,floor+z+side*sin(a)],[x+long*sin(a),y,floor+z+long*cos(a)],0);
  }
}
// A looking glass on a leaf of the door: an oval of pale stone in a double rim, and one like it below.
function looking({ tri, curve }, x, y) {
  for (const [z,a,b] of [[1.34,.17,.27],[.50,.17,.24]]) {
    const at = (t,k = 1) => [x+a*k*cos(t*tau),y,floor+z+b*k*sin(t*tau)];
    for (let i=0;i<24;i++) tri([x,y,floor+z],at(i/24),at((i+1)/24),1);
    for (const [k,thick] of [[1,.014],[1.16,.007]]) curve(24,t => { const p = at(t,k); return [p[0],p[1]-.01,p[2]]; },thick,0);
  }
}
// The whole gallery, given the workshop's kit (rooms.js). Its last triangles are the lid the painted vault is seen through.
export const lidCorners = 3*24;
export function upperModel(kit) {
  paving(kit); wall(kit);
  for (let k=0;k<12;k++) {
    pilaster(set(kit,(k+.5)*step));
    if (portals.every(({ turn }) => turn!==k*step)) panel(set(kit,k*step));
    if (drawings[k]) drawn(set(kit,k*step),drawings[k]);
  }
  for (const turn of benches) seat(set(kit,turn));
  for (const { name, turn, r } of bronzes) { const own = set(kit,turn); plinth(own,r); pieces[name](own,r); }
  for (const { turn, room } of portals) doorway(set(kit,turn),room);
  const R = ring.outer+.02, z = floor+wallHigh;
  for (let i=0;i<24;i++) { const a = i*tau/24, b = (i+1)*tau/24; kit.tri([0,0,z],[R/cos(PI/24)*sin(a),R/cos(PI/24)*cos(a),z],[R/cos(PI/24)*sin(b),R/cos(PI/24)*cos(b),z],2); }
}
