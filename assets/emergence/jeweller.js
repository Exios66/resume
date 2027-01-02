// The jeweller's tools the museum's chandeliers are made with: cut stones, round wire, turned metal and strings of beads.
// Their triangles are seven numbers a corner, which are a place, what it is made of and which way it faces.
import { cross, dot, unit, sub, add, mul } from "./mesh.js";
const { cos, sin, PI, hypot } = Math, tau = 2*PI;

// at: where the middle of the piece is. cut: the number of the material that stones are cut from. size: how large it is made.
// plain: with fewer sides and fewer beads, for somebody who stands too far off to tell.
export function jeweller(at, cut, size = 1, plain = false) {
  const data = [];
  const put = (p,m,n) => data.push(p[0]*size+at[0],p[1]*size+at[1],p[2]*size+at[2],m,...n);
  // A flat facet, facing away from the middle of its piece.
  function facet(a,b,c,m,middle) {
    let n = unit(cross(sub(b,a),sub(c,a)));
    if (dot(n,sub(mul(add(add(a,b),c),1/3),middle))<0) n = mul(n,-1);
    for (const p of [a,b,c]) put(p,m,n);
  }
  // A cut stone: points above and below a girdle of so many sides. waist says how far down the girdle sits.
  function stone([x,y,z],r,high,sides=5,waist=.5,turn=0) {
    if (plain) sides = Math.min(sides,4);
    const top = [x,y,z+high*waist], end = [x,y,z-high*(1-waist)], belt = j => [x+r*cos(turn+j*tau/sides),y+r*sin(turn+j*tau/sides),z];
    for (let j=0;j<sides;j++) for (const point of [top,end]) facet(belt(j),belt(j+1),point,cut,[x,y,z]);
  }
  // A ring or a rod: a tube round a path, lit as round. closed joins its ends.
  function tube(path,r,around,m,closed=false) {
    if (plain) { around = 3; path = path.filter((_,i) => i%2===0 || (!closed && i===path.length-1)); }
    const count = path.length, last = closed ? count : count-1;
    const rings = path.map((p,i) => {
      const along = unit(sub(path[closed ? (i+1)%count : Math.min(count-1,i+1)],path[closed ? (i+count-1)%count : Math.max(0,i-1)]));
      const side = unit(cross(along,Math.abs(along[2])>.9 ? [1,0,0] : [0,0,1])), up = cross(side,along), size = typeof r==="function" ? r(i/(count-1)) : r;
      return Array.from({length:around},(_,j) => { const n = add(mul(side,cos(j*tau/around)),mul(up,sin(j*tau/around))); return [add(p,mul(n,size)),n]; });
    });
    for (let i=0;i<last;i++) for (let j=0;j<around;j++) {
      const k = (j+1)%around, a = rings[i], b = rings[(i+1)%count];
      for (const [p,n] of [a[j],a[k],b[k],a[j],b[k],b[j]]) put(p,m,n);
    }
  }
  // A turned piece: rings of radius and height about an upright axis.
  function turned([x,y],profile,around,m) {
    if (plain) around = Math.ceil(around/2);
    const slope = profile.map((_,i) => { const [r0,z0] = profile[Math.max(0,i-1)], [r1,z1] = profile[Math.min(profile.length-1,i+1)], l = hypot(r1-r0,z1-z0)||1; return [(z1-z0)/l,(r0-r1)/l]; });
    const at = (i,j) => { const a = j*tau/around, [r,z] = profile[i], [out,up] = slope[i]; return [[x+r*cos(a),y+r*sin(a),z],[out*cos(a),out*sin(a),up]]; };
    for (let i=0;i<profile.length-1;i++) for (let j=0;j<around;j++) for (const [p,n] of [at(i,j),at(i,j+1),at(i+1,j+1),at(i,j),at(i+1,j+1),at(i+1,j)]) put(p,m,n);
  }
  // Beads along a path, each a little stone with a gap to the next.
  function strand(path,count,size) {
    // Half the beads, each so much larger that the string is as bright.
    if (plain) { const full = size; count = Math.ceil(count/2); size = t => 1.3*full(t); }
    for (let i=0;i<count;i++) { const t = (i+.5)/count, r = size(t); stone(path(t),r,r*2.5,5,.5,i*1.3); }
  }
  // A beaten sheet: rows of points, lit as smooth. Its light side is the one that faces away from a point behind it.
  function sheet(rows,m,behind) {
    const lean = rows.map((row,i) => row.map((p,j) => {
      const n = unit(cross(sub(rows[Math.min(rows.length-1,i+1)][j],rows[Math.max(0,i-1)][j]),sub(row[Math.min(row.length-1,j+1)],row[Math.max(0,j-1)])));
      return dot(n,sub(p,behind))<0 ? mul(n,-1) : n;
    }));
    for (let i=1;i<rows.length;i++) for (let j=1;j<rows[i].length;j++) for (const [a,b] of [[i-1,j-1],[i-1,j],[i,j],[i-1,j-1],[i,j],[i,j-1]]) put(rows[a][b],m,lean[a][b]);
  }
  return { data, facet, stone, tube, turned, strand, sheet };
}
