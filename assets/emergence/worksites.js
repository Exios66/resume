// The one strong piece in each of the four sites under the hall (undercroft.js), as far as it has been built. Each is
// modelled about its own site: x across to the right, y in from the inner face of the arch, z up, in metres. cellar.js
// turns it to its place, and lists what the materials are.
import { joiner } from "./casework.js";
import { paid, filled, tiers } from "./undercroft.js";
const { sin, cos, PI, abs, min, max, hypot, exp } = Math;
const tau = PI*2, sides = [-1,1];
export const stuff = { brass:0, stone:1, slate:2, teal:3, glow:5, brick:10, vault:11, walnut:12, pine:13, card:18, red:19, cloth:20, leaf:21, rubber:22, steel:24, stripes:27, paving:28, screed:29, barrel:16, sea:30, sand:31, asphalt:32, paint:33,
  pink:34, cyan:35, dark:36, bulb:37, spent:38, lacquer:39, chrome:40, orange:41, wire:42, rose:43, ochre:44, sky:45, roof:46, cream:47, reel:48, grass:49, inlay:50 };
const m = stuff;

// The same workshop, set down somewhere else and turned.
function set({ quad, tri, limb }, x, y, z = 0, turn = 0, tilt = 0) {
  const s = sin(turn), c = cos(turn), S = sin(tilt), C = cos(tilt);
  const at = ([a,b,h]) => { const [e,k] = [b*C-h*S,b*S+h*C]; return [x+a*c+e*s,y-a*s+e*c,z+k]; };
  return joiner({ quad:(a,b,e,d,w) => quad(at(a),at(b),at(e),at(d),w), tri:(a,b,e,w) => tri(at(a),at(b),at(e),w), limb:(points,...how) => limb(points.map(at),...how), rod:(a,b,r,w) => limb([at(a),at(b)],[r,r],w,6) });
}
const flat = ({ quad }, x0, y0, x1, y1, z, w) => quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],w);

// A lamp to work by, on three legs. at: where it stands; toward: the point its head looks at.
export const lamps = [
  { at:[-1.72,.42,2.02], toward:[-.05,1.75,.55] },
  { at:[1.76,.38,2.04], toward:[-.1,1.95,.45] },
  { at:[-1.74,.36,2.06], toward:[-.05,1.45,.70] },
  { at:[1.74,.36,2.04], toward:[-.45,1.95,.90] }
];
function workLamp(kit, { at:[x,y,z], toward }) {
  const own = joiner(kit), hub = [x,y,1.12], way = toward.map((v,k) => v-[x,y,z][k]), long = hypot(...way), n = way.map(v => v/long);
  for (let k=0;k<3;k++) {
    const a = k*tau/3+.5, foot = [x+.36*sin(a),y+.36*cos(a),.02];
    own.bar(foot,[x+.03*sin(a),y+.03*cos(a),1.12],.012,m.steel,8);
    own.bar([x+.2*sin(a),y+.2*cos(a),.50],[x,y,.62],.006,m.steel,6);
    own.turned(foot[0],foot[1],[[0,0],[.026,.002],[.026,.018],[.014,.03],[0,.03]],m.rubber,12);
  }
  own.bar([x,y,.5],[x,y,z-.05],.015,m.steel,10); own.turned(x,y,[[.03,1.06],[.034,1.09],[.034,1.15],[.03,1.18]],m.brass,16);
  own.limb([hub.map((v,k) => k===2 ? z-.10 : v),[x-n[0]*.02,y-n[1]*.02,z-.02]],[.012,.012],m.brass,8);
  // The head: a spun reflector with a warm face and a cage of wire over it.
  const p = t => [x+n[0]*t,y+n[1]*t,z+n[2]*t];
  own.limb([p(-.16),p(-.13),p(-.06),p(.02),p(.075)],[.028,.055,.075,.115,.135],m.steel,24);
  own.limb([p(.074),p(.080)],[.124,.124],m.glow,24);
  const side = [n[1],-n[0],0].map(v => v/hypot(n[0],n[1])), up = [n[1]*side[2]-n[2]*side[1],n[2]*side[0]-n[0]*side[2],n[0]*side[1]-n[1]*side[0]];
  const round = (r,t,a) => p(t).map((v,k) => v+r*(cos(a)*side[k]+sin(a)*up[k]));
  for (const [r,t] of [[.135,.085],[.075,.115]]) own.limb(Array.from({ length:21 },(_,i) => round(r,t,i*tau/20)),Array(21).fill(.004),m.brass,5);
  for (let k=0;k<4;k++) own.limb(Array.from({ length:9 },(_,i) => { const q = -1+i/4; return round(.135*q,.085+.035*(1-q*q),k*PI/4); }),Array(9).fill(.0035),m.brass,5);
  // Its lead runs down the post and off along the floor to the wall.
  const out = x>0 ? 1 : -1;
  own.limb([[x,y,.5],[x+.05*out,y+.02,.16],[x+.14*out,y+.10,.02],[x+.26*out,y+.5,.012],[x+.22*out,y+1.2,.012],[x+.36*out,y+1.9,.012]],Array(6).fill(.008),m.rubber,6);
}

// --- Loss Ledger: one book of insurance as a block of columns, the oldest accidents on the left and each further year of
// payments one row further back ---
export const ledger = { x:-.10, y:1.66, pitch:.212, cell:.158, top:.40, tall:1.22, most:5.6e6 };
export const cellAt = (year, age) => [ledger.x+(year-4.5)*ledger.pitch,ledger.y+(age-4.5)*ledger.pitch];
function triangle(kit) {
  const own = joiner(kit), { x, y, pitch, cell, top, tall, most } = ledger, all = filled(paid), wide = 10*pitch+.16;
  // The table: a dark plinth, a walnut top with a brass lip, and a mark for every cell.
  own.block(x,y,.05,wide-.10,wide-.10,.10,m.steel,.01); own.block(x,y,.23,wide-.16,wide-.16,.28,m.walnut,.012);
  own.block(x,y,top-.045,wide,wide,.07,m.walnut,.014); own.block(x,y,top-.004,wide-.05,wide-.05,.012,m.slate,.003);
  for (const s of sides) { own.bar([x-wide/2+.02,y+s*(wide/2-.02),top+.006],[x+wide/2-.02,y+s*(wide/2-.02),top+.006],.007,m.brass,8); own.bar([x+s*(wide/2-.02),y-wide/2+.02,top+.006],[x+s*(wide/2-.02),y+wide/2-.02,top+.006],.007,m.brass,8); }
  all.forEach((row,year) => row.forEach((sum,age) => {
    const [u,v] = cellAt(year,age), high = sum/most*tall, r = cell/2, known = age<paid[year].length;
    if (known) {
      own.block(u,v,top+.004+high/2,cell,cell,high,m.teal,.007);
      own.block(u,v,top+.004+high+.006,cell+.006,cell+.006,.014,m.brass,.004);
      return;
    }
    const corner = (a,b,z) => [u+a*r,v+b*r,top+.006+z], round = [[-1,-1],[1,-1],[1,1],[-1,1]];
    round.forEach(([a,b],k) => {
      const [c,d] = round[(k+1)%4];
      own.limb([corner(a,b,0),corner(a,b,high)],[.0036,.0036],m.wire,5);
      own.limb([corner(a,b,high),corner(c,d,high)],[.0036,.0036],m.wire,5); own.limb([corner(a,b,0),corner(c,d,0)],[.0026,.0026],m.wire,4);
    });
  }));
  // The stair of brass between what had been paid and what had not.
  for (let year=0;year<10;year++) {
    const [u,v] = cellAt(year,paid[year].length-1), h = pitch/2, z = top+.008;
    if (year) own.bar([u-h,v+h,z],[u+h,v+h,z],.0055,m.brass,6);
    if (year<9) own.bar([u+h,v+h,z],[u+h,v-h,z],.0055,m.brass,6);
  }
  // Columns for the years to come wait in a tray, still in their paper.
  const tray = set(kit,1.62,2.62,0,.16);
  tray.block(0,0,.05,.42,1.0,.10,m.pine,.006);
  [[-.10,0],[.10,.03]].forEach(([a,b],k) => { tray.block(a,b,.18,.158,.80-.1*k,.158,m.teal,.007); tray.block(a,b+.08,.18,.166,.16,.166,m.card,.004); });
  tray.block(0,-.05,.34,.158,.62,.158,m.teal,.007); tray.block(0,-.05,.34,.166,.14,.166,m.card,.004);
}

// --- Telematics: a car under a dust sheet, and the prices over it ---
export const car = { x:-.02, y:1.98, turn:.17, long:3.55, wide:1.66 };
const smooth = (a,b,v) => { const t = max(0,min(1,(v-a)/(b-a))); return t*t*(3-2*t); };
// How high the body stands along its length, nose first, and how wide the roof is there.
const roofAt = x => .80+.10*smooth(-1.78,-1.05,x)+.56*smooth(-1.02,-.30,x)-.05*smooth(.2,1.1,x)-.44*smooth(1.22,1.80,x);
const cabinAt = x => smooth(-.98,-.40,x)*(1-smooth(1.30,1.76,x));
// The sheet across the car at x: from the ground on one side, up over the roof and down to the ground on the other.
function section(x) {
  const L = car.long/2, end = smooth(L-.16,L+.13,abs(x)), W = (car.wide/2)*(1-.07*smooth(L-.7,L,abs(x))), high = roofAt(x)*(1-end)+.10*end, k = cabinAt(x);
  const roof = W*(.93-.21*k), belt = min(high*.94,.84);
  return [[W+.10,.07],[W+.055,.30],[W+.02,min(.60,high*.75)],[W*.985,belt],[W*(.96-.09*k),belt+(high-belt)*.45],[roof,high-.055],[roof*.80,high-.012],[roof*.40,high],[0,high+.004]];
}
function sheeted(kit) {
  const { quad } = set(kit,car.x,car.y,0,car.turn), long = 150, around = 84, L = car.long/2+.13;
  // Points along the section, evenly spaced and rounded where it bends.
  const spread = x => {
    const half = section(x), whole = [...half,...half.slice(0,-1).reverse().map(([w,z]) => [-w,z])], at = [0];
    whole.slice(1).forEach(([w,z],i) => at.push(at[i]+hypot(w-whole[i][0],z-whole[i][1])));
    const full = at.at(-1), read = d => { let i = 1; while (i<at.length-1 && at[i]<d) i++; const t = (d-at[i-1])/(at[i]-at[i-1]); return whole[i].map((v,k) => whole[i-1][k]+(v-whole[i-1][k])*t); };
    return Array.from({ length:around+1 },(_,j) => {
      const d = full*j/around, near = [-.05,-.025,0,.025,.05].map(e => read(max(0,min(full,d+e*(j && j<around ? 1 : 0)))));
      return [0,1].map(k => near.reduce((a,p) => a+p[k],0)/5);
    });
  };
  const grid = Array.from({ length:long+1 },(_,i) => {
    const x = -L+2*L*i/long;
    return spread(x).map(([w,z],j) => {
      // Below the waist the cloth hangs in folds, deeper toward the floor; over the body it only creases a little.
      const drop = smooth(.80,.08,z), s = w<0 ? -1 : 1, edge = smooth(L-.5,L-.05,abs(x));
      const fold = sin(x*17+s*1.3+1.8*sin(x*3.1+s))*.62+sin(x*31+s*2.1+2.2*sin(x*5.3))*.30, front = sin(w*21+(x>0 ? 1.7 : 0)+1.4*sin(w*4.3))*.7;
      const pull = .010*sin(9*x+13*z*s+3*sin(2*x))*smooth(.45,.80,z)*smooth(1.42,1.05,z)+.006*sin(6*x-8*w)*smooth(.9,1.3,z);
      return [x+edge*drop*front*.05*(x<0 ? -1 : 1),w+s*(drop*(1-edge*.7)*fold*.052+pull),max(.03,z+(1-drop)*pull*.6+(z<.1 ? .018*sin(x*13+s*2+w*9) : 0))];
    });
  });
  for (let i=0;i<long;i++) for (let j=0;j<around;j++) quad(grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1],m.cloth);
  // The tyres show under its hem.
  for (const a of [-1.13,1.12]) for (const s of sides) {
    const wheel = set(kit,car.x,car.y,0,car.turn), y = s*.70;
    wheel.limb([[a,y-s*.10,.29],[a,y-s*.09,.29],[a,y+s*.09,.29],[a,y+s*.115,.29]],[.27,.29,.29,.26],m.rubber,28);
  }
}
export const gantry = { y:.98, z:2.21, plate:[.535,.33], apart:.60 };
function priced(kit) {
  const own = joiner(kit), { y, z, plate:[w,h], apart } = gantry, high = z+h/2+.085;
  // A lattice beam from wall to wall, on a shoe at each end.
  for (const b of [0,.17]) own.bar([-2.15,y+.02,high+b],[2.15,y+.02,high+b],.020,m.steel,12);
  for (let k=0;k<22;k++) { const a = -2.09+k*4.18/22, c = a+4.18/22; own.limb([[a,y+.02,high+(k%2)*.17],[c,y+.02,high+(1-k%2)*.17]],[.009,.009],m.steel,6); }
  for (const s of sides) { own.block(s*2.12,y+.02,high+.085,.06,.20,.34,m.steel,.008); for (const q of [-.1,.1]) own.bar([s*2.07,y+.02+q*.7,high+.085+q],[s*2.10,y+.02+q*.7,high+.085+q],.012,m.brass,8); }
  tiers.forEach((_,k) => {
    const x = (k-2)*apart;
    own.block(x,y,z,w+.035,.035,h+.035,m.steel,.008);
    for (const s of sides) { own.bar([x+s*w*.32,y+.01,z+h/2+.01],[x+s*w*.32,y+.015,high],.008,m.brass,8); }
    // A small shaded lamp over each price.
    own.limb([[x,y+.0,high],[x,y-.10,high+.01],[x,y-.15,high-.02]],[.006,.006,.006],m.brass,6);
    own.limb([[x,y-.15,high-.012],[x,y-.15,high-.045]],[.014,.045],m.brass,14); own.limb([[x,y-.15,high-.040],[x,y-.15,high-.046]],[.030,.030],m.glow,12);
  });
}
function road(kit) {
  const own = joiner(kit);
  own.block(0,1.92,.006,4.14,3.5,.012,m.asphalt,.004);
  for (let k=0;k<4;k++) for (let j=0;j<4;j++) { const x = (k-1.5)*gantry.apart*1.18, y = .42+j*.92; own.block(x,y,.0135,.055,.50,.003,m.cream,.001); }
}
function cone(kit, x, y, turn) {
  const own = set(kit,x,y,.012,turn);
  own.block(0,0,.015,.25,.25,.03,m.rubber,.008);
  own.turned(0,0,[[.095,.03],[.090,.04],[.064,.17]],m.orange,28); own.turned(0,0,[[.064,.17],[.045,.27]],m.cream,28); own.turned(0,0,[[.045,.27],[.022,.385],[.018,.40],[0,.402]],m.orange,28);
}
function motor(kit) { road(kit); sheeted(kit); priced(kit); cone(kit,-1.52,.72,.3); cone(kit,1.18,.70,.9); }

// --- LLM Island: an architect's model of the town ---
export const island = { x:-.16, y:1.44, wide:2.66, deep:1.92, top:.82 };
const shore = (x, y) => { const a = Math.atan2(y,x); return hypot(x/1.13,y/.79)/(1+.07*sin(3*a+.6)+.05*sin(5*a+2)+.03*sin(8*a)); };
export const ground = (x, y) => {
  const r = shore(x,y), hill = .15*exp(-((x+.62)**2/.075+(y-.36)**2/.05))+.09*exp(-((x+.28)**2/.05+(y-.50)**2/.03));
  return .040*smooth(1.0,.80,r)+hill*smooth(.98,.70,r);
};
// Houses: where, which way they face, how big, and the paint they have had, if any.
const plots = [
  [-.16,.17,0,1,m.ochre],[.03,.19,0,1.1,m.cream],[.22,.17,0,1,m.rose],[.36,.02,PI/2,1,m.sky],[.36,-.17,PI/2,1.05,m.ochre],[-.30,.0,PI/2,1,m.sky],[-.30,-.18,PI/2,1,m.cream],
  [.52,.24,.5,.95],[.68,.11,.9,1],[.76,-.08,1.4,.95],[.70,-.27,1.9,1],[.52,-.38,2.5,.95],[.12,-.40,0,1],[-.08,-.41,0,.95],[-.28,-.42,.1,1],[-.50,-.34,.5,.95],[-.66,-.19,1.0,1],[-.70,.01,1.4,.9],[.40,.40,.3,.9],[.18,.43,.1,.95],[-.03,.42,-.1,.9]
];
function house(kit, [x,y,turn,size,paint]) {
  const own = set(kit,island.x+x,island.y+y,island.top+ground(x,y)-.004,turn), w = .064*size, d = .046*size, h = .066*size, up = .044*size, coat = paint ?? m.card, tile = paint ? m.roof : m.card;
  own.block(0,0,h/2,2*w,2*d,h,coat,.002);
  const e = d+.010, f = w+.008;
  for (const s of sides) {
    own.quad([-f,s*e,h-.005],[f,s*e,h-.005],[f,0,h+up],[-f,0,h+up],tile); own.quad([-f,s*e,h-.011],[f,s*e,h-.011],[f,0,h+up-.007],[-f,0,h+up-.007],tile);
    own.quad([-f,s*e,h-.011],[f,s*e,h-.011],[f,s*e,h-.005],[-f,s*e,h-.005],tile);
    own.tri([s*w,-d,h],[s*w,d,h],[s*w,0,h+up-.006],coat);
    for (const q of sides) own.quad([s*f,q*e,h-.011],[s*f,q*e,h-.005],[s*f,0,h+up],[s*f,0,h+up-.007],tile);
  }
  own.block(w*.5,d*.45,h+up*.75,.016,.016,.045,coat,.002);
  if (!paint) return;
  own.block(0,-d-.001,.021,.018,.003,.042,m.walnut,.0008);
  for (const s of sides) { own.block(s*w*.55,-d-.001,.040,.018,.003,.018,m.glow,.0008); own.block(s*w*.55,-d-.0015,.030,.022,.004,.003,m.cream,.0008); }
}
function tree(kit, x, y, size, m2 = m.leaf) {
  const own = set(kit,island.x+x,island.y+y,island.top+ground(x,y)-.003);
  own.limb([[0,0,0],[0,0,.05*size]],[.004,.003],m.walnut,6);
  for (const [a,b,z,r] of [[0,0,.075,.031],[.014,.008,.062,.021],[-.012,.012,.064,.020]]) own.turned(a*size,b*size,Array.from({ length:7 },(_,i) => [r*size*sin(i*PI/6),(z-r*cos(i*PI/6))*size]),m2,10);
}
// Two trestles and a board with a raised rim, filled with a sea of blue resin.
function modelTable(own) {
  const { x, y, wide, deep, top } = island;
  for (const s of sides) {
    for (const e of sides) { own.limb([[x+s*.86,y+e*(deep/2-.16),.02],[x+s*.86,y+e*.12,top-.12]],[.026,.026],m.pine,4); }
    own.block(x+s*.86,y,top-.11,.07,deep-.36,.07,m.pine,.006); own.bar([x+s*.86,y-deep/2+.30,.30],[x+s*.86,y+deep/2-.30,.30],.018,m.pine,8);
  }
  own.block(x,y,top-.055,wide,deep,.05,m.walnut,.008); own.block(x,y,top-.018,wide-.06,deep-.06,.03,m.sea,.002);
  for (const s of sides) { own.block(x,y+s*(deep/2-.012),top-.012,wide,.03,.065,m.walnut,.006); own.block(x+s*(wide/2-.012),y,top-.012,.03,deep,.065,m.walnut,.006); }
}
// The ground, whose beach is painted on by cellar.js, a square paved in the middle with a round pool in it, and the streets that lead there.
function modelGround(own) {
  const { x, y, top } = island;
  const [nx,ny] = [96,70], at = (i,j) => { const u = -1.24+2.48*i/nx, v = -.88+1.76*j/ny; return [x+u,y+v,top-.004+ground(u,v)-.006*smooth(.98,1.06,shore(u,v))]; };
  for (let i=0;i<nx;i++) for (let j=0;j<ny;j++) {
    const u = -1.24+2.48*(i+.5)/nx, v = -.88+1.76*(j+.5)/ny, r = shore(u,v);
    if (r>1.05) continue;
    own.quad(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),m.grass);
  }
  const lay = (a,b,w,d,z = .0385) => own.block(x+a,y+b,top+z,w,d,.006,m.cream,.001);
  lay(.03,-.08,.40,.30); lay(.03,-.30,.05,.16); lay(.03,.11,.05,.10); lay(-.40,-.08,.46,.045); lay(.48,-.08,.52,.045); lay(.03,.31,.045,.12); lay(.04,-.335,.95,.04); lay(.05,.305,.95,.04);
  own.turned(x+.03,y-.08,[[.052,top+.040],[.052,top+.056],[.043,top+.056],[.043,top+.050]],m.stone,28); own.turned(x+.03,y-.08,[[0,top+.050],[.044,top+.050]],m.sea,28);
}
function town(kit) {
  const own = joiner(kit), { x, y, top } = island;
  modelTable(own); modelGround(own);
  for (const [a,b] of [[-.11,.02],[.17,.02],[-.11,-.18],[.17,-.18]]) tree(kit,a,b,1);
  for (const [a,b,size] of [[-.56,.17,1.3],[-.47,.24,1.1],[-.76,.22,1.2],[-.82,.38,1.3],[-.52,.56,1.2],[-.12,.60,1.1],[.08,.58,1.2],[.62,.40,1.1],[.86,.12,1.2],[.90,-.10,1.1],[-.86,-.12,1.2],[-.80,-.30,1.1],[-.36,-.55,1.2],[.30,-.55,1.1],[.66,-.46,1.2]]) tree(kit,a,b,size,b>.1 || a<-.3 ? m.leaf : m.card);
  // The garden the town eats from, in rows.
  for (let k=0;k<5;k++) for (let j=0;j<9;j++) own.turned(x-.62+j*.034,y-.56+k*.030+.10,[[0,top+.036],[.011,top+.042],[.008,top+.053],[0,top+.057]],m.leaf,7);
  for (const plot of plots) house(kit,plot);
  modelTools(kit,own);
}
// What it is being made with: two pots of paint and a brush, and the islanders, waiting in their box.
function modelTools(kit, own) {
  const { x, y, top } = island;
  [[-1.02,-.74,m.rose],[-.87,-.76,m.sky]].forEach(([a,b,c]) => { own.turned(x+a,y+b,[[.036,top+.0],[.038,top+.055],[.034,top+.055],[.034,top+.045]],m.chrome,22); own.turned(x+a,y+b,[[0,top+.046],[.035,top+.046]],c,22); });
  const brush = set(kit,x-.72,y-.78,top+.010,1.1); brush.limb([[-.09,0,0],[.03,0,.002],[.05,0,.002]],[.003,.006,.005],m.red,8); brush.limb([[.05,0,.002],[.075,0,.002]],[.0065,.0065],m.chrome,8); brush.limb([[.075,0,.002],[.095,0,.001],[.115,0,0]],[.006,.007,.001],m.rose,8);
  const box = set(kit,x+.86,y-.745,top+.004,-.12);
  box.block(0,0,.006,.44,.17,.012,m.pine,.002); for (const s of sides) { box.block(0,s*.082,.020,.44,.008,.032,m.pine,.002); box.block(s*.216,0,.020,.008,.17,.032,m.pine,.002); }
  for (let k=0;k<14;k++) { const a = -.18+(k%7)*.06, b = k<7 ? -.036 : .036; box.turned(a,b,[[0,.012],[.013,.012],[.014,.018],[.008,.050],[.006,.056],[.011,.064],[.012,.071],[.008,.080],[0,.083]],m.pine,12); }
}

// --- The Mandalay Bay: half a sign and the first slot machine ---
export const marquee = { y:3.34, z:1.94, wide:3.20, high:1.14 };
// Letters as a glass-blower bends them: strokes in a box one unit high.
const glyphs = {
  M:[.86,[[0,0],[0,1],[.43,.34],[.86,1],[.86,0]]], A:[.76,[[0,0],[.38,1],[.76,0]],[[.15,.36],[.61,.36]]], N:[.72,[[0,0],[0,1],[.72,0],[.72,1]]],
  D:[.70,[[0,0],[0,1],[.34,1],[.58,.88],[.70,.64],[.70,.36],[.58,.12],[.34,0],[0,0]]], L:[.56,[[0,1],[0,0],[.56,0]]], Y:[.74,[[0,1],[.37,.50],[.74,1]],[[.37,.50],[.37,0]]],
  B:[.66,[[0,0],[0,1],[.38,1],[.56,.92],[.60,.76],[.54,.60],[.36,.53],[0,.53]],[[.36,.53],[.58,.44],[.66,.27],[.58,.09],[.38,0],[0,0]]]
};
const rounded = line => line.flatMap((p,i) => {
  const [a,b] = [line[i-1],line[i+1]];
  if (!a || !b) return [p];
  const to = q => { const d = hypot(q[0]-p[0],q[1]-p[1]), r = min(.07,d*.3)/d; return [p[0]+(q[0]-p[0])*r,p[1]+(q[1]-p[1])*r]; }, [s,e] = [to(a),to(b)];
  return [s,[.25*s[0]+.5*p[0]+.25*e[0],.25*s[1]+.5*p[1]+.25*e[1]],e];
});
// lit: how many of its letters burn.
function neon(own, word, middle, foot, high, y, lit, color) {
  const gap = .27, long = [...word].reduce((a,c) => a+glyphs[c][0]+gap,-gap)*high;
  let x = middle-long/2;
  [...word].forEach((c,k) => {
    const [w,...strokes] = glyphs[c], on = k<lit;
    for (const stroke of strokes) {
      const points = rounded(stroke).map(([a,b]) => [x+a*high,y,foot+b*high]);
      own.limb(points,points.map(() => .0145),on ? color : m.dark,10);
      for (const [a,b] of [stroke[0],stroke.at(-1)]) own.limb([[x+a*high,y,foot+b*high],[x+a*high,y+.05,foot+b*high]],[.011,.011],m.chrome,8);
    }
    x += (w+gap)*high;
  });
}
function sign(kit) {
  const own = joiner(kit), { y, z, wide, high } = marquee, w = wide/2, h = high/2;
  own.block(0,y+.08,z,wide,.10,high,m.lacquer,.012);
  // A tray round its edge holds the bulbs: those on the left are in and burning, those on the right are still to come.
  for (const s of sides) { own.block(0,y+.02,z+s*(h-.055),wide,.05,.11,m.red,.010); own.block(s*(w-.055),y+.02,z,.11,.05,high-.22,m.red,.010); }
  for (const s of sides) { own.bar([-w,y-.006,z+s*(h-.004)],[w,y-.006,z+s*(h-.004)],.008,m.brass,8); own.bar([-w,y-.006,z+s*(h-.108)],[w,y-.006,z+s*(h-.108)],.006,m.brass,8); }
  const bulb = (x, q) => {
    const on = x<.36, at = [x,y-.012,z+q];
    own.limb([[at[0],at[1]+.012,at[2]],[at[0],at[1]-.004,at[2]]],[.020,.018],m.brass,10);
    if (x<.95) own.limb([[at[0],at[1]-.002,at[2]],[at[0],at[1]-.014,at[2]],[at[0],at[1]-.030,at[2]],[at[0],at[1]-.042,at[2]]],[.012,.021,.019,.006],on ? m.bulb : m.spent,10);
  };
  for (let k=0;k<=26;k++) for (const s of sides) bulb((k/13-1)*(w-.055),s*(h-.055));
  for (let k=1;k<7;k++) for (const s of sides) bulb(s*(w-.055),(k/3.5-1)*(h-.055));
  neon(own,"MANDALAY",0,z-.045,.335,y-.035,5,m.pink);
  neon(own,"BAY",0,z-.42,.245,y-.035,0,m.cyan);
  // A wave of blue glass under the name, which is lit all the way.
  for (const s of sides) { const n = 30; own.limb(Array.from({ length:n+1 },(_,i) => { const t = i/n; return [s*(.56+.80*t),y-.035,z-.31+.045*sin(t*tau*2.5)*(1-.3*t)]; }),Array(n+1).fill(.012),s<0 ? m.cyan : m.dark,8); }
  // Loose leads hang where the last letters are to be joined up.
  for (const [a,b,c] of [[.95,.16,.5],[1.22,.12,.62],[.58,.2,.44]]) own.limb([[a,y,z-h+.02],[a+.02,y-.03,z-h-c*.4],[a+b*.6,y-.05,z-h-c],[a+b,y-.02,z-h-c*.55]],[.006,.006,.006,.005],m.rubber,6);
}
export const slot = { x:-1.24, y:1.36, turn:-.34, front:-.30 };
function slotMachine(kit) {
  const own = set(kit,slot.x,slot.y,0,slot.turn), w = .34, f = slot.front;
  own.block(0,0,.05,.70,.60,.10,m.chrome,.014);
  // The body in one profile, seen from the side, with cheeks of red lacquer.
  const outline = [[f,.10],[f,.70],[f-.10,.76],[f-.10,.82],[f+.02,.88],[f+.06,1.34],[f-.02,1.40],[f-.02,1.74],[.26,1.74],[.26,.10]];
  outline.forEach(([y,z],i) => { const [e,g] = outline[(i+1)%outline.length]; own.quad([-w+.03,y,z],[w-.03,y,z],[w-.03,e,g],[-w+.03,e,g],m.lacquer); });
  for (const s of sides) {
    const side = outline.map(([y,z]) => [s*(w-.015),y,z]), center = [s*(w-.015),.05,.9];
    for (const e of [0,.03]) side.forEach((p,i) => { const q = side[(i+1)%side.length], move = v => [v[0]+s*e,v[1]-(e && v[1]<0 ? .012 : 0),v[2]]; own.tri(move(center),move(p),move(q),m.red); if (e) own.quad(p,q,move(q),move(p),m.red); });
    own.limb(outline.slice(0,8).map(([y,z]) => [s*(w+.004),y-.014,z]),Array(8).fill(.012),m.chrome,10);
  }
  // Round the reels, under the glass, and round the lit top.
  const frame = (y, z, W, H, lean) => { const part = set(kit,slot.x+sin(slot.turn)*y,slot.y+cos(slot.turn)*y,z,slot.turn,lean); for (const s of sides) { part.bar([-W,-.01,s*H],[W,-.01,s*H],.012,m.chrome,10); part.bar([s*W,-.01,-H],[s*W,-.01,H],.012,m.chrome,10); } };
  frame(f+.040,1.11,.262,.175,-.087); frame(f,.40,.262,.22,0); frame(f-.022,1.57,.29,.135,0);
  // The shelf: three buttons and a slot for chips. The tray below catches what it pays.
  for (const k of [-1,0,1]) { own.turned(k*.12-.05,f-.052,[[.034,.822],[.034,.836],[.028,.842]],m.chrome,20); own.turned(k*.12-.05,f-.052,[[.026,.84],[.026,.852],[.018,.857],[0,.857]],k ? m.bulb : m.pink,20); }
  own.block(.21,f-.05,.832,.05,.05,.022,m.brass,.004); own.block(.21,f-.05,.8445,.030,.006,.004,m.rubber,.001);
  own.block(0,f-.09,.135,.44,.20,.03,m.chrome,.010); for (const s of sides) own.block(s*.215,f-.09,.17,.018,.20,.08,m.chrome,.006); own.block(0,f-.185,.17,.44,.018,.08,m.chrome,.006);
  for (const [a,b,z] of [[-.10,-.08,.154],[-.04,-.11,.158],[.05,-.07,.154],[.09,-.12,.158],[.0,-.05,.162]]) own.turned(a,f+b,[[0,z],[.020,z],[.020,z+.006],[0,z+.006]],m.brass,16);
  // The arm on its boss, and a lamp on top.
  own.limb([[w+.01,.0,.98],[w+.07,.0,.98]],[.05,.042],m.chrome,20); own.limb([[w+.055,0,.98],[w+.065,-.02,1.14],[w+.065,-.05,1.36]],[.015,.013,.012],m.chrome,12);
  own.turned(w+.065,-.052,Array.from({ length:9 },(_,i) => [.036*sin(i*PI/8),1.385-.036*cos(i*PI/8)]),m.red,18);
  own.turned(0,.10,[[.075,1.74],[.075,1.76],[.055,1.765]],m.chrome,24); own.turned(0,.10,[[.052,1.765],[.052,1.85],[.040,1.875],[0,1.885]],m.bulb,24);
}
export const crates = [{ x:1.06, y:2.06, z:0, w:.98, d:.84, h:1.02, turn:-.14 },{ x:1.06, y:2.08, z:1.02, w:.80, d:.70, h:.50, turn:.10 }];
function crate(kit, { x, y, z, w, d, h, turn }) {
  const own = set(kit,x,y,z,turn), boards = Math.round(h/.17), high = h/boards;
  own.block(0,0,h/2,w-.05,d-.05,h-.03,m.steel,.004);
  for (let k=0;k<boards;k++) for (const s of sides) { own.block(0,s*(d/2-.012),(k+.5)*high,w-.02,.022,high-.012,m.pine,.004); own.block(s*(w/2-.012),0,(k+.5)*high,.022,d-.04,high-.012,m.pine,.004); }
  for (const s of sides) for (const e of sides) { own.block(s*(w/2-.045),e*(d/2+.010),h/2,.09,.022,h,m.pine,.004); own.block(s*(w/2+.010),e*(d/2-.045),h/2,.022,.09,h,m.pine,.004); }
  for (const z2 of [.045,h-.045]) for (const s of sides) own.block(0,s*(d/2+.011),z2,w-.18,.020,.09,m.pine,.004);
  for (let k=0;k<5;k++) own.block((k-2)*w/5,0,h-.008,w/5-.012,d-.01,.02,m.pine,.004);
}
function casino(kit) { sign(kit); slotMachine(kit); for (const one of crates) crate(kit,one); }

// Each site's piece and the lamp it is being built by.
export const pieces = [triangle,motor,town,casino].map((build,k) => kit => { build(kit); workLamp(kit,lamps[k]); });

// The barrier across every opening: a striped rail on two trestles with a lamp on each, y counted from the outer face of the wall.
export const barrier = { y:-.16, high:.80 };
export function closed(kit) {
  const own = joiner(kit), { y, high } = barrier;
  own.block(0,y,high,3.30,.034,.150,m.stripes,.006); own.block(0,y,high-.36,3.30,.030,.085,m.stripes,.006);
  for (const s of sides) {
    const x = s*1.34;
    for (const e of sides) own.limb([[x,y+e*.20,.012],[x,y+e*.028,high+.09]],[.021,.021],m.walnut,4);
    own.block(x,y,.24,.032,.32,.045,m.walnut,.005); own.block(x,y,high+.10,.06,.09,.03,m.brass,.005);
    own.turned(x,y,[[.045,high+.115],[.050,high+.125],[.050,high+.14]],m.brass,22); own.turned(x,y,[[.043,high+.14],[.046,high+.17],[.040,high+.215],[.022,high+.24],[0,high+.246]],m.bulb,22);
  }
}
