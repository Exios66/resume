// The way upstairs and down: a lift of brass and glass by the northeast pier. It rises through the hall to a gallery under
// the painted night, and stops inside the balustrade that runs round the hall's cornice. It also goes down through the
// floor to the lower level, whose own shaft and pictures are in cellar.js. This file is its plan, its model
// in the hall's own materials, and the pass that lays its glass over the picture. The gallery itself is in upper.js.
import { compile } from "./render-passes.js";
const { sin, cos, PI, hypot, min, max } = Math;
const tau = PI*2;

// turn and r: its place, out from the middle of the hall. shaft and cab: how wide they are, from the middle. up: how high
// the gallery's floor is, and deep: how far down the lower level's is. door: half the opening, as a turn about the shaft. stand: where someone waits for it below.
export const lift = { turn:PI/6, r:4.95, shaft:.84, cab:.75, up:8.6, tall:2.45, top:11.3, door:.68, stand:3.3, clear:1.28, deep:5.7 };
// The opening of the gallery's two doors (upper.js): half its width, and where its arch begins.
export const gateway = { half:.92, spring:1.58 };
lift.x = lift.r*sin(lift.turn);
lift.y = lift.r*cos(lift.turn);
// The gallery's floor, from its balustrade out to its wall.
export const ring = { inner:6.95, outer:10.4 };
// A place by the lift: so far across it and so far out from the middle of the hall.
export const byLift = (across, out) => [across*cos(lift.turn)+out*sin(lift.turn),out*cos(lift.turn)-across*sin(lift.turn)];
export const fromLift = (x, y) => [x*cos(lift.turn)-y*sin(lift.turn),x*sin(lift.turn)+y*cos(lift.turn)];

// A ride: how long it takes and how far along the way the cab is, from 0 to 1, so many seconds after its doors have shut.
export const ride = { doors:1.1, travel:8.5 };
export function risen(t) {
  const u = max(0,min(1,t/ride.travel));
  return u*u*u*(u*(6*u-15)+10);
}

const eased = u => { const t = max(0,min(1,u)); return t*t*(3-2*t); };
// The whole trip, so many seconds after somebody has stepped in: how the lift stands (hoist), how high the floor under them
// is, which way they are turned (toward the hall, or toward the gallery), and whether the doors have opened at the far end.
export function journey(up, t) {
  const { doors, travel } = ride, along = risen(t-doors), shut = 1-eased(t/doors), open = eased((t-doors-travel)/doors);
  const ground = lift.up*(up ? along : 1-along);
  return { hoist:up ? [ground,shut,open] : [ground,open,shut], ground, inward:!up || t>doors*.7 && t<doors+travel-2.6, done:t>=2*doors+travel };
}

// The same trip between the hall and the lower level. ground: how high the floor under them is over the lower one. The
// fourth part of hoist is the pair of doors down there.
export function descent(up, t) {
  const { doors, travel } = ride, along = risen(t-doors), shut = 1-eased(t/doors), open = eased((t-doors-travel)/doors), ground = lift.deep*(up ? along : 1-along);
  return { hoist:[ground-lift.deep,up ? open : shut,0,up ? shut : open], ground, done:t>=2*doors+travel };
}
// From here down the hall is out of sight, and the picture is of the shaft and the room below: the eye passes the floor.
export const parting = lift.deep-1.62;

// The parts that move are told apart by what is added to their material, 32 for each: the cab, the two leaves of the
// doors below, the two above, and the hand of the dial over the entrance.
const cab = 32, leaves = [64,96,128,160], hand = 192;
const sides = [-1,1], dialAt = 2.70;

// Built looking outward along y with the shaft's middle at lift.r; hallAdditions() turns it into place.
function shaft(kit) {
  const round = { ...kit, ...turned(kit) };
  for (const part of [cage,dial,crown,cabin,doors]) part(round);
}
const { r, shaft:R, tall, top, up, door } = lift;
// What a round thing is made of: hoops, bands and discs about the shaft's middle.
export function turned({ curve, quad, tri }) {
  // a: a turn about the shaft, 0 where its entrance faces the hall.
  const at = (a,z,wide = R) => [wide*sin(a),r-wide*cos(a),z];
  const hoop = (z,thick,m,wide = R,from = 0,to = tau) => curve(Math.ceil((to-from)*5),t => at(from+(to-from)*t,z,wide),thick,m);
  const band = (low,high,m,wide = R,from = 0,to = tau) => {
    const n = Math.ceil((to-from)*5);
    for (let i=0;i<n;i++) {
      const a = from+(to-from)*i/n, b = from+(to-from)*(i+1)/n;
      quad(at(a,low,wide),at(b,low,wide),at(b,high,wide),at(a,high,wide),m);
    }
  };
  const disc = (z,wide,m,n = 24) => { for (let i=0;i<n;i++) tri([0,r,z],at(i*tau/n,z,wide),at((i+1)*tau/n,z,wide),m); };
  return { at, hoop, band, disc };
}
function cage({ box, rod, at, hoop, band, disc }) {
  // A threshold set in the floor, six standards and the hoops that bind them.
  band(0,.035,0,R+.07); hoop(.035,.022,0,R+.05); disc(.012,R+.06,2);
  for (const a of [door,PI/2,PI-door].flatMap(a => [a,-a])) {
    rod(at(a,0),at(a,top),.026,0);
    // Each stands on a small stepped foot.
    const [x,y] = at(a,0);
    box(x,y,.09,.11,.11,.18,0); box(x,y,.21,.08,.08,.06,1);
  }
  for (const z of [4.45,6.45]) { hoop(z,.020,0); hoop(z+.09,.012,0); }
  for (const floor of [0,up]) {
    band(floor+tall,floor+tall+.10,0,R+.012); hoop(floor+tall,.020,0,R+.02); hoop(floor+tall+.10,.020,0,R+.02);
  }
  // A lattice of thin bars round the foot, as high as a rail.
  for (const s of sides) for (let i=0;i<8;i++) {
    const a = s*(door+(PI-2*door)*i/8), b = s*(door+(PI-2*door)*(i+1)/8);
    rod(at(a,.06),at(b,.92),.007,0); rod(at(b,.06),at(a,.92),.007,0);
  }
  for (const s of sides) hoop(.92,.016,0,R,s>0 ? door : -PI+door,s>0 ? PI-door : -door);
}
// The dial over the entrance.
function dial({ box, quad, tri, bead }) {
  // A half circle of stone with a mark for each floor, and a hand that follows the cab.
  const face = r-R-.075, fan = 14;
  for (let i=0;i<fan;i++) {
    const a = PI*i/fan, b = PI*(i+1)/fan, p = (q,k,y) => [k*cos(q),y,dialAt+k*sin(q)];
    tri([0,face,dialAt],p(a,.27,face),p(b,.27,face),1);
    quad(p(a,.27,face-.02),p(b,.27,face-.02),p(b,.315,face-.02),p(a,.315,face-.02),0);
    quad(p(a,.315,face-.02),p(b,.315,face-.02),p(b,.315,face+.12),p(a,.315,face+.12),0);
  }
  box(0,face,dialAt-.022,.66,.05,.044,0);
  for (const a of [.16,.84,.965]) box(.215*cos(PI*a),face-.012,dialAt+.215*sin(PI*a),.034,.014,.034,13);
  for (let k=1;k<6;k++) { const a = PI*(.16+.68*k/6); box(.225*cos(a),face-.010,dialAt+.225*sin(a),.012,.012,.012,2); }
  // It is drawn pointing at the ground floor's mark.
  const low = PI*.84, tip = [.20*cos(low),face-.022,dialAt+.20*sin(low)];
  tri([.016*sin(low),face-.022,dialAt-.016*cos(low)],[-.016*sin(low),face-.022,dialAt+.016*cos(low)],tip,2+hand);
  bead(0,face-.022,dialAt,.026,0);
}
// The crown: ribs that draw together over the wheel the cable runs on.
function crown({ rod, curve, limb, at, hoop, band }) {
  band(top,top+.12,0,R+.015); hoop(top+.12,.026,0,R+.02);
  for (let k=0;k<12;k++) {
    const a = k*tau/12, bow = t => at(a,top+.12+.78*sin(t*PI/2),R*cos(t*PI/2)+.02);
    curve(7,bow,.013,0);
  }
  limb([[0,r,top+.84],[0,r,top+.92],[0,r,top+1.0],[0,r,top+1.22]],[.05,.085,.035,.008],0,8);
  curve(14,t => [.20*sin(t*tau),r,top+.42+.20*cos(t*tau)],.018,0);
  for (let k=0;k<3;k++) rod([.2*sin(k*PI/3),r,top+.42+.2*cos(k*PI/3)],[-.2*sin(k*PI/3),r,top+.42-.2*cos(k*PI/3)],.010,0);
  // The cable: its lower end goes with the cab.
  for (const s of sides) rod([s*.02,r,2.62],[s*.02,r,top+.42],.006,[2+cab,2]);
}
// The cab: an inlaid floor, a rail to hold, slim posts and a roof with a lamp in it.
export function cabin({ box, rod, tri, bead, at, hoop, band, disc }) {
  const C = lift.cab;
  disc(.05,C,2+cab); band(-.06,.05,0+cab,C); disc(-.06,C,2+cab);
  for (const [wide,m] of [[.60,0],[.24,0]]) hoop(.052,.008,m+cab,wide);
  for (let k=0;k<8;k++) { const a = k*tau/8; tri(at(a,.056,.57),at(a+.16,.056,.27),at(a-.16,.056,.27),(k%2 ? 3 : 1)+cab); }
  for (const s of sides) {
    const from = s>0 ? .86 : -PI+.86, to = s>0 ? PI-.86 : -.86;
    hoop(.95,.020,0+cab,C-.03,from,to); hoop(.20,.012,0+cab,C-.03,from,to);
    band(.20,.62,12+cab,C-.03,from,to); hoop(.62,.014,0+cab,C-.03,from,to);
    for (const a of [s*.86,s*PI/2,s*(PI-.86)]) rod(at(a,.05,C-.03),at(a,2.30,C-.03),.016,0+cab);
  }
  band(2.28,2.40,0+cab,C); disc(2.30,C,12+cab); disc(2.285,.30,0+cab); disc(2.275,.25,5+cab); hoop(2.275,.016,0+cab,.27);
  // The roof steps up to where the cable is made fast.
  for (const [low,high,wide] of [[2.40,2.46,.60],[2.46,2.52,.40],[2.52,2.62,.12]]) { band(low,high,0+cab,wide); disc(high,wide,0+cab); }
  disc(2.40,C,2+cab);
  // The operator's stand, with its lever, on the right of the entrance.
  const [px,py] = at(1.18,0,C-.16);
  rod([px,py,.05],[px,py,.98],.022,0+cab); box(px,py,1.02,.15,.15,.09,12+cab); box(px,py,1.07,.17,.17,.018,0+cab);
  rod([px,py,1.07],[px-.05,py-.02,1.24],.010,0+cab); bead(px-.05,py-.02,1.25,.026,13+cab);
}
// Two leaves to each pair of doors, which slide round the shaft. Their glass is laid on later.
function doors({ rod, at, hoop }) {
  leaves.forEach((leaf,k) => {
    const floor = k<2 ? 0 : up, middle = k<2 ? 0 : PI, s = k%2 ? 1 : -1, W = R-.045, a = middle, b = middle+s*door;
    for (const q of [a+s*.02,b-s*.02]) rod(at(q,floor+.05,W),at(q,floor+tall-.03,W),.016,leaf);
    const [p,q] = [min(a,b),max(a,b)];
    for (const z of [.06,.92,1.02,tall-.04]) hoop(floor+z,z===.06 ? .024 : .013,leaf,W,p,q);
    // A sunburst in brass over the middle rail.
    for (let i=1;i<5;i++) rod(at(a+s*.02,floor+1.02,W),at(a+s*door*i/5,floor+1.02+.62*sin(PI/2*(1-i/6)),W),.006,leaf);
    rod(at(a+s*.07,floor+1.06,W-.03),at(a+s*.07,floor+1.40,W-.03),.013,leaf);
  });
}

// The gallery's edge, which is seen from the hall as well: its fascia, its balustrade, and the landing out to the lift.
function rim({ quad, rod, curve, box, bead }) {
  const { inner } = ring, deep = 8.0, { up } = lift, way = .66/inner, n = 96;
  const at = (a,r,z) => [r*sin(a),r*cos(a),z];
  const strip = (a,b,r0,z0,r1,z1,m) => quad(at(a,r0,z0),at(b,r0,z0),at(b,r1,z1),at(a,r1,z1),m);
  for (let i=0;i<n;i++) {
    const a = i*tau/n, b = (i+1)*tau/n;
    strip(a,b,inner,up-.24,deep,up-.24,2); strip(a,b,inner,up-.24,inner,up-.05,3); strip(a,b,inner-.03,up-.05,inner-.03,up,0);
    strip(a,b,inner-.03,up-.05,inner,up-.05,0); strip(a,b,inner-.03,up,inner+.30,up,1);
    strip(a,b,inner-.02,up-.24,inner-.02,up-.20,0); strip(a,b,inner-.02,up-.20,inner,up-.20,0);
    // Studs along the fascia, like those on the arches below it.
    if (i%2) { const [x,y] = at((a+b)/2,inner-.012,0); box(x,y,up-.125,.05,.05,.05,0); }
  }
  // The balustrade is open where the landing meets it. Angles here are counted from there.
  const round = tau-2*way, rail = inner+.09, bay = round/22, place = t => at(way+round*t,rail,0);
  for (const [z,thick,m] of [[1.0,.034,12],[.955,.014,0],[.10,.016,0]]) curve(110,t => { const [x,y] = place(t); return [x,y,up+z]; },thick,m);
  for (let k=0;k<=22;k++) {
    const [x,y] = place(k/22);
    rod([x,y,up],[x,y,up+1.02],.030,0); box(x,y,up+.05,.12,.12,.10,1); bead(x,y,up+1.07,.046,0);
    // A small globe burns on every other post.
    if (k%2) { bead(x,y,up+1.17,.062,5); }
    if (k===22) break;
    for (let j=1;j<6;j++) { const [u,v] = place((k+j/6)/22); rod([u,v,up+.10],[u,v,up+.95],.009,0); }
    // Hoops between the bars, one to a bay.
    const mid = way+bay*(k+.5), low = .56, wide = .20;
    curve(12,t => { const a = mid+wide/rail*cos(t*tau); return [...at(a,rail,0).slice(0,2),up+low+wide*sin(t*tau)]; },.010,0);
  }
  // The landing: a tongue of stone out to the cage, railed on both sides.
  const from = lift.r+lift.shaft-.03, half = .62;
  box(0,(from+inner+.05)/2,up-.07,2*half,inner+.05-from,.14,1); box(0,(from+inner)/2,up-.15,2*half-.16,inner-from,.05,2);
  for (const s of sides) {
    box(s*(half+.01),(from+inner)/2,up-.07,.025,inner-from,.15,0);
    rod([s*(half-.02),from+.12,up+1.0],[s*(half-.02),rail,up+1.0],.024,12); rod([s*(half-.02),from+.12,up+.10],[s*(half-.02),rail,up+.10],.012,0);
    for (let j=0;j<5;j++) { const y = from+.12+(rail-from-.12)*j/5; rod([s*(half-.02),y,up],[s*(half-.02),y,up+1.0],j ? .009 : .022,0); }
  }
}
// What hallAdditions() adds of it, each turned to its place.
export const liftModel = kit => { shaft(kit); rim(kit); };

// How the moving parts stand: the cab's height, how far the doors below and those above are open, from 0 to 1.
export const hoisted = `
uniform vec3 hoist;
vec3 hoisted(vec3 p, int piece) {
  if (piece==1) p.z+=hoist.x;
  else if (piece==6) {
    // The hand turns in the plane of its dial, which faces the middle of the hall.
    const vec2 side=vec2(${cos(lift.turn).toFixed(5)},${(-sin(lift.turn)).toFixed(5)}), foot=vec2(${(lift.r*sin(lift.turn)).toFixed(5)},${(lift.r*cos(lift.turn)).toFixed(5)});
    float across=dot(p.xy-foot,side), high=p.z-${dialAt.toFixed(2)}, a=-hoist.x*(hoist.x<0. ? ${(PI*.125/lift.deep).toFixed(5)} : ${(PI*.68/lift.up).toFixed(5)}), c=cos(a), s=sin(a);
    p.xy+=side*(across*c-high*s-across);
    p.z=${dialAt.toFixed(2)}+across*s+high*c;
  } else if (piece>1) {
    const vec2 middle=vec2(${lift.x.toFixed(5)},${lift.y.toFixed(5)});
    float a=(piece<4 ? hoist.y : hoist.z)*${(lift.door+.03).toFixed(3)}*((piece&1)==0 ? -1. : 1.), c=cos(a), s=sin(a);
    vec2 q=p.xy-middle;
    p.xy=middle+vec2(q.x*c-q.y*s,q.x*s+q.y*c);
  }
  return p;
}`;
// The floor is open under the cab while it is below, for the hall's own shader.
export const liftWell = `if (hoist.x<-.01 && world.z<.02 && world.z>-.005 && distance(world.xy,vec2(${lift.x.toFixed(4)},${lift.y.toFixed(4)}))<${(lift.shaft-.03).toFixed(2)}) discard;`;
// The cab's lamp on what stands round it, for the hall's own shader.
export const cabLight = `{
    vec3 to=vec3(${lift.x.toFixed(4)},${lift.y.toFixed(4)},hoist.x+2.2)-world;
    float far=dot(to,to);
    if (far<16.) rgb+=base*vec3(1.,.70,.38)*(.25+.75*max(0.,dot(n,to*inversesqrt(far))))*.42/(.16+far)*smoothstep(-.12,.10,to.z)*(1.-smoothstep(9.,16.,far));
  }`;

// The lamps on the pilasters light the walls and the floor by them, for the hall's own shader.
export const galleryLight = `if (world.z>${(lift.up-.3).toFixed(2)}) {
    float turn=(floor(az/${(PI/6).toFixed(6)})+.5)*${(PI/6).toFixed(6)};
    vec3 to=vec3(${(ring.outer-.42).toFixed(2)}*sin(turn),${(ring.outer-.42).toFixed(2)}*cos(turn),${(lift.up+2.12).toFixed(2)})-world;
    float far=dot(to,to);
    rgb+=base*vec3(1.,.66,.34)*(.22+.78*max(0.,dot(n,to*inversesqrt(far))))*1.05/(.30+far);
    // And the cove under the vault washes down the wall.
    rgb+=base*vec3(1.,.62,.34)*.34*smoothstep(${(lift.up+1.0).toFixed(2)},${(lift.up+3.4).toFixed(2)},world.z)*(1.-abs(n.z));
  }`;

const n = v => v.toFixed(4);
// The camera is called seer here, not eye as elsewhere: on the lower level the glass is drawn in the hall's measure and the rest
// of the room in its own.
const vertex = `#version 300 es
layout(location=0) in vec4 point;
uniform vec4 seer;
uniform float stature, lift;
uniform vec2 scale;
out vec3 world;
${hoisted}
void main() {
  world=hoisted(point.xyz,int(point.w));
  vec2 delta=world.xy-seer.xy;
  float z=dot(delta,seer.zw);
  gl_Position=vec4(vec2(dot(delta,vec2(seer.w,-seer.z)),world.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`;
const fragment = `#version 300 es
precision highp float;
in vec3 world;
uniform vec4 seer;
uniform float stature;
uniform vec3 hoist;
out vec4 color;
void main() {
  vec3 view=normalize(vec3(seer.xy,stature)-world), side=vec3(world.xy-vec2(${n(lift.x)},${n(lift.y)}),0.);
  vec3 N=normalize(side);
  N*=sign(dot(N,view)+1e-5);
  float face=clamp(dot(N,view),0.,1.), graze=pow(1.-face,4.);
  vec3 r=reflect(-view,N);
  // The hall as curved glass gives it back: warm lamps about the horizon, the night overhead.
  float round1=abs(fract(atan(r.x,r.y)*.95493)-.5);
  vec3 seen=mix(vec3(.10,.12,.22),vec3(.05,.05,.14),smoothstep(0.,.8,r.z))+vec3(1.,.70,.38)*(1.-smoothstep(.02,.075,round1))*smoothstep(-.2,0.,r.z)*(1.-smoothstep(.25,.6,r.z))*.75;
  // Two upright gleams run the whole height of the cylinder.
  float gleam=pow(max(0.,dot(N,normalize(view+vec3(-.58,.37,.35)))),90.)*.22;
  // The cab's lamp shows on the panes nearest it.
  float near=world.z-hoist.x-1.6;
  vec3 rgb=seen*(.055+.60*graze)+vec3(1.,.90,.72)*gleam+vec3(1.,.72,.42)*.035*exp(-near*near*.7);
  float cover=.045+.42*graze;
  // From inside the cab the panes a hand's breadth away all but vanish.
  float close=smoothstep(.2,1.1,length(vec3(seer.xy,stature)-world));
  color=vec4(rgb,cover)*mix(.45,1.,close);
}`;
export const liftSources = [vertex, fragment];

// Lays panes round the shaft from one turn to another. part: what they move with.
export const paned = data => {
  const at = (a,z,wide) => { const u = wide*sin(a), v = lift.r-wide*cos(a); return [...byLift(u,v),z]; };
  return (from,to,low,high,part,wide = lift.shaft) => {
    const count = Math.ceil(Math.abs(to-from)*8);
    for (let i=0;i<count;i++) {
      const a = from+(to-from)*i/count, b = from+(to-from)*(i+1)/count, c = [at(a,low,wide),at(b,low,wide),at(b,high,wide),at(a,high,wide)];
      for (const k of [0,1,2,0,2,3]) data.push(...c[k],part);
    }
  };
};
// Between the standards the whole way up, but for the two entrances, whose doors have panes of their own.
function panes() {
  const { shaft:R, door, tall, up, top } = lift, data = [], pane = paned(data);
  for (const s of sides) pane(s*door,s*(PI-door),.04,top,0);
  // Over the lower entrance and under the upper one.
  pane(-door,door,tall+.1,top,0); pane(PI-door,PI+door,.04,up-.02,0); pane(PI-door,PI+door,up+tall+.1,top,0);
  [2,3,4,5].forEach((part,k) => { const floor = k<2 ? 0 : up, m = k<2 ? 0 : PI; pane(m,m+(k%2 ? door : -door),floor+.06,floor+tall-.04,part,R-.045); });
  return new Float32Array(data);
}

// mesh: the panes, unless they are those of the hall. Each corner is a place in the hall and the part it moves with.
export function liftPass(gl, scene, mesh = panes()) {
  const program = compile(gl,vertex,fragment), vao = gl.createVertexArray();
  const at = Object.fromEntries(["seer","stature","lift","scale","hoist"].map(name => [name,gl.getUniformLocation(program,name)]));
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER,null);
  gl.useProgram(scene.program);
  // Blending is on already, and nothing here hides what stands behind it.
  return (camera, zoom, raise, hoist) => {
    gl.useProgram(program);
    gl.uniform4f(at.seer,...camera.slice(0,4));
    gl.uniform1f(at.stature,camera[4]);
    gl.uniform1f(at.lift,raise);
    gl.uniform2f(at.scale,...zoom);
    gl.uniform3f(at.hoist,...hoist.slice(0,3));
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES,0,mesh.length/4);
    gl.bindVertexArray(null);
    gl.useProgram(scene.program);
  };
}

// Whether someone upstairs can stand here: on the gallery's floor, on the landing, or in the cab while it waits there.
export function galleryPath(x, y) {
  const far = hypot(x,y), [across,out] = fromLift(x,y);
  if (far > ring.inner+.42 && far < ring.outer-.55) return true;
  return Math.abs(across) < .30 && out > lift.r-.25 && out < ring.inner+.6;
}
