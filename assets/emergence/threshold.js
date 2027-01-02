// The doorway between the hall and a world: the last of the building before the world begins. It keeps the outline the
// older doorways have (landmarks.js), in jointed ivory and bronze. A visitor arrives inside it.
import { door, glazing } from "./landmarks.js";
import { made } from "./materials.js";
import { along } from "./inscription.js";
import { columns, fluted } from "./columns.js";
const { cos, sin, PI, min, max, abs, atan2 } = Math;
const tau = PI*2, sides = [-1,1];

// The rooms that have it. In two of them it is cut into a wall, and has no piers and no beam of its own.
export const built = new Set([0,1,2,3,4,5,7,8,11,6,12]);
const inWall = new Set([6,12]);
// Where a visitor can stand in it: this far to either side of the middle, and south to the lit doors. They arrive at start. These
// are for the door of a room whose wall is where most have it; passageOf gives those of any room, or null where there is none.
export const passage = { half:.62, start:-8.5, end:-8.55, mouth:-5.86 };
// The wave room's door is only so deep that a visitor starts in the opening itself (poolroom.js).
const shallow = { ...passage, start:-7.2, end:-7.25 };
export function passageOf(room) {
  if (room===9) return shallow;
  if (!built.has(room)) return null;
  const on = door.at(room)-door.at(0);
  return { ...passage, start:passage.start+on, end:passage.end+on };
}
export function inPassage(room, x, y) {
  const own = passageOf(room);
  return !!own && abs(x)<own.half && y>own.end && y<=own.mouth;
}

// Heights over the floor of a room, whose own seams end 13 mm up: a bed that shows as the joints, what is laid on it, and bronze.
export const level = { bed:.014, stone:.015, metal:.016, words:.0165 };
const joint = .006, rim = .075, deep = .90, inner = door.half-.14, glass = 2.05;
// Courses to the spring of the arch, the stones over it, and how wide and high the wall round it is between its piers.
const courses = 5, wedges = 9, free = { half:1.75, rise:1.95 }, cut = { half:1.42, rise:1.40 };
const ivory = cut => made("ivory",cut), bronze = made("bronze"), mortar = made("verde");
// Each stone lies nearly level, and no two beside each other were sawn alike.
const lying = [0,1,9];

// The stones round the opening, as [lower edge, upper edge, cut] of each: metres up a jamb, or a turn along the arch.
const jambs = Array.from({ length:courses },(_,i) => [i*door.spring/courses,(i+1)*door.spring/courses,i]);
const voussoirs = Array.from({ length:wedges },(_,i) => [i*PI/wedges,(i+1)*PI/wedges,i]);

// The wall's face round the opening, at depth y.
function face({ quad }, y, { half, rise }) {
  const from = door.half+rim-.01, corner = atan2(rise,half);
  const out = a => min(half/max(1e-9,abs(cos(a))),rise/max(1e-9,sin(a)));
  const on = (a, r, v) => [r*cos(a),v,door.spring+r*sin(a)];
  for (const s of sides) {
    quad([s*from,y-.004,0],[s*half,y-.004,0],[s*half,y-.004,door.spring],[s*from,y-.004,door.spring],mortar);
    for (const [low,high,i] of jambs) quad([s*from,y,low+joint/2],[s*half,y,low+joint/2],[s*half,y,high-joint/2],[s*from,y,high-joint/2],ivory(lying[(i+(s>0))%3]));
  }
  for (const [low,high,i] of voussoirs) {
    // Cut where the wall turns its corner, so that the outline stays square.
    const cuts = [low,(low+high)/2,high,...[corner,PI-corner].filter(a => a>low && a<high)].sort((a,b) => a-b);
    for (let k=1;k<cuts.length;k++) {
      const [a,b] = [cuts[k-1],cuts[k]], open = a===low ? joint/2 : 0, shut = b===high ? joint/2 : 0;
      quad(on(a,from,y-.004),on(b,from,y-.004),on(b,out(b),y-.004),on(a,out(a),y-.004),mortar);
      quad(on(a+open/from,from,y),on(b-shut/from,from,y),on(b-shut/out(b),out(b),y),on(a+open/out(a),out(a),y),ivory(Math.round((low+high)/2/PI*10)));
    }
  }
}
// A piece of the passage, half h across, from depth `near` to depth `far`: its jambs and its vault.
function ring({ quad }, h, near, far, shift) {
  const n = 2*wedges, on = (a, r, v) => [r*cos(a),v,door.spring+r*sin(a)], back = h+.004, end = far-4*joint, [v,w] = [near-joint/2,far+joint/2];
  for (const s of sides) {
    quad([s*back,near,0],[s*back,end,0],[s*back,end,door.spring],[s*back,near,door.spring],mortar);
    for (const [low,high,i] of jambs) quad([s*h,v,low+joint/2],[s*h,w,low+joint/2],[s*h,w,high-joint/2],[s*h,v,high-joint/2],ivory(lying[(i+shift+(s>0))%3]));
  }
  for (let k=0;k<n;k++) {
    const a = k*PI/n, b = (k+1)*PI/n, open = k%2 ? 0 : joint/2/h, shut = k%2 ? joint/2/h : 0;
    quad(on(a,back,near),on(b,back,near),on(b,back,end),on(a,back,end),mortar);
    quad(on(a+open,h,v),on(b-shut,h,v),on(b-shut,h,w),on(a+open,h,w),ivory(lying[((k>>1)+shift)%3]));
  }
}
// A flat band that follows the opening, between two breadths, each at its own depth.
function band({ quad }, [h, v], [r, w], m) {
  const n = 2*wedges, edge = (r, v) => [[-r,v,0],...Array.from({ length:n+1 },(_,i) => { const a = PI-i*PI/n; return [r*cos(a),v,door.spring+r*sin(a)]; }),[r,v,0]];
  const a = edge(h,v), b = edge(r,w);
  for (let i=1;i<a.length;i++) quad(a[i-1],a[i],b[i],b[i-1],m);
}
// The piers that end the wall, course on course, and the beam over them.
function frame(kit, y, column = fluted) {
  const { box } = kit;
  const rows = 8, row = 4.1/rows;
  for (const s of sides) {
    box(s*2.0,y-.42,2.05,.49,.83,4.09,mortar);
    for (let i=0;i<rows;i++) box(s*2.0,y-.42,(i+.5)*row,.5,.84,row-joint,ivory(lying[(i+(s>0))%3]));
    // The pair of columns beside the door belongs to the room.
    column(kit,s*1.72,y+.24,s);
  }
  box(0,y-.42,4.19,4.9,1.02,.18,ivory(0)); box(0,y-.42,4.33,4.6,.9,.10,bronze); box(0,y-.42,4.47,4.2,.8,.20,ivory(1));
}
// Cut into a wall, the stone stands a hand proud of it, in an edge of bronze, under a lintel with the museum's name.
function lintel({ quad, box }, y) {
  const { half, rise } = cut, top = door.spring+rise;
  for (const s of sides) {
    quad([s*half,y,0],[s*half,y-.12,0],[s*half,y-.12,top],[s*half,y,top],ivory(0));
    box(s*(half+.012),y-.01,top/2,.024,.06,top,bronze);
  }
  box(0,y+.01,top+.012,2*half+.10,.14,.024,bronze); box(0,y+.01,top+.124,2*half+.20,.18,.20,ivory(0)); box(0,y+.01,top+.238,2*half+.26,.22,.028,bronze);
}
// Flags in the passage, and the bronze sill between them and the world.
export const sill = { from:-7.20, to:-6.95, tall:.15 };
const foot = 1.46;
function floor({ quad }, y, foot) {
  const flat = (x, u, v, w, z, m) => quad([x,v,z],[u,v,z],[u,w,z],[x,w,z],m), { half } = door, back = y-glass, rows = 3, wide = half/2, from = y-.15, to = y+.10, long = (from-back)/rows;
  flat(-half,half,back,from,level.bed,mortar);
  for (let i=0;i<4;i++) for (let j=0;j<rows;j++)
    flat(-half+i*wide+joint/2,-half+(i+1)*wide-joint/2,back+j*long+joint/2,back+(j+1)*long-joint/2,level.stone,ivory(lying[(i+j)%3]));
  flat(-half,half,from,to,level.stone,bronze);
  // In front of the wall it runs on to the feet of the shafts.
  for (const s of sides) flat(min(s*half,s*foot),max(s*half,s*foot),y,to,level.stone,bronze);
}
// Where the floor in front of it is free for the room's own pattern (patterns.js).
export const apron = { half:1.37, from:sill.to+.03, to:-4.88, wall:door.at(0), foot };
// The museum's name over the door, for whoever turns round to it, and the room's in its sill, for whoever walks in.
export const named = name => name.toUpperCase();
function words(kit, y, name, [out, foot, tall]) {
  along("MUSEUM OF EMERGENCE",{ at:(u,v) => [-u,y+out,foot+v], tall, bold:tall*.1556, material:mortar },kit);
  along(named(name),{ at:(u,v) => [u,y-.10+v,level.words], tall:sill.tall, bold:.022, material:ivory(0) },kit);
}
// name: what the room is called. pattern: what is inlaid in its floor at the door (patterns.js), if anything is.
export function threshold({ room, name, pattern }, kit) {
  const y = door.at(room), { half } = door, set = inWall.has(room);
  face(kit,y,set ? cut : free);
  if (set) lintel(kit,y); else frame(kit,y,columns[room]);
  // Bronze follows the opening, and a second, deeper arch frames the light.
  band(kit,[half,y+.03],[half+rim,y+.03],bronze); band(kit,[half+rim,y+.03],[half+rim,y],bronze); band(kit,[half,y+.03],[half,y],bronze);
  ring(kit,half,y,y-deep,0);
  band(kit,[half,y-deep],[inner,y-deep],ivory(1));
  ring(kit,inner,y-deep,y-deep-1,1);
  band(kit,[inner,y-deep-1],[inner-.08,y-deep-1],bronze);
  // The frame runs back past the glass, so that from inside the passage nothing shows between the two.
  band(kit,[inner-.08,y-deep-1],[inner-.08,y-glass],bronze);
  floor(kit,y,set ? cut.half : foot);
  pattern?.(kit,apron);
  words(kit,y,name,set ? [.104,door.spring+cut.rise+.066,.116] : [.092,4.1225,.135]);
  glazing(kit,y);
}
