// A Penrose tiling of rhombs, grown by deflation: every half rhomb is cut into smaller ones by the golden ratio, and the
// cut keeps the rule for which edges may meet. The same cut is made everywhere and nothing is placed by hand, and the whole
// that comes of it has five-fold order and no period: no shift lays the endless pattern over itself.
const { cos, sin, PI, hypot, round } = Math;
export const golden = (1+Math.sqrt(5))/2;
const between = (a, b, t) => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

// Ten half rhombs round a point, every other one turned over, then cut so many times. thin tells the 36° halves from the 108° ones.
function halves(cuts, radius) {
  let all = Array.from({ length:10 },(_,i) => {
    const edge = [i-.5,i+.5].map(k => [radius*cos(k*PI/5),radius*sin(k*PI/5)]);
    return { thin:true, a:[0,0], b:edge[i%2 ? 0 : 1], c:edge[i%2 ? 1 : 0] };
  });
  for (let n=0;n<cuts;n++) all = all.flatMap(({ thin, a, b, c }) => {
    if (thin) { const p = between(a,b,1/golden); return [{ thin:true, a:c, b:p, c:b },{ thin:false, a:p, b:c, c:a }]; }
    const q = between(b,a,1/golden), r = between(b,c,1/golden);
    return [{ thin:false, a:r, b:c, c:a },{ thin:false, a:q, b:r, c:b },{ thin:true, a:r, b:q, c:a }];
  });
  return all;
}
// The rhombs that reach within a radius of the middle, as { thin, corners } with their edges about so long. Each is two halves
// that share their base, b to c; a half whose other half lies past the edge of the patch is left out.
export function rhombs(radius, edge) {
  // A patch is cut from a wheel twice as wide, so that its ragged rim is never seen.
  const cuts = Math.ceil(Math.log(2*radius/edge)/Math.log(golden)), wheel = edge*golden**cuts;
  const whole = new Map(), key = p => p.map(v => round(v*1e5)).join();
  for (const { thin, a, b, c } of halves(cuts,wheel)) {
    const middle = key(between(b,c,.5)), held = whole.get(middle);
    if (held) held.corners = [held.corners[0],held.corners[1],a,held.corners[2]];
    else whole.set(middle,{ thin, corners:[a,b,c] });
  }
  return [...whole.values()].filter(({ corners }) => corners.length===4 && corners.some(([x,y]) => hypot(x,y)<radius));
}
// Which of ten ways a rhomb lies, by its long diagonal.
export function lie({ corners:[a,b,c,d] }) {
  const [p,q] = hypot(c[0]-a[0],c[1]-a[1]) > hypot(d[0]-b[0],d[1]-b[1]) ? [a,c] : [b,d];
  return (round(Math.atan2(q[1]-p[1],q[0]-p[0])/(PI/10))+20)%10;
}
