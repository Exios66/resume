// Skins that are grown, not painted. A cell that is dark darkens its near neighbours and holds back
// those a little farther off; from noise, that one rule settles into the stripes of an angelfish, the
// spots of a ray or the maze of a brain coral, depending only on how far each effect reaches and how
// even the balance is. The field wraps round, so it can cover a body of any size.
const size = 128;

// Three passes of a running mean along one axis come close to a Gaussian at any width for the same cost.
function spread(from, reach, across) {
  let a = from, b = new Float32Array(from.length);
  const step = across ? 1 : size, next = across ? size : 1, width = 2*reach+1;
  for (let pass = 0; pass < 3; pass++) {
    for (let line = 0; line < size; line++) {
      const o = line*next;
      let sum = 0;
      for (let k = -reach; k <= reach; k++) sum += a[o+((k+size)%size)*step];
      for (let i = 0; i < size; i++) {
        b[o+i*step] = sum/width;
        sum += a[o+((i+reach+1)%size)*step]-a[o+((i-reach+size)%size)*step];
      }
    }
    [a,b] = [b,a === from ? new Float32Array(from.length) : a];
  }
  return a;
}
// near and far: how many cells the two effects reach, along the body and across it. balance: how much
// the far effect takes back. bias tips an even maze into spots.
export function grow({ near, far, balance = 1, bias = 0, seed = 7, steps = 14 }, from) {
  let random = seed, u = from ?? Float32Array.from({ length:size*size }, () => (random = random*16807%2147483647)/2147483647-.5);
  for (let i = 0; i < steps; i++) {
    const on = spread(spread(u,near[0],true),near[1],false), off = spread(spread(u,far[0],true),far[1],false);
    u = u.map((_,k) => Math.tanh(9*(on[k]-balance*off[k]+bias)));
  }
  return u;
}
export const rules = [
  { near:[4,1], far:[8,3], seed:11 },
  { near:[2,2], far:[5,5], bias:-.12, seed:23 },
  { near:[1,1], far:[3,3], seed:5 },
  { near:[4,4], far:[10,10], bias:.03, seed:41 }
];
// One texture for them all: stripes in red, spots in green, a maze in blue, broad blotches in alpha.
export function skins(steps) {
  const out = new Uint8Array(size*size*4);
  rules.forEach((rule,c) => { const u = grow({ ...rule, steps:steps ?? 14 }); for (let k = 0; k < u.length; k++) out[4*k+c] = 127.5+127.5*u[k]; });
  return out;
}
export const skinSize = size;
