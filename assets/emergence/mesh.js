// Building blocks for the animals and jellies: soft closed shapes lofted through sections, with a smooth
// normal at every corner. Seven numbers a corner: position, material, normal.
const { sin, cos, PI, hypot, min, max } = Math;
const tau = 2*PI;

export const add = (a,b) => a.map((v,i) => v+b[i]);
export const sub = (a,b) => a.map((v,i) => v-b[i]);
export const mul = (a,k) => a.map(v => v*k);
export const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
export const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const unit = a => mul(a,1/(hypot(...a)||1));
export const lerp = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t);
export const bezier = (p,q,r,t) => lerp(lerp(p,q,t),lerp(q,r,t),t);

// Cross-sections of thin things. flat crowds its points toward the edges, so a broad face carries its own
// normal instead of a rounded, tube-like gradient; sheet does the same with only four corners.
export const flat = a => [Math.sign(cos(a))*Math.abs(cos(a))**.2, sin(a)];
export const sheet = a => [flat(a+PI/4)[0], .3*sin(a+PI/4)];

export function builder() {
  const data = [];
  // A closed loft. Each section has a center and two half-axes. shape(a,i)
  // returns the section's coefficients along those axes at angle a.
  function loft(sections, segments, material, shape = a => [cos(a),sin(a)]) {
    const grid = sections.map((s,i) => Array.from({length:segments}, (_,j) => {
      const [u,v] = shape(j*tau/segments, i);
      return add(s.c, add(mul(s.u,u), mul(s.v,v)));
    }));
    const rows = grid.length;
    const normal = (i,j) => {
      const along = sub(grid[min(rows-1,i+1)][j], grid[max(0,i-1)][j]);
      const around = sub(grid[i][(j+1)%segments], grid[i][(j+segments-1)%segments]);
      let n = unit(cross(around, along));
      // Point away from the section's spine, whichever way the axes turn.
      if (dot(n, sub(grid[i][j], sections[i].c)) < 0) n = mul(n,-1);
      return n;
    };
    const normals = grid.map((row,i) => row.map((_,j) => normal(i,j)));
    // A section that shrinks to a point borrows its neighbour's normal.
    for (const i of [0,rows-1]) normals[i] = normals[i].map((n,j) =>
      hypot(...n) > .5 ? n : normals[i ? i-1 : 1][j]);
    const put = (i,j) => data.push(...grid[i][j], material, ...normals[i][j]);
    for (let i=1;i<rows;i++) for (let j=0;j<segments;j++) {
      const k = (j+1)%segments;
      put(i-1,j); put(i,j); put(i,k);
      put(i-1,j); put(i,k); put(i-1,k);
    }
  }
  // A fin as a thin airfoil loft from a root chord to a tip. Its leading and
  // trailing edges follow quadratic curves that meet at the tip.
  function fin(le, te, thick, material, steps = 9, segments = 8, shape = segments < 5 ? sheet : a => [cos(a), sin(a)*(1+.35*cos(a))]) {
    const sections = [];
    for (let i=0;i<=steps;i++) {
      const t = i/steps;
      const a = bezier(...le,t), b = bezier(...te,t);
      const center = lerp(a,b,.5), chord = mul(sub(a,b),.5);
      const span = sub(bezier(...le,min(1,t+.02)), bezier(...le,max(0,t-.02)));
      const across = unit(cross(span,chord));
      const width = i===steps ? .002 : thick*(1-t)**.65+.003;
      sections.push({c:center, u:i===steps ? mul(chord,.05) : chord, v:mul(across,width)});
    }
    loft(sections, segments, material, shape);
  }
  function ellipsoid(center, radii, material, steps = 8, segments = 12) {
    const sections = [];
    for (let i=0;i<=steps;i++) {
      const a = -PI/2+PI*i/steps, r = cos(a);
      sections.push({c:add(center,[radii[0]*sin(a),0,0]), u:[0,radii[1]*max(r,.02),0], v:[0,0,radii[2]*max(r,.02)]});
    }
    loft(sections, segments, material);
  }
  return { loft, fin, ellipsoid, mesh: () => new Float32Array(data) };
}

// Catmull-Rom through a table of [x, halfWidth, halfHeight, centerZ] stations.
export function stations(table, count) {
  const out = [];
  for (let k=0;k<count;k++) {
    const f = k/(count-1)*(table.length-1), i = min(table.length-2, Math.floor(f)), t = f-i;
    const p0 = table[max(0,i-1)], p1 = table[i], p2 = table[i+1], p3 = table[min(table.length-1,i+2)];
    out.push(p1.map((_,c) => .5*((2*p1[c]) + (-p0[c]+p2[c])*t +
      (2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*t*t + (-p0[c]+3*p1[c]-3*p2[c]+p3[c])*t*t*t)));
  }
  return out;
}
export const spine = rows => rows.map(([x,w,h,z]) => ({c:[x,0,z], u:[0,w,0], v:[0,0,h]}));

// Merge identical vertices (position, material and normal) and index them.
export function weld(mesh) {
  const seen = new Map(), vertices = [], index = [];
  for (let i=0;i<mesh.length;i+=7) {
    const key = mesh.subarray(i,i+7).join();
    let k = seen.get(key);
    if (k === undefined) {
      k = vertices.length/7;
      seen.set(key,k);
      for (let j=0;j<7;j++) vertices.push(mesh[i+j]);
    }
    index.push(k);
  }
  return { vertices: new Float32Array(vertices), index: vertices.length/7 < 65536 ? new Uint16Array(index) : new Uint32Array(index) };
}

// Sets a piece modelled in Blender (furnishings.js) in its place: so many times its size, turned about its upright axis. named
// gives the materials it is built with.
export function stood({ tri }, { at, material, index }, x, y, z, size = 1, turn = 0, named = m => m) {
  const c=size*cos(turn)/4000, s=size*sin(turn)/4000, place=k=>[x+at[3*k]*c-at[3*k+1]*s,y+at[3*k]*s+at[3*k+1]*c,z+at[3*k+2]*size/4000];
  for (let k=0;k<index.length;k+=3) tri(place(index[k]),place(index[k+1]),place(index[k+2]),named(material[index[k]]));
}
