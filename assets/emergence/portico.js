// The museum from outside: its plan and its stone. A flight of steps leads up from a court with two long pools to a portico of
// eight Corinthian columns. Behind it stand a drum ringed with columns and a copper dome, and a wing runs out on either side to
// a domed pavilion. Everything is measured in metres, with y running north, in through the door. facade.js draws it and
// forecourt.js says what a visitor does here. Its light is worked out beforehand (scripts/build/make-entrance.mjs).
const { sin, cos, PI, hypot, abs, min, max, floor, ceil, atan2, sqrt, acos } = Math;
const tau = 2*PI;

export const stone = 1, ashlar = 2, paving = 3, tread = 4, bronze = 5, gilt = 6, copper = 7, glass = 8, lamp = 9, water = 10, leaf = 11, lawn = 12,
  leftDoor = 13, rightDoor = 14, letters = 15, within = 16, dark = 17, relief = 18, lapis = 19;

// --- The plan ---
export const steps = { foot:-1.9, count:14, rise:.15, deep:.36, half:8.6 };
export const podium = steps.count*steps.rise, stairHead = steps.foot+steps.count*steps.deep;
export const door = { y:10.2, half:1.62, high:6.3, deep:.9 };
export const pools = { inner:5.1, outer:9.3, south:-25, north:-4.6, coping:.42, high:.20 };
export const court = { start:-37, stop:-29.5, south:-43, half:4.5 };
export const columns = [1.5,3.95,6.35,8.75].flatMap(x => [[-x,4.45],[x,4.45]]).concat([3.95,8.75].flatMap(x => [[-x,7.1],[x,7.1]]));
const posts = [-26.6,-3].flatMap(y => [[-4.55,y],[4.55,y]]).concat([-20.5,-9.5].flatMap(y => [[-10.4,y],[10.4,y]]));
const trees = [-28.4,-24,-19.6,-15.2,-10.8,-6.4].flatMap(y => [[-13.2,y],[13.2,y]]);
// The drum's columns stand at foot, and the dome springs from above their heads.
export const drum = { x:0, y:22.5, r:10.2, foot:19.4, head:25.4, crown:39.5 };

// How high the ground is where somebody stands: up the steps, and level on either side of them.
export const groundAt = (x, y) => podium*max(0,min(1,(y-steps.foot)/(stairHead-steps.foot)));
const near = (list, x, y, r) => list.some(([u,v]) => hypot(x-u,y-v) < r);
// Where one can walk: the court between the pools and round their south end, the steps, and the portico up to the doors.
export function entrancePath(x, y) {
  const a = abs(x);
  if (y < steps.foot) return y > court.south && !near(posts,x,y,.55) && (y < pools.south-.75 ? a < 11.4 : a < court.half || y > pools.north+.75 && a < steps.half-.5);
  if (y < stairHead) return a < steps.half-.35;
  if (y < door.y-.45) return a < 9.1 && !near(columns,x,y,.86);
  return a < door.half-.4 && y < door.y+2.6;
}
// The way in from anywhere: to the middle of the court, and straight up the steps.
export function entranceWay(x, y, u, v) {
  const straight = (a, b, c, d) => Array.from({ length:41 },(_,k) => k/40).every(t => entrancePath(a+(c-a)*t,b+(d-b)*t));
  if (straight(x,y,u,v)) return [[u,v]];
  const spots = [[0,y],[0,v],[0,-28],[0,-3.3],[0,3.4],[0,6],[x,-28],[u,-28],[x,-3.3],[u,-3.3],[x,5.8],[u,5.8],[x,8.8],[u,8.8]].filter(p => entrancePath(...p));
  const nodes = [[x,y],...spots,[u,v]], end = nodes.length-1, far = nodes.map((_,k) => k ? Infinity : 0), from = [], left = new Set(nodes.keys());
  while (left.size) {
    const k = [...left].reduce((a,b) => far[b] < far[a] ? b : a);
    left.delete(k);
    for (const j of left) {
      const long = far[k]+hypot(nodes[j][0]-nodes[k][0],nodes[j][1]-nodes[k][1]);
      if (long < far[j] && straight(...nodes[k],...nodes[j])) { far[j] = long; from[j] = k; }
    }
  }
  const way = [];
  for (let k=end;k;k=from[k]) { if (k===undefined) return [[u,v]]; way.unshift(nodes[k]); }
  return way;
}
// Whether a line of sight from an eye ends at the doors.
export function onDoors([x,y,z], [dx,dy,dz]) {
  if (dy <= 0) return false;
  const t = (door.y-y)/dy, u = x+dx*t, h = z+dz*t-podium;
  return abs(u) < door.half+.5 && h > -.2 && h < door.high+.9;
}

// --- The stone ---
// A mesh of shared corners. Every corner keeps its own light, so whatever is broad is cut into pieces.
function mason() {
  const at = [], normal = [], material = [], index = [];
  const corner = (p, n, m) => { at.push(...p); normal.push(...n); material.push(m); return at.length/3-1; };
  // A net of rows of corners. closed: the last column joins the first.
  function net(rows, m, normals, closed = false) {
    const wide = rows[0].length, first = at.length/3;
    rows.forEach((row,j) => row.forEach((p,i) => corner(p,normals(j,i),m)));
    for (let j=0;j<rows.length-1;j++) for (let i=0;i<wide-(closed ? 0 : 1);i++) {
      const a = first+j*wide+i, b = first+j*wide+(i+1)%wide;
      index.push(a,b,b+wide,a,b+wide,a+wide);
    }
  }
  // A flat piece: a corner, its two sides, which way it faces, and how large a part of it may be.
  function slab(p, u, v, n, m, cell = .9) {
    const a = max(1,ceil(hypot(...u)/cell-1e-6)), b = max(1,ceil(hypot(...v)/cell-1e-6));
    net(Array.from({ length:b+1 },(_,j) => Array.from({ length:a+1 },(_,i) => p.map((c,k) => c+u[k]*i/a+v[k]*j/b))),m,() => n);
  }
  // A block between two corners. sides: which faces it needs, of west, east, south, north, below and top.
  function block([x0,y0,z0], [x1,y1,z1], m, cell = .9, sides = "wesnt") {
    const X = x1-x0, Y = y1-y0, Z = z1-z0;
    if (sides.includes("w")) slab([x0,y0,z0],[0,Y,0],[0,0,Z],[-1,0,0],m,cell);
    if (sides.includes("e")) slab([x1,y0,z0],[0,Y,0],[0,0,Z],[1,0,0],m,cell);
    if (sides.includes("s")) slab([x0,y0,z0],[X,0,0],[0,0,Z],[0,-1,0],m,cell);
    if (sides.includes("n")) slab([x0,y1,z0],[X,0,0],[0,0,Z],[0,1,0],m,cell);
    if (sides.includes("t")) slab([x0,y0,z1],[X,0,0],[0,Y,0],[0,0,1],m,cell);
    if (sides.includes("b")) slab([x0,y0,z0],[X,0,0],[0,Y,0],[0,0,-1],m,cell);
  }
  // The faces of a profile, each with the way it looks. A bend sharper than 40 degrees is an edge, a softer one is round.
  function faced(profile) {
    const ways = profile.slice(1).map(([r,z],i) => { const a = r-profile[i][0], b = z-profile[i][1], l = hypot(a,b) || 1; return [b/l,-a/l]; }), out = [];
    ways.forEach((way,i) => {
      const with_ = other => { if (!other || way[0]*other[0]+way[1]*other[1] < .76) return way; const s = [way[0]+other[0],way[1]+other[1]], l = hypot(...s); return s.map(c => c/l); };
      out.push([[...profile[i],...with_(ways[i-1])],[...profile[i+1],...with_(ways[i+1])]]);
    });
    return out;
  }
  // Something turned about an upright axis from a profile of [radius, height].
  function turned(x, y, profile, count, m, from = 0, to = tau) {
    const whole = to-from > tau-.001, n = whole ? count : count+1;
    for (const [[r,z,a,b],[s,w,c,d]] of faced(profile)) {
      const turn = i => from+(to-from)*i/count;
      net([[r,z,a,b],[s,w,c,d]].map(([r_,z_]) => Array.from({ length:n },(_,i) => [x+r_*sin(turn(i)),y+r_*cos(turn(i)),z_])),m,(j,i) => { const [p,q] = j ? [c,d] : [a,b]; return [p*sin(turn(i)),p*cos(turn(i)),q]; },whole);
    }
  }
  // A moulding, or a whole wall, carried round a plan of straight walls. The profile is [how far out, height]. Going round with
  // the building on the left, out is to the right.
  function carried(plan, profile, m, closed = true, cell = .9) {
    const n = plan.length, last = closed ? n : n-1, edge = i => { const [a,b] = plan[(i+n)%n], [c,d] = plan[(i+1)%n], l = hypot(c-a,d-b); return [(d-b)/l,-(c-a)/l]; };
    // How far a corner moves when both walls that meet there move out by one.
    const mitre = i => {
      const e = closed || i > 0 ? edge(i-1) : edge(i), f = closed || i < n-1 ? edge(i) : edge(i-1), k = 1+e[0]*f[0]+e[1]*f[1];
      return [(e[0]+f[0])/k,(e[1]+f[1])/k];
    };
    for (let i=0;i<last;i++) {
      const [a,b] = plan[i], [c,d] = plan[(i+1)%n], s = mitre(i), t = mitre((i+1)%n), [u,v] = edge(i), parts = max(1,ceil(hypot(c-a,d-b)/cell-1e-6));
      for (const [[r,z,p,q],[r2,z2,p2,q2]] of faced(profile)) {
        const tall = max(1,ceil(hypot(r2-r,z2-z)/cell-1e-6));
        net(Array.from({ length:tall+1 },(_,j) => Array.from({ length:parts+1 },(_,k) => {
          const h = j/tall, w = k/parts, o = r+(r2-r)*h;
          return [(a+s[0]*o)*(1-w)+(c+t[0]*o)*w,(b+s[1]*o)*(1-w)+(d+t[1]*o)*w,z+(z2-z)*h];
        })),m,j => { const h = j/tall; return [u*(p+(p2-p)*h),v*(p+(p2-p)*h),q+(q2-q)*h]; });
      }
    }
  }
  // A round bar along a line of points.
  function bar(points, r, count, m, closed = false) {
    const n = points.length, rows = [], ways = [];
    points.forEach((p,i) => {
      const a = points[closed ? (i-1+n)%n : max(0,i-1)], b = points[closed ? (i+1)%n : min(n-1,i+1)], d = p.map((_,k) => b[k]-a[k]), l = hypot(...d) || 1, t = d.map(c => c/l);
      const u = abs(t[2]) > .9 ? [1,0,0] : [0,0,1], v = [t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]], k = hypot(...v), e = v.map(c => c/k), f = [t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]];
      const wide = typeof r==="function" ? r(i/(n-1)) : r, round = Array.from({ length:count },(_,j) => { const h = j*tau/count; return e.map((c,q) => c*cos(h)+f[q]*sin(h)); });
      ways.push(round); rows.push(round.map(o => p.map((c,q) => c+o[q]*wide)));
    });
    if (closed) { rows.push(rows[0]); ways.push(ways[0]); }
    net(rows,m,(j,i) => ways[j][i],true);
  }
  const ball = (x, y, z, r, m, count = 14) => turned(x,y,Array.from({ length:count/2+1 },(_,i) => { const a = -PI/2+i*PI/(count/2); return [r*cos(a),z+r*sin(a)]; }),count,m);
  const hoop = (x, y, z, r, wide, m, tilt = [0,0], count = 40) => bar(Array.from({ length:count },(_,i) => {
    const a = i*tau/count, u = r*cos(a), v = r*sin(a), [p,q] = tilt, w = v*cos(p), h = v*sin(p);
    return [x+u*cos(q)-h*sin(q),y+w,z+u*sin(q)+h*cos(q)];
  }),wide,6,m,true);
  return { at, normal, material, index, corner, net, slab, block, turned, carried, bar, ball, hoop };
}

// A Corinthian column: how thick it is at the foot, and how high. detail 1 cuts its flutes and leaves.
function column({ turned, net, bar, block, slab }, x, y, foot, r, high, detail) {
  const round = detail ? 28 : 12, base = r*1.0, cap = r*2.3, top = foot+high;
  if (detail) block([x-r*1.42,y-r*1.42,foot],[x+r*1.42,y+r*1.42,foot+r*.30],stone,.7);
  const torus = (out, z, h) => [0,1,2,3,4].map(k => [out-h*.5+h*.5*sin(k*PI/4)*1,z+h*(1-cos(k*PI/4))/2]);
  turned(x,y,detail ? [...torus(r*1.40,foot+r*.30,r*.30),[r*1.20,foot+r*.62],[r*1.14,foot+r*.72],[r*1.20,foot+r*.80],...torus(r*1.26,foot+r*.80,r*.18),[r*1.04,foot+base]] : [[r*1.35,foot],[r*1.35,foot+r*.5],[r*1.05,foot+base]],round,stone);
  // The shaft swells a little on its way up, and thins toward the top.
  const flutes = 20, across = detail ? 4 : 1, n = detail ? flutes*across : 12, rows = detail ? 11 : 3, low = foot+base, tall = top-cap-low;
  const width = t => r*(1-.155*t**1.9);
  const cut = i => detail ? [0,.052,.075,.052][i%across] : 0, tip = i => detail ? [0,-.62,0,.62][i%across] : 0;
  net(Array.from({ length:rows },(_,j) => Array.from({ length:n },(_,i) => {
    const t = j/(rows-1), a = i*tau/n, end = detail ? min(1,min(t,1-t)*26) : 1, w = width(t)*(1-cut(i)*end*1.35);
    return [x+w*sin(a),y+w*cos(a),low+tall*t];
  })),stone,(j,i) => { const a = i*tau/n+tip(i); return [sin(a),cos(a),0]; },true);
  // The capital: a bell in two rows of leaves, a scroll at each corner, and a slab hollowed on its four sides.
  const z = top-cap, s = width(1), bell = [[s*1.12,z],[s*1.12,z+r*.10],[s*1.0,z+r*.12],[s*1.02,z+cap*.5],[s*1.22,z+cap*.78],[s*1.42,z+cap*.86]];
  turned(x,y,bell,detail ? 20 : 10,stone);
  if (detail) {
    for (const [row,count,tallLeaf,out] of [[0,8,.44,.34],[1,8,.70,.40]]) for (let k=0;k<count;k++) {
      const a = (k+row*.5)*tau/count, half = tau/count*.44, spine = 6;
      net(Array.from({ length:spine },(_,j) => { const t = j/(spine-1), curl = t**3, h = z+r*.12+cap*tallLeaf*(t-.14*curl*curl), w = s*(1.05+.10*t+out*curl), broad = half*(1-.62*t*t)*(j%2 ? 1 : .86);
        return [-1,0,1].map(i => [x+(w-(i ? .05*r : 0))*sin(a+i*broad),y+(w-(i ? .05*r : 0))*cos(a+i*broad),h]); }),stone,
      (j,i) => { const t = j/(spine-1), b = a+(i-1)*.5, up = -.55*t*t; return [sin(b)*sqrt(1-up*up),cos(b)*sqrt(1-up*up),up]; });
    }
    for (let k=0;k<4;k++) {
      const a = PI/4+k*PI/2, u = sin(a), v = cos(a);
      bar(Array.from({ length:15 },(_,i) => { const t = i/14, b = 4.6*t, q = r*.30*(1-t)*(t > .25 ? 1 : 1), far = s*1.18+r*.42*min(1,t*3); return [x+(far-q*sin(b)*.9)*u,y+(far-q*sin(b)*.9)*v,z+cap*.72+r*.12+q*cos(b)-r*.10*(1-t)]; }),t => r*(.085-.03*t),5,stone);
      const c = k*PI/2, e = sin(c), f = cos(c);
      turned(x+e*s*1.42,y+f*s*1.42,[[0,z+cap*.88],[r*.13,z+cap*.91],[r*.16,z+cap*.955],[r*.10,z+cap],[0,z+cap]],8,stone);
    }
  }
  const w = r*1.42, h = cap*.86, sag = r*.20, edge = 6, ring = [];
  for (let k=0;k<4;k++) for (let i=0;i<edge;i++) { const t = i/edge*2-1, d = w-sag*(1-t*t), c = k*PI/2; ring.push([x+d*sin(c)+t*w*cos(c),y+d*cos(c)-t*w*sin(c)]); }
  net([ring.map(([a,b]) => [a,b,z+h]),ring.map(([a,b]) => [a,b,top])],stone,(_,i) => { const [a,b] = ring[i], l = hypot(a-x,b-y); return [(a-x)/l,(b-y)/l,0]; },true);
}

// An arched window: warm glass behind a moulded frame. It faces the way that turn says, from a point on the wall at its foot.
function window_({ corner, index, net }, x, y, z, turn, half, spring, frame = .22, keyed = true) {
  const u = [cos(turn),-sin(turn)], o = [sin(turn),cos(turn)], n = 12;
  const at = (a, h, out) => [x+u[0]*a+o[0]*out,y+u[1]*a+o[1]*out,z+h];
  const line = wide => [[-half-wide,0],...Array.from({ length:n+1 },(_,i) => { const a = PI-i*PI/n; return [(half+wide)*cos(a),spring+(half+wide)*sin(a)]; }),[half+wide,0]];
  const inner = line(0), first = corner(at(0,spring*.5,.03),[...o,0],glass);
  inner.forEach(([a,h]) => corner(at(a,h,.03),[...o,0],glass));
  for (let i=0;i<inner.length;i++) index.push(first,first+1+i,first+1+(i+1)%inner.length);
  // The frame, from the glass out to the wall.
  const lines = [[0,.03],[0,.16],[frame*.35,.22],[frame*.62,.17],[frame,.17],[frame,0]].map(([wide,out]) => ({ points:line(wide), out }));
  for (let j=0;j<lines.length-1;j++) {
    const [a,b] = [lines[j],lines[j+1]], rise = b.out-a.out, wide = [0,frame*.35,frame*.27,frame*.38,0][j], l = hypot(rise,wide) || 1;
    net([a,b].map(({ points, out }) => points.map(([p,h]) => at(p,h,out))),stone,(_,i) => {
      const c = i===0 || i===1 ? [-1,0] : i>=n+1 ? [1,0] : [cos(PI-(i-1)*PI/n),sin(PI-(i-1)*PI/n)], side = -rise/l, face = wide/l || 0;
      return [u[0]*c[0]*side*-1+o[0]*face,u[1]*c[0]*side*-1+o[1]*face,c[1]*side*-1];
    });
  }
  if (keyed) {
    // A keystone, and a sill on two brackets.
    const key = (a, b, c, d) => net([[at(-a,spring+half-.02,c),at(a,spring+half-.02,c)],[at(-b,spring+half+frame*1.7,d),at(b,spring+half+frame*1.7,d)]],stone,() => [...o,0]);
    key(frame*.34,frame*.52,.26,.32);
    net([[at(-half-frame*1.4,-.02,.34),at(half+frame*1.4,-.02,.34)],[at(-half-frame*1.4,-.02,0),at(half+frame*1.4,-.02,0)]],stone,() => [0,0,1]);
    net([[at(-half-frame*1.4,-.22,.30),at(half+frame*1.4,-.22,.30)],[at(-half-frame*1.4,-.02,.34),at(half+frame*1.4,-.02,.34)]],stone,() => [...o,0]);
  }
}

// The entablature: architrave in two bands, frieze, and a cornice. low is where it starts and high how tall it is.
const crowned = (low, high, out = 1) => { const h = k => low+high*k; return [[0,h(0)],[0,h(.14)],[.05*out,h(.14)],[.05*out,h(.29)],[.12*out,h(.32)],[.02*out,h(.34)],[.02*out,h(.66)],[.14*out,h(.70)],[.14*out,h(.76)],[.62*out,h(.79)],[.62*out,h(.88)],[.72*out,h(.92)],[.80*out,h(.99)],[.80*out,h(1)],[0,h(1.03)]]; };
const rect = (x0, y0, x1, y1) => [[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
// Small blocks under a cornice, along a straight line that faces south, west or east.
function dentils({ block }, from, to, y, z, size = .15) {
  const n = floor((to-from)/(size*1.75)+1e-6), gap = (to-from)/n;
  for (let i=0;i<n;i++) block([from+gap*(i+.2),y-size*1.25,z],[from+gap*(i+.2)+size,y,z+size*1.15],stone,1,"wesb");
}

// The path of the Lorenz equations, as the relief in the gable: two wings about their still points.
export function butterfly(count = 1900) {
  let x = -7.2, y = -7.9, z = 25;
  const out = [];
  for (let i=-3600;i<count;i++) {
    for (let k=0;k<2;k++) { const h = .0032, dx = 10*(y-x), dy = x*(28-z)-y, dz = x*y-8/3*z, a = x+h/2*dx, b = y+h/2*dy, c = z+h/2*dz; x += h*10*(b-a); y += h*(a*(28-c)-b); z += h*(a*b-8/3*c); }
    if (i>=0) out.push([x/20,(z-25)/25,y/27]);
  }
  return out;
}

const ceiling = 10.7, high = 2.0, eaves = ceiling+high, half = 9.45, front = 3.72;
function portico(kit) {
  const { slab, block, carried, net } = kit, wall = door.y;
  for (const [x,y] of columns) column(kit,x,y,podium,.50,ceiling-podium,1);
  // Flat columns answer them on the wall behind.
  for (const x of [-8.75,-3.95,3.95,8.75]) {
    block([x-.46,wall-.16,podium],[x+.46,wall,ceiling-1.0],stone,.6,"wes");
    block([x-.60,wall-.26,podium],[x+.60,wall,podium+.42],stone,.6,"west");
    net([[[x-.46,wall-.17,ceiling-1.05],[x+.46,wall-.17,ceiling-1.05]],[[x-.70,wall-.34,ceiling],[x+.70,wall-.34,ceiling]]],stone,() => [0,-.96,-.2]);
  }
  carried([[-half,wall],[-half,front],[half,front],[half,wall]],crowned(ceiling,high),stone,false,.7);
  slab([-half,front,ceiling],[2*half,0,0],[0,.95,0],[0,0,-1],stone,.6);
  // A coffered ceiling hangs between the beams.
  slab([-half,front+.95,ceiling+.75],[2*half,0,0],[0,wall-front-.95,0],[0,0,-1],dark,.6);
  slab([-half,front+.95,ceiling],[2*half,0,0],[0,0,.75],[0,1,0],stone,.8);
  for (let i=0;i<=8;i++) block([-half+i*2*half/8-.14,front+.95,ceiling+.16],[-half+i*2*half/8+.14,wall,ceiling+.75],stone,.8,"web");
  for (const y of [6.3,8.3]) block([-half,y-.13,ceiling+.16],[half,y+.13,ceiling+.75],stone,.8,"snb");
  dentils(kit,-half-.1,half+.1,front-.14,eaves-.60);
  // The name, along the frieze.
  slab([-8.4,front-.035,ceiling+high*.35],[16.8,0,0],[0,0,high*.30],[0,-1,0],letters,.7);
  gable(kit);
  lanterns(kit);
}

function gable({ bar, ball, turned, net, hoop }) {
  // Its face is set back, and a cornice climbs both sides of it.
  const rise = 3.55, wide = half+.80, tympan = front+.12, slope = atan2(rise,wide), n = 14;
  net(Array.from({ length:6 },(_,j) => Array.from({ length:2*n+1 },(_,i) => { const t = i/n-1, top = rise*(1-abs(t))*.93; return [t*wide*.97,tympan,eaves+.02+top*j/5]; })),lapis,() => [0,-1,0]);
  for (const s of [-1,1]) {
    const from = [s*(wide+.06),eaves], to = [0,eaves+rise+.02], shape = [[.10,.02,0],[-.52,.02,-.30],[-.52,.16,-.30],[-.66,.22,-.30],[-.76,.40,-.30],[-.76,.44,-.30],[8.2,.44,0]];
    const u = [(to[0]-from[0])/hypot(to[0]-from[0],rise),rise/hypot(to[0]-from[0],rise)], up = [-u[1]*Math.sign(u[0]),abs(u[0])];
    for (let k=0;k<shape.length-1;k++) {
      const [a,b] = [shape[k],shape[k+1]], d = [b[0]-a[0],b[1]-a[1]], l = hypot(...d), face = [-d[1]/l,d[0]/l].map((c,i) => i ? c : c), parts = 16, deep = k===shape.length-2 ? 8 : 1;
      const m = k===shape.length-2 ? copper : stone, sign = k===0 ? -1 : 1;
      net(Array.from({ length:deep+1 },(_,j) => Array.from({ length:parts+1 },(_,i) => { const t = i/parts, o = a[0]+d[0]*j/deep, h = a[1]+d[1]*j/deep; return [from[0]+(to[0]-from[0])*t+up[0]*h,front+o,from[1]+rise*t+up[1]*h]; })),m,
        () => k===0 ? [-up[0],0,-up[1]] : k===shape.length-2 ? [up[0],0,up[1]] : [up[0]*face[1]*sign,face[0],up[1]*face[1]*sign]);
    }
  }
  // In the gable, the butterfly of the Eternal Return: gilded bronze before a disc of rays.
  const flight = butterfly();
  bar(flight.map(([a,h,d]) => [a*4.6,tympan-.17+d*.09,eaves+1.16+h*.98]),.030,4,relief);
  hoop(0,tympan-.10,eaves+1.32,1.36,.060,gilt,[PI/2,0],56);
  for (let i=0;i<=24;i++) { const a = PI*i/24, r = i%2 ? 1.56 : 1.80, k = max(0,cos(a)), top = p => rise*.90*(1-abs(p)/wide); const e = [r*cos(a),1.32+r*sin(a)]; if (e[1] < top(e[0])-.12) bar([[1.42*cos(a),tympan-.07,eaves+1.32+1.42*sin(a)],[e[0],tympan-.06,eaves+e[1]]],.030,5,gilt); }
  // Bronze ornaments stand on its three corners.
  const crest = eaves+rise+.42;
  turned(0,front-.1,[[.42,crest],[.42,crest+.22],[.26,crest+.30],[.20,crest+.52]],12,stone);
  for (const [p,q] of [[0,0],[PI/2,0],[PI/2,PI/2],[PI/2,.6]]) hoop(0,front-.1,crest+1.08,.54,.028,gilt,[p,q],32);
  ball(0,front-.1,crest+1.08,.15,gilt,10);
  for (const s of [-1,1]) {
    turned(s*wide*.985,front-.1,[[.34,eaves+.42],[.34,eaves+.60],[.20,eaves+.66],[.16,eaves+.80],[.34,eaves+1.02],[.40,eaves+1.24],[.26,eaves+1.40],[.10,eaves+1.50],[0,eaves+1.72]],12,gilt);
  }
}

// The lanterns that hang in the portico.
function lanterns({ bar, turned }) {
  for (const x of [-6.35,-2.72,2.72,6.35]) {
    bar([[x,7.0,ceiling+.7],[x,7.0,8.95]],.022,5,bronze);
    turned(x,7.0,[[0,8.95],[.20,8.86],[.30,8.70],[.05,8.68]].reverse(),8,bronze);
    turned(x,7.0,[[.22,7.92],[.27,8.10],[.27,8.55],[.23,8.68]],8,lamp);
    turned(x,7.0,[[0,7.66],[.06,7.72],[.10,7.80],[.26,7.90],[.26,7.95],[.05,7.95]],8,bronze);
    for (let k=0;k<8;k++) { const a = (k+.5)*tau/8; bar([[x+.275*sin(a),7+.275*cos(a),7.92],[x+.285*sin(a),7+.285*cos(a),8.68]],.012,4,bronze); }
  }
}

function doorway(kit) {
  const { slab, block, net, bar, turned, ball } = kit, y = door.y, w = door.half, top = podium+door.high, wallTop = 10.7;
  // The wall round the opening, and the depth of it.
  for (const s of [-1,1]) {
    slab(s<0 ? [-9.6,y,podium] : [w,y,podium],[9.6-w,0,0],[0,0,wallTop+.75-podium],[0,-1,0],ashlar,.42);
    slab([s*w,y,podium],[0,door.deep,0],[0,0,door.high],[-s,0,0],stone,.45);
    block([s<0 ? -w-.42 : w,y-.14,podium],[s<0 ? -w : w+.42,y,top+.42],stone,.4,"wes");
    block([s<0 ? -w-.30 : w+.12,y-.20,podium],[s<0 ? -w-.12 : w+.30,y,top+.30],stone,.4,"wes");
    // Scrolled brackets hold the cornice over it.
    bar(Array.from({ length:16 },(_,i) => { const t = i/15; return [s*(w+.62),y-.10-.34*(1-t)**.7-.05*sin(t*9),top+.95-1.15*t]; }),t => .13-.06*t,6,stone);
    window_(kit,s*6.35,y,podium+1.35,PI,.82,2.75,.26);
    window_(kit,s*6.35,y,podium+6.0,PI,.62,.62,.2,false);
  }
  slab([-w,y,top],[2*w,0,0],[0,0,wallTop+.75-top],[0,-1,0],ashlar,.42);
  slab([-w,y,top],[2*w,0,0],[0,door.deep,0],[0,0,-1],stone,.45);
  block([-w-.42,y-.14,top],[w+.42,y,top+.42],stone,.4,"wesb");
  block([-w-.55,y-.12,top+.42],[w+.55,y,top+.95],stone,.4,"wes");
  block([-w-.95,y-.62,top+.95],[w+.95,y,top+1.10],stone,.4,"westb");
  block([-w-1.02,y-.70,top+1.10],[w+1.02,y,top+1.22],stone,.4,"westb");
  bar([[-w-.4,y-.16,top+.68],[-.8,y-.16,top+.68]],.03,5,gilt); bar([[w+.4,y-.16,top+.68],[.8,y-.16,top+.68]],.03,5,gilt);
  kit.hoop(0,y-.17,top+.68,.20,.028,gilt,[PI/2,0],20); ball(0,y-.17,top+.68,.08,gilt,8);
  slab([-w,y,podium],[2*w,0,0],[0,door.deep+.02,0],[0,0,1],paving,.4);
  // What is seen through the open doors is the hall itself (facade.js).
  slab([-w,y+door.deep+.02,podium],[2*w,0,0],[0,0,door.high],[0,-1,0],within,1.2);
  // Two leaves of bronze, each with ten panels, studs and a ring to pull.
  const face = y+.42;
  for (const [s,m] of [[-1,leftDoor],[1,rightDoor]]) {
    const x0 = s<0 ? -w+.01 : .012, wide = w-.022, piece = (a,b,z0,z1,out,sides) => block([x0+a,face-out,podium+z0],[x0+b,face,podium+z1],m,.6,sides);
    piece(0,wide,.02,door.high-.02,.0,"s"); slab([x0,face+.10,podium],[wide,0,0],[0,0,door.high-.02],[0,1,0],m,.6);
    slab([s<0 ? x0+wide : x0,face,podium],[0,.10,0],[0,0,door.high-.02],[-s,0,0],m,.9);
    const rows = 5, cols = 2, edge = .13, gapX = (wide-edge)/cols, gapZ = (door.high-.04-edge)/rows;
    for (let i=0;i<=cols;i++) piece(i*gapX,i*gapX+edge,.02,door.high-.02,.075,"wes");
    for (let j=0;j<=rows;j++) piece(0,wide,.02+j*gapZ,.02+j*gapZ+edge,.072,"stb");
    for (let i=0;i<cols;i++) for (let j=0;j<rows;j++) {
      const a = x0+i*gapX+edge, b = x0+(i+1)*gapX, c = podium+.02+j*gapZ+edge, d = podium+.02+(j+1)*gapZ, cx = (a+b)/2, cz = (c+d)/2, r = (b-a)*.30;
      // In each panel a rosette: a raised ring about a boss.
      const around = 24, profile = [[1,0],[.97,.030],[.88,.042],[.79,.030],[.74,.008],[.52,.010],[.46,.034],[.30,.058],[.13,.070],[0,.073]];
      net(profile.map(([k,o]) => Array.from({ length:around },(_,l) => { const t = l*tau/around, w = r*k*(k < .6 && k > .2 ? 1+.16*cos(6*t) : 1); return [cx+w*cos(t),face-o,cz+w*sin(t)]; })),m,(l,k) => {
        const [p,q] = [profile[max(0,l-1)],profile[min(profile.length-1,l+1)]], t = k*tau/around, out = -(p[1]-q[1])*1, along = (p[0]-q[0])*r, e = hypot(out,along) || 1; return [out/e*cos(t),-along/e,out/e*sin(t)]; },true);
    }
    for (let i=0;i<=cols;i++) for (let j=0;j<=rows;j++) { const p = x0+min(wide-edge/2,i*gapX+edge/2), q = podium+.02+j*gapZ+edge/2; net([[.045,.075],[.032,.10],[0,.115]].map(([r,o]) => Array.from({ length:6 },(_,k) => [p+r*cos(k*tau/6),face-o,q+r*sin(k*tau/6)])),m,(l,k) => { const e = [.9,.6,0][l]; return [e*cos(k*tau/6),-sqrt(1-e*e),e*sin(k*tau/6)]; },true); }
    const hx = s*.24, hz = podium+1.12;
    bar(Array.from({ length:18 },(_,k) => [hx+.13*cos(k*tau/18),face-.15,hz-.12+.13*sin(k*tau/18)]),.026,6,m,true);
  }
}

function court_(kit) {
  paved(kit); grounds(kit); planting(kit); posted(kit); stairs(kit);
}

function paved({ slab }) {
  const { inner, outer, south, north, coping } = pools;
  // The court's floor, in finer pieces where the lamps' light falls.
  const xs = [-46,-38,-30,-24,-19,-15.4,-12,-outer-coping,-inner+coping,inner-coping,outer+coping,12,15.4,19,24,30,38,46], ys = [-50,-44,-38,-34,-30,south-coping,north+coping,steps.foot];
  for (let i=0;i<xs.length-1;i++) for (let j=0;j<ys.length-1;j++) {
    const under = j===5 && (i===7 || i===9), far = max(abs(xs[i]),abs(xs[i+1])) > 16, m = max(abs(xs[i]),abs(xs[i+1])) > 12.1 && j>2 ? lawn : paving;
    if (!under) slab([xs[i],ys[j],0],[xs[i+1]-xs[i],0,0],[0,ys[j+1]-ys[j],0],[0,0,1],m,far ? 3 : .62);
  }
}

function grounds({ slab, block, turned, carried }) {
  const { inner, outer, south, north, coping, high } = pools;
  for (const s of [-1,1]) {
    slab([s<0 ? -46 : 12,steps.foot,0],[34,0,0],[0,14,0],[0,0,1],lawn,1.8);
    slab([s<0 ? -12 : 10.05,steps.foot,0],[1.95,0,0],[0,14,0],[0,0,1],lawn,.8);
    // A long pool with a low rim.
    const [a,b] = s<0 ? [-outer,-inner] : [inner,outer];
    slab([a-.02,south-.02,-.16],[b-a+.04,0,0],[0,north-south+.04,0],[0,0,1],water,.8);
    const rim = [[coping,0],[coping,high-.05],[coping-.04,high],[.04,high],[0,high-.05],[0,-.2]];
    carried(rect(a,south,b,north),rim,stone,true,.6);
    for (let k=0;k<6;k++) { const y = south+2.2+k*(north-south-4.4)/5; turned((a+b)/2,y,[[.30,-.16],[.24,-.02],[.10,.04],[.07,.12],[.10,.16],[.04,.17]],10,bronze); }
    // A clipped hedge beside it.
    block([s<0 ? -12.0 : 11.2,south-1.4,0],[s<0 ? -11.2 : 12.0,north+.6,.86],leaf,.5);
  }
}

function planting({ turned, net }) {
  for (const [x,y] of trees) {
    turned(x,y,[[.13,0],[.12,.7]],7,bronze);
    const h = 6.6+.9*sin(x*3.1+y*1.7), n = 16, m = 26, wide = t => 1.02*sin(PI*min(1,t*1.02+.035)**.60)**.82;
    net(Array.from({ length:n+1 },(_,j) => Array.from({ length:m },(_,i) => { const t = j/n, a = i*tau/m, r = wide(t)*(1+.055*sin(5*a+j*1.3+x)+.045*sin(9*a-j*2.1+y)); return [x+r*sin(a),y+r*cos(a),.42+h*t]; })),leaf,(j,i) => { const a = i*tau/m, u = j/n > .8 ? .5 : j<2 ? -.5 : .12; return [sin(a)*sqrt(1-u*u),cos(a)*sqrt(1-u*u),u]; },true);
    turned(x,y,[[.62,0],[.70,.10],[.70,.16],[.55,.18]],14,stone);
  }
}

// Lamp posts of three globes.
function posted({ block, turned, bar, ball }) {
  for (const [x,y] of posts) {
    block([x-.30,y-.30,0],[x+.30,y+.30,.30],stone,.4);
    turned(x,y,[[.24,.30],[.24,.38],[.15,.46],[.11,.80],[.13,.86],[.075,.98],[.06,3.0],[.09,3.05],[.05,3.12]],10,bronze);
    for (const [u,h] of [[0,3.86],[-.52,3.42],[.52,3.42]]) {
      if (u) bar(Array.from({ length:9 },(_,i) => { const t = i/8; return [x+u*t,y,3.02-.16*sin(PI*t)+.16*t]; }),.024,5,bronze);
      else bar([[x,y,3.1],[x,y,3.60]],.03,5,bronze);
      turned(x+u,y,[[.05,h-.30],[.12,h-.26],[.13,h-.20]],8,bronze);
      ball(x+u,y,h,.205,lamp,12);
      turned(x+u,y,[[.07,h+.19],[.05,h+.24],[0,h+.36]],6,gilt);
    }
  }
}

// The steps, between walls that carry a sphere of rings and an urn of fire.
function stairs({ slab, block, turned, bar, ball, hoop }) {
  for (let k=0;k<steps.count;k++) {
    const y = steps.foot+k*steps.deep, z = k*steps.rise;
    slab([-steps.half,y,z],[2*steps.half,0,0],[0,0,steps.rise],[0,-1,0],tread,.7);
    slab([-steps.half,y,z+steps.rise],[2*steps.half,0,0],[0,k===steps.count-1 ? .02 : steps.deep,0],[0,0,1],tread,.7);
  }
  for (const s of [-1,1]) {
    const a = s<0 ? -10.05 : steps.half, b = s<0 ? -steps.half : 10.05, mid = (a+b)/2;
    block([a,steps.foot-.9,0],[b,1.0,1.18],ashlar,.5); block([a-.08,steps.foot-.98,1.18],[b+.08,1.0,1.32],stone,.5,"wesntb");
    block([a,1.0,0],[b,stairHead+.6,podium+.42],ashlar,.5); block([a-.08,.92,podium+.42],[b+.08,stairHead+.6,podium+.56],stone,.5,"wesntb");
    // The rings of the heavens: horizon, meridian, equator and the sun's path.
    const y = steps.foot-.15, z = 1.32;
    turned(mid,y,[[.44,z],[.44,z+.10],[.30,z+.16],[.12,z+.34],[.16,z+.44],[.07,z+.56],[.07,z+.72]],14,bronze);
    for (const [p,q,r,m] of [[0,0,.72,gilt],[PI/2,0,.70,bronze],[PI/2,PI/2,.68,bronze],[.75,0,.66,gilt],[1.15,0,.64,bronze]]) hoop(mid,y,z+1.42,r,.026,m,[p,q],44);
    bar([[mid-.62,y,z+.92],[mid+.62,y,z+1.92]],.016,5,gilt);
    ball(mid,y,z+1.42,.17,lamp,12);
    // Higher up, a tall lamp on a tripod.
    const v = 2.3, w = podium+.56;
    turned(mid,v,[[.46,w],[.46,w+.12],[.30,w+.18],[.20,w+.42],[.12,w+.60],[.09,w+1.30],[.16,w+1.38],[.12,w+1.44],[.46,w+1.74],[.52,w+1.86],[.44,w+1.86],[.30,w+1.80]],14,bronze);
    turned(mid,v,[[.36,w+1.80],[.32,w+1.96],[.20,w+2.16],[.08,w+2.36],[0,w+2.48]],10,lamp);
  }
}

function body(kit) {
  const { slab, block, carried, turned, net, bar, hoop } = kit, top = 12.7, x = 12.4, wall = door.y;
  // The podium, and the great block behind the portico.
  slab([-steps.half,stairHead,podium],[2*steps.half,0,0],[0,wall-stairHead,0],[0,0,1],paving,.5);
  slab([-10.05,stairHead+.6,podium],[1.45,0,0],[0,wall-stairHead-.6,0],[0,0,1],paving,.6); slab([steps.half,stairHead+.6,podium],[1.45,0,0],[0,wall-stairHead-.6,0],[0,0,1],paving,.6);
  for (const s of [-1,1]) slab([s*10.05,stairHead+.6,0],[0,wall-stairHead-.6,0],[0,0,podium],[s,0,0],ashlar,.7);
  const shell = [[-9.6,wall],[-x,wall],[-x,38],[x,38],[x,wall],[9.6,wall]].reverse();
  const plinth = [[.16,0],[.16,podium-.18],[.22,podium-.10],[.22,podium],[0,podium+.10]];
  carried(shell,plinth,stone,false,.8); carried(shell,[[0,podium+.10],[0,10.7]],ashlar,false,.8); carried(shell,crowned(10.7,2.0),stone,false,.8);
  carried(rect(-x,wall+.6,x,38),[[-.15,top],[-.15,top+1.15],[-.05,top+1.22],[-.05,top+1.40],[-.4,top+1.42]],stone,true,1.2);
  slab([-x,wall+.6,top+1.38],[2*x,0,0],[0,28,0],[0,0,1],dark,1.5);
  for (const s of [-1,1]) { window_(kit,s*11,wall,podium+1.35,PI,.62,2.75,.2); block([s<0 ? -12.4 : 12.0,wall-.14,podium],[s<0 ? -12.0 : 12.4,wall,10.7],stone,.7,"wes"); }
  // The drum: a step, a ring of columns, and tall windows behind them.
  const { x:u, y:v, r, foot, head } = drum, base = top+1.4, count = 24;
  // It rises from a square block with its corners cut, set back behind the parapet.
  const attic = [[-11.2,16],[-7.6,12.6],[7.6,12.6],[11.2,16],[11.2,29],[7.6,32.4],[-7.6,32.4],[-11.2,29]];
  carried(attic,[[.12,base],[.12,base+.5],[0,base+.6],[0,17.35]],ashlar,true,.8); carried(attic,crowned(17.35,1.0,.7),stone,true,.8);
  slab([-11.2,12.6,18.3],[22.4,0,0],[0,19.8,0],[0,0,1],dark,1.6);
  for (const s of [-1,0,1]) { block([s*4.9-1.55,12.5,15.35],[s*4.9+1.55,12.6,16.85],stone,.5,"wesb"); bar([[s*4.9-1.2,12.44,16.1],[s*4.9+1.2,12.44,16.1]],.05,6,gilt); hoop(s*4.9,12.44,16.1,.42,.045,gilt,[PI/2,0],24); }
  turned(u,v,[[r+1.15,18.2],[r+1.15,foot-.45],[r+.95,foot-.38],[r+.95,foot],[r-1.7,foot]],64,stone);
  turned(u,v,[[r-1.65,foot],[r-1.65,head]],72,ashlar);
  for (let i=0;i<count;i++) {
    const a = (i+.5)*tau/count;
    column(kit,u+r*sin(a),v+r*cos(a),foot,.36,head-foot,0);
    const b = i*tau/count;
    if (cos(b) < .35) window_(kit,u+(r-1.65)*sin(b),v+(r-1.65)*cos(b),foot+.85,b,.60,3.05,.17,false);
  }
  const ring = crowned(head,1.35,.8);
  turned(u,v,[[r-.45,head],...ring.map(([o,z]) => [r+.42+o,z]),[r-1.2,head+1.42]],72,stone);
  turned(u,v,[[r-.45,head],[r-1.65,head]].reverse(),48,dark);
  for (let i=0;i<72;i++) { const a = i*tau/72; if (cos(a) > .3) continue; const q = r+.56; net([[-.10,0],[.10,0]].map(([w]) => [0,.17].map(h => [u+q*sin(a)+w*cos(a),v+q*cos(a)-w*sin(a),head+.90+h])),stone,() => [sin(a),cos(a),0]); }
  dome(kit);
}

// A balustrade, then the dome on its own low drum.
function dome({ turned, net, bar, ball, hoop }) {
  const { x:u, y:v, r, head, crown:crown_ } = drum, deck = head+1.38;
  turned(u,v,[[r+.10,deck],[r+.10,deck+.16],[r-.14,deck+.16]],72,stone); turned(u,v,[[r-.14,deck+.80],[r+.14,deck+.80],[r+.14,deck+.96],[r-.14,deck+.96]],72,stone);
  for (let i=0;i<120;i++) { const a = i*tau/120; if (cos(a) > .35) continue; turned(u+(r-.02)*sin(a),v+(r-.02)*cos(a),[[.05,deck+.16],[.095,deck+.34],[.045,deck+.60],[.06,deck+.80]],5,stone); }
  const R = 8.9, spring = deck+1.75, rise = crown_-deck-1.75;
  turned(u,v,[[R+.55,deck],[R+.55,deck+.95],[R+.70,deck+1.05],[R+.70,deck+1.22],[R+.30,deck+1.34],[R+.12,spring]],72,stone);
  const shape = t => { const a = t*PI/2*.915; return [R*cos(a),spring+rise*sin(a)]; };
  // Between its ribs the copper swells a little.
  const ribs = 24, per = 5, rows = 30, all = ribs*per;
  net(Array.from({ length:rows+1 },(_,j) => Array.from({ length:all },(_,i) => { const [q,z] = shape(j/rows), a = i*tau/all, b = q*(1+.012*sin(PI*(i%per)/per)); return [u+b*sin(a),v+b*cos(a),z]; })),copper,
    (j,i) => { const e = j/rows*PI/2*.915, a = i*tau/all+.16*((i%per)/per-.5)*(i%per ? 1 : 0), c = cos(e)*rise, d = sin(e)*R, l = hypot(c,d); return [c/l*sin(a),c/l*cos(a),d/l]; },true);
  for (let i=0;i<ribs;i++) { const a = i*tau/ribs; if (cos(a) > .5) continue; bar(Array.from({ length:19 },(_,j) => { const [q,z] = shape(j/18); return [u+(q+.02)*sin(a),v+(q+.02)*cos(a),z]; }),t => .105-.05*t,6,i%2 ? copper : gilt); }
  // Round windows at its foot, and the lantern at its crown.
  for (let i=0;i<12;i++) {
    const a = (i+.5)*tau/12; if (cos(a) > .3) continue;
    const [q,z] = shape(.17), at = (o, w, h) => [u+(q+o)*sin(a)+w*cos(a),v+(q+o)*cos(a)-w*sin(a),z+h];
    bar(Array.from({ length:18 },(_,k) => at(.12,.44*cos(k*tau/18),.44*sin(k*tau/18))),.085,6,gilt,true);
    net([1,0].map(k => Array.from({ length:18 },(_,l) => at(.16,.42*k*cos(l*tau/18),.42*k*sin(l*tau/18)))),glass,() => [sin(a),cos(a),0],true);
  }
  const [q,z] = shape(1), crown = z-.1;
  turned(u,v,[[q+.35,crown-.15],[q+.42,crown+.18],[q+.20,crown+.26],[q+.20,crown+.62],[q+.34,crown+.68],[q+.34,crown+.80],[.2,crown+.80]],32,stone);
  turned(u,v,[[.62,crown+.80],[.62,crown+2.72]],16,lamp);
  for (let i=0;i<8;i++) { const a = (i+.5)*tau/8; turned(u+.98*sin(a),v+.98*cos(a),[[.12,crown+.80],[.09,crown+.92],[.085,crown+2.55],[.13,crown+2.72]],8,stone); }
  turned(u,v,[[.7,crown+2.70],[1.18,crown+2.72],[1.18,crown+2.90],[1.30,crown+2.98],[1.30,crown+3.08],[1.05,crown+3.12]],28,stone);
  turned(u,v,Array.from({ length:9 },(_,j) => { const a = j*PI/16; return [1.04*cos(a),crown+3.10+1.12*sin(a)]; }),24,gilt);
  turned(u,v,[[.16,crown+4.15],[.10,crown+4.34],[.16,crown+4.44],[.05,crown+4.60],[.03,crown+5.0]],10,gilt);
  for (const [p,w] of [[0,0],[PI/2,0],[PI/2,PI/2],[.41,0]]) hoop(u,v,crown+5.42,.44,.028,gilt,[p,w],28);
  ball(u,v,crown+5.42,.13,lamp,10);
}

function wings(kit) {
  const { slab, block, carried, turned, net, bar, ball } = kit;
  for (const s of [-1,1]) {
    // Five bays between half columns, under a balustrade.
    const from = 12.4, to = 26.4, y = 13.6, top = 7.6, X = a => s*a, lo = min(X(from),X(to)), hi = max(X(from),X(to));
    const plan = s<0 ? [[-to,y],[-from,y]] : [[from,y],[to,y]];
    carried(plan,[[.30,0],[.30,.95],[.36,1.02],[.36,1.12],[0,1.20]],stone,false,.8);
    carried(plan,[[0,1.20],[0,top]],ashlar,false,.7); carried(plan,crowned(top,1.35),stone,false,.7);
    dentils(kit,lo,hi,y-.14,top+.95,.12);
    slab([lo,y,top+1.36],[to-from,0,0],[0,9,0],[0,0,1],dark,1.6);
    for (let i=0;i<5;i++) window_(kit,X(from+1.4+i*2.8),y,1.95,PI,.72,2.55,.22);
    for (let i=0;i<=5;i++) column(kit,X(from+i*2.8+(i ? i===5 ? -.35 : 0 : .35)),y-.22,1.12,.29,top-1.12,0);
    const rail = top+1.38;
    block([lo,y-.42,rail],[hi,y-.10,rail+.16],stone,.9); block([lo,y-.44,rail+.84],[hi,y-.08,rail+1.0],stone,.9,"wesntb");
    for (let i=0;i<=5;i++) block([X(from+i*2.8)-.24,y-.46,rail],[X(from+i*2.8)+.24,y-.06,rail+1.06],stone,.9);
    for (let i=0;i<50;i++) if (i%10) turned(X(from+i*.28),y-.26,[[.045,rail+.16],[.085,rail+.36],[.04,rail+.62],[.055,rail+.84]],5,stone);
    for (let i=1;i<5;i++) turned(X(from+i*2.8),y-.26,[[.15,rail+1.06],[.10,rail+1.14],[.22,rail+1.36],[.25,rail+1.54],[.12,rail+1.62],[.05,rail+1.78],[0,rail+1.86]],8,stone);
    // The pavilion at the end: an arched front in a frame of its own, and a small dome.
    const px = X(30.4), h = 4.0, py = 9.4, back = 20, roof = 9.0, shell = rect(px-h,py,px+h,back);
    carried(shell,[[.30,0],[.30,.95],[.36,1.02],[.36,1.12],[0,1.20]],stone,true,.8); carried(shell,[[0,1.20],[0,roof]],ashlar,true,.7); carried(shell,crowned(roof,1.5),stone,true,.7);
    dentils(kit,px-h,px+h,py-.14,roof+1.04,.13);
    window_(kit,px,py,1.7,PI,1.35,3.7,.34); window_(kit,px-s*h,py+2.1,1.95,-s*PI/2,.72,3.2,.22);
    for (const [a,b] of [[-3.55,0],[-2.35,0],[2.35,0],[3.55,0]]) column(kit,px+a,py-.42,1.12,.33,roof-1.12,0);
    block([px-h,py-.95,0],[px+h,py,1.12],stone,.6,"west"); carried([[px-h,py],[px-h,py-.80],[px+h,py-.80],[px+h,py]],crowned(roof,1.5),stone,false,.7);
    slab([px-h,py-.8,roof],[2*h,0,0],[0,.8,0],[0,0,-1],stone,.7);
    const cx = px, cy = (py+back)/2-.6, z = roof+1.52;
    slab([px-h,py-.8,z],[2*h,0,0],[0,back-py+.8,0],[0,0,1],dark,1.4);
    turned(cx,cy,[[3.35,z],[3.35,z+.35],[3.05,z+.40],[3.05,z+1.75],[3.30,z+1.86],[3.30,z+2.04],[2.95,z+2.12]],36,stone);
    for (let i=0;i<10;i++) { const a = (i+.5)*tau/10; if (cos(a) < .4) window_(kit,cx+3.05*sin(a),cy+3.05*cos(a),z+.62,a,.30,.52,.10,false); }
    turned(cx,cy,Array.from({ length:13 },(_,j) => { const a = j*PI/24*.94; return [2.92*cos(a),z+2.12+2.75*sin(a)]; }),40,copper);
    for (let i=0;i<10;i++) { const a = i*tau/10; if (cos(a) < .5) bar(Array.from({ length:11 },(_,j) => { const e = j*PI/20*.94; return [cx+2.94*cos(e)*sin(a),cy+2.94*cos(e)*cos(a),z+2.12+2.77*sin(e)]; }),.055,5,gilt); }
    const t = z+2.12+2.72;
    turned(cx,cy,[[.42,t],[.42,t+.14],[.26,t+.18],[.26,t+.70],[.36,t+.76],[.30,t+.90],[.12,t+1.16],[.05,t+1.3],[.02,t+1.9],[0,t+1.92]],14,gilt);
  }
}

// Everything, with the corners of each triangle. marks is where the doors begin.
export function entranceModel() {
  const kit = mason();
  court_(kit); body(kit); wings(kit); portico(kit); doorway(kit);
  const { at, normal, material, index } = kit;
  return { at:Float32Array.from(at), normal:Int8Array.from(normal,v => Math.round(127*max(-1,min(1,v)))), material:Uint8Array.from(material), index:Uint32Array.from(index), count:material.length };
}

// The lamps that light it, for the light's own calculation: place, colour, how strong, and for a beam the way it points and how narrow.
const warm = [1,.66,.36], amber = [1,.56,.26], pale = [1,.84,.64], cool = [.70,.86,1];
export function lamps() {
  const list = [], add = (at, colour, power, aim, narrow = 1) => list.push({ at, colour, power, aim:aim ?? null, narrow });
  lightFront(add); lightDome(add); lightCourt(add);
  return list;
}
function lightFront(add) {
  // Between the columns and behind them, washing up the shafts and the wall.
  for (const [x,y] of columns.slice(0,8)) { add([x,y+.95,podium+.10],warm,5.4,[0,-.16,1],3); add([x,y-.92,podium+.06],pale,2.3,[0,.20,1],4); }
  for (const x of [-8.75,-6.35,-3.95,-2.5,2.5,3.95,6.35,8.75]) add([x,door.y-.95,podium+.10],amber,3.6,[0,.34,1],3);
  for (const x of [-6.35,-2.72,2.72,6.35]) add([x,7.0,8.3],warm,7.5);
  // Floodlights in the court light the gable and the front of the frieze.
  for (const x of [-9.4,-4.8,4.8,9.4]) add([x,-3.4,.35],pale,150,[-.18*x/9,7.2,13.6],26);
  for (const x of [-7,-3.5,0,3.5,7]) add([x,3.0,12.86],pale,2.6,[-.06*x,.5,1],3);
}
function lightDome(add) {
  const { x, y, r, foot, head, crown } = drum;
  for (let i=0;i<24;i++) { const a = i*tau/24; if (cos(a) > .4) continue; add([x+(r-.85)*sin(a),y+(r-.85)*cos(a),foot+.12],amber,5.2,[-.22*sin(a),-.22*cos(a),1],3); }
  for (let i=0;i<24;i++) { const a = (i+.5)*tau/24; if (cos(a) > .4) continue; add([x+(r+2.3)*sin(a),y+(r+2.3)*cos(a),18.75],pale,9,[-.42*sin(a),-.42*cos(a),1],3); }
  for (let i=0;i<16;i++) { const a = (i+.5)*tau/16; if (cos(a) > .45) continue; add([x+(r-.35)*sin(a),y+(r-.35)*cos(a),head+1.75],cool,13,[-.42*sin(a),-.42*cos(a),1],3); }
  for (const [u,v] of [[0,-1.6],[-1.6,0],[1.6,0]]) add([x+u,y+v,crown+1.9],warm,15);
  // Floodlights on the roofs of the wings and over the portico wash the dome.
  for (const [u,v,w,power] of [[-27,12,13,780],[27,12,13,780],[-13,3.6,14.5,360],[13,3.6,14.5,360]]) add([u,v,w],cool,power,[x-u,y-v,head+8.5-w],26);
  // The block under the drum, from behind the parapet.
  for (const u of [-9.6,-6,-2,2,6,9.6]) add([u,abs(u)>8 ? 13 : 11.6,14.5],pale,5,[0,.3,1],3);
}
function lightCourt(add) {
  for (const [u,v] of posts) for (const a of [-.52,0,.52]) add([u+a,v,a ? 3.42 : 3.86],pale,4.6);
  for (const s of [-1,1]) {
    add([s*9.32,2.3,podium+2.7],amber,17); add([s*9.32,steps.foot-.15,2.74],warm,5);
    for (let i=0;i<=5;i++) add([s*(12.6+i*2.75),12.35,.25],pale,12,[0,.16,1],4);
    for (let i=0;i<5;i++) add([s*(13.8+i*2.8),13.3,3.6],amber,3.2,[0,-1,-.3],1);
    for (const a of [-3.55,-1.4,1.4,3.55]) add([s*30.4+a,7.6,.25],pale,9,[0,.16,1],4);
    add([s*30.4,8.9,4.2],amber,11,[0,-1,-.3],1);
    for (const a of [-2.4,0,2.4]) add([s*30.4+a,9.6,10.9],cool,13,[-.1*a,.62,1],2.4);
    for (const w of [6.35]) add([s*w,door.y-.4,podium+2.8],amber,4.5,[0,-1,-.4],1);
    // In the pools, under the jets.
    for (let k=0;k<6;k++) add([s*(pools.inner+pools.outer)/2,pools.south+2.2+k*(pools.north-pools.south-4.4)/5,.34],[.62,.86,1],2.3);
  }
  for (const [u,v] of trees) { const s = Math.sign(u); add([u-s*1.75,v,.20],[.98,.86,.50],3.4,[s*.36,0,1],3); }
}

// The soft light round each lamp: where, how wide, and its colour.
export function halos() {
  const list = [], warm = [1,.62,.28], pale = [1,.80,.54];
  for (const [x,y] of posts) for (const a of [-.52,0,.52]) list.push([x+a,y,a ? 3.42 : 3.86,1.05,...pale]);
  for (const x of [-6.35,-2.72,2.72,6.35]) list.push([x,7,8.3,1.25,...warm]);
  for (const s of [-1,1]) list.push([s*9.32,2.3,podium+2.75,1.9,1,.48,.16],[s*9.32,steps.foot-.15,2.74,.9,...pale]);
  list.push([drum.x,drum.y,drum.crown+1.9,3.4,...pale]);
  return list;
}
