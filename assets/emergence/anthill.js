// The computer by the way into the lattice, on which the owner's Langton's ant simulator runs (wavelab.js): its place, its stand,
// cut like the blocks along the walls, and the ant that walks its screen while nobody is at it.
import { glass, machine } from "./helm.js";
const { sin, cos } = Math;

export const anthill = { x:1.88, y:-4.30, turn:1.45, clear:.68, z:1.17 };
const [s,c] = [sin(anthill.turn),cos(anthill.turn)], out = .205, setting = { width:320, height:240 };
anthill.screen = [anthill.x-out*s,anthill.y-out*c,anthill.z];
anthill.keys = { x:anthill.x-1.10*s, y:anthill.y-1.10*c, face:anthill.turn };
// Whether a visitor can stand here.
export const roundAnthill = (x, y) => Math.hypot(x-anthill.x,y-anthill.y) > anthill.clear;

export function anthillModel(kit) {
  const { box } = kit;
  // One block of the canyon, with its brass cap and its slot of light toward the reader.
  box(0,-.02,.385,.74,.60,.77,2); box(0,-.02,.785,.77,.63,.026,0); box(0,-.02,.809,.75,.61,.022,2);
  box(0,-.322,.56,.24,.012,.075,4); box(0,-.02,.03,.76,.62,.06,0);
  machine(kit);
}

// --- What its screen shows: the ant's first steps, worked out as they are drawn, until its road leaves the glass ---
const cell = 3, wide = 107, tall = 60, start = [74,23], last = 12150, pace = 330;
let grid, ant, done = -1;
function begin() {
  grid = new Uint8Array(wide*tall);
  ant = { x:start[0], y:start[1], way:0 };
  done = 0;
}
function step() {
  const at = ant.y*wide+ant.x;
  ant.way = (ant.way+(grid[at] ? 3 : 1))%4;
  grid[at] ^= 1;
  ant.x = (ant.x+[0,1,0,-1][ant.way]+wide)%wide;
  ant.y = (ant.y+[-1,0,1,0][ant.way]+tall)%tall;
  done++;
}
export function trail(ctx, time, awake) {
  const { width:w, height:h } = setting, wanted = Math.floor(time*pace)%last, top = h-tall*cell;
  if (done<0 || wanted<done) begin();
  while (done<wanted) step();
  // Morningstar's night, and its gold, rose and violet, as the terminal behind it has them.
  ctx.fillStyle = "#0a0720"; ctx.fillRect(0,0,w,h);
  const dusk = ctx.createLinearGradient(0,top,0,h);
  dusk.addColorStop(0,"#c4b5fd"); dusk.addColorStop(1,"#f9a8d4");
  ctx.fillStyle = dusk;
  for (let j=0;j<tall;j++) for (let i=0;i<wide;i++) if (grid[j*wide+i]) ctx.fillRect(i*cell,top+j*cell,cell-.6,cell-.6);
  ctx.fillStyle = "#fcd34d"; ctx.fillRect(ant.x*cell-1.5,top+ant.y*cell-1.5,cell+3,cell+3);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "900 27px Arial, Helvetica, sans-serif"; ctx.fillStyle = "#eee8f8"; ctx.fillText("LANGTON’S ANT",w/2,28);
  ctx.font = "700 14px 'JetBrains Mono', monospace"; ctx.fillStyle = "#f9a8d4";
  if (awake || time%2.4<1.7) ctx.fillText(awake ? "running" : "press to let it out",w/2,51);
  ctx.font = "700 13px 'JetBrains Mono', monospace"; ctx.textAlign = "right"; ctx.fillStyle = "#fcd34d"; ctx.fillText("step "+done.toLocaleString("en-US"),w-12,h-14);
}
anthill.tube = { at:anthill.screen, turn:anthill.turn, glass, setting, show:trail, light:[.66,.50,1] };
