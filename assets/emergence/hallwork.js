// The hall's own architecture: the tiled medallion in the middle of its floor with the words round it, the turned plinths
// the exhibits stand on, the pierced bronze under the murals, and the
// lanterns. It is laid over the mesh in rotunda.bin.
import { made } from "./materials.js";
import { stood } from "./mesh.js";
import { pendant, bulb } from "./furnishings.js";
import { rhombs, lie } from "./penrose.js";
import { around } from "./inscription.js";
import { turned, rounded, inlaid, trimmed, drawnIn } from "./joinery.js";
const { sin, cos, PI } = Math;
const tau = PI*2;

// The floor lies 5 mm below zero and its brass circles end 6 mm above it. Everything here is let in between the two, so that
// it is walked over and is mirrored as the floor is.
export const medallion = { tiles:.99, joint:.005, edge:.21, words:"EMERGENCE IS A PATTERN THAT SIMPLE RULES MAKE TOGETHER · " };
export const plaque = "A PENROSE TILING · TWO SHAPES AND ONE JOINING RULE · NO SHIFT LAYS IT OVER ITSELF · ";
function floor(kit) {
  const { quad } = kit, { tiles, joint, edge, words } = medallion;
  const ring = (from, to, z, m, n = 96) => { for (let k=0;k<n;k++) { const at = (j, r) => [r*sin(j*tau/n),r*cos(j*tau/n),z]; quad(at(k,from),at(k+1,from),at(k+1,to),at(k,to),m(k)); } };
  // A bed of bronze shows as the joints. The pale rhombs are broad, the dark ones narrow, each sawn along its own length.
  inlaid(kit,Array.from({ length:96 },(_,k) => [(tiles+.012)*sin(k*tau/96),(tiles+.012)*cos(k*tau/96)]),.001,made("bronze"));
  for (const tile of rhombs(tiles,edge)) {
    const left = trimmed(drawnIn(tile.corners,joint/2),tiles);
    if (left.length > 2) inlaid(kit,left,.003,made(tile.thin ? "verde" : "ivory",lie(tile)));
  }
  // Two rings of words: what the tiling is, and round it what the museum says.
  ring(tiles+.012,1.148,.001,() => made("verde"));
  ring(1.172,1.307,.001,k => made("ivory",Math.floor(k/8)*3));
  around(plaque,{ ring:1.110, tall:.066, bold:.0095, z:.003, material:made("ivory"), turn:PI },kit);
  around(words,{ ring:1.290, tall:.098, bold:.015, z:.003, material:made("verde"), turn:PI },kit);
}

// One plinth's outline from the floor to the middle of its top. It encloses the twelve-sided blocks it replaces, corners and
// all, with half a centimetre to spare, and stays clear of where a visitor can walk.
const faced = (name, points) => points.map(([r,z]) => [r,z,made(name)]);
export const sides = 40;
export const outline = [
  [1.585,-.005],
  ...faced("ivory",[...rounded([1.585,.112],[1.550,.152]),[1.425,.152]]),
  ...faced("bronze",[...rounded([1.425,.205],[1.395,.242]),[1.265,.242]]),
  ...faced("verde",[...rounded([1.265,.352],[1.230,.392]),[1.040,.392],...rounded([1.040,.392],[.915,.53],false,4),[.915,.910]]),
  ...faced("bronze",[...rounded([.930,.910],[1.055,.950],false),[1.055,1.030]]),
  ...faced("ivory",[[1.165,1.030],...rounded([1.165,1.130],[1.130,1.172]),[.976,1.172]]),
  ...faced("bronze",[...rounded([.976,1.188],[.962,1.205]),[0,1.205]])
];
// Under each mural runs a band of green. Bronze is set into it in three lights, in a rounded frame.
function grilles({ quad, rod }, turn) {
  const s = sin(turn), c = cos(turn), at = (x, y, z) => [x*c+y*s,y*c-x*s,z], low = .455, high = .830, face = 7.064;
  for (let k=-1;k<=1;k++) {
    const [from,to] = [k*1.5-.70,k*1.5+.70];
    quad(at(from,face,low),at(to,face,low),at(to,face,high),at(from,face,high),made("grille"));
    for (const z of [low,high]) rod(at(from,face-.006,z),at(to,face-.006,z),.016,made("bronze"));
    for (const x of [from,to]) rod(at(x,face-.006,low),at(x,face-.006,high),.016,made("bronze"));
  }
}
// The lanterns, two before each window, at a height of each window's own. Nine lamps hang in every arch.
export const lanterns = { heights:[3.6,4.1,3.3,3.9,3.45,4.2], aside:2.07, out:5.85 };
const metals = m => m===1 ? made("bronze") : m===2 ? made("gilt") : m;
function lights(kit, turn, high) {
  const s = sin(turn), c = cos(turn), at = (x, y, z) => [x*c+y*s,y*c-x*s,z];
  for (const side of [-1,1]) stood(kit,pendant,...at(side*lanterns.aside,lanterns.out,high),1,-turn,metals);
  for (let j=0;j<17;j+=2) {
    // Each points from the arch to its middle.
    const a = (j-8)*PI/17, out = [sin(a),cos(a)];
    const point = k => { const [x,y,z] = [0,1,2].map(i => bulb.at[3*k+i]/4000); return at((2.19+z)*out[0]+x*out[1],7.1+y,4.3+(2.19+z)*out[1]-x*out[0]); };
    for (let k=0;k<bulb.index.length;k+=3) kit.tri(...[0,1,2].map(i => point(bulb.index[k+i])),metals(bulb.material[bulb.index[k]]));
  }
}
export function hallwork(kit) {
  floor(kit);
  for (let k=0;k<6;k++) {
    const turn = k*PI/3;
    turned(kit,5.4*sin(turn),5.4*cos(turn),outline,sides);
    grilles(kit,turn);
    lights(kit,turn,lanterns.heights[k]);
  }
}
