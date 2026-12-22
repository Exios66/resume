// Where the museum's sounds come from, in the metres of each room's own plan. The things that make
// them are drawn at the same places: air stones by motes.js, the falls, spout and chimes by garden.js.
import { columns, alcoves, tunnel, dome, tank } from "./aquarium.js?v=cd30e53eec";
import { pond, pads } from "./garden.js?v=ef462a4889";

export { airStones } from "./aquarium.js?v=cd30e53eec";
export const fountain = [[0,0]];
export const skeleton = [[-1,-3.1]];
export const jellies = columns;
export const outlets = alcoves.map(({ x, y }) => [(x[0]+x[1])/2, (y[0]+y[1])/2]);
export const pools = [[-3.4,-1.5],[3.4,-1.5],[-3.4,4.5],[3.4,4.5]];
export const falls = [[3.55,18.5]];
export const chimes = [[-1.9,20.1]];
export const spout = [[-4.35,10.35]];
export const frogs = pads.slice(0,3).map(([x,y]) => [x,y]);
export const shore = [[-2.3,pond.y-1.6],[2.5,pond.y+1.2]];
// The spout tips once in this many seconds of the garden's own clock.
export const spoutBeat = 17;
// How far inside the water a visitor is: 1 in the tunnel and the dome, 0 in the halls.
export function immersed(x, y) {
  const edge = Math.min(y+.6, tank.north+.6-y)/1.6, within = Math.abs(x) < tunnel.half+.3 || Math.hypot(x, y-dome.y) < dome.r;
  return within ? Math.max(0, Math.min(1, edge)) : 0;
}
// What the garden is paved with here: stone down the middle and on the terrace, boards elsewhere.
export const paving = (x, y) => y > 20.25 || Math.abs(x) < 1.75 && y < 9.2 ? "stone" : "wood";
