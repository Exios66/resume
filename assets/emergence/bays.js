// The exhibits of the rotunda: where each dial hangs and where a visitor stands to look at it. Six stand on
// plinths in their bays; the mailroom's hangs on the west pier, over its letter chute, across from the garden gate.
import { chute } from "./mailroom.js";
import { lectern } from "./lectern.js";
import { lift } from "./lift.js";

// turn: its direction from the centre. r, z and size: the middle of the dial and its breadth, in metres.
// stand: how far out a visitor steps up to it. clear: how near its foot a visitor may walk. room: what it opens.
export const bays = [
  ...Array.from({ length:6 },(_,i) => ({ turn:i*Math.PI/3, r:5.4, z:2.285, size:1.87, stand:2.9, clear:1.82, room:i })),
  { turn:chute.turn, r:chute.r, z:chute.z, size:chute.size, stand:chute.stand, clear:.95, room:8 }
].map(bay => ({ ...bay, x:bay.r*Math.sin(bay.turn), y:bay.r*Math.cos(bay.turn) }));
// Where the hall's floor can be walked: clear of the wall, the plinths, the chute, the lectern and the lift.
const solid = [...bays,lectern.foot,lift];
export const hallPath = (x,y) => Math.hypot(x,y) <= 5.65 && solid.every(at => Math.hypot(x-at.x,y-at.y) >= at.clear);
// The order they are met in, walking round clockwise from the north.
export const tour = bays.map((_,i) => i).sort((a,b) => bays[a].turn-bays[b].turn);
// The spaces reached by themselves and not through an exhibit: the aquarium, the garden and the wave room, upstairs
// the gallery and its rooms, and the lower level.
export const isGallery = room => room===6 || room===7 || room>=9;
// The number of the court before the doors, where a visit begins. 13 is kept for the floor below the hall.
export const entrance = 14;
// The turn from one bay to another, the short way round.
export const swing = (from,to) => Math.atan2(Math.sin(bays[to].turn-bays[from].turn),Math.cos(bays[to].turn-bays[from].turn));
