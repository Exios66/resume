// The doorway between the hall and a world: the last of the building before the world begins. It keeps the outline the
// older doorways have (landmarks.js), in jointed ivory and bronze. A visitor arrives inside it.
import { door, glazing } from "./landmarks.js";
import { made } from "./materials.js";
import { along } from "./inscription.js";
const { cos, sin, PI, min, max, abs, atan2 } = Math;
const tau = PI*2, sides = [-1,1];

// The rooms that have it.
export const built = new Set([3]);
// Where a visitor can stand in it: this far to either side of the middle, and south to the lit doors. They arrive at start.
export const passage = { half:.62, start:-8.5, end:-8.55, mouth:-5.86 };
export const inPassage = (room, x, y) => built.has(room) && abs(x)<passage.half && y>passage.end && y<=passage.mouth;

// Heights over the floor of a room, whose own seams end 13 mm up: a bed that shows as the joints, what is laid on it, and bronze.
export const level = { bed:.014, stone:.015, metal:.016, words:.0165 };
const joint = .006, rim = .075, deep = .90, inner = door.half-.14, glass = 2.05;
// Courses to the spring of the arch, the stones over it, and how wide and high the wall round it is between its piers.
const courses = 5, wedges = 9, wall = { half:1.75, rise:1.95 };
const ivory = cut => made("ivory",cut), bronze = made("bronze"), mortar = made("verde");
// Each stone lies nearly level, and no two beside each other were sawn alike.
const lying = [0,1,9];

// The stones round the opening, as [lower edge, upper edge, cut] of each: metres up a jamb, or a turn along the arch.
const jambs = Array.from({ length:courses },(_,i) => [i*door.spring/courses,(i+1)*door.spring/courses,i]);
const voussoirs = Array.from({ length:wedges },(_,i) => [i*PI/wedges,(i+1)*PI/wedges,i]);

// The wall's face round the opening, at depth y.
function face({ quad }, y) {
  const { half, rise } = wall, from = door.half+rim-.01, corner = atan2(rise,half);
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
function frame({ box, quad }, y) {
  const rows = 8, row = 4.1/rows;
  for (const s of sides) {
    box(s*2.0,y-.42,2.05,.49,.83,4.09,mortar);
    for (let i=0;i<rows;i++) box(s*2.0,y-.42,(i+.5)*row,.5,.84,row-joint,ivory(lying[(i+(s>0))%3]));
    // Fluted shafts stand either side, on bases, under bronze caps.
    const x = s*1.72, at = (j,r,z) => [x+r*cos(j*tau/20),y+.24+r*sin(j*tau/20),z], flute = j => j%2 ? .165 : .195;
    for (let j=0;j<20;j++) quad(at(j,flute(j),.24),at(j+1,flute(j+1),.24),at(j+1,flute(j+1)*.88,3.62),at(j,flute(j)*.88,3.62),ivory(s>0 ? 1 : 9));
    box(x,y+.24,.12,.52,.52,.24,ivory(0)); box(x,y+.24,3.68,.42,.42,.12,bronze); box(x,y+.24,3.86,.52,.52,.24,ivory(0));
  }
  box(0,y-.42,4.19,4.9,1.02,.18,ivory(0)); box(0,y-.42,4.33,4.6,.9,.10,bronze); box(0,y-.42,4.47,4.2,.8,.20,ivory(1));
}
// Flags in the passage, and the bronze sill between them and the world.
export const sill = { from:-7.20, to:-6.95, tall:.15 };
function floor({ quad }, y) {
  const flat = (x, u, v, w, z, m) => quad([x,v,z],[u,v,z],[u,w,z],[x,w,z],m), { half } = door, back = y-glass, rows = 3, wide = half/2, long = (sill.from-back)/rows;
  flat(-half,half,back,sill.from,level.bed,mortar);
  for (let i=0;i<4;i++) for (let j=0;j<rows;j++)
    flat(-half+i*wide+joint/2,-half+(i+1)*wide-joint/2,back+j*long+joint/2,back+(j+1)*long-joint/2,level.stone,ivory(lying[(i+j)%3]));
  flat(-half,half,sill.from,sill.to,level.stone,bronze);
  // In front of the wall it runs on to the feet of the shafts.
  for (const s of sides) flat(min(s*half,s*1.40),max(s*half,s*1.40),y,sill.to,level.stone,bronze);
}
// The apron in front of it: the room's own pattern, in a frame of bronze that comes up through the floor of the world.
export const apron = { half:1.37, from:sill.to+.03, to:-4.88 };
function laid(kit, pattern) {
  const { half, from, to } = apron, wide = .03, low = -.006, tall = level.stone-low, z = low+tall/2, long = to-from+2*wide;
  for (const s of sides) kit.box(s*(half+wide/2),(from+to)/2,z,wide,long,tall,bronze);
  for (const y of [from-wide/2,to+wide/2]) kit.box(0,y,z,2*half,wide,tall,bronze);
  pattern(kit,apron);
}
// The museum's name over the door, for whoever turns round to it, and the room's in its sill, for whoever walks in.
export const named = name => name.toUpperCase();
function words(kit, y, name) {
  along("MUSEUM OF EMERGENCE",{ at:(u,v) => [-u,y+.092,4.1225+v], tall:.135, bold:.021, material:mortar },kit);
  along(named(name),{ at:(u,v) => [u,sill.from+.05+v,level.words], tall:sill.tall, bold:.022, material:ivory(0) },kit);
}
// name: what the room is called. pattern: what is laid in its apron (patterns.js).
export function threshold({ name, pattern }, kit) {
  const y = door.at(0), { half } = door;
  face(kit,y);
  frame(kit,y);
  // Bronze follows the opening, and a second, deeper arch frames the light.
  band(kit,[half,y+.03],[half+rim,y+.03],bronze); band(kit,[half+rim,y+.03],[half+rim,y],bronze); band(kit,[half,y+.03],[half,y],bronze);
  ring(kit,half,y,y-deep,0);
  band(kit,[half,y-deep],[inner,y-deep],ivory(1));
  ring(kit,inner,y-deep,y-deep-1,1);
  band(kit,[inner,y-deep-1],[inner-.08,y-deep-1],bronze);
  // The frame runs back past the glass, so that from inside the passage nothing shows between the two.
  band(kit,[inner-.08,y-deep-1],[inner-.08,y-glass],bronze);
  floor(kit,y);
  laid(kit,pattern);
  words(kit,y,name);
  glazing(kit,y);
}
