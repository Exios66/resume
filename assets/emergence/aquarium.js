// The aquarium: its plan, and everything in it that does not swim. A glass tunnel runs from the south
// hall through the tank to the north gallery and widens into a dome half way; the east gallery closes
// the loop past the tank's long side. The plan below is the single source for where a visitor can
// stand and what they can see from there (walk.js), what the chart draws, how much water a sight line
// crosses (tankShape, in every shader that draws the tank) and where the animals may swim (reef.js).
import { skeletons } from "./bones.js";
import { inPassage } from "./threshold.js";
import { made } from "./materials.js";
const { cos, sin, PI, abs, min, max, hypot, sqrt, asin, atan2 } = Math;
const tau = PI*2;

export const tank = { x:14, north:16, floor:-1.28, top:8.6 };
export const tunnel = { half:1.35, spring:1.45, crown:2.8 };
export const dome = { y:8, r:3, spring:.55, crown:3.55 };
// The bench inside the dome: how far round from north it runs on either side, between the tunnel's two mouths.
const mouthTurn = asin(tunnel.half/dome.r), benchStep = (PI-2*mouthTurn)/20;
export const domeBench = [mouthTurn+2*benchStep,mouthTurn+18*benchStep];
// Two small tanks set into the walls of the passages, x from and to, y front and back.
export const alcoves = [{ x:[7.6,12.9], y:[-3,-1.75], z:[.72,2.5] }, { x:[7.6,12.9], y:[19,17.75], z:[.72,2.5] }];
// The jellies' columns in the north gallery.
export const columns = [[-3.7,19.4],[3.7,19.4]], columnRadius = .92;

// Where the air stones lie, clear of the glass and of the animals' favourite corals.
export const airStones = [[-2.35,5.05],[2.5,11.4],[-8.6,2.6],[9.6,13.3],[12.4,6.9],[-5.2,13.2]];

// Where a visitor can stand: x from and to, y from and to.
export const decks = [
  [-6.05,6.05,-5.86,-.86], [-.86,.86,-1,17], [-6.05,6.05,16.86,21.4],
  [5.9,17.15,-5.7,-3.5], [14.86,17.15,-5.7,21.4], [5.9,17.15,19.5,21.4]
];
// What stands in the way: two flights of seats that look into the great window, each with a sign at its end by the
// aisle (x from and to, y from and to), then round things.
export const seats = [[-4.1,-1.66,-3.06,-1.94],[1.66,5.6,-3.06,-1.94]];
// How high a visitor's eyes are on their feet, and above the seat they have sat down on.
export const standing = 1.8, sitting = .75;
export const bathysphere = [-5.0,-5.1,.86];
// Where a visitor can sit: on either flight of seats, looking into the great window, or on the bench round the dome,
// looking across it to the glass on the far side. Gives the place on the nearest seat within reach, and which way it looks.
// Between the door and the great window nothing stands in the way, so the seats are in reach from anywhere there.
export function seatBy(x,y,reach = y < seats[0][2] ? 3.6 : 1.5) {
  const at = (u,v,z,face,aim) => ({ x:u, y:v, face, aim, eye:z+sitting, off:hypot(u-x,v-y) });
  const places = seats.map(([l,r,b,t]) => {
    // Whoever comes from the door takes the upper row; whoever is by the window, the lower.
    const upper = y < (b+t)/2;
    return at(max(l+.6,min(r-.6,x)),upper ? b+(t-b)*.25 : b+(t-b)*.75,upper ? .84 : .42,0,-.1);
  });
  const a = atan2(x,y-dome.y), [from,to] = domeBench, turn = (x<0 ? -1 : 1)*max(from+.12,min(to-.12,abs(a)));
  places.push(at(2.6*sin(turn),dome.y+2.6*cos(turn),.42,turn+PI,-.12));
  const best = places.reduce((p,q) => q.off < p.off ? q : p);
  return best.off < reach ? best : null;
}
// Whether a point of the floor plan is on a seat a visitor could mean by tapping it.
export const onSeat = (x,y) => seats.some(([l,r,b,t]) => x>l && x<r && y>b && y<t) ||
  abs(hypot(x,y-dome.y)-2.63) < .25 && abs(atan2(x,y-dome.y)) > domeBench[0] && abs(atan2(x,y-dome.y)) < domeBench[1];
// Where a visitor who has just come in stops: far enough back to take in the whale over the great window.
export const arrival = -5.3;
export function aquariumPath(x,y) {
  if (inPassage(6,x,y)) return true;
  if (hypot(x,y-dome.y) < 2.2) return true;
  if (!decks.some(([l,r,b,t]) => x>l && x<r && y>b && y<t)) return false;
  // The nook behind the bathysphere cannot be reached, so nobody is sent there.
  if (x < bathysphere[0] && y < bathysphere[1] && x+y < bathysphere[0]+bathysphere[1]-.9) return false;
  if (seats.some(([l,r,b,t]) => x>l-.3 && x<r+.3 && y>b-.3 && y<t+.3)) return false;
  return [...columns.map(([u,v]) => [u,v,columnRadius]),bathysphere].every(([u,v,r]) => hypot(x-u,y-v) > r+.42);
}

// Walls that hide things, each on a plane of constant x or y: where it runs, and its openings
// (along the wall from and to, height from and to).
const mouth = [-tunnel.half,tunnel.half,0,tunnel.crown], doorway = 3.2;
export const windows = {
  south:[-6.4,6.4,.26,6.34], north:[-6.4,6.4,.26,4.9],
  east:[[.8,5.2,.3,4.5],[5.8,10.2,.3,4.5],[10.8,15.2,.3,4.5]]
};
export const walls = [
  { y:0, run:[-tank.x,tank.x], open:[windows.south,mouth] },
  { y:tank.north, run:[-tank.x,tank.x], open:[windows.north,mouth] },
  { x:tank.x, run:[-6.4,22], open:[...windows.east,[-6.2,-3,0,doorway],[19,22,0,doorway]] },
  { x:6.5, run:[-6.4,0], open:[[-6.2,-3,0,doorway]] },
  { x:6.5, run:[16,22], open:[[19,22,0,doorway]] },
  ...alcoves.map(({ x, y, z }) => ({ y:y[0], run:[6.5,tank.x], open:[[...x,...z]] }))
];
// Whether the sight line from a visitor's eye to a point passes every wall through an opening.
export function clearSight(x,y,u,v,w,eye = standing) {
  return walls.every(wall => {
    const [from,to,a,b] = wall.y===undefined ? [x,u,y,v] : [y,v,x,u], at = wall.y ?? wall.x;
    if ((from-at)*(to-at) >= 0) return true;
    const t = (at-from)/(to-from), along = a+(b-a)*t, up = eye+(w-eye)*t;
    if (along<wall.run[0] || along>wall.run[1]) return true;
    return wall.open.some(([l,r,low,high]) => along>l && along<r && up>low && up<high);
  });
}

const n = v => v.toFixed(3);
// The tank in GLSL: whether a point is under water, and how many metres of water lie between two points.
export const tankShape = `
float span(vec3 a, vec3 d, vec3 low, vec3 high) {
  vec3 s=(low-a)/d, e=(high-a)/d, first=min(s,e), last=max(s,e);
  return max(0.,min(min(last.x,last.y),min(last.z,1.))-max(max(first.x,first.y),max(first.z,0.)));
}
float wet(vec3 from, vec3 to) {
  vec3 d=to-from;
  d+=(1.-step(vec3(1e-4),abs(d)))*1e-4;
  float all=span(from,d,vec3(-${n(tank.x)},0.,${n(tank.floor-.1)}),vec3(${n(tank.x)},${n(tank.north)},${n(tank.top+.1)}));
  if (all<=0.) return 0.;
  float air=max(span(from,d,vec3(-${n(tunnel.half)},0.,-.2),vec3(${n(tunnel.half)},${n(tank.north)},${n(tunnel.crown-.15)})),
    span(from,d,vec3(-2.7,${n(dome.y-2.7)},-.2),vec3(2.7,${n(dome.y+2.7)},3.1)));
  return max(0.,all-air)*length(d);
}
// The tunnel and the dome count as dry, with their ribs.
bool submerged(vec3 p) {
  if (abs(p.x)>${n(tank.x-.02)} || p.y<.06 || p.y>${n(tank.north-.06)}) return false;
  if (p.z>-.06) {
    if (abs(p.x)<${n(tunnel.half+.1)} && p.z<${n(tunnel.crown+.12)}) return false;
    vec3 q=vec3(p.x,p.y-${n(dome.y)},max(0.,p.z-${n(dome.spring)}));
    if (dot(q,q)<${n((dome.r+.12)**2)}) return false;
  }
  return true;
}`;
// Lamps on the dry side: tall paper lanterns on the walls, in the order the halls below hang them.
export const lamps = [[-2.15,-6,2.75],[2.15,-6,2.75],[-6.2,-1.2,3],[6.2,-1.2,3],[10.25,-5.9,2.5],
  [17.35,-1.5,2.9],[17.35,3,2.9],[17.35,8,2.9],[17.35,13,2.9],[17.35,17.6,2.9],[10.25,21.7,2.5],[-6.2,17.4,2.8],[6.2,17.4,2.8]];

// The signs, as small as they can be and still be read: the middle of each, the way across it and the way up it,
// both as a reader sees them. Their words are drawn once into signs.webp (scripts/build/make-signs.cjs), in this order.
const lean = .72, desk = [[1,0,0],[0,sin(lean),cos(lean)]];
export const signSize = [.46,.3067];
export const signs = [[[-1.79,-3.02,1.12],...desk],[[1.79,-3.02,1.12],...desk],
  [[-1.86,21.93,1.62],[1,0,0],[0,0,1]],[[1.86,21.93,1.62],[1,0,0],[0,0,1]],[[17.59,3.2,1.62],[0,-1,0],[0,0,1]],
  [[13.36,-3.03,1.62],[1,0,0],[0,0,1]],[[13.36,19.03,1.62],[-1,0,0],[0,0,1]]];
// Lit paper screens in the passages, across from the small tanks: x from and to, the wall's y and the way it faces.
export const screens = [[7.5,9.75,-6.17,1],[10.75,13.0,-6.17,1],[7.5,9.75,21.97,-1],[10.75,13.0,21.97,-1]], screenHigh = [1.46,2.74];
// Split curtains over the ways into the passages: x, y from and to. They end well above a visitor's head.
export const curtains = [[6.40,-6.14,-3.06],[6.40,19.06,21.94]], curtainHigh = [2.36,3.08];

// --- materials: 0 metal (blue steel in the tunnel's frame, pewter in the halls), 1 marble, 2 slate, 3 teal, 4 blue light, 5 pale light, 10 painted steel, 12 cedar,
// 18 bone, 19 red leather, 21 indigo cloth, 26 lantern paper, 28 signs, 29 steel wire, 34 screens, 35 baleen, 36 charred
// timber. The dry walls are 2, and walk.js lays scales, slats and battens on them. In the water: 8, 13–15, 17, 20 and 27 corals and sponges,
// 22 brain coral (walk.js, palette). 9 marks open water, which the reef composite draws.

const { x:X, north:N, floor:F, top:T } = tank, sides = [-1,1];
// How high each hall's ceiling is, and where the tunnel meets the dome.
const ceilings = { south:7.4, north:5.2, east:5 };
const joint = dome.y-sqrt(dome.r**2-tunnel.half**2);
// The posts along the east gallery's outer wall.
const posts = [-4.6,.4,5.5,10.5,15.5,20.2];

// What the halls are built from, over the workshop's own tools (rooms.js).
function fittings({ box, limb, tri }) {
  // A turned shape: rings of radius and height about an upright axis.
  function turned(x,y,profile,m,around=14,from=0,to=tau) {
    const at = ([r,z],j) => { const a = from+(to-from)*j/around; return [x+r*cos(a),y+r*sin(a),z]; };
    for (let i=0;i<profile.length-1;i++) for (let j=0;j<around;j++) {
      const a = at(profile[i],j), b = at(profile[i],j+1), c = at(profile[i+1],j+1), d = at(profile[i+1],j);
      if (profile[i][0]) tri(a,b,c,m);
      if (profile[i+1][0]) tri(a,c,d,m);
    }
  }
  // Round metal and bone: a tube through a path, with as many sides as its size deserves.
  const pipe = (n,fn,r,m,around=8) => limb(Array.from({length:n+1},(_,i) => fn(i/n)),Array.from({length:n+1},(_,i) => typeof r==="function" ? r(i/n) : r),m,around);
  const bar = (a,b,r,m,around=6) => limb([a,b],[r,r],m,around);
  const wall = (x0,x1,y0,y1,z0,z1,m) => box((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,m);
  // A paper lantern the height of a forearm twice over: a box of paper in a frame of charred timber.
  const lamp = (x,y,z,dx,dy) => {
    const w = dx ? .055 : .095, d = dx ? .095 : .055, h = .46, cx = x+dx*.06, cy = y+dy*.06;
    box(cx,cy,z,2*w-.02,2*d-.02,2*h-.04,26);
    for (const e of sides) for (const f of sides) box(cx+e*w,cy+f*d,z,.016,.016,2*h+.04,36);
    for (const e of sides) box(cx,cy,z+e*h,2*w+.03,2*d+.03,.022,36);
    for (const e of [-.16,.16]) box(cx,cy,z+e,2*w+.004,2*d+.004,.008,36);
    box(x+dx*.13,y+dy*.13,z,.06+abs(dy)*.02,.06+abs(dx)*.02,.10,0);
  };
  // Posts of charred timber on stone feet divide the long walls.
  const pilaster = (x,y,w,d,top) => {
    box(x,y,top/2,w*.62,d*.9,top,36);
    box(x,y,.14,w*.62+.05,d*.9+.05,.28,2);
    box(x,y,.29,w*.62+.03,d*.9+.03,.018,0);
  };
  return { turned, pipe, bar, wall, lamp, pilaster };
}

// Open water, seen from inside the tank. Dry walls stand behind it wherever there is no window.
function openWater({ wall }) {
  const skin = .03;
  wall(-X,X,0,N,F-.06,F+.06,9);
  wall(-X,X,0,N,T-.05,T+.05,9);
  wall(-X-.05,-X+.05,0,N,F,T,9);
  for (const [y,[,,low,high]] of [[skin,windows.south],[N-skin,windows.north]]) {
    for (const s of sides) wall(min(s*6.55,s*X),max(s*6.55,s*X),y-.01,y+.01,F,T,9);
    wall(-6.55,6.55,y-.01,y+.01,F,-.02,9);
    wall(-6.55,6.55,y-.01,y+.01,high+.1,T,9);
    for (const s of sides) wall(min(s*1.5,s*6.55),max(s*1.5,s*6.55),y-.01,y+.01,-.02,low-.02,9);
  }
  const x = X-skin, [first] = windows.east, sill = first[2]-.02, head = first[3]+.08;
  wall(x-.01,x+.01,0,N,F,sill,9);
  wall(x-.01,x+.01,0,N,head,T,9);
  const edges = [0,...windows.east.flatMap(([a,b]) => [a-.05,b+.05]),N];
  for (let i=0;i<edges.length;i+=2) wall(x-.01,x+.01,edges[i],edges[i+1],sill,head,9);
}

function southHall({ box, wall, lamp, pilaster }) {
  const height = ceilings.south;
  // The south wall stands open round the door to the rotunda (landmarks.js).
  wall(-6.8,-1.3,-6.75,-6.45,0,height,2); wall(1.3,6.8,-6.75,-6.45,0,height,2); wall(-1.3,1.3,-6.75,-6.45,3.4,height,2);
  wall(-6.8,-6.5,-6.75,0,0,height,2);
  wall(6.5,6.8,-6.75,-6.2,0,height,2); wall(6.5,6.8,-3,0,0,height,2); wall(6.5,6.8,-6.2,-3,doorway,height,2);
  wall(-6.8,6.8,-6.75,.3,height,height+.2,2);
  // The window's frame. Its sill stops for the tunnel's mouth.
  for (const s of sides) {
    box(s*6.66,0,3.2,.32,.65,7.4,2);
    // A rim of bronze on every side of it.
    box(s*6.485,-.335,3.33,.034,.06,6.12,made("bronze"));
    wall(min(s*1.5,s*6.47),max(s*1.5,s*6.47),-.365,-.33,.215,.255,made("bronze"));
    wall(min(s*1.5,s*6.5),max(s*1.5,s*6.5),-.33,.02,-.3,.26,2);
    wall(min(s*1.6,s*6.5),max(s*1.6,s*6.5),-.32,-.24,.27,.31,4);
  }
  wall(-6.8,6.8,-.45,.02,6.34,height,2);
  wall(-6.5,6.5,-.48,-.44,6.35,6.39,made("bronze"));
  for (let j=-3;j<=3;j++) {
    box(j*2.05,-3.2,height-.15,.20,6.5,.30,36);
  }
  for (const x of [-4.1,4.1]) pilaster(x,-6.4,.42,.16,height-.3);
  pilaster(-6.45,-3.1,.30,.30,height-.3);
  for (const [x,y,z] of lamps.slice(0,2)) lamp(x,y-.25,z,0,-1);
  for (const [x,y,z] of lamps.slice(2,4)) lamp(x+.12*Math.sign(x),y,z,Math.sign(x),0);
}

// Two flights of cedar seats before the glass, a line of light under each nosing.
function seating({ box, curve, wall }) {
  for (const [l,r,b,t] of seats) {
    const [x0,x1] = l<0 ? [l,r-.26] : [l+.26,r], mid = (b+t)/2;
    for (const [y0,y1,z] of [[mid,t,.42],[b,mid,.84]]) {
      wall(x0+.05,x1-.05,y0+.06,y1-.06,0,z-.07,36);
      for (let k=0;k<4;k++) { const w = (y1-y0)/4; wall(x0,x1,y0+k*w+.008,y0+(k+1)*w-.008,z-.05,z,12); }
      wall(x0+.12,x1-.12,y1-.055,y1-.045,z-.075,z-.055,5);
    }
    // The back that faces the door is a screen of cedar slats, lit from under the seat above it.
    wall(x0+.05,x1-.05,b+.01,b+.04,0,.78,36);
    for (let x=x0+.09;x<x1-.05;x+=.105) box(x,b-.004,.40,.055,.03,.74,12);
    wall(x0+.10,x1-.10,b-.022,b-.014,.765,.785,5);
  }
  // Floor inlay: the rings a drop leaves on still water, each a little farther out than the last.
  for (const [k,r] of [.10,.26,.48,.77,1.14,1.60].entries()) curve(20+10*k,t => [r*cos(t*tau),-3.95+r*sin(t*tau),.002],.007+.0012*k,0);
}

const ball = (r,rows=8) => Array.from({length:rows+1},(_,i) => [r*sin(PI*i/rows),-r*cos(PI*i/rows)]);

// The bathysphere that took the first keepers down, retired to the corner by the window.
function divingBell({ limb, curve, quad, tri, bead, turned }) {
  const height = ceilings.south;
  const [x,y,r] = bathysphere, z = 1.12;
  turned(x,y,ball(r,12).map(([a,b]) => [a,z+b]),10,24);
  for (const e of [-.36,.36]) turned(x,y,[[r*.94,z+e-.035],[r*.985,z+e-.035],[r*.985,z+e+.035],[r*.94,z+e+.035]],0,24);
  for (let j=0;j<24;j++) { const a = j*tau/24; bead(x+cos(a)*r*1.0,y+sin(a)*r*1.0,z,.025,0); }
  for (const a of [-.35,.62,1.59]) {
    const c = cos(a), s = sin(a), at = (k,out,b) => [x+c*out-s*k*cos(b),y+s*out+c*k*cos(b),z+.16+k*sin(b)];
    for (let j=0;j<14;j++) {
      const b = j*tau/14, d = b+tau/14;
      quad(at(.2,r*1.02,b),at(.2,r*1.02,d),at(.28,r*1.0,d),at(.28,r*1.0,b),0);
      quad(at(.2,r*1.02,b),at(.2,r*1.02,d),at(.2,r*.8,d),at(.2,r*.8,b),0);
      tri(at(0,r*.93,0),at(.2,r*.93,b),at(.2,r*.93,d),26);
    }
  }
  for (let j=0;j<4;j++) { const a = PI/4+j*PI/2; limb([[x+cos(a)*.52,y+sin(a)*.52,.42],[x+cos(a)*.72,y+sin(a)*.72,.2],[x+cos(a)*.78,y+sin(a)*.78,0]],[.05,.05,.07],2,6); }
  turned(x,y,[[.2,z+r-.06],[.2,z+r+.1],[.1,z+r+.2],[.035,z+r+.34]],0,10);
  curve(10,t => [x+.35*sin(t*PI)*.4,y,z+r+.3+(height-z-r-.5)*t],.018,2);
}

// The arch of the tunnel at y, from its left foot to its right one.
const archAt = (y,k=1) => t => {
  const { half, spring } = tunnel, side = spring-.1, all = 2*side+PI*half, s = t*all;
  if (s<side) return [-half*k,y,.1+s];
  if (s>all-side) return [half*k,y,.1+all-s];
  const a = PI-(s-side)/half; return [half*k*cos(a),y,spring+half*k*sin(a)];
};

// The tunnel: a floor on a plinth, ribs, and the glass between them (aquariumGlass).
function tunnelFrame({ box, pipe, bar, wall }) {
  for (const [y0,y1] of [[0,joint+.05],[2*dome.y-joint-.05,N]]) {
    wall(-tunnel.half-.12,tunnel.half+.12,y0,y1,F,-.17,2);
    wall(-tunnel.half-.12,tunnel.half+.12,y0,y1,-.17,-.005,2);
    for (const s of sides) {
      wall(min(s*1.2,s*1.46),max(s*1.2,s*1.46),y0,y1,-.005,.1,2);
      wall(min(s*1.185,s*1.2),max(s*1.185,s*1.2),y0+.05,y1-.05,.02,.045,4);
      wall(min(s*1.02,s*1.05),max(s*1.02,s*1.05),y0,y1,-.005,.006,0);
    }
  }
  for (const y of [0,1.78,3.55,joint,2*dome.y-joint,12.45,14.22,N]) {
    const end = y===0 || y===N, r = end ? .058 : .030;
    pipe(26,archAt(y),r,0,10);
    for (const s of sides) box(s*tunnel.half,y,.07,.17,end ? .24 : .13,.17,0);
  }
  // Slim rails tie the ribs together along the crown and the shoulders.
  for (const t of [.27,.5,.73]) for (const [y0,y1] of [[0,joint],[2*dome.y-joint,N]]) bar(archAt(y0)(t),archAt(y1)(t),.014,0);
}

function domeFrame({ quad, tri, turned, pipe, bar }) {
  const around = 40, ring = (r,z) => j => [r*sin(j*tau/around),dome.y+r*cos(j*tau/around),z];
  for (let j=0;j<around;j++) {
    const a = ring(dome.r+.12,-.005), b = ring(dome.r+.12,F);
    // Nothing meets at the very middle: a corner right under the visitor's eye has no place on the screen.
    tri([.137,dome.y+.091,-.005],a(j),a(j+1),2);
    quad(a(j),a(j+1),b(j+1),b(j),2);
  }
  const gap = asin(tunnel.half/dome.r), arc = (PI-2*gap)/4;
  const shell = (a,e) => e<0 ? [dome.r*sin(a),dome.y+dome.r*cos(a),dome.spring*(1+e)] : [dome.r*cos(e)*sin(a),dome.y+dome.r*cos(e)*cos(a),dome.spring+dome.r*sin(e)];
  for (const s of sides) {
    for (let k=0;k<=4;k++) {
      const a = s*(gap+arc*k);
      pipe(20,t => shell(a,-.8+t*(.8+1.42)),k%4 ? .022 : .034,0,10);
    }
    // A curb of light under the glass, and a bench that follows it.
    for (let j=0;j<20;j++) {
      const a = s*(gap+4*arc*j/20), b = s*(gap+4*arc*(j+1)/20), at = (r,z,t) => [r*sin(t),dome.y+r*cos(t),z];
      quad(at(3.1,.1,a),at(3.1,.1,b),at(2.86,.1,b),at(2.86,.1,a),2); quad(at(2.86,.1,a),at(2.86,.1,b),at(2.86,-.005,b),at(2.86,-.005,a),2);
      quad(at(2.855,.03,a),at(2.855,.03,b),at(2.855,.06,b),at(2.855,.06,a),4);
      if (j<2 || j>17) continue;
      quad(at(2.8,.42,a),at(2.8,.42,b),at(2.46,.42,b),at(2.46,.42,a),19); quad(at(2.46,.42,a),at(2.46,.42,b),at(2.46,.34,b),at(2.46,.34,a),19);
      if (j%4===2) bar(at(2.63,0,a),at(2.63,.38,a),.03,0);
    }
  }
  for (const e of [.62,1.42]) pipe(48,t => shell(t*tau,e),e>1 ? .034 : .014,0,8);
  // The rose they meet in, from which the chandelier hangs (chandelier.js).
  turned(0,dome.y,[[.45,dome.crown-.06],[.2,dome.crown+.02],[0,dome.crown+.05]],0,20);
  turned(0,dome.y,[[.45,dome.crown-.06],[.30,dome.crown-.085],[.10,dome.crown-.075],[.05,dome.crown-.10],[0,dome.crown-.105]],0,20);
}

// The dome's floor: a nautilus drawn by its own rule, each chamber the last one scaled by the same step.
function nautilus({ curve }) {
  const grow = a => .085*Math.exp(.182*a), at = (a,k=1) => [grow(a)*k*cos(a)+.25,dome.y+grow(a)*k*sin(a)-.1,.002];
  curve(110,t => at(t*17.2),.012,0);
  for (let k=6;k<34;k++) { const a = k*.506, b = a-tau; if (b<0) continue; curve(6,t => { const p = at(a-.42*t*(1-t)), q = at(b); return p.map((c,i) => c+(q[i]-c)*t); },.007,k%2 ? 0 : 4); }
}

function northGallery({ box, bead, random, wall, lamp, pilaster }) {
  const low = ceilings.north;
  wall(-6.8,17.95,22,22.3,0,low,2);
  wall(-6.8,-6.5,16,22,0,low,2);
  wall(6.5,6.8,16,19,0,low,2); wall(6.5,6.8,19,22,doorway,low,2);
  wall(-6.8,6.8,15.7,22.3,low,low+.2,2);
  wall(-6.6,6.6,16,22.1,-.35,-.005,2);
  for (const s of sides) {
    box(s*6.66,N,low/2,.32,.65,low,2);
    box(s*6.485,N+.33,low/2,.022,.05,low,0);
    wall(min(s*1.5,s*6.5),max(s*1.5,s*6.5),N-.02,N+.33,-.3,.26,2);
    wall(min(s*1.6,s*6.5),max(s*1.6,s*6.5),N+.24,N+.32,.27,.31,4);
    pilaster(s*5.6,21.92,.42,.16,low-.2); pilaster(s*2.45,21.92,.42,.16,low-.2);
  }
  wall(-6.8,6.8,N-.02,N+.45,windows.north[3],low,2);
  wall(-6.5,6.5,N+.44,N+.47,windows.north[3]+.04,windows.north[3]+.065,0);
  for (const [x,y,z] of lamps.slice(11)) lamp(x+.12*Math.sign(x),y,z,Math.sign(x),0);
  // Lights like drifting plankton in the ceiling.
  for (let i=0;i<150;i++) bead(-6.2+12.4*random(),16.6+5.2*random(),low-.03,.012+.014*random(),i%5 ? 4 : 5);
}

// An ammonite in relief on the far wall: whorls whose ribs swell as they turn.
function ammonite({ limb, pipe }) {
  const c = [0,21.93,2.55], grow = a => .06*Math.exp(.155*a), at = a => [c[0]-grow(a)*cos(a),c[1],c[2]+grow(a)*sin(a)];
  pipe(120,t => at(3+t*16.6),.03,0,7);
  for (let k=0;k<62;k++) {
    const a = 6.6+k*.21, p = at(a), q = at(a-tau), m = [0,1,2].map(i => (p[i]+q[i])/2);
    limb([p,[m[0],c[1]-.03-.05*grow(a),m[2]],q],[.012+.008*grow(a),.016+.022*grow(a),.01],k%2 ? 3 : 0,5);
  }
}

function jellyColumns({ turned }) {
  const low = ceilings.north;
  for (const [x,y] of columns) {
    const r = columnRadius;
    turned(x,y,[[r+.16,0],[r+.16,.2],[r+.05,.26],[r+.05,.42],[r-.03,.46],[0,.46]],2,28);
    for (const [k,z] of [[.165,.2],[.06,.42],[.06,4.35]]) turned(x,y,[[r+k,z-.02],[r+k+.02,z],[r+k,z+.02]],0,28);
    // Light rises from a ring at the foot of the water.
    turned(x,y,[[0,.47],[r-.2,.49]],2,28); turned(x,y,[[r-.17,.47],[r-.17,.53],[r-.09,.53],[r-.09,.47]],4,32);
    turned(x,y,[[r-.03,4.3],[r+.05,4.34],[r+.05,low],[r-.03,low]],2,28);
  }
}

// What is read, and what is lit from behind.
function signage({ box, quad, wall }) {
  signs.forEach(([c,u,v],i) => {
    const [w,h] = signSize.map(k => k/2), n = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const at = (a,b,out) => c.map((k,j) => k+a*u[j]+b*v[j]+out*n[j]), plate = (a,b,out,m) => quad(at(-a,-b,out),at(a,-b,out),at(a,b,out),at(-a,b,out),m);
    plate(w,h,.012,28+(i+.5)/8);
    plate(w+.012,h+.012,.004,36);
    for (const [a,b,p,q] of [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]]) quad(at(a*(w+.012),b*(h+.012),.004),at(p*(w+.012),q*(h+.012),.004),at(p*(w+.012),q*(h+.012),-.022),at(a*(w+.012),b*(h+.012),-.022),36);
    if (i<2) { box(c[0],c[1]+.05,.52,.05,.05,1.04,36); box(c[0],c[1]+.05,.012,.22,.22,.024,2); }
  });
  for (const [l,r,y,face] of screens) {
    const [b,t] = screenHigh, f = y+face*.03;
    quad([l,y,b],[r,y,b],[r,y,t],[l,y,t],34);
    for (const [x0,x1,z0,z1] of [[l-.05,r+.05,b-.05,b],[l-.05,r+.05,t,t+.05],[l-.05,l,b,t],[r,r+.05,b,t]]) wall(x0,x1,min(y-face*.01,f),max(y-face*.01,f),z0,z1,36);
  }
}

function curtainsAndRails({ box, quad, bar }) {
  for (const [x,y0,y1] of curtains) {
    const [b,t] = curtainHigh, leaf = (y1-y0)/3;
    bar([x,y0-.02,t+.02],[x,y1+.02,t+.02],.018,12);
    for (let k=0;k<3;k++) {
      const n = 14, at = (i,z) => { const v = i/n, q = (t-z)/(t-b); return [x+(.016+.030*q)*sin(v*tau*2.5+k*2.1)*(1-.3*q)-.035*q*q,y0+(k+.015+.97*v)*leaf,z]; };
      for (let i=0;i<n;i++) for (let j=0;j<4;j++) { const z = t-(t-b)*j/4, w = t-(t-b)*(j+1)/4; quad(at(i,z),at(i+1,z),at(i+1,w),at(i,w),21); }
    }
  }
  // A cedar rail to lean on runs along the gallery's three windows.
  for (const [a,b] of windows.east) {
    bar([14.47,a-.1,1.02],[14.47,b+.1,1.02],.026,12,8);
    for (let y=a+.3;y<b;y+=1.25) { bar([14.47,y,0],[14.47,y,1.0],.013,36); box(14.47,y,.006,.09,.09,.012,0); }
  }
}

// A small tank in a passage's wall, its water, its sand and the lamps under its lid.
function smallTank(kit, front) {
  const { box, rock, random, wall, sponge } = kit;
  // The wall around it.
  const back = front<0 ? 1 : -1, y = [min(front,front+back*.12),max(front,front+back*.12)];
  const { x:[l,r], z:[b,t] } = alcoves[front<0 ? 0 : 1];
  wall(6.5,l,...y,0,doorway,2); wall(r,14,...y,0,doorway,2); wall(l,r,...y,0,b,2); wall(l,r,...y,t,doorway,2);
  const out = front-back*.03;
  wall(l-.08,r+.08,min(out,front),max(out,front),t,t+.08,0); wall(l-.08,r+.08,min(out,front),max(out,front),b-.08,b,0);
  for (const x of [l-.04,r+.04]) wall(x-.04,x+.04,min(out,front),max(out,front),b,t,0);
  // Its water, its sand and a lamp over it.
  const deep = front+back*1.25, mid = (front+back*.1+deep)/2, d = abs(deep-front-back*.1);
  wall(l,r,deep-.01,deep+.01,b,t,9);
  for (const x of [l,r]) wall(x-.01,x+.01,min(front+back*.12,deep),max(front+back*.12,deep),b,t,9);
  box((l+r)/2,mid,b,r-l,d,.1,18); box((l+r)/2,mid,t,r-l,d,.02,2);
  // Two slim lamps hide under the lid.
  for (const e of [.22,.5]) box((l+r)/2,mid+back*(e-.5)*d,t-.03,r-l-.3,.045,.03,4);
  for (let i=0;i<16;i++) rock(l+.3+(r-l-.6)*random(),mid+(random()-.5)*d*.7,b+.05,.12+.14*random(),.12+.1*random(),.08+.16*random(),2);
  if (front<0) seaGrass(kit,l,r,mid,back*d,b);
  else for (let i=0;i<9;i++) sponge(l+.4+(r-l-.8)*random(),mid+back*d*.2,b+.04,.05+.03*random(),.25+.3*random(),i%2 ? 18 : 17);
}

// Sea grass for the sea dragons. The nautiluses have bare rock and pale sponges in the dark.
function seaGrass({ quad, random }, l, r, mid, deep, b) {
  for (let i=0;i<110;i++) {
    const x = l+.2+(r-l-.4)*random(), v = mid+deep*(.1+.32*random()), h = .35+.8*random(), a = random()*tau, w = .016;
    const at = t => [x+.12*sin(a)*t*t,v,b+.04+h*t];
    for (let k=0;k<3;k++) { const p = at(k/3), q = at((k+1)/3), e = w*(1-k/3), f = w*(1-(k+1)/3); quad([p[0]-e,p[1],p[2]],[p[0]+e,p[1],p[2]],[q[0]+f,q[1],q[2]],[q[0]-f,q[1],q[2]],i%3 ? 14 : 15); }
  }
}

function passage(kit, y0, y1, front) {
  const { wall, lamp, pilaster } = kit;
  const south = front<0;
  wall(6.4,14.3,y0-.1,y1+.1,-.35,-.005,2);
  wall(6.5,14.3,y0,y1,doorway,doorway+.2,2);
  smallTank(kit,front);
  lamp(10.25,south ? -6.1 : 21.9,2.5,0,south ? -1 : 1);
  for (const x of [7.05,13.45]) pilaster(x,south ? -6.16 : 21.96,.34,.12,doorway-.05);
  wall(6.5,14.3,south ? -6.18 : 21.93,south ? -6.13 : 21.98,2.98,3.04,0);
}

function eastGallery({ box, wall, lamp, pilaster }) {
  const hall = ceilings.east;
  wall(14.2,17.75,-6.5,22.1,-.35,-.005,2);
  wall(17.65,17.95,-6.75,22.3,0,hall,2);
  wall(14,17.95,-6.75,22.3,hall,hall+.2,2);
  // The long wall between the gallery and the water, open at its three windows and two doorways.
  const x0 = X, x1 = X+.3, [,,sill,head] = windows.east[0];
  const piers = [[-6.75,-6.2,hall],[-3,.8,hall],[5.2,5.8,hall],[10.2,10.8,hall],[15.2,19,hall]];
  for (const [a,b] of piers) wall(x0,x1,a,b,0,hall,2);
  wall(x0,x1,-6.2,-3,doorway,hall,2); wall(x0,x1,19,22,doorway,hall,2);
  for (const [a,b] of windows.east) {
    wall(x0,x1,a,b,-.3,sill,2); wall(x0,x1,a,b,head,hall,2);
    wall(x1,x1+.03,a-.1,b+.1,head,head+.08,0); wall(x1,x1+.03,a-.1,b+.1,sill-.09,sill-.01,0);
    wall(x1-.1,x1-.04,a+.05,b-.05,sill,sill+.03,4);
    for (const y of [a,b]) wall(x1,x1+.03,y-.05,y+.05,sill,head,0);
  }
  for (const y of posts) {
    pilaster(17.6,y,.12,.42,hall-.2);
    box(16,y,hall-.12,3.6,.20,.24,36);
  }
  for (const [x,y,z] of lamps.slice(5,10)) lamp(x+.2,y,z,1,0);
}

// Sardines run the length of the wall in beaten pewter. The stream swells, dips and rises like the school in
// the tank, and parts round the lanterns, the posts and the sign.
function sardines({ quad, tri }) {
  const shy = [...lamps.filter(([x]) => x===17.35).map(([,y,z]) => [y,z,.34,.68]),[signs[4][0][1],signs[4][0][2],.36,.28],...posts.map(y => [y,2,.34,9])];
  // They are scattered by a rule of their own, so the reef that is planted after them stays where it was.
  const stray = (i,k) => { const v = sin(i*127.1+k*311.7)*43758.5453; return v-Math.floor(v); };
  for (let i=0;i<430;i++) {
    let k = 0;
    const chance = () => stray(i,++k), t = chance(), y = -4.9+25.8*t, drift = (chance()+chance()+chance())/1.5-1;
    const middle = u => 2.12+.34*sin(u*.42+.6)+.16*sin(u*1.05), z = middle(y)+drift*(.34+.30*sin(y*.31+1)**2), long = (.085+.055*chance())*(1.15-.45*abs(drift));
    if (z<1.45 || shy.some(([u,v,a,b]) => abs(y-u)<a+long && abs(z-v)<b)) continue;
    const a = Math.atan2(middle(y-.1)-middle(y+.1),.2)+(chance()-.5)*.24, c = -cos(a), q = sin(a);
    // u runs from the tail to the nose, v across, and out is how proud of the wall it stands.
    const at = (u,v,out) => [17.645-out,y+long*(c*u-q*v),z+long*(q*u+c*v)];
    for (const e of sides) {
      const edge = [[1,0],[.55,.17],[0,.25],[-.5,.13],[-.82,.03]].map(([u,v]) => at(u,e*v,.004)), ridge = [at(1,0,.004),at(.5,0,.030),at(0,0,.036),at(-.5,0,.020),at(-.82,0,.006)];
      for (let k=0;k<4;k++) quad(edge[k],edge[k+1],ridge[k+1],ridge[k],0);
      tri(at(-.80,0,.008),at(-1.16,e*.24,.012),at(-.98,0,.010),0);
    }
  }
}

// Whether something of radius r stands clear of the tunnel, the dome and the walls.
const clear = (x,y,r=0) => abs(x)>1.9+r && hypot(x,y-dome.y)>3.5+r && abs(x)<13.6-r && y>.5+r && y<15.5-r;

// Everything that grows on the reef.
function growths({ rod, limb, quad, tri, bead, random, turned }) {
  function coral(x,y,z,h,a,level,m) {
    const p=[x+h*sin(a),y+random()*.12,z+h*cos(a)];
    rod([x,y,z],p,.012*level,m);
    if(level>1) for(const sign of sides)
      coral(...p,h*(.57+.24*random()),a+sign*(.2+random()*.52),level-1,m);
    else bead(...p,.026,5);
  }
  // A fan grows in one plane, across the current, and never crosses itself.
  function fan(x,y,z,size,face,m) {
    const c = cos(face), s = sin(face), at = (u,v) => [x+c*u,y+s*u,z+v];
    (function grow(u,v,a,h,level) {
      const p = u+h*sin(a), q = v+h*cos(a);
      rod(at(u,v),at(p,q),.007*level+.002,m);
      if (level>1) for (const e of level>3 ? [-1,0,1] : sides) grow(p,q,a+e*(.42+.12*random()),h*(.68+.1*random()),level-1);
    })(0,0,0,size*.32,5);
  }
  // Brain coral: a dome of coral whose grooves are drawn in the shader.
  function brain(x,y,z,r) { turned(x,y,Array.from({length:7},(_,i) => [r*cos(i*PI/12)*(1+.05*sin(i*2)),z+r*.74*sin(i*PI/12)]),22,16); }
  // Table coral: a stalk and a ragged plate that reaches for the light.
  function table(x,y,z,r,h,m) {
    limb([[x,y,z],[x+.03,y,z+h*.6],[x,y,z+h]],[r*.16,r*.12,r*.3],m,7);
    const n = 30, at = (j,k,d) => { const a = j*tau/n, e = r*k*(1+(k>.3 ? .12*sin(a*3+x)+.07*sin(a*7+y)+.03*sin(a*13) : 0)); return [x+e*cos(a),y+e*sin(a)*.86,z+h+d+.09*k*k+.012*sin(a*9+x*3)*k]; };
    for (let j=0;j<n;j++) { tri([x,y,z+h+.02],at(j,.5,.02),at(j+1,.5,.02),m); for (const [a,b] of [[.5,.78],[.78,1]]) quad(at(j,a,.02),at(j+1,a,.02),at(j+1,b,.02),at(j,b,.02),m); quad(at(j,1,.02),at(j+1,1,.02),at(j+1,.985,-.012),at(j,.985,-.012),m); quad(at(j,.3,-.05),at(j+1,.3,-.05),at(j+1,.985,-.012),at(j,.985,-.012),m); }
  }
  function sponge(x,y,z,r,h,m) { turned(x,y,[[r*.7,z],[r*.85,z+h*.4],[r,z+h*.92],[r*.88,z+h],[r*.66,z+h*.97],[r*.5,z+h*.55]],m,9); }
  // A giant clam gapes at the light, its mantle between two fluted shells.
  function clam(x,y,z,r,face) {
    const c = cos(face), s = sin(face), at = (u,v,w) => [x+c*u-s*v,y+s*u+c*v,z+w], n = 22;
    for (const e of sides) for (let j=0;j<n;j++) {
      const p = (i,k) => { const t = -1+2*i/n, flute = .1*abs(sin(t*PI*2.5)); return at(r*t*k,e*r*(.10+(.34+flute)*k*sqrt(max(0,1-t*t*.92))),r*(.72*k*sqrt(max(0,1-t*t*.75))+.03)); };
      quad(p(j,.12),p(j+1,.12),p(j+1,1),p(j,1),18);
      const inner = (i,k) => { const q = p(i,.95), o = at(r*(-1+2*i/n)*.9,0,r*.34); return q.map((v,d) => v+(o[d]-v)*k); };
      quad(inner(j,0),inner(j+1,0),inner(j+1,.8),inner(j,.8),20);
    }
  }
  return { coral, fan, brain, table, sponge, clam };
}

function reefFloor({ rod, rock, random, coral }) {
  // The floor of the reef: living rock, higher toward the west wall, low before the windows.
  for(let i=0;i<150;i++) {
    const x=random()*27-13.5, y=.9+random()*14.4;
    const h=.4+random()*.55, r=.35+random();
    const z=-1.33+abs(x)*.105+random()*.5;
    const turn=[random(),random(),random(),random()];
    if (!clear(x,y,r*.6) || (abs(x)<6 && (y<1.7 || y>14.4))) continue;
    rock(x,y,z,r,.65,h,i%3?3:2);
    for(let j=0;j<4;j++) rod([x,y,z],[x+turn[j]-.5,y,z+turn[3-j]*1.2],.042,[13,14,8,0][i%4]);
  }
  // Gardens of coral along both sides of the tunnel, round the dome and under every window.
  for(let i=0;i<92;i++) {
    const x=random()*24-12, y=1.1+random()*13.8, h=.22+random()*.25, z=-.62+abs(x)*.07;
    if (!clear(x,y,.1)) { random(); continue; }
    coral(x,y,z-.3,h,0,4,[13,8,0,14][i%4]);
  }
}

function reefGardens({ random, fan, brain, table, sponge, clam }) {
  const plant = (list,fn) => { for (const [x,y,...rest] of list) if (clear(x,y)) fn(x,y,-1.2+abs(x)*.06,...rest); };
  plant([[-2.6,2.1,.5],[3.4,1.5,.42],[-4.6,3.5,.75],[5.2,2.7,.62],[2.5,13.6,.6],[-3.6,12.7,.8],[-6.8,1.8,.5],[8.9,3.4,.8],[11.6,7.4,.7],[11.1,12.4,.85],[-9.6,6.6,.9],[4.6,12,.5],[12.6,2.4,.55],[-8.2,14.2,.7]],brain);
  plant([[-3.2,1.4,.62,.5,27],[2.8,3.4,.7,.55,17],[4.7,4.3,.9,.75,27],[-5.6,2.2,.8,.6,17],[-2.7,14.3,.7,.55,27],[5.8,13.6,.95,.7,17],[12.2,5.1,.8,.6,27],[11.9,10.4,.75,.62,17],[-7.7,12.2,1.0,.8,27],[-11,4.4,1.1,.9,17],[8.2,1.7,.7,.5,17],[12.6,14.2,.7,.5,27]],table);
  plant([[-2.3,3.6,1.1,.3,17],[2.35,2.3,1.0,2.7,8],[-4.1,1.6,1.25,.1,8],[4.3,1.9,1.2,-.2,17],[-2.4,12.6,1.15,2.9,8],[2.4,14.4,1.05,.4,17],[4.0,13.1,1.3,-.1,8],[-5.2,14.4,1.3,.2,17],[12.7,3.7,1.3,1.5,8],[12.5,9.1,1.2,1.7,17],[12.8,12.9,1.35,1.4,8],[-10.7,11,1.6,1.2,8],[-11.6,7.7,1.7,1.4,17]],fan);
  for (const [x,y,m] of [[-3.7,2.9,20],[3.1,4.4,27],[5.9,1.6,20],[-6.1,3.3,27],[3.2,12.3,20],[-4.6,13.8,20],[12.4,6.6,20],[12.3,11.6,27],[-9.4,9.2,20],[9.6,13.7,27]])
    for (let j=0;j<6;j++) sponge(x+.24*cos(j*2.4)*sqrt(j),y+.24*sin(j*2.4)*sqrt(j),-1.2+abs(x)*.05,.075+.03*random(),.5+.45*random(),m);
  plant([[-2.2,1.35,.36,.3],[3.9,2.9,.4,-.5],[12.8,8.2,.42,1.4],[-3.1,13.6,.38,2.8],[12.9,1.5,.34,1.7],[2.2,12.7,.34,.6]],clam);
}

// The west wall is a cliff, with ledges where fans and tables hold on.
function cliff({ rock, random, fan, table }) {
  for (let i=0;i<64;i++) {
    const y=.8+14.4*((i*.618)%1), z=-1+5.2*random()**1.25, x=-13.75+.9*random()*(1-z/7);
    rock(x,y,z,.7+.7*random()*(1-z/8),.8+.5*random(),.5+.35*random(),i%3 ? 3 : 2);
    if (i%6===0) fan(x+.95,y,z+.1,.9+.4*random(),1.5,i%4 ? 8 : 17);
    if (i%7===3) table(x+1.0,y+.2,z,.42+.2*random(),.22,i%2 ? 27 : 17);
  }
}

// An older wing of the museum went under when the tank was filled: two of its columns still stand, one
// lies broken, and a length of its arch rests on them.
function ruin({ box, limb, turned, pipe }) {
  const shaft = (x,y,z,h,lean=0) => { for (let j=0;j<10;j++) { const a=j*tau/10; limb([[x+.3*cos(a),y+.3*sin(a),z],[x+.27*cos(a)+lean*h,y+.27*sin(a),z+h]],[.1,.09],1,8); } turned(x,y,[[.42,z-.1],[.42,z+.08],[.36,z+.14]],1,12); };
  shaft(-11.7,14.2,-.7,3.6); shaft(-9.2,14.7,-.7,3.1,.02);
  for (const [x,y,z] of [[-11.7,14.2,2.95],[-9.15,14.7,2.45]]) { box(x,y,z,.86,.86,.16,1); box(x,y,z+.12,.96,.96,.09,0); }
  pipe(14,t => [-11.7+2.55*t*.62,14.2+.31*t,3.1+1.05*sin(t*PI*.62)],.17,1,8);
  pipe(14,t => [-11.7+2.55*t*.62,14.2+.31*t,2.86+1.05*sin(t*PI*.62)],.05,0,6);
  limb([[-7.9,13.9,-.62],[-6.7,14.6,-.55],[-5.8,15,-.5]],[.33,.31,.3],1,12);
  box(-8.4,13.5,-.5,.8,.7,.5,1);
}

// Kelp: thickets either side of the hall's window, and a tall curtain at the south end of the east gallery.
function plantKelp(kelp, random) {
  for (let i=0;i<150 && kelp.length<150;i++) {
    const s = i%2 ? 1 : -1, x = s*(3.3+random()*7.4), y = 1.3+random()*5.2, k = i%4, height = .9+random()*2.1;
    if (hypot(x,y-dome.y)<3.95 || x>10.2) continue;
    kelp.push([x,y,height,k]);
    if (kelp.length<150) kelp.push([x+.18+random()*.2,y+.1,height*(.6+.5*random()),k]);
  }
  for (let i=0;i<26;i++) kelp.push([(i%2 ? 11.9 : -12)+(random()-.5)*1.9,.75+random()*1.25,6.2+random()*3.2,i%4]);
}

export function aquarium(tools, kelp) {
  let kit = { ...tools, ...fittings(tools) };
  kit = { ...kit, ...growths(kit) };
  // The order matters: what is planted shares one run of random numbers.
  for (const part of [openWater,southHall,seating,divingBell,tunnelFrame,domeFrame,nautilus,northGallery,ammonite,jellyColumns]) part(kit);
  skeletons(kit);
  signage(kit); curtainsAndRails(kit);
  kit.wall(6.5,17.95,-6.75,-6.2,0,ceilings.east,2);
  passage(kit,-6.4,-3,-3); passage(kit,19,22,19);
  for (const part of [eastGallery,sardines,reefFloor,reefGardens,cliff,ruin]) part(kit);
  plantKelp(kelp,tools.random);
}

// The glass, drawn after everything it is seen against: triangles of x, y, z and a kind. 0 is a flat pane,
// 1 the tunnel and dome, 2 a jelly column.
export function aquariumGlass() {
  const out = [];
  const quad = (a,b,c,d,k) => { for (const p of [a,b,c,a,c,d]) out.push(...p,k); };
  const { half, spring } = tunnel;
  const joint = dome.y-sqrt(dome.r**2-half**2), steps = 20;
  const arch = t => { const side = spring-.1, all = 2*side+PI*half, s = t*all; if (s<side) return [-half,.1+s]; if (s>all-side) return [half,.1+all-s]; const a = PI-(s-side)/half; return [half*cos(a),spring+half*sin(a)]; };
  for (const [y0,y1] of [[0,joint],[2*dome.y-joint,tank.north]]) for (let i=0;i<steps;i++) for (let j=0;j<4;j++) {
    const [x,z] = arch(i/steps), [u,w] = arch((i+1)/steps), a = y0+(y1-y0)*j/4, b = y0+(y1-y0)*(j+1)/4;
    quad([x,a,z],[u,a,w],[u,b,w],[x,b,z],1);
  }
  const shell = (a,e) => e<0 ? [dome.r*sin(a),dome.y+dome.r*cos(a),.1+(dome.spring-.1)*(1+e)] : [dome.r*cos(e)*sin(a),dome.y+dome.r*cos(e)*cos(a),dome.spring+dome.r*sin(e)];
  const rows = [-1,0,.2,.4,.62,.85,1.1,1.42], around = 48;
  for (let j=0;j<around;j++) for (let i=0;i<rows.length-1;i++) {
    const a = j*tau/around, b = (j+1)*tau/around, p = shell((a+b)/2,(rows[i]+rows[i+1])/2);
    // The tunnel opens through it.
    if (abs(p[0])<half && p[2]<spring+sqrt(max(0,half**2-p[0]**2))) continue;
    quad(shell(a,rows[i]),shell(b,rows[i]),shell(b,rows[i+1]),shell(a,rows[i+1]),1);
  }
  for (const [x,y] of columns) for (let j=0;j<32;j++) {
    const a = j*tau/32, b = (j+1)*tau/32, r = columnRadius-.02, at = (t,z) => [x+r*cos(t),y+r*sin(t),z];
    quad(at(a,.46),at(b,.46),at(b,4.32),at(a,4.32),2);
  }
  // Flat panes: the two great windows either side of the tunnel's mouth and over it, the gallery's three, the small tanks.
  for (const [y,[l,r,b,t]] of [[0,windows.south],[tank.north,windows.north]]) {
    for (const [p,q,low] of [[l,-half,b],[-half,half,tunnel.crown],[half,r,b]]) quad([p,y,low],[q,y,low],[q,y,t],[p,y,t],0);
  }
  for (const [a,b,l,h] of windows.east) quad([tank.x+.15,a,l],[tank.x+.15,b,l],[tank.x+.15,b,h],[tank.x+.15,a,h],0);
  for (const { x:[l,r], y:[y], z:[b,t] } of alcoves) quad([l,y,b],[r,y,b],[r,y,t],[l,y,t],0);
  return new Float32Array(out);
}
