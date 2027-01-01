// The mason's tools the museum's architecture is built with, over the workshop's own (rooms.js): mouldings turned on a
// lathe, edges that are rounded instead of sharp, and flat shapes let into a floor.
const { cos, sin, PI, hypot, max } = Math;
const tau = PI*2;

// A quarter of a round edge from one point of a profile to another, [out, up] each. It bulges away from the corner they share
// with the axis when full, and is hollowed toward it when not.
export function rounded([r, z], [s, w], full = true, n = 2) {
  return Array.from({ length:n+1 },(_,i) => { const a = i/n*PI/2; return full ? [r+(s-r)*(1-cos(a)),z+(w-z)*sin(a)] : [r+(s-r)*sin(a),z+(w-z)*(1-cos(a))]; });
}
// Turns a profile about an upright axis at x, y. rows: [out, up] points from the floor upward and then inward, and the material
// of the face that ends at each.
export function turned({ quad, tri }, x, y, rows, around = 48) {
  const at = (k, r, z) => [x+r*cos(k*tau/around),y+r*sin(k*tau/around),z];
  for (let i=1;i<rows.length;i++) {
    const [[r,z],[s,w,m]] = [rows[i-1],rows[i]];
    if (hypot(s-r,w-z) < 1e-6) continue;
    for (let k=0;k<around;k++) {
      if (s > 1e-6) quad(at(k,r,z),at(k+1,r,z),at(k+1,s,w),at(k,s,w),m);
      else tri(at(k,r,z),at(k+1,r,z),at(k,0,w),m);
    }
  }
}
// A flat shape on the floor: its corners in order round it, as [x, y].
export function inlaid({ tri }, corners, z, m) {
  for (let i=2;i<corners.length;i++) tri([...corners[0],z],[...corners[i-1],z],[...corners[i],z],m);
}
// The part of a shape that lies within a circle about the middle, so that a pattern ends on a clean curve.
export function trimmed(corners, radius, sides = 96) {
  let kept = corners;
  for (let k=0;k<sides && kept.length;k++) {
    const a = (k+.5)*tau/sides, far = radius*cos(PI/sides), over = ([x,y]) => x*cos(a)+y*sin(a)-far;
    if (kept.every(p => over(p) <= 0)) continue;
    kept = kept.flatMap((p,i) => {
      const q = kept[(i+1)%kept.length], d = over(p), e = over(q), t = d/(d-e), cut = [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
      return d <= 0 ? e <= 0 ? [p] : [p,cut] : e <= 0 ? [cut] : [];
    });
  }
  return kept;
}
// The same shape with every edge drawn in by so much: what is left of a tile beside its joint. The shape must be convex.
export function drawnIn(corners, by) {
  const n = corners.length, turn = corners.reduce((sum,[x,y],i) => { const [u,v] = corners[(i+1)%n]; return sum+x*v-y*u; },0) < 0 ? -1 : 1;
  const edges = corners.map(([x,y],i) => {
    const [u,v] = corners[(i+1)%n], far = max(1e-9,hypot(u-x,v-y)), [a,b] = [-turn*(v-y)/far,turn*(u-x)/far];
    return { a, b, c:a*x+b*y+by };
  });
  return edges.map((e,i) => { const f = edges[(i+n-1)%n], det = f.a*e.b-e.a*f.b; return [(f.c*e.b-e.c*f.b)/det,(f.a*e.c-e.a*f.c)/det]; });
}
