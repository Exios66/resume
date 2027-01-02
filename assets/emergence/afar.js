// What stands far from a visitor outside the museum is drawn with fewer triangles. The corners stay the same, and with them their
// light, so only the list of triangles is chosen: a fine one or a coarse one for each fitting, by how far away it stands. The coarse
// ones come with the fittings (scripts/build/make-fittings.py). Faces of the building that turn their back on every place a visitor can
// stand are left out.
const { hypot } = Math;
const near_ = 8.5;
// Where a visitor's eye can be, and under it the eye that the pools' mirror looks through.
const low = [-12,-38,-6], high = [12,9.5,6];
function facing({ at, normal, count }, index) {
  const out = [], wide = normal.length/count, n = [0,0,0];
  for (let i=0;i<index.length;i+=3) {
    const a = index[i], b = index[i+1], c = index[i+2], ax = at[3*a], ay = at[3*a+1], az = at[3*a+2];
    const ux = at[3*b]-ax, uy = at[3*b+1]-ay, uz = at[3*b+2]-az, vx = at[3*c]-ax, vy = at[3*c+1]-ay, vz = at[3*c+2]-az;
    n[0] = uy*vz-uz*vy; n[1] = uz*vx-ux*vz; n[2] = ux*vy-uy*vx;
    let lit = 0, most = 0;
    for (let k=0;k<3;k++) lit += n[k]*(normal[wide*a+k]+normal[wide*b+k]+normal[wide*c+k]);
    const s = lit < 0 ? -1 : 1;
    for (let k=0;k<3;k++) most += Math.max(s*n[k]*low[k],s*n[k]*high[k]);
    if (most >= s*(n[0]*ax+n[1]*ay+n[2]*az)) out.push(a,b,c);
  }
  return out;
}
// Triangles in an order that lets what stands in front hide the rest before it is worked out: from the middle of the court outwards, 32
// neighbours at a time, for neighbours share their corners.
export function outwards(at, list) {
  const heaps = [];
  for (let i=0;i<list.length;i+=96) {
    const own = list.slice(i,i+96);
    let x = 0, y = 0;
    for (const k of own) { x += at[3*k]; y += at[3*k+1]; }
    heaps.push([hypot(x/own.length,y/own.length+20),own]);
  }
  return heaps.sort((a,b) => a[0]-b[0]).flatMap(heap => heap[1]);
}
// The model's triangles by the program that draws them (part says which draws a material), those of its set pieces apart.
// near(x, y): what is drawn for somebody there, as [how many corners, from which byte, part].
export function runs(model, part = () => 0) {
  const { material, index, pieces } = model, all = [], add = (list, k) => { const run = [list.length,4*all.length,k]; for (const i of list) all.push(i); return run; };
  const split = list => { const out = []; for (let i=0;i<list.length;i+=3) (out[part(material[list[i]])] ??= []).push(list[i],list[i+1],list[i+2]); return out; };
  const body = split(facing(model,index)).map(list => outwards(model.at,list)).map(add).filter(Boolean), set = pieces.map(({ x, y, fine, few }) => ({ x, y, fine:split(fine).map(add).filter(Boolean), few:split(few).map(add).filter(Boolean) }));
  return { index:Uint32Array.from(all), near:(x, y) => [...body,...set.flatMap(piece => hypot(x-piece.x,y-piece.y) < near_ ? piece.fine : piece.few)] };
}

// The trees one after another as their leaves stand in the list, from the south to the north: where each begins and ends, and how far
// its leaves reach.
export function rowsOf(leaves) {
  const rows = [];
  leaves.forEach(({ of, at, up, tall, wide },i) => {
    if (!of) return;
    if (rows.at(-1)?.of!==of) rows.push({ of, x:of.x, y:of.y, from:i, to:i, r:0 });
    const row = rows.at(-1);
    row.to = i+1;
    for (const t of [0,tall]) row.r = Math.max(row.r,hypot(at[0]+up[0]*t-of.x,at[1]+up[1]*t-of.y)+wide);
  });
  return rows;
}
// The leaves of the trees before somebody at x, y who looks the way s, c: from which to which. Trees wholly behind are left out.
export function before(rows, x, y, s, c) {
  const seen = rows.filter(row => (row.x-x)*s+(row.y-y)*c > -row.r);
  return seen.length ? [seen[0].from,seen.at(-1).to] : [0,0];
}
