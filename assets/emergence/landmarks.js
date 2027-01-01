// What a study room keeps besides its exhibit: the door the visitor came in by, with the hall's own stone
// round it and the hall's light behind it, and one landmark that belongs to the room's subject.
const { cos, sin, PI, max } = Math;
const tau = PI*2;

// The door stands across the south end of a room: where its face is, how wide the opening is and how high.
// In the aquarium it is cut into the wall of the south hall.
export const door = { at:room => room===6 ? -6.36 : -7.05, half:1.08, spring:2.15 };
// Whether a line of sight from an eye that many metres up, going (dx,dy,dz), passes through the door of a room.
export function throughDoor(room, x, y, dx, dy, dz, eye = 1.8) {
  // Inside the passage only the lit doors at its end are left to go through.
  const deep = y<=door.at(room), t = (door.at(room)-(deep ? 1.95 : 0)-y)/dy, half = door.half-(deep ? .2 : 0), u = x+dx*t, z = eye+dz*t;
  return dy < 0 && t > 0 && Math.abs(u) < half && z > 0 && (z < door.spring || Math.hypot(u,z-door.spring) < half);
}
const sides = [-1,1], leaves = 14;
// An arch at depth v, half h across: the points of its edge from the left foot to the right one.
const arch = (v,h,s = door.spring) => [[-h,v,0],...Array.from({ length:leaves+1 },(_,i) => { const a = PI-i*PI/leaves; return [h*cos(a),v,s+h*sin(a)]; }),[h,v,0]];
// Beyond the door the hall is bright. A fan of brass bars holds the glass.
export function glazing({ rod, quad, tri, bud }, y) {
  const { half, spring } = door, n = leaves;
  const pane = arch(y-2.0,half-.2), mid = [0,y-2.0,spring];
  for (let i=1;i<pane.length-2;i++) tri(mid,pane[i],pane[i+1],5);
  quad(pane[0],pane[1],pane[n+1],pane[n+2],5);
  for (let i=1;i<8;i++) { const a = i*PI/8; rod([.30*cos(a),y-1.96,spring+.30*sin(a)],[(half-.2)*cos(a),y-1.96,spring+(half-.2)*sin(a)],.014,0); }
  for (let i=0;i<10;i++) { const a = i*PI/10, b = (i+1)*PI/10; rod([.30*cos(a),y-1.96,spring+.30*sin(a)],[.30*cos(b),y-1.96,spring+.30*sin(b)],.014,0); }
  rod([-half+.2,y-1.96,spring],[half-.2,y-1.96,spring],.022,0);
  for (const u of [-.44,0,.44]) rod([u,y-1.96,0],[u,y-1.96,spring],u ? .012 : .022,0);
  for (const z of [.72,1.44]) rod([-half+.2,y-1.96,z],[half-.2,y-1.96,z],.012,0);
  for (const s of sides) bud(s*.09,y-1.90,1.05,.035,0);
}

export function doorway(room, { box, rod, quad, tri, bud }) {
  const { half, spring } = door, y = door.at(room), own = room!==6;
  const wide = own ? 2.25 : 1.42, rise = own ? 1.95 : 1.4, stone = own ? 1 : 2;
  const band = (a,b,m) => { for (let i=0;i<a.length-1;i++) quad(a[i],a[i+1],b[i+1],b[i],m); };
  // The wall it is cut into: a tall block with a stepped head.
  const edge = arch(y,half), out = edge.map(([u,v,z]) => { const k = max(Math.abs(u)/wide,(z-spring)/rise,1e-6); return z<=spring ? [Math.sign(u)*wide,v,z] : [u/k,v,spring+(z-spring)/k]; });
  band(edge,out,stone);
  if (!own) {
    band(out,out.map(([u,v,z]) => [u,v-.12,z]),stone);
    band(out.map(([u,v,z]) => [u,v+.02,z]),out.map(([u,v,z]) => [u*1.03,v+.02,z<=spring ? z : spring+(z-spring)*1.03]),0);
  } else for (const s of sides) box(s*2.0,y-.42,2.05,.5,.84,4.1,1);
  if (own) { box(0,y-.42,4.19,4.9,1.02,.18,1); box(0,y-.42,4.33,4.6,.9,.10,0); box(0,y-.42,4.47,4.2,.8,.20,1); }
  // Fluted shafts stand either side, on bases, under brass caps.
  if (own) for (const s of sides) {
    const x = s*1.72, at = (j,r,z) => [x+r*cos(j*tau/20),y+.24+r*sin(j*tau/20),z], flute = j => j%2 ? .165 : .195;
    for (let j=0;j<20;j++) quad(at(j,flute(j),.24),at(j+1,flute(j+1),.24),at(j+1,flute(j+1)*.88,3.62),at(j,flute(j)*.88,3.62),1);
    box(x,y+.24,.12,.52,.52,.24,1); box(x,y+.24,3.68,.42,.42,.12,0); box(x,y+.24,3.86,.52,.52,.24,1);
  }
  // Brass follows the opening, and a second, deeper arch frames the light.
  band(arch(y+.03,half),arch(y+.03,half+.075),0); band(arch(y+.03,half+.075),arch(y,half+.075),0); band(arch(y+.03,half),arch(y-.9,half),1);
  band(arch(y-.9,half),arch(y-.9,half-.14),1); band(arch(y-.9,half-.14),arch(y-1.9,half-.14),1); band(arch(y-1.9,half-.14),arch(y-1.9,half-.22),0);
  quad([-half,y+.05,.012],[half,y+.05,.012],[half,y-2.6,.012],[-half,y-2.6,.012],1);
  glazing({ rod, quad, tri, bud },y);
}

// Where each moving landmark turns (render-passes.js): the axis it stands on.
export const pivots = { 0:[0,2.4], 1:[6.7,4.6], 3:[3.5,16], 4:[0,4.7] };

// What the landmarks are turned from, over the workshop's own tools (rooms.js).
function fittings({ tri, limb }) {
  const lathe = (x,y,rows,m,around=20) => rows.slice(1).forEach(([r,z,own],i) => {
    const [q,w] = rows[i];
    for (let j=0;j<around;j++) {
      const at = (k,s,h) => [x+s*cos(k*tau/around),y+s*sin(k*tau/around),h];
      if (q) tri(at(j,q,w),at(j+1,q,w),at(j+1,r,z),own ?? m);
      if (r) tri(at(j,q,w),at(j+1,r,z),at(j,r,z),own ?? m);
    }
  });
  // A true ball, for the things a visitor looks at.
  const ball = (x,y,z,r,m,around=12) => { const steps = [.02,.13,.3,.5,.7,.87,.98]; limb(steps.map(t => [x,y,z-r*cos(t*PI)]),steps.map(t => r*sin(t*PI)),m,around); };
  return { lathe, ball };
}

function orrery({ rod, limb, curve, bead, lathe, ball }) {
  // An orrery hangs over the exhibit: each arm keeps its own year (phases .10 to .30).
  const [x,y] = pivots[0], z = 5.35;
  rod([x,y,z],[x,y,8.6],.045,0); ball(x,y,z,.25,5,16); lathe(x,y,[[.0,z+.62],[.12,z+.56],[.13,z+.34],[.0,z+.28]],0,12);
  [[.55,.06,1],[.86,.09,3],[1.24,.11,1],[1.78,.21,1],[2.36,.17,10]].forEach(([r,s,m],k) => {
    const w = .10+.05*k, a = k*2.4, h = z+.50-.045*k, u = cos(a), v = sin(a);
    limb([[x+.1*u,y+.1*v,h],[x+r*.6*u,y+r*.6*v,h],[x+r*u,y+r*v,h]],[.017,.014,.012],w,6);
    rod([x+r*u,y+r*v,h],[x+r*u,y+r*v,z],.009,w);
    ball(x+r*u,y+r*v,z,s,m+w);
    if (k===3) curve(28,t => { const b = t*tau; return [x+r*u+.34*cos(b),y+r*v+.34*sin(b),z+.10*cos(b+.6)]; },.016,w);
    if (k===2) bead(x+r*u+.19,y+r*v,z+.04,.03,1+w);
    curve(56,t => [x+r*cos(t*tau),y+r*sin(t*tau),z],.0055,0);
  });
}

function controlTower({ box, rod, limb, curve, quad, bead }) {
  // The control tower: a lit cab over the field, and a radar that never stops looking.
  const [x,y] = pivots[1], n = 10, h = 5.4, ring = (r,z) => j => [x+r*cos((j+.5)*tau/n),y+r*sin((j+.5)*tau/n),z];
  limb([[x,y,-.8],[x,y,2.2],[x,y,4.6],[x,y,h]],[.70,.52,.47,.78],2,12);
  for (let i=0;i<12;i++) for (const s of [0,PI/2,PI,-PI/2]) box(x+.50*cos(s+.2),y+.50*sin(s+.2),.3+i*.37,.07,.07,.13,4);
  const walls = [ring(.80,h),ring(.86,h+.27),ring(1.10,h+1.01),ring(1.18,h+1.07),ring(1.18,h+1.21),ring(.3,h+1.37)], skins = [0,4,2,0,2];
  for (let k=0;k<5;k++) for (let j=0;j<n;j++) quad(walls[k](j),walls[k](j+1),walls[k+1](j+1),walls[k+1](j),skins[k]);
  for (let j=0;j<n;j++) rod(walls[1](j),walls[2](j),.028,2);
  rod([x,y,h+1.35],[x,y,h+1.93],.05,0);
  for (let i=0;i<7;i++) { const u = -.72+i*.24, at = (a,k) => [x+a,y+.10*(1-(a/.84)**2)-.05,h+1.95+k]; quad(at(u-.12,0),at(u+.12,0),at(u+.12,.30),at(u-.12,.30),(i%2 ? 1 : 0)+.6); }
  rod([x-.84,y-.04,h+1.95],[x+.84,y-.04,h+1.95],.02,.6); rod([x,y,h+1.97],[x,y+.34,h+2.07],.014,.6);
  rod([x+.62,y,h+1.25],[x+.62,y,h+2.9],.014,1); bead(x+.62,y,h+2.92,.06,8);
  // A windsock across the field.
  rod([-6.1,.6,-.4],[-6.1,.6,2.9],.035,1); curve(16,t => [-6.1+.2*cos(t*tau),.62,2.75+.2*sin(t*tau)],.012,0);
  for (let k=0;k<5;k++) for (let j=0;j<10;j++) {
    const at = (i,a) => { const r = .20-.022*i; return [-6.1+.24*i+.05*i*i*.4,.62+r*cos(a*tau/10),2.75-.035*i*i+r*sin(a*tau/10)]; };
    quad(at(k,j),at(k,j+1),at(k+1,j+1),at(k+1,j),k%2 ? 18 : 27);
  }
}

function motorNeuron({ limb, bud, bead, ball }) {
  // The cell the grove belongs to: a body as large as a room, its arms reaching out over the trees.
  const x = 0, y = 9.4, z = 6.5;
  limb([1.12,1.02,.75,.35,-.1,-.5,-.78,-.92].map(v => [x+.10*sin(v*3),y+v,z]),[.12,.62,1.12,1.34,1.30,.98,.60,.52],3,20);
  ball(x-.03,y-.80,z,.50,8,18); ball(x+.06,y-1.20,z+.08,.17,5);
  for (let j=0;j<11;j++) {
    const a = j*tau/11+.2, u = cos(a), v = sin(a), far = 3.2+1.1*sin(j*2.7), bend = .5*sin(j*4.1);
    const at = t => [x+u*(.8+far*t)-v*bend*sin(t*PI),y+.3*sin(j*1.9)*t-.4*t,z+v*(.75+far*.78*t)+u*bend*sin(t*PI)+.25*sin(t*7.+j)];
    limb([0,.25,.5,.75,1].map(at),[.42,.21,.13,.085,.045],3,8);
    for (const s of sides) { const p = at(.62), q = at(1), r = [p[0]+(q[0]-p[0])*.9-v*s*.7,p[1]-.25,p[2]+(q[2]-p[2])*.9+u*s*.7]; limb([p,[(p[0]+r[0])/2+.06,(p[1]+r[1])/2,(p[2]+r[2])/2+.08],r],[.075,.045,.022],3,6); bud(...r,.06,5); }
    for (let k=0;k<4;k++) { const q = at(.2+k*.2), b = a+k*2.4; bead(q[0]+.16*cos(b),q[1]-.12,q[2]+.16*sin(b),.045,8); }
  }
}

function lighthouse({ box, rod, quad, bead, rock, lathe }) {
  // A lighthouse on its rock. The lens turns inside a cage of brass shades, so the lamp comes and goes.
  const [x,y] = pivots[3];
  rock(x,y,-.7,2.3,1.6,1.9,2); rock(x+1.9,y-.9,-.7,1.2,1.0,1.2,2); rock(x-1.5,y-1.0,-.9,.9,.8,1.0,2);
  lathe(x,y,[[.98,.9],[.95,1.1,1],[.88,1.9,19],[.81,2.7,18],[.74,3.5,19],[.68,4.3,18],[.64,4.8,19],[.86,4.88,2],[.86,4.98,0],[.62,4.98,2]],18,22);
  for (let j=0;j<16;j++) { const a = j*tau/16, b = (j+1)*tau/16; rod([x+.82*cos(a),y+.82*sin(a),4.98],[x+.82*cos(a),y+.82*sin(a),5.26],.012,2); rod([x+.82*cos(a),y+.82*sin(a),5.26],[x+.82*cos(b),y+.82*sin(b),5.26],.014,2); }
  lathe(x,y,[[.26,5.0],[.30,5.2],[.32,5.45],[.30,5.7],[.24,5.9]],5,14);
  for (let j=0;j<8;j++) { const a = j*tau/8; rod([x+.50*cos(a),y+.50*sin(a),4.98],[x+.50*cos(a),y+.50*sin(a),6.0],.018,2); }
  for (const s of [0,PI]) for (let j=0;j<5;j++) { const at = (k,h) => { const a = s+(k-2.5)*.34; return [x+.42*cos(a),y+.42*sin(a),h]; }; quad(at(j,5.0),at(j+1,5.0),at(j+1,5.95),at(j,5.95),.6); }
  lathe(x,y,[[.62,5.98],[.64,6.06],[.42,6.34],[.12,6.52],[.10,6.66],[0,6.72]],19,18); bead(x,y,6.8,.07,0);
  for (const [u,h] of [[-.2,1.7],[.1,2.9],[-.05,4.0]]) box(x+u,y-.90+.075*h,h,.18,.06,.34,4);
}

function vanes({ rod, quad, bead }) {
  // Vanes hung one below the next, each a little further round: a helix that seems to climb as it turns.
  const [x,y] = pivots[4], n = 34;
  rod([x,y,4.3],[x,y,9.0],.03,0);
  for (let i=0;i<n;i++) {
    const a = i*.24, z = 4.4+i*.105, r = .35+1.0*Math.sqrt(sin((i+.5)/n*PI)), c = cos(a), s = sin(a);
    for (const e of sides) {
      const at = (t,w) => [x+e*(c*t-s*w),y+e*(s*t+c*w),z+.05*w/.10];
      quad(at(.06,-.04),at(r,-.12),at(r,.12),at(.06,.04),(i%6 ? 18 : 27)+.6);
      bead(x+e*c*(r+.03),y+e*s*(r+.03),z,.034,.6);
    }
  }
}

function ant({ box, limb, bead }) {
  // The ant itself, in brass, as large as a dog, watching what it wrote.
  const x = 2.55, y = 2.3, base = 1.06, a = 2.05, c = cos(a), s = sin(a);
  const at = (u,v,w) => [x+1.25*(c*u-s*v),y+1.25*(s*u+c*v),base+1.25*w];
  box(x,y,base/2,1.02,1.02,base,2); box(x,y,base-.03,1.08,1.08,.05,0);
  limb([at(-.62,0,.34),at(-.52,0,.33),at(-.36,0,.33),at(-.20,0,.31),at(-.13,0,.29)],[.01,.12,.155,.10,.028],0,12);
  limb([at(-.13,0,.29),at(-.09,0,.32),at(-.05,0,.28)],[.028,.045,.022],0,9);
  limb([at(-.05,0,.28),at(.04,0,.30),at(.16,0,.32),at(.24,0,.33)],[.022,.075,.07,.03],0,11);
  limb([at(.23,0,.33),at(.30,0,.35),at(.40,0,.34),at(.48,0,.29)],[.03,.10,.095,.03],0,12);
  for (const e of sides) {
    bead(...at(.36,e*.092,.375),.036,4);
    limb([at(.47,e*.03,.28),at(.55,e*.06,.25),at(.56,e*.01,.22)],[.018,.014,.003],0,5);
    limb([at(.42,e*.04,.38),at(.52,e*.12,.55),at(.70,e*.15,.50),at(.80,e*.17,.42)],[.012,.010,.009,.006],0,5);
    [[.18,.42,.30],[.08,-.04,.36],[-.01,-.42,.42]].forEach(([u,reach,out]) => {
      limb([at(u,e*.05,.27),at(u+reach*.35,e*(.05+out*.55),.47),at(u+reach*.75,e*(.05+out),.10),at(u+reach,e*(.09+out),.005)],[.024,.018,.013,.006],0,6);
    });
  }
}

const landmarks = [orrery,controlTower,motorNeuron,lighthouse,vanes,ant];
export function landmark(id, tools) {
  landmarks[id]?.({ ...tools, ...fittings(tools) });
}
