// The airfield round the Flight deck: a small airport among mountains at night, seen from a terrace on its pier.
// This file is the single source of its plan. An airliner leaves from the runway to the west and climbs away over the
// ridge until only its tail lights are left among the stars; another comes down out of the dark to the one in the
// east, and taxis in; and now and then one crosses the moon. Everything stands at about a sixth of its size, far
// enough off to look its own.
//   fleet()    where the moving aircraft are at any moment (walk.js hands it to the shaders)
//   airfield() the buildings and the aircraft at their gates, as triangles for the room's mesh
//   lamps()    every light on the field and on the aircraft, drawn as glowing points (lights.js)
const { PI, sin, cos, min, max, exp, hypot, atan2, floor, abs } = Math;
const sides = [-1,1];
const smooth = (a,b,v) => { const t = min(1,max(0,(v-a)/(b-a))); return t*t*(3-2*t); };

export const level = -.9;
// Where a visitor stands, near enough, for what is judged by eye.
const eye = [0,-2,1.8];
// Each runway: its middle, half its breadth, and the ends that can be seen. Aircraft leave to the north on one and
// land toward the south on the other.
export const runways = { west:{ x:-17, half:2.4, from:-13, to:35.5 }, east:{ x:17, half:2.4, from:-13, to:27.5 } };
export const taxiway = { x:12.6, half:.95, from:-15.2, to:30 };
export const hangars = [{ x:-25.3, y:-14.5, open:1 }, { x:25.3, y:-14.5, open:-1 }];
// Where aircraft stand: the ground under the wings, the way the nose points (0 is north, turning east), and the
// colour of the tail. The first four are nose-in to the terrace, the last two to the terminal behind the globe.
export const gates = [
  { x:-8.3, y:-3.8, turn:PI/2, fin:3 }, { x:-8.3, y:2.5, turn:PI/2, fin:0 },
  { x:8.3, y:-4.4, turn:-PI/2, fin:19 }, { x:8.3, y:1.2, turn:-PI/2, fin:3 },
  { x:-7.6, y:9.4, turn:0, fin:20 }, { x:7.8, y:9.4, turn:0, fin:0 }
];
export const terminal = { y:14.4, half:11.4, deep:1.9 };
const roofAt = x => 1.30+.42*cos(x*.55)+.012*x*x*.35;
// Tall masts with floodlights: they light the aprons round the gates.
export const masts = [[-11.3,-.7],[11.3,-1.5],[-11.3,6.2],[11.3,5.6],[-3.9,11.2],[3.9,11.2]];
export const mastHigh = 2.6;

// --- What moves ---------------------------------------------------------------------------------------------
// A departure and an arrival each take this long, and set off half of it apart.
export const turnaround = 68;
// The path of a departure, one point every half metre: out of the hangar, round onto the runway, off the ground.
const taxiOut = 4.6, corner = 3, bend = corner*PI/2, line = taxiOut+bend, roll = 24, away = 400, steep = .40;
const path = (() => {
  const out = [], past = s => max(0,s-line-roll);
  // Off the ground it eases round to the left, clear of the globe, where its lights have the sky to themselves.
  const heading = s => s<line ? PI/2*(1-max(0,(s-taxiOut)/bend)) : -.58*smooth(8,62,past(s));
  let x = runways.west.x-corner-taxiOut, y = hangars[0].y;
  for (let s=0;s<=line+roll+away;s+=.5) {
    // The climb steepens over a few lengths, then holds.
    const flown = past(s), way = heading(s+.25), climb = steep*(1-exp(-flown/11));
    out.push([x,y,level+max(0,steep*(flown-11*(1-exp(-flown/11)))),heading(s),climb]);
    x += .5*sin(way); y += .5*cos(way);
  }
  return out;
})();
function along(s) {
  const i = min(path.length-2,max(0,floor(s*2))), f = min(1,s*2-i), a = path[i], b = path[i+1];
  return a.map((v,k) => v+(b[k]-v)*f);
}
const hold = 13, push = .62, cruise = 6.2;
// How far along its path a departure is, u seconds after it left the hangar.
const gone = u => {
  if (u < 9) return line*smooth(0,9,u);
  if (u < hold) return line;
  const t = u-hold, full = cruise/push;
  return line+(t < full ? .5*push*t*t : .5*cruise*full+cruise*(t-full));
};
export const liftoff = hold+Math.sqrt(2*roll/push);
// An arrival touches down at 20 m north, and is at walking pace by the turn.
const down = 20, approach = 9, slow = 1.6, turnAt = hangars[1].y+corner;
export const touchdown = 38;
const braking = (approach**2-slow**2)/2/(down-turnAt), stopped = touchdown+(approach-slow)/braking;
function landing(u) {
  const x0 = runways.east.x;
  if (u < touchdown) {
    // Down out of the north-east, over the sea, and level just before the wheels meet the ground.
    const far = approach*(touchdown-u), swerve = v => 120*smooth(70,330,v), slope = .125;
    const round = 9, height = far > round ? slope*(far-round/2) : slope*far*far/2/round;
    return [x0+swerve(far),down+far,level+height,PI+atan2(swerve(far+1)-swerve(far-1),2),far > round ? -.02 : .07*(1-far/round)+.02];
  }
  if (u < stopped) { const t = u-touchdown; return [x0,down-approach*t+.5*braking*t*t,level,PI,.05*exp(-t*1.4)]; }
  const s = slow*(u-stopped), a = min(1,s/bend);
  return [x0+corner*(1-cos(a*PI/2))+max(0,min(s-bend,taxiOut)),turnAt-corner*sin(a*PI/2),level,PI-a*PI/2,0];
}
// One that only passes, high up from west to east. From where a visitor comes in, its way lies across the moon.
const passing = 102, moonward = [.2306,.6185], off = 74;
function overhead(u) { return [moonward[0]*off+6*(u-passing/2),off-4.4,eye[2]+moonward[1]*off,PI/2,0]; }

// Nothing can be drawn beyond the sky. Past this far from the terrace an aircraft is brought nearer, in the same
// direction, and made smaller: a little less than it should be, as an eye that follows one tends to see it.
const near = 28, reach = 29.7;
export function brought([x,y,z]) {
  const d = hypot(x-eye[0],y-eye[1],z-eye[2]);
  if (d <= near) return [x,y,z,1];
  const k = (near+(reach-near)*(1-exp((near-d)/(reach-near))))/d;
  return [eye[0]+(x-eye[0])*k,eye[1]+(y-eye[1])*k,eye[2]+(z-eye[2])*k,k**.72];
}
export const movers = 3;
// The clock each mover is on: seconds into its own round.
export const clocks = time => [(time+10)%turnaround,(time+22)%turnaround,(time+40)%passing];
// For each: x, y, z of the ground under its wings and its size; then heading, climb, bank, and how bright its lights are.
export function fleet(time, out = new Float32Array(8*movers)) {
  const [leaving,coming,crossing] = clocks(time), s = gone(leaving);
  const pose = [along(s),landing(coming),overhead(crossing)];
  const turning = [(along(s+1)[3]-along(s-1)[3])*(s > line+roll ? 9 : 0),0,0];
  if (coming < touchdown) turning[1] = (landing(coming+.5)[3]-landing(max(0,coming-.5))[3])*1.6;
  pose.forEach(([x,y,z,yaw,climb],k) => {
    const [u,v,w,size] = brought([x,y,z]);
    // The light of a far one is thinned by the air, and each round begins and ends in the dark.
    const u0 = [leaving,coming,crossing][k], whole = k<2 ? turnaround : passing, seen = smooth(0,3,u0)*(1-smooth(whole-6,whole-.5,u0));
    out.set([u,v,w,size,yaw,climb,max(-.42,min(.42,turning[k])),seen],8*k);
  });
  return out;
}
// The moments that are heard: engines opening up for the roll, and the wheels coming down.
export const heard = time => [
  ["roll",floor((time+10-hold+2)/turnaround)],
  ["land",floor((time+22-touchdown+7)/turnaround)]
];
// Which phase marks each moving aircraft's triangles in the mesh, and the code that puts them in their places.
export const tags = [5/16,7/16,9/16];
export const carry = `
uniform vec4 fleet[${2*movers}];
// A point or a direction of mover k, turned by its bank, climb and heading.
vec3 turned(int k, vec3 p) {
  vec4 how = fleet[2*k+1];
  float a = sin(how.z), b = cos(how.z), c = sin(how.y), d = cos(how.y), e = sin(how.x), f = cos(how.x);
  p = vec3(p.x*b+p.z*a, p.y, p.z*b-p.x*a);
  p = vec3(p.x, p.y*d-p.z*c, p.z*d+p.y*c);
  return vec3(p.x*f+p.y*e, p.y*f-p.x*e, p.z);
}
vec3 taken(int k, vec3 p) { return fleet[2*k].xyz+turned(k,p)*fleet[2*k].w; }`;

// --- An airliner, 5.6 m from nose to tail, its nose along y and its wheels on the ground at z = 0 -------------
const middle = .58, girth = .29;
export function airliner({ limb, quad, tri, box }, fin = 0, tag = 0, wheels = true) {
  const white = 28+tag, dark = 2+tag, metal = 29+tag;
  // The nose drops and the tail sweeps up, as on the real thing.
  limb([[0,2.80,-.10],[0,2.72,-.085],[0,2.52,-.045],[0,2.15,-.008],[0,1.6,0],[0,.6,0],[0,-.7,0],[0,-1.35,.03],[0,-2.0,.105],[0,-2.5,.17],[0,-2.80,.20]].map(([x,y,z]) => [x,y,z+middle]),
    [.02,.09,.185,.262,girth,girth,girth,.262,.170,.085,.03],white,16);
  // Belly fairing, where the wings meet.
  limb([[0,.75,-.20],[0,.4,-.215],[0,-.3,-.215],[0,-.7,-.18]].map(([x,y,z]) => [x,y,z+middle]),[.06,.17,.17,.06],white,10);
  // A plank with a thick leading edge and a thin trailing one: root and tip as [x, front, back, z, thickness].
  const plank = (rows,m,up=[0,0,1]) => {
    const ring = ([x,f,b,z,t]) => up[2] ? [[x,f,z],[x,f+(b-f)*.28,z+t],[x,b,z],[x,f+(b-f)*.3,z-t*.5]] : [[x,f,z],[x+t,f+(b-f)*.3,z],[x,b,z],[x-t,f+(b-f)*.3,z]];
    for (let i=1;i<rows.length;i++) { const p = ring(rows[i-1]), q = ring(rows[i]); for (let k=0;k<4;k++) quad(p[k],q[k],q[(k+1)%4],p[(k+1)%4],m); }
    quad(...ring(rows.at(-1)),m);
  };
  for (const s of sides) {
    plank([[s*.18,.92,-.42,middle-.16,.075],[s*.95,.38,-.42,middle-.10,.045],[s*2.55,-.62,-.92,middle+.04,.016]],white);
    // The wingtip turns up.
    quad([s*2.55,-.62,middle+.04],[s*2.64,-.80,middle+.36],[s*2.64,-.96,middle+.36],[s*2.55,-.92,middle+.04],fin+tag);
    plank([[s*.10,-1.98,-2.46,middle+.18,.028],[s*1.02,-2.40,-2.62,middle+.25,.010]],white);
    // The engine hangs ahead of the wing: a bright lip, a dark mouth, and a cone behind.
    const ex = s*.92, ez = middle-.27;
    limb([[ex,.98,ez],[ex,.93,ez],[ex,.72,ez],[ex,.30,ez],[ex,.16,ez+.01]],[.128,.146,.150,.120,.075],white,12);
    limb([[ex,.992,ez],[ex,.975,ez]],[.112,.112],dark,12);
    quad([ex-.014,.66,ez+.13],[ex+.014,.66,ez+.13],[ex+.014,.06,middle-.13],[ex-.014,.06,middle-.13],white);
    // Two rows of light: the cabin, and a pane for the crew.
    for (let i=0;i<22;i++) { const y = 1.86-i*.145, r = y<-1.05 ? girth-.02 : girth; quad([s*(r-.004),y,middle+.045],[s*(r-.004),y-.062,middle+.045],[s*(r-.016),y-.062,middle+.120],[s*(r-.016),y,middle+.120],5+tag); }
    quad([s*.035,2.555,middle+.085],[s*.155,2.42,middle+.085],[s*.13,2.35,middle+.165],[s*.03,2.44,middle+.165],dark);
    if (wheels) { box(s*.33,-.16,.20,.035,.035,.34,metal); for (const e of sides) box(s*.33+e*.045,-.16,.072,.045,.145,.145,dark); }
  }
  // The fin, in the airline's colour.
  plank([[0,-1.72,-2.52,middle+.20,.030],[0,-2.38,-2.74,middle+1.05,.012]],fin+tag,[0,0,0]);
  tri([0,-1.35,middle+.27],[.012,-1.9,middle+.42],[-.012,-1.9,middle+.42],fin+tag);
  if (wheels) { box(0,2.02,.16,.03,.03,.28,metal); for (const e of sides) box(e*.032,2.02,.058,.03,.115,.115,dark); }
}

// --- What stands still ----------------------------------------------------------------------------------------
// kit is the workshop's; placed(build, x, y, z, turn) builds something about its own middle and sets it down there.
export function airfield(kit) {
  apron(kit);
  for (const { x,y,turn,fin } of gates) kit.placed(own => airliner(own,fin),x,y,level,turn);
  for (const gate of gates.slice(0,4)) jetBridge(kit,gate);
  terminalHall(kit);
  for (const gate of gates.slice(4)) terminalBridge(kit,gate);
  for (const hangar of hangars) hangarAt(kit,hangar);
  floodlights(kit);
  groundCrew(kit);
  town(kit);
}
// The ground: one slab, its surface drawn by the shader (walk.js), with a kerb round it.
function apron({ box, quad }) {
  quad([-28,-19.6,level],[28,-19.6,level],[28,37.4,level],[-28,37.4,level],2);
  quad([-28,37.4,level],[28,37.4,level],[28,37.4,level-.5],[-28,37.4,level-.5],29);
  for (const s of sides) quad([s*28,-19.6,level],[s*28,37.4,level],[s*28,37.4,level-.5],[s*28,-19.6,level-.5],29);
  // Under the terrace runs the pier the gates open from.
  box(0,-.1,level+.27,8.3,13.4,.54,2);
  for (const s of sides) for (let i=0;i<20;i++) quad([s*4.155,-6.4+i*.65,level+.16],[s*4.155,-5.95+i*.65,level+.16],[s*4.155,-5.95+i*.65,level+.42],[s*4.155,-6.4+i*.65,level+.42],26);
}
// A jet bridge: out from the pier, then along to the door behind the nose.
function jetBridge({ box, rod },{ x,y }) {
  const s = Math.sign(x), door = x-s*1.95, z = level+.62;
  // The way out of the pier, on the side of the aircraft's left.
  const q = y-s*1.15, out = s*6.05;
  box((s*4.1+out)/2,q,z,abs(out-s*4.1),.40,.40,1);
  box((s*4.1+out)/2,q,z+.215,abs(out-s*4.1)+.1,.46,.03,2);
  const to = y-s*.40;
  box(door,(q+to)/2,z,.40,abs(to-q)+.40,.40,1); box((out+door)/2,q,z,abs(door-out)+.3,.40,.40,1);
  box((out+door)/2,q,z+.215,abs(door-out)+.5,.46,.03,2);
  for (const e of sides) for (let i=0;i<6;i++) box(s*(4.35+i*.30),q+e*.203,z+.02,.17,.008,.17,26);
  rod([out,q,z-.2],[out,q,level],.05,29); box(out,q,level+.06,.34,.22,.12,29);
}
// The terminal: a long wave of a roof over a wall of light, on slanted struts.
function terminalHall({ rod, quad }) {
  const { y:ty, half, deep } = terminal, n = 44, at = i => -half+2*half*i/n;
  for (let i=0;i<n;i++) {
    const a = at(i), b = at(i+1), p = roofAt(a), q = roofAt(b), front = ty-deep, back = ty+deep, lip = front-.95;
    quad([a,front,level],[b,front,level],[b,front,q-.10],[a,front,p-.10],26);
    // The roof sweeps up over the apron; its underside takes the light of the hall.
    quad([a,lip,p+.24],[b,lip,q+.24],[b,front,q],[a,front,p],1); quad([a,front,p],[b,front,q],[b,back,q-.35],[a,back,p-.35],2);
    quad([a,lip,p+.17],[b,lip,q+.17],[b,front,q-.10],[a,front,p-.10],34);
    quad([a,lip,p+.17],[b,lip,q+.17],[b,lip,q+.24],[a,lip,p+.24],29);
    if (i%4===2) { rod([a,front-.03,level],[a-.34,lip+.1,p+.15],.034,1); rod([a,front-.03,level],[a+.34,lip+.1,p+.15],.034,1); }
  }
  for (const s of sides) quad([s*half,ty-deep,level],[s*half,ty+deep,level],[s*half,ty+deep,roofAt(half)-.35],[s*half,ty-deep,roofAt(half)],2);
}
function terminalBridge({ box },{ x,y }) {
  const front = terminal.y-terminal.deep, from = y+1.72, z = level+.62;
  box(x-.68,(front+from)/2,z,.40,front-from,.40,1); box(x-.47,from+.2,z,.50,.40,.40,1);
  box(x-.68,(front+from)/2,z+.215,.46,front-from+.06,.03,2);
  for (let i=0;i<3;i++) box(x-.883,from+.28+i*.30,z+.02,.008,.17,.17,26);
}
// The hangars stand at the south ends of the runways, lit inside.
function hangarAt({ quad },{ x,y,open }) {
  const w = 3.5, d = 3.35, high = 2.3, m = 14, arch = j => [y+d*cos(j*PI/m),level+1.05+(high-1.05)*sin(j*PI/m)**.8];
  for (let j=0;j<m;j++) {
    const [a,p] = arch(j), [b,q] = arch(j+1);
    quad([x-w,a,p],[x+w,a,p],[x+w,b,q],[x-w,b,q],2);
    quad([x-open*w*.96,a,level],[x-open*w*.96,b,level],[x-open*w*.96,b,q-.05],[x-open*w*.96,a,p-.05],26);
    const front = x+open*w; quad([front,a,p],[front,b,q],[front,y+(b-y)*1.05,q+.12],[front,y+(a-y)*1.05,p+.12],0);
  }
  for (const s of sides) quad([x-w,y+s*d,level],[x+w,y+s*d,level],[x+w,y+s*d,level+1.05],[x-w,y+s*d,level+1.05],2);
}
function floodlights({ box, rod }) {
  for (const [x,y] of masts) {
    rod([x,y,level],[x,y,mastHigh],.045,29); box(x,y,mastHigh,.62,.10,.07,29);
    for (let k=-1;k<=1;k++) box(x+k*.2,y,mastHigh-.055,.13,.13,.05,5);
  }
}
// On the ground between the gates: tugs with their trains of carts, and trucks with fuel and supper.
function groundCrew({ placed }) {
  const cart = (x,y,turn,rows) => placed(kit => rows.forEach(([dy,w,l,h,m],k) => { kit.box(0,dy,.07+h/2,w,l,h,m); for (const e of sides) kit.box(e*(w/2),dy,.05,.03,l*.7,.09,2); if (!k) kit.box(0,dy-l*.1,.07+h+.07,w*.8,l*.42,.13,2); }),x,y,level,turn);
  const train = [[0,.24,.42,.14,27],[-.55,.26,.44,.07,29],[-1.08,.26,.44,.20,3],[-1.61,.26,.44,.20,22]];
  cart(-10.6,-.8,.35,train); cart(10.4,-1.2,-2.5,train); cart(-4.4,9.4,1.2,train); cart(4.9,8.7,-1.0,train.slice(0,3));
  cart(-6.1,-1.6,0,[[0,.34,.40,.22,28],[-.62,.38,.86,.42,28]]); cart(10.9,3.6,PI,[[0,.34,.40,.22,19],[-.66,.36,.94,.36,29]]);
}
// A town beyond the field, small with distance.
function town({ voxels }) {
  for (let i=0;i<12;i++) {
    const s = i%2 ? 1 : -1, x = s*(3.2+i*.92+.5*sin(i*2.3)), floors = 5+(i*7)%9;
    voxels([x,33.5+.8*sin(i*1.7),level+floors*.13],.13,[6,5,2*floors],(a,b,c) => {
      if (c>floors-2 && abs(a)>1.6) return;
      return b<-1.6 && (a+.5)%2===0 && (c+.5)%3===0 && sin(a*12.9+c*78.2+i*3.1)>-.35 ? (sin(a*4.1+c*9.7+i)>.55 ? 26 : 5) : 2;
    });
  }
}

// --- The lights -------------------------------------------------------------------------------------------------
export const hues = { white:[1,.92,.76], amber:[1,.62,.20], blue:[.22,.42,1], green:[.18,1,.52], red:[1,.16,.10], ice:[.86,.94,1] };
// How a light behaves. 0 burns steadily. 1 runs: each flashes in its turn down the line toward the runway's end.
// 2 is a beacon, a slow swell of red. 3 is a strobe. 4 shines only ahead of the aircraft that carries it, and
// 5 only behind. 6 is an engine's glow, seen from behind. 7 is the red light on a fin: it swells like a beacon but
// never goes out, so a departing aircraft can be followed all the way into the stars.
export const manner = { steady:0, runs:1, beacon:2, strobe:3, ahead:4, astern:5, engine:6, fin:7 };
// Each lamp: x, y, z, how large it is; colour; its manner, when it takes its turn, and which mover carries it (-1: none).
export function lamps() {
  const all = [], lamp = (x,y,z,r,hue,how=0,turn=0,on=-1) => all.push([x,y,z,r,...hues[hue],how,turn,on]);
  fieldLights(lamp);
  parkedLights(lamp);
  for (let i=0;i<movers;i++) moverLights(lamp,i);
  return all;
}
const low = level+.05;
// What the runways, the approach and the taxiways are marked with.
function fieldLights(lamp) {
  for (const [name,{ x,half,from,to }] of Object.entries(runways)) {
    for (let y=from;y<=to+.01;y+=2.3) for (const s of [-1,1]) lamp(x+s*half,y,low,.040,name==="west" && y>to-9 || name==="east" && y<from+7 ? "amber" : "white");
    for (let y=from+1;y<to;y+=1.53) lamp(x,y,low-.02,.022,"white");
    // The far end of a runway is red to whoever leaves by it; the near end is green to whoever arrives.
    for (let k=-4;k<=4;k++) lamp(x+k*half/4.4,to+.35,low,.040,name==="west" ? "red" : "green");
  }
  approachLights(lamp);
  for (const s of [-1,1]) for (let y=taxiway.from+.6;y<=taxiway.to;y+=2) {
    lamp(s*(taxiway.x-taxiway.half),y,low,.030,"blue"); lamp(s*(taxiway.x+taxiway.half),y,low,.030,"blue");
    lamp(s*taxiway.x,y+1,low-.02,.020,"green");
  }
}
function approachLights(lamp) {
  // Lights that lead an arrival in, over the last of the ground, and the four that say it is not too high.
  const { x:ex, to:ey, half:eh } = runways.east;
  for (let k=0;k<9;k++) for (const s of k%3 ? [0] : [-1,-.5,0,.5,1]) lamp(ex+s*1.5,ey+1.4+k*.98,low+.05+.02*k,.046,"white",1,k/9);
  for (let k=0;k<4;k++) lamp(ex-eh-.5-k*.34,down+1.5,low+.05,.050,k<2 ? "white" : "red");
}
// The masts, the hangars and whatever stands on the ground.
function parkedLights(lamp) {
  for (const [x,y] of masts) lamp(x,y,mastHigh-.09,.13,"white");
  for (const { x,y,open } of hangars) { lamp(x,y,level+2.42,.05,"red",2,x>0 ? .5 : 0); lamp(x+open*3.6,y,level+2.1,.07,"amber"); }
  // One aircraft at the terrace has its beacon on: it is next.
  lamp(gates[1].x,gates[1].y,level+middle+girth+.03,.05,"red",2,.3);
  for (const { x,y,turn } of gates) { const c = cos(turn), s = sin(turn); for (const e of [-1,1]) { const u = e*2.64, v = -.88; lamp(x+u*c+v*s,y-u*s+v*c,level+middle+.38,.030,e<0 ? "red" : "green"); } }
  lamp(-10.6,-.8,level+.42,.035,"amber",2,.1); lamp(4.9,8.7,level+.42,.035,"amber",2,.7);
}
// The lights an aircraft carries. The third one crosses the moon, too far off to show landing lights or engines.
function moverLights(lamp,i) {
  lamp(-2.64,-.80,middle+.37,.050,"red",0,0,i); lamp(2.64,-.80,middle+.37,.050,"green",0,0,i);
  // The tail: a steady white light at the end of it, and red ones over and under that swell and fade.
  lamp(0,-2.84,middle+.21,.060,"white",5,0,i);
  lamp(0,-2.60,middle+1.09,.105,"red",7,.15*i,i); lamp(0,.1,middle-.42,.055,"red",2,.15*i+.5,i);
  for (const s of [-1,1]) lamp(s*2.66,-.95,middle+.36,.050,"ice",3,.21*i,i);
  if (i<2) for (const s of [-1,1]) { lamp(s*.24,.92,middle-.16,.115,"ice",4,0,i); lamp(s*.92,.12,middle-.26,.085,"amber",6,0,i); }
  if (i<2) lamp(0,2.05,.30,.080,"ice",4,0,i);
}
