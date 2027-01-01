// Capitals cut for an inscription. Each letter is a few strokes on a square one unit high, so the words can be laid as metal
// in a floor and stay sharp at any distance. Only the letters and marks below exist; asking for another is an error.
const { cos, sin, PI, hypot } = Math;
// Part of an ellipse, from one turn to another, as points. 0 is to the right and a quarter turn is up.
const bow = (x, y, rx, ry, from, to, n = 8) => Array.from({ length:n+1 },(_,i) => { const a = (from+(to-from)*i/n)*2*PI; return [x+rx*cos(a),y+ry*sin(a)]; });
// [how wide, its strokes]
const letters = {
  A:[.74,[[0,0],[.37,1],[.74,0]],[[.15,.34],[.59,.34]]],
  B:[.54,[[0,0],[0,1],[.26,1],...bow(.26,.76,.22,.24,.25,-.25),[0,.52]],[[.26,.52],...bow(.26,.26,.28,.26,.25,-.25),[0,0]]],
  C:[.74,bow(.46,.5,.46,.5,.13,.87,14)],
  D:[.70,[[0,0],[0,1],[.22,1],...bow(.22,.5,.48,.5,.25,-.25,12),[0,0]]],
  E:[.48,[[.48,1],[0,1],[0,0],[.48,0]],[[0,.54],[.40,.54]]],
  F:[.46,[[.46,1],[0,1],[0,0]],[[0,.54],[.38,.54]]],
  G:[.80,[...bow(.46,.5,.46,.5,.13,.93,14),[.78,.46],[.52,.46]]],
  H:[.66,[[0,0],[0,1]],[[.66,0],[.66,1]],[[0,.54],[.66,.54]]],
  I:[.0,[[0,0],[0,1]]],
  J:[.36,[[.36,1],[.36,.24],...bow(.17,.22,.19,.22,0,-.42,6)]],
  K:[.60,[[0,0],[0,1]],[[.56,1],[0,.42]],[[.20,.62],[.60,0]]],
  L:[.46,[[0,1],[0,0],[.46,0]]],
  M:[.84,[[0,0],[.10,1],[.42,.22],[.74,1],[.84,0]]],
  N:[.68,[[0,0],[0,1],[.68,0],[.68,1]]],
  O:[.94,bow(.47,.5,.47,.5,0,1,18)],
  P:[.52,[[0,0],[0,1],[.26,1],...bow(.26,.74,.26,.26,.25,-.25),[0,.48]]],
  Q:[.94,bow(.47,.5,.47,.5,0,1,18),[[.56,.24],[.90,-.08]]],
  R:[.56,[[0,0],[0,1],[.26,1],...bow(.26,.75,.25,.25,.25,-.25),[0,.50]],[[.26,.50],[.56,0]]],
  S:[.52,[...bow(.27,.75,.23,.25,.10,.75,9),...bow(.27,.25,.25,.25,.25,-.38,9)]],
  T:[.64,[[0,1],[.64,1]],[[.32,1],[.32,0]]],
  U:[.66,[[0,1],[0,.32],...bow(.33,.32,.33,.32,.5,1,9),[.66,1]]],
  V:[.72,[[0,1],[.36,0],[.72,1]]],
  W:[1.0,[[0,1],[.24,0],[.50,.82],[.76,0],[1.0,1]]],
  X:[.64,[[0,0],[.64,1]],[[0,1],[.64,0]]],
  Y:[.64,[[0,1],[.32,.48],[.64,1]],[[.32,.48],[.32,0]]],
  Z:[.60,[[0,1],[.60,1],[0,0],[.60,0]]],
  "·":[.10,[[.05,.58],[.13,.50],[.05,.42],[-.03,.50],[.05,.58]]]
};
const space = .42, between = .22;
const wide = character => {
  if (character===" ") return space;
  if (!letters[character]) throw new Error("No letter for "+character);
  return letters[character][0];
};
// A stroke given its breadth, as four corners for each piece of it. Where it bends gently or squarely the pieces meet on a
// mitre, so that a curve has an even edge; at a sharper point, and at its ends, each runs on by half the breadth.
export function ribbon(points, half) {
  const stroke = points.filter(([x,y],i) => !i || hypot(x-points[i-1][0],y-points[i-1][1]) > 1e-6);
  const ways = stroke.slice(1).map(([c,d],i) => { const [a,b] = stroke[i], far = hypot(c-a,d-b); return [(c-a)/far,(d-b)/far]; });
  const closed = hypot(stroke[0][0]-stroke.at(-1)[0],stroke[0][1]-stroke.at(-1)[1]) < 1e-6;
  // The two sides of the stroke at one end of piece i: the end it shares with piece j, if there is one.
  const side = ([x,y], i, j, on) => {
    const [u,v] = ways[i], [p,q] = ways[j] ?? [-u,-v], along = u*p+v*q;
    if (along < -.1) return [1,-1].map(k => [x+half*(on*u-k*v),y+half*(on*v+k*u)]);
    const far = half/(1+along);
    return [1,-1].map(k => [x-k*(v+q)*far,y+k*(u+p)*far]);
  };
  return ways.map((_,i) => {
    const n = ways.length, [a,b] = side(stroke[i],i,i || !closed ? i-1 : n-1,-1), [d,c] = side(stroke[i+1],i,i<n-1 || !closed ? i+1 : 0,1);
    return [a,d,c,b];
  });
}
// How long a line is, in letter heights, with room after its last letter: what it takes up when it closes on itself.
export const length = text => [...text].reduce((sum,character) => sum+wide(character)+between,0);
// Lays the words round a circle on the floor, their feet outward and their heads toward its middle, so that they read from
// outside it. ring: the radius at their feet. tall: their height. They are spaced to close the circle exactly.
export function around(text, { ring, tall, bold, z, material, turn = 0 }, { quad }) {
  const middle = ring-tall/2, spare = (2*PI*middle/tall-length(text))/[...text].length;
  if (spare < 0) throw new Error("The words do not fit round the circle: "+text);
  const at = (u, v) => { const a = turn-u*tall/middle, r = ring-v*tall; return [r*sin(a),r*cos(a),z]; };
  let along = spare/2;
  for (const character of text) {
    for (const stroke of letters[character]?.slice(1) ?? []) for (const four of ribbon(stroke,bold/tall/2)) quad(...four.map(([x,y]) => at(along+x,y)),material);
    along += wide(character)+between+spare;
  }
}
// Lays the words in a straight line about its middle. at(u, v): the point that lies u metres to the right of the middle and
// v metres over the letters' feet, as their reader sees it.
export function along(text, { at, tall, bold, material }, { quad }) {
  let from = -(length(text)-between)/2;
  for (const character of text) {
    for (const stroke of letters[character]?.slice(1) ?? []) for (const four of ribbon(stroke,bold/tall/2)) quad(...four.map(([x,y]) => at((from+x)*tall,y*tall)),material);
    from += wide(character)+between;
  }
}
