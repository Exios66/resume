// The mason who builds the entrance (portico.js): flat slabs, blocks, mouldings turned on a lathe or carried along a wall, and bars.
const { sin, cos, PI, hypot, abs, min, max, ceil, sqrt } = Math;
const tau = 2*PI;

// A mesh of shared corners. Every corner keeps its own light, so whatever is broad is cut into pieces.
export function mason() {
  // along: how many metres a corner lies from the start of its row, so that the grain of the stone follows a round face.
  // sunk: how deep it lies in a groove, or how far inside a tile, from 0 to 1.
  const at = [], normal = [], material = [], index = [], along = [], sunk = [];
  const corner = (p, n, m, far = 0, deep = 0) => { at.push(...p); normal.push(...n); material.push(m); along.push(far); sunk.push(deep); return at.length/3-1; };
  const measured = row => { let sum = 0; return row.map((p,i) => sum += i ? hypot(...p.map((c,k) => c-row[i-1][k])) : 0); };
  // A net of rows of corners. closed: it goes all the way round, and ends on corners of its own where it began.
  function net(rows, m, normals, closed = false, deep = () => 0) {
    const count = rows[0].length, whole = closed ? rows.map(row => [...row,row[0]]) : rows, wide = whole[0].length, first = at.length/3;
    const far = [whole[0],whole.at(-1)].map(measured).reduce((a,b) => a.at(-1) > b.at(-1) ? a : b);
    whole.forEach((row,j) => row.forEach((p,i) => corner(p,normals(j,i%count),m,far[i],deep(j,i%count))));
    for (let j=0;j<rows.length-1;j++) for (let i=0;i<wide-1;i++) {
      const a = first+j*wide+i, b = a+1;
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
  return { at, normal, material, index, along, sunk, corner, net, slab, block, turned, carried, bar, ball, hoop };
}
