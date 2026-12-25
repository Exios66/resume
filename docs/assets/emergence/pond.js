// Life in the glass garden: koi that come to be fed, butterflies, dragonflies, hummingbirds and
// fireflies. Every position is a function of the clock, so a paused garden holds still and an
// opened one always begins the same way; only feeding the koi adds a moment of its own.
import { compile, sunlight, waterLight, swell } from "./render-passes.js?v=fe82b066b4";
import { builder, stations, spine, weld } from "./mesh.js?v=e566d5f341";
import { pads, pond, pondField, pondBed } from "./garden.js?v=6d4d5ddd22";
import { peacock, frog, moonMoth, lights, swarm, beat, puff, train, bearing, plumage } from "./fauna.js?v=bca1ca8f94";
const { sin, cos, PI, atan2, hypot, min, max, abs, floor, sqrt } = Math;
const tau = PI*2;
const H = (i,k) => { const v = sin(i*127.1+k*311.7)*43758.5453; return v-floor(v); };
const smooth = v => { const t = max(0,min(1,v)); return t*t*(3-2*t); };

// Name, Latin name, count, note, reach in metres for a tap, and how far above its feet to point at.
export const visitors = [
  ["Nishikigoi", "Cyprinus rubrofuscus", 26, "Living brocade: kohaku, sanke, showa, ogon, asagi and one red-capped tancho. Tap the water to feed them.", .4],
  ["Butterflies", "Lepidoptera", 18, "Blue morphos, monarchs, swallowtails and glasswings. A morpho’s blue is structure, not pigment.", .3],
  ["Dragonflies", "Anax", 7, "Each of the four wings steers by itself, so a dragonfly can hover, dart and fly backwards.", .3],
  ["Hummingbirds", "Trochilidae", 3, "The only birds that hover in still air, drawing a figure of eight with every beat.", .3],
  ["Synchronous fireflies", "Photinus carolinus", swarm, "No one leads. Each nudges its neighbours’ timing, and within a minute the whole garden flashes as one.", .2],
  ["Peacock", "Pavo cristatus", 1, "The blue is structure, not pigment: rods of melanin, spaced to favour one colour. Wait, and he raises his train.", .7, .85],
  ["Japanese tree frogs", "Dryophytes japonicus", 3, "Neighbours call in turn, never together, so each of them can be heard.", .3, .05],
  ["Moon moths", "Actias luna", 5, "A grown moth never eats. It has about a week, and spends it looking for another.", .35]
];
const koi = visitors[0][2], pellets = 7;
// Where each kind begins in the list of poses.
const from = visitors.map((_,k) => visitors.slice(0,k).reduce((n,v) => n+v[2],0));
export const crowd = visitors.reduce((n,v) => n+v[2],pellets);
const crumbs = crowd-pellets;

// Piers of the bridge that no fish swims through.
export const piers = [-.86,.86].flatMap(x => [[x,10.4],[x,18.6]]).concat([-2.05,2.05].flatMap(x => [[x,12.7],[x,16.1]]));
const at = [0,0,0];
// Each fish has its own wandering loop, which closes after ten turns. These seeds give shapes that
// clear every pier the whole way round and spend most of it in open water, where they are seen
// (tests/node/emergence.test.cjs swims them all).
const loops = [52,1587,1510,19009,342,9547,7078,15373,450,4039,20966,7525,584,1391,10440,8283,640,37613,22040,22327,46,1451,5222,8343,76,18017].map((k,fish) => ({
  a:H(k,1)*tau, w:(.045+.05*H(k,2))*(fish%2 ? 1 : -1), rx:.7+1.7*H(k,3), ry:.8+1.9*H(k,4),
  cx:(H(k,5)-.5)*6, cy:(H(k,6)-.5)*6, deep:.19+.36*H(k,7)
}));
function orbit(i,t) {
  const loop = loops[i];
  wander(loop,loop.w*t+loop.a,t);
}
function wander({a,rx,ry,cx,cy,deep},s,t) {
  at[0] = cx+rx*cos(s)+.55*sin(2.3*s+a*3);
  at[1] = pond.y+cy+ry*sin(s)+.6*cos(1.7*s+a*5);
  at[2] = pond.level-deep+.07*sin(t*.31+a*7);
  steer();
}
// Hold a fish inside the bank and off the floor. The correction is smooth in position.
function steer() {
  const f = pondField(at[0],at[1]);
  if (f>.5) {
    const k = ((.5+.14*(1-Math.exp(-(f-.5)/.14)))/f)**(1/2.6);
    at[0] *= k; at[1] = pond.y+(at[1]-pond.y)*k;
  }
  settle();
}
function settle() { at[2] = max(at[2],min(pond.level-.12,pondBed(at[0],at[1])+.15)); }
// How strongly fish i is drawn to a feeding at time t: it comes, stays while there is food, and drifts off.
function drawn(i,feed,t) {
  const age = t-feed.at, {delay,travel} = feed.calls[i];
  return travel ? smooth((age-delay)/travel)*(1-smooth((age-8.5-i*.11)/(travel+2))) : 0;
}
export const feedingLasts = 20;
// The place, then the pull, of koi i.
function swim(i,t,feed) {
  if (feed?.before && t-feed.before.at<feedingLasts) swim(i,t,feed.before);
  else orbit(i,t);
  if (!feed || t<feed.at) return 0;
  const pull = drawn(i,feed,t);
  if (pull) {
    const a = i*2.4+.22*(t-feed.at)*(i%2 ? 1 : -1), r = .34+.115*sqrt(i);
    at[0] += (feed.x+r*cos(a)-at[0])*pull;
    at[1] += (feed.y+r*sin(a)-at[1])*pull;
    at[2] += (pond.level-.09-.03*(i%3)-at[2])*pull;
    // Both ends of the way lie in the pond, which is convex, so only the floor needs a second look.
    settle();
  }
  return pull;
}
// Drop food at x, y. Fish near it hear the splash first; the farthest stay where they are.
export function feeding(x,y,t,before) {
  // Earlier food still in the water keeps its own pull until it is finished.
  const fresh = meal => meal && t-meal.at<feedingLasts ? { ...meal, before:fresh(meal.before) } : undefined;
  for (let n=0;n<4;n++) {
    for (const [u,v,r] of pads) {
      const d = hypot(x-u,y-v), clear = r+.75;
      if (d<clear) { const out = d>1e-3 ? clear/d : 1; x = u+(d>1e-3 ? x-u : clear)*out; y = v+(y-v)*out; }
    }
    const f = pondField(x,y), k = f>.3 ? (.3/f)**(1/2.6) : 1;
    x *= k; y = pond.y+(y-pond.y)*k;
  }
  const feed = { x, y, at:t, before:fresh(before) };
  feed.calls = Array.from({length:koi}, (_,i) => {
    swim(i,t,feed.before);
    const d = hypot(at[0]-feed.x,at[1]-feed.y);
    return { delay:.12+.16*d+.3*H(i,9), travel:d<6.5 ? 1.2+d*.8 : 0 };
  });
  return feed;
}

// Flowers the winged visitors work: x, y, height.
const blooms = [[4.42,10.2,1.2],[-4.75,11.7,1.05],[4.62,11.5,1.2],[2.9,17.2,.7],[-3,11.5,.5],[-3.35,-1.5,3.2],[3.35,-1.5,3],[-3.35,4.5,3.1],[-5.55,23.3,.9],[4.75,23.3,.9],[6,12.5,2],[-6,14.5,2],[-6,17.6,1.9],[7.4,15,1.2],[-7.4,12,1.2],[-7.55,2.6,1.6],[7.55,2.6,1.6],[2.95,24.4,1.2],[-2.95,24.4,1.2],[0,20.2,1.6]];
const path = [0,0,0];
function flight(kind,i,t) {
  const a = H(i,kind*20+1)*tau;
  if (kind===1) {
    // A butterfly drifts between two flowers, never in a straight line.
    const p = blooms[(i*5+3)%blooms.length], q = blooms[(i*7+8)%blooms.length], near = hypot(p[0]-q[0],p[1]-q[1])<8;
    const k = near ? .5-.5*cos(t*.13+a) : .08*sin(t*.2+a);
    path[0] = p[0]+(q[0]-p[0])*k+.75*sin(t*.61+a*2)+.22*sin(t*2.3+a*5);
    path[1] = p[1]+(q[1]-p[1])*k+.75*cos(t*.53+a*3)+.22*cos(t*1.9+a);
    path[2] = max(.35,p[2]+(q[2]-p[2])*k+.3*sin(t*.83+a)+.10*sin(t*3.7+a*4));
  } else if (kind===2) {
    // Hover, then dart: time itself runs in steps.
    const s = t*.42+a, n = floor(s), u = n+smooth((s-n)*3.2);
    path[0] = 3.1*sin(u*.8+a*3)+.05*sin(t*5+a); path[1] = pond.y+3.7*cos(u*.63+a*5);
    path[2] = .42+.28*sin(u*2.7+a)+.03*sin(t*4.1+a*2);
  } else if (kind===3) {
    const s = t*.19+a, n = floor(s), u = smooth((s-n-.72)/.28);
    const p = [[4.62,11.5,1.1],[7.55,2.6,1.55],[4.42,10.2,1.28],[7.4,6.2,1.5]];
    const b = p[(i+n)%2*2+(i===2 ? 1 : 0)], c = p[(i+n+1)%2*2+(i===2 ? 1 : 0)];
    path[0] = b[0]+(c[0]-b[0])*u-.42+.05*sin(t*1.7+a);
    path[1] = b[1]+(c[1]-b[1])*u+.1*sin(t*1.1+a*2); path[2] = b[2]+(c[2]-b[2])*u+.05*sin(t*2.3+a)+.3*sin(u*PI);
  } else if (kind===7) {
    // Round a lamp in uneven loops, now close, now wide, and never quite into it.
    const [x,y,z] = lights[i%lights.length], s = t*(.62+.2*H(i,142))*(i%2 ? 1 : -1)+a, r = .62+.26*sin(t*.37+a*2);
    path[0] = x+r*cos(s)+.08*sin(t*2.9+a); path[1] = y+r*sin(s)+.08*cos(t*2.3+a*3); path[2] = z+.22+.24*sin(t*.71+a)+.06*sin(t*3.3+a*5);
  } else {
    path[0] = (H(i,82)-.5)*17+.7*sin(t*.23+a); path[1] = -4+H(i,83)*29+.7*cos(t*.19+a*2); path[2] = .35+2.1*H(i,84)+.3*sin(t*.37+a*3);
  }
  return path;
}

// Each of these fills out with the poses of one kind of life at time t, a step h either side of it for the heading.
const h = .08;
function poseKoi(t, feed, out) {
  for (let i=0;i<koi;i++) {
    swim(i,t-h,feed);
    const x = at[0], y = at[1], z = at[2];
    swim(i,t+h,feed);
    let dx = at[0]-x, dy = at[1]-y;
    const dz = at[2]-z, pull = swim(i,t,feed);
    if (pull) {
      // At the food a fish turns its mouth to it rather than along its path.
      const ex = feed.x-at[0], ey = feed.y-at[1], d = hypot(ex,ey)||1, v = pull**3*.12;
      dx += ex/d*v; dy += ey/d*v;
    }
    const o = i*8;
    out[o] = at[0]; out[o+1] = at[1]; out[o+2] = at[2]; out[o+3] = .52+.34*H(i,8);
    out[o+4] = atan2(dy,dx); out[o+5] = t*(2.1+1.3*H(i,10))+i*1.7+pull*7; out[o+6] = max(-.4,min(.4,atan2(dz,hypot(dx,dy)+.02)))+.24*pull**4; out[o+7] = 0;
  }
}
const size = [0,.13,.21,.115,.010,0,0,.17];
const beats = [0,9,46,64,1,0,0,11];
function poseVisitor(kind, i, t, out) {
  const o = (from[kind]+i)*8;
  flight(kind,i,t-h);
  const x = path[0], y = path[1], z = path[2];
  flight(kind,i,t+h);
  const dx = path[0]-x, dy = path[1]-y, dz = path[2]-z;
  flight(kind,i,t);
  out[o] = path[0]; out[o+1] = path[1]; out[o+2] = path[2]; out[o+3] = size[kind]*(.85+.4*H(i,kind*20+7));
  // A hummingbird faces its flower; the rest face where they are going.
  out[o+4] = kind===3 ? .2*sin(t*.7) : atan2(dy,dx);
  // Between beats a butterfly glides.
  out[o+5] = t*beats[kind]+i*2.1+(kind===1 || kind===7 ? 2.6*sin(t*1.1+i) : 0);
  out[o+6] = kind===3 ? .62 : kind===4 ? 0 : max(-.5,min(.5,atan2(dz,hypot(dx,dy)+.05)));
  out[o+7] = kind===4 ? beat(i,t) : .25*sin(t*.9+i*2);
}
function posePeacock(t, out) {
  // The peacock keeps his lawn and turns to whoever may be watching; a raised train sways with him.
  const o = from[5]*8, open = train(t);
  out[o] = 6.05+.10*sin(t*.11); out[o+1] = 24.15; out[o+2] = -.02; out[o+3] = 1.18;
  out[o+4] = -2.35+.42*sin(t*.13)*(1-.5*open)+.03*sin(t*1.7)*open; out[o+5] = t; out[o+6] = .02*sin(t*.9)*(1-open); out[o+7] = open;
}
function poseFrogs(t, out) {
  for (let i=0;i<3;i++) {
    const [x,y,r] = pads[i], o = (from[6]+i)*8, a = [-.5,.35,-1.2][i];
    out[o] = x+r*.42*cos(a); out[o+1] = y+r*.42*sin(a); out[o+2] = -.082; out[o+3] = .20-.015*i;
    out[o+4] = a+.12*sin(floor(t/7+i)*2.7); out[o+5] = puff(i,t); out[o+6] = 0; out[o+7] = 0;
  }
}
// What is left of the food a visitor threw.
function poseScraps(t, feed, out) {
  for (let k=0;k<pellets;k++) {
    const o = (crumbs+k)*8, age = feed ? t-feed.at : -1, a = k*2.4;
    const left = age<0 ? 0 : min(smooth(age/.25),1-smooth((age-2.6-k*.72)/.3));
    out[o] = feed ? feed.x+.07*sqrt(k)*2.2*cos(a) : 0; out[o+1] = feed ? feed.y+.07*sqrt(k)*2.2*sin(a) : 0;
    // It falls the last of the way to the water.
    out[o+2] = pond.level+.012+.9*max(0,1-age/.35)**2; out[o+3] = .019*left;
    out[o+4] = a; out[o+5] = out[o+6] = out[o+7] = 0;
  }
}
// Fill out with every pose at time t: position and size, then heading, beat, pitch and bank.
export function life(t, feed, out = new Float32Array(crowd*8)) {
  poseKoi(t,feed,out);
  for (const kind of [1,2,3,4,7]) for (let i=0;i<visitors[kind][2];i++) poseVisitor(kind,i,t,out);
  posePeacock(t,out);
  poseFrogs(t,out);
  poseScraps(t,feed,out);
  return out;
}

function carp() {
  const b = builder();
  const rows = stations([[-.5,.006,.028,0],[-.43,.022,.045,.002],[-.3,.055,.078,.005],[-.12,.094,.108,.008],
    [.06,.115,.12,.006],[.22,.112,.108,.002],[.35,.09,.083,-.004],[.44,.062,.056,-.012],[.49,.034,.03,-.018],[.505,.004,.006,-.02]], 19);
  b.loft(spine(rows), 14, 30);
  const thin = a => [cos(a),sin(a)];
  for (const s of [-1,1]) {
    // Broad paddles, held out from the body, and barbels at the mouth.
    b.fin([[.27,s*.095,-.03],[.19,s*.22,-.05],[.05,s*.27,-.06]],[[.17,s*.1,-.045],[.07,s*.16,-.05],[.05,s*.27,-.06]],.004,31,6,6,thin);
    b.fin([[-.04,s*.06,-.085],[-.10,s*.12,-.11],[-.19,s*.13,-.125]],[[-.11,s*.055,-.085],[-.16,s*.09,-.1],[-.19,s*.13,-.125]],.003,31,4,6,thin);
    b.fin([[.475,s*.03,-.03],[.485,s*.05,-.05],[.475,s*.07,-.068]],[[.465,s*.03,-.03],[.475,s*.05,-.05],[.475,s*.07,-.068]],.003,31,3,5,thin);
    b.ellipsoid([.405,s*.071,.012],[.016,.008,.016],32,5,8);
  }
  b.fin([[.13,0,.115],[.05,0,.2],[-.06,0,.195]],[[-.24,0,.08],[-.2,0,.12],[-.06,0,.195]],.004,31,7,6,thin);
  b.fin([[-.46,0,.02],[-.58,0,.11],[-.74,0,.135]],[[-.52,0,0],[-.62,0,.03],[-.74,0,.135]],.004,31,6,6,thin);
  b.fin([[-.46,0,-.015],[-.58,0,-.09],[-.71,0,-.11]],[[-.52,0,0],[-.61,0,-.025],[-.71,0,-.11]],.004,31,6,6,thin);
  b.fin([[-.27,0,-.075],[-.34,0,-.135],[-.41,0,-.13]],[[-.36,0,-.055],[-.38,0,-.09],[-.41,0,-.13]],.003,31,4,6,thin);
  return b.mesh();
}
// Flat wings: outline points per side in the plane of the body, fanned from the root.
function wings(b, outlines, material) {
  const data = Array.from(b);
  for (const s of [-1,1]) for (const [root,...rim] of outlines) for (let i=0;i<rim.length-1;i++)
    for (const [x,y] of [root,rim[i],rim[i+1]]) data.push(x,s*y,0,material,0,0,1);
  return new Float32Array(data);
}
function butterfly() {
  const b = builder();
  b.loft(spine(stations([[-.42,.008,.01,0],[-.2,.035,.035,0],[.02,.055,.055,0],[.16,.04,.04,0],[.26,.05,.045,0],[.32,.006,.008,0]],9)),6,34);
  return wings(b.mesh(), [
    [[.08,.02],[.22,.03],[.52,.32],[.74,.68],[.78,.88],[.66,.98],[.44,.96],[.16,.8],[-.02,.6],[-.04,.3],[.0,.02]],
    [[.0,.02],[.02,.1],[-.02,.55],[-.16,.72],[-.38,.72],[-.55,.56],[-.72,.42],[-.62,.3],[-.5,.14],[-.2,.02]]], 33);
}
function dragonfly() {
  const b = builder();
  b.loft(spine(stations([[-.72,.012,.012,0],[-.6,.018,.018,0],[-.1,.016,.016,0],[.02,.05,.055,.01],[.2,.055,.06,.015],[.28,.02,.02,.01],[.34,.055,.045,.01],[.4,.01,.01,.005]],15)),7,35);
  return wings(b.mesh(), [
    [[.17,.04],[.22,.06],[.29,.45],[.27,.74],[.22,.8],[.16,.72],[.11,.4],[.12,.05]],
    [[.06,.04],[.1,.06],[.12,.42],[.07,.7],[.0,.75],[-.07,.62],[-.08,.3],[.0,.05]]], 36);
}
function hummingbird() {
  const b = builder();
  b.loft(spine(stations([[-.42,.03,.012,-.02],[-.3,.06,.05,-.01],[-.05,.13,.14,0],[.16,.13,.14,.02],[.3,.075,.08,.07],[.42,.095,.095,.10],[.52,.05,.05,.09],[.56,.013,.013,.085],[.98,.004,.004,.06]],20)),9,37);
  for (const s of [-1,1]) {
    b.fin([[-.3,s*.03,-.02],[-.5,s*.1,-.05],[-.72,s*.17,-.07]],[[-.4,0,-.02],[-.58,s*.02,-.05],[-.72,s*.17,-.07]],.012,37,4,6);
    b.ellipsoid([.45,s*.085,.12],[.018,.01,.018],32,4,6);
  }
  return wings(b.mesh(), [[[.14,.1],[.24,.12],[.3,.5],[.22,.95],[.1,1.12],[-.04,.9],[-.08,.5],[.0,.12]]], 38);
}
const mote = () => { const b = builder(); b.ellipsoid([0,0,0],[1,1,1],39,5,8); return b.mesh(); };
const crumb = () => { const b = builder(); b.ellipsoid([0,0,0],[1,1,.8],40,5,7); return b.mesh(); };

// The pond in GLSL, for both programs that light it.
export const pondLight = `
float pondField(vec2 p) {
  vec2 q=abs((p-vec2(0.,${pond.y.toFixed(3)}))/vec2(${pond.a.toFixed(3)},${pond.b.toFixed(3)}));
  return pow(q.x,2.6)+pow(q.y,2.6);
}
// Ripples: rings from the last feeding, and a steady stir under the cascade. Returns the slope.
uniform vec4 fed;
vec2 ripples(vec2 p, float t) {
  vec2 slope=vec2(0.);
  vec2 q=p-vec2(3.62,18.42);
  float d=length(q)+.001;
  slope+=q/d*sin(d*17.-t*7.)*.34*exp(-d*1.25);
  if (fed.w>0.) {
    q=p-fed.xy; d=length(q)+.001;
    float age=fed.z, front=age*.85;
    slope+=q/d*sin((d-front)*24.)*exp(-abs(d-front)*4.5)*exp(-age*.55)*.8;
    // Mouths at the surface.
    float feast=smoothstep(1.6,3.,age)*(1.-smoothstep(8.,11.,age));
    slope+=(vec2(noise(p*9.+t*2.7),noise(p*9.-t*2.3+7.))-.5)*1.5*feast*exp(-d*d*1.1);
  }
  return slope;
}
// The surface of still water is never still: slow swells, and fine ripples that level out far away.
vec2 stir(vec2 p, float away, float t) {
  vec2 g=.020*vec2(.8,.6)*cos(dot(p,vec2(.8,.6))*1.7+t*.8)+.018*vec2(-.45,.89)*cos(dot(p,vec2(-.45,.89))*2.6-t*.95+1.7);
  vec2 q=p*.23+vec2(.013,-.009)*t;
  float h=lightNet(q,t*.6,1.8), fine=exp(-away*.09);
  return g+fine*.16*vec2(lightNet(q+vec2(.02,0.),t*.6,1.8)-h,lightNet(q+vec2(0.,.02),t*.6,1.8)-h);
}
// Light through a depth of clear green water, from a point below the surface to the eye.
vec3 immersed(vec3 rgb, vec3 at, vec3 eye, float shade, float t) {
  float depth=${pond.level.toFixed(3)}-at.z;
  vec3 ray=normalize(at-eye);
  float path=min(3.4,depth/max(.16,-ray.z));
  // Light arrives already gathered into a net by the surface above, and is lost again on its way up.
  float gathered=caustic(at.xy*1.15+ripples(at.xy,t)*.09,t*.8);
  rgb*=.60+vec3(2.2,2.7,2.4)*gathered*(.12+.88*shade)*exp(-depth*.35);
  rgb*=exp(-path*vec3(.80,.22,.28));
  return mix(rgb,vec3(.010,.125,.140),1.-exp(-path*.42));
}`;

// The shallow pools of the south half. Needs pondLight, and paintedSky from the walk.
export const poolLight = `
// A pool two feet deep: every sight line bends at the surface and lands on pebbles.
vec3 pool(vec3 at, vec3 eye, float shade, float t) {
  vec3 ray=at-eye;
  float away=length(ray.xy);
  ray=normalize(ray);
  vec2 slope=stir(at.xy,away,t);
  vec3 wave=normalize(vec3(-slope,1.)), inward=refract(ray,wave,.75);
  float path=.58/max(.24,-inward.z);
  vec2 bed=at.xy+inward.xy*path, g=bed*6.5, cell=floor(g-.5);
  float near=9., tone=0., clear=1.-smoothstep(.25,.9,fwidth(at.x)*6.5+fwidth(at.y)*6.5);
  for (int i=0;i<4;i++) {
    vec2 k=cell+vec2(i&1,i>>1);
    float h=hash(k), d=length((g-k-.5-(vec2(h,fract(h*57.3))-.5)*.5)*vec2(1.,1.25));
    if (d<near) { near=d; tone=fract(h*91.7); }
  }
  vec3 stone=mix(vec3(.20,.25,.22),vec3(.62,.58,.47),tone*tone)*(1.-.62*smoothstep(.26,.60,near));
  stone=mix(vec3(.25,.27,.22),stone,clear);
  stone=mix(stone,vec3(.10,.19,.08),.65*smoothstep(.45,.75,noise(bed*1.3)));
  float gathered=caustic(bed*1.25,t*.8);
  vec3 rgb=stone*(.42+.55*shade+gathered*(.35+1.9*shade));
  rgb=mix(vec3(.012,.120,.135),rgb,exp(-path*vec3(1.35,.62,.66)));
  // Leaves of light on the skin itself.
  float facing=.02+.98*pow(1.-clamp(-dot(ray,wave),0.,1.),4.);
  vec3 back=reflect(ray,wave);
  float moon=pow(max(0.,dot(back,normalize(vec3(-.58,.37,1.)))),140.)*shade;
  return mix(rgb,paintedSky(back).rgb,facing)+vec3(1.,.88,.66)*moon*.8;
}`;

const vertex = `#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 pose;
layout(location=2) in vec4 motion;
layout(location=3) in vec3 surface;
uniform vec4 eye;
uniform float stature;
uniform vec2 scale;
uniform float clockTime, lift;
uniform int chosen;
out vec3 world, local, turn;
flat out int material, which, picked;
flat out float glow;
${bearing}
vec3 attitude(vec3 v, vec4 m) {
  float cb=cos(m.w), sb=sin(m.w), cp=cos(m.z), sp=sin(m.z), cy=cos(m.x), sy=sin(m.x);
  v=vec3(v.x,v.y*cb-v.z*sb,v.y*sb+v.z*cb);
  v=vec3(v.x*cp-v.z*sp,v.y,v.x*sp+v.z*cp);
  return vec3(v.x*cy-v.y*sy,v.x*sy+v.y*cy,v.z);
}
void main() {
  local=point.xyz;
  material=int(point.w);
  which=gl_InstanceID;
  picked=gl_InstanceID==chosen ? 1 : 0;
  glow=0.;
  vec3 p=point.xyz, n=surface;
  vec4 m=motion;
  if (material<=32) {
    // A carp swims from behind its shoulders; its tail and fins trail the stroke.
    float d=max(0.,.24-p.x)/.8, sway=.105*d*d, ph=m.y*1.6+6.*p.x;
    float slope=-.262*d*sin(ph)+sway*6.*cos(ph);
    p.y+=sway*sin(ph);
    float c=inversesqrt(1.+slope*slope), s=slope*c;
    n.xy=vec2(n.x*c-n.y*s,n.x*s+n.y*c);
    if (material==31) p.z+=.28*max(0.,abs(point.y)-.1)*sin(m.y*1.3+point.x*5.);
  } else if (material==33 || material==36 || material==38) {
    float side=sign(p.y), reach=abs(p.y), a;
    if (material==33) a=.42+.85*sin(m.y);
    else if (material==36) a=.10+.34*sin(m.y+(p.x<.1 ? 2.2 : 0.));
    else a=.1+.95*sin(m.y);
    p.y=side*reach*cos(a); p.z=reach*sin(a);
    if (material==38) p.x+=reach*.32*cos(m.y);
    n=vec3(0.,-side*sin(a),cos(a));
  } else if (material==39) {
    // Fireflies keep the time that fauna.js gives them: a quick rise and a slow fade.
    glow=smoothstep(0.,.05,m.w)*(1.-smoothstep(.07,.42,m.w));
    p*=.5+.9*glow;
    m=vec4(0.);
  } else if (material==47) {
    float side=sign(p.y), reach=abs(p.y), a=.18+.62*sin(m.y-.9*max(0.,-p.x));
    p.y=side*reach*cos(a); p.z=reach*sin(a)-.10*max(0.,-p.x-.5);
    n=vec3(0.,-side*sin(a),cos(a));
  } else if (material==42) {
    feather(p,n,m.w,m.y);
    m.w=0.;
  } else if (material==41 || material==43) {
    // The neck draws back as the train goes up.
    float neck=smoothstep(.62,.95,p.z);
    p.x-=neck*(.07*m.w+.02*sin(m.y*1.3)); p.z-=neck*.03*m.w;
    m.w=0.;
  } else if (material==45) {
    p=vec3(.27,0.,.225)+(p-vec3(.26,0.,.235))*(1.+vec3(.95,1.05,1.15)*m.y)-vec3(-.09,0.,.05)*m.y;
  }
  world=pose.xyz+pose.w*attitude(p,m);
  turn=attitude(n,m);
  vec2 delta=world.xy-eye.xy;
  float z=dot(delta,eye.zw);
  vec2 view=vec2(dot(delta,vec2(eye.w,-eye.z)),world.z-stature);
  gl_Position=vec4(view*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`;
const fragment = `#version 300 es
precision highp float;
in vec3 world, local, turn;
flat in int material, which, picked;
flat in float glow;
uniform vec4 eye;
uniform float stature;
uniform highp sampler2DShadow shade;
${sunlight}
${waterLight}
${swell}
${pondLight}
out vec4 color;
float blob(vec2 p, float seed, float cut) {
  float v=noise(p+seed*17.3)*.68+noise(p*2.3+seed*5.1)*.32;
  float w=fwidth(v)+.015;
  return smoothstep(cut-w,cut+w,v);
}
vec3 brocade(vec3 p, out float metal) {
  float id=float(which), seed=hash(vec2(id,3.)), back=smoothstep(-.06,.015,p.z);
  int kind=which==0 ? 5 : which%8;
  vec3 white=vec3(.97,.94,.88), red=vec3(.93,.19,.055), ink=vec3(.035,.04,.055);
  // Scales meet in a net that catches light along the back.
  vec2 g=vec2(p.x*30.,atan(p.y,p.z+.02)*6.);
  g.x+=.5*mod(floor(g.y),2.);
  float net=smoothstep(.30,.5,length(fract(g)-.5))*step(p.x,.27);
  metal=.25;
  bool fin=material==31;
  vec2 q=vec2(p.x*3.4,p.y*4.6);
  vec3 c=white;
  if (kind==0 || kind==4 || kind==7) c=mix(white,red,back*blob(q,seed,.47)*step(-.46,p.x)*step(p.x,.42)*(fin ? .15 : 1.));
  if (kind==1) { c=mix(white,red,back*blob(q,seed,.49)*(fin ? .1 : 1.)); c=mix(c,ink,back*blob(q*1.9+3.,seed+.4,.64)); }
  if (kind==2) { c=mix(ink,white,blob(q*1.1+2.,seed,.5)); c=mix(c,red,back*blob(q*1.2,seed+.7,.52)); }
  if (kind==3) { c=mix(vec3(1.,.72,.22),vec3(1.,.86,.52),p.z*4.+.5); metal=1.; }
  if (kind==5) { c=white; if (length((p.xy-vec2(.335,0.))*vec2(1.,1.12))<.062 && p.z>0.) c=red; }
  if (kind==6) { c=mix(vec3(.95,.43,.13),mix(vec3(.20,.33,.46),vec3(.56,.70,.78),net),back); if (fin) c=vec3(.95,.52,.2); }
  if (kind==7 && which%16==15) { c=vec3(.80,.86,.92); metal=1.; }
  c*=1.-.14*net*(kind==6 ? 0. : 1.);
  if (fin) c=mix(c,white,.35)*(.8+.2*sin(p.x*170.+abs(p.y)*90.));
  return c;
}
${plumage}
vec3 scales(vec2 p, out float gloss) {
  // Wing patterns in the plane of the wing: p.x forward, p.y outward.
  float r=length(p*vec2(1.,.92)), edge=smoothstep(.62,.80,r+.05*noise(p*14.)), vein=0.;
  vec2 from=p-vec2(p.x>-.02 ? .1 : -.05,.02);
  float a=atan(from.y,from.x);
  vein=1.-smoothstep(.03,.11,abs(fract(a*4.2)-.5));
  float spots=(1.-smoothstep(.18,.26,length(fract(vec2(a*5.5,r*7.))-.5)))*step(.72,r);
  gloss=0.;
  vec3 dark=vec3(.03,.025,.03);
  int kind=which%4;
  if (kind==0) { gloss=1.; return mix(mix(vec3(.02,.24,.95),vec3(.18,.78,1.),smoothstep(.1,.6,r)),dark,edge)+spots*.7; }
  if (kind==1) return mix(mix(vec3(1.,.42,.05),dark,max(vein*.85,edge)),vec3(1.),spots);
  if (kind==2) return mix(mix(vec3(1.,.90,.50),dark,max(edge,step(.62,fract(p.x*3.4+.3*p.y))*step(p.y,.62)*.85)),vec3(.2,.5,1.),spots*step(p.x,0.));
  return mix(vec3(.72,.95,.90),vec3(.32,.13,.10),max(vein,edge));
}
uniform int film;
void main() {
  if ((material==36 || material==38)!=(film==1)) discard;
  vec3 viewer=vec3(eye.xy,stature), V=normalize(viewer-world), n=normalize(turn);
  vec3 light=normalize(vec3(sunFrame.xy,1.));
  vec3 s=lightSpace(world+vec3(0.,0.,.03))*.5+.5;
  float sun=texture(shade,vec3(s.xy,s.z-.0009));
  if (material==39) {
    float far=length(world-viewer);
    if (glow<.02) { color=vec4(.10,.09,.04,0.); return; }
    color=vec4(mix(vec3(.55,.85,.18),vec3(1.,1.,.62),glow)*(.35+.75*glow),glow*(1.-smoothstep(4.,26.,far)));
    return;
  }
  vec3 base; float gloss=.3, sheen=0.;
  if (material==36 || material==38) {
    // Clear film on a net of veins, or a wing beating too fast to see. Both are blended over the water.
    n*=sign(dot(n,V));
    vec2 p=vec2(local.x,abs(local.y));
    float edge=1.-abs(dot(n,V)), gleam=pow(max(0.,dot(n,normalize(V+light))),24.)*(.3+.7*sun), solid;
    if (material==36) {
      vec2 g=vec2((p.x-.09)*30.,p.y*17.+.5*floor((p.x-.09)*30.)), w=fwidth(g), f=abs(fract(g)-.5);
      float net=max(smoothstep(.5-.09-w.x,.5,f.x),smoothstep(.5-.07-w.y,.5,f.y))*(1.-smoothstep(.35,.8,max(w.x,w.y)));
      float mark=step(.64,p.y)*step(p.y,.71)*step(.16,p.x+step(p.x,.13)*.14);
      base=mix(mix(vec3(.62,.92,1.),vec3(.95,.78,1.),edge),vec3(.05,.09,.11),max(net,mark));
      solid=mix(.32+.35*edge*edge,.80,max(net*.8,mark));
    } else {
      base=vec3(.42,.52,.50);
      solid=.34*(1.-.55*smoothstep(.2,1.1,p.y));
    }
    color=vec4(base*(.80+.45*sun)+gleam*vec3(1.,.95,.85),min(1.,solid+gleam*.7+(picked==1 ? .2 : 0.)));
    return;
  } else if (material==42) {
    n*=sign(dot(n,V)+1e-4);
    vec4 eye1=ocellus(local,1.-abs(dot(n,V)));
    if (eye1.a<.5) discard;
    base=eye1.rgb*1.5; gloss=1.1; sheen=.8;
  } else if (material==41) { base=peacockSkin(local,1.-max(0.,dot(n,V))); gloss=1.3; sheen=.7; }
  else if (material==43) { base=vec3(.42,.36,.30); }
  else if (material==44) { base=frogSkin(local,which); gloss=1.5; }
  else if (material==45) { base=vec3(.93,.88,.62); gloss=1.5; }
  else if (material==46) {
    // A gold iris and a level pupil.
    vec2 e=vec2(local.x-.305,local.z-.432);
    base=mix(vec3(.90,.66,.16),vec3(.02),(1.-smoothstep(.8,1.05,length(e*vec2(40.,95.))))); gloss=2.;
  } else if (material==47) {
    n*=sign(dot(n,V)+1e-4);
    float through1;
    base=moonWing(vec2(local.x,abs(local.y)),through1);
    // Lamplight and moonlight come through the wing.
    base*=1.12; gloss=.1;
  } else if (material==48) { base=vec3(.93,.92,.84)*(.8+.3*noise(local.xy*60.)); gloss=.05; }
  else if (material==33) {
    n*=sign(dot(n,V));
    base=scales(vec2(local.x,abs(local.y)),sheen);
    if (which%4==3 && noise(local.xy*40.)>.5 && length(local.xy)<.6) base*=1.2;
    base*=.75+.5*sheen*pow(max(0.,dot(n,V)),2.);
  } else if (material==32) { base=vec3(.02); gloss=1.6; }
  else if (material==34) base=vec3(.06,.05,.05);
  else if (material==35) { base=mix(vec3(.02,.42,.62),vec3(.15,.85,.55),step(.02,local.x)); if (fract(local.x*9.)<.2) base*=.35; gloss=1.; }
  else if (material==37) {
    float throat=(1.-smoothstep(-.05,.0,local.z-.03))*smoothstep(.22,.34,local.x)*step(local.x,.53);
    base=local.x>.54 ? vec3(.05) : mix(mix(vec3(.80,.78,.70),vec3(.03,.42,.22),smoothstep(-.06,.02,local.z)),vec3(1.,.06,.30),throat);
    gloss=1.2;
  } else if (material==40) base=vec3(.72,.44,.20);
  else { base=brocade(local,sheen); gloss=.7; }
  float face=max(0.,dot(n,light)), up=.5+.5*n.z;
  vec3 rgb=base*(mix(vec3(.34,.33,.33),vec3(.66,.76,.90),up)+vec3(1.,.86,.62)*(.15+.85*sun)*(.25+.75*face));
  rgb+=vec3(1.,.93,.78)*pow(max(0.,dot(n,normalize(V+light))),gloss>1. ? 60. : 26.)*gloss*(.2+.8*sun);
  if (material<=31) rgb+=base*sheen*pow(1.-clamp(dot(n,V),0.,1.),2.)*vec3(.8,.75,.6)*.7;
  if (picked==1) rgb+=(pow(1.-clamp(dot(n,V),0.,1.),2.)+.08+.05*sin(clockTime*2.))*vec3(1.,.8,.45);
  if (world.z<${pond.level.toFixed(3)} && material<=32) rgb=immersed(rgb,world,viewer,sun,clockTime);
  color=vec4(rgb,0.);
}`;

export const gardenSources = [vertex, fragment];
export function gardenLife(gl, scene) {
  const program = compile(gl,vertex,fragment);
  const [eye,scale,clock,sun,chosen,fed,lift,clear,stature] = ["eye","scale","clockTime","sunFrame","chosen","fed","lift","film","stature"].map(name => gl.getUniformLocation(program,name));
  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program,"shade"),2);
  gl.useProgram(scene.program);
  const instances = gl.createBuffer(), poses = new Float32Array(crowd*8);
  gl.bindBuffer(gl.ARRAY_BUFFER,instances);
  gl.bufferData(gl.ARRAY_BUFFER,poses.byteLength,gl.DYNAMIC_DRAW);
  const starts = [...from,crumbs], counts = [...visitors.map(v => v[2]),pellets];
  const models = [carp(),butterfly(),dragonfly(),hummingbird(),mote(),peacock(),frog(),moonMoth(),crumb()].map((mesh,k) => {
    const {vertices,index} = weld(mesh), vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3,3,gl.FLOAT,false,28,16);
    gl.bindBuffer(gl.ARRAY_BUFFER,instances);
    for (const loc of [1,2]) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,4,gl.FLOAT,false,32,starts[k]*32+(loc-1)*16);
      gl.vertexAttribDivisor(loc,1);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return {vao, count:index.length, type:index instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT};
  });
  gl.bindBuffer(gl.ARRAY_BUFFER,null);
  let moment, meal;
  const shade = new Float32Array(koi*4), heading = new Float32Array(koi);
  return {
    poses,
    // Poses for this moment, and where each koi's shadow falls on the pond's floor.
    at(t,feed,frame) {
      if (t!==moment || feed!==meal) {
        const dt = moment===undefined || t<moment ? 1 : t-moment;
        for (let i=0;i<koi;i++) heading[i] = poses[i*8+4];
        life(t,feed,poses);
        // A fish turns its whole body, so it comes about at a carp's pace however its path bends.
        for (let i=0;i<koi && dt<.5;i++) {
          const swing = poses[i*8+4]-heading[i], turn = atan2(sin(swing),cos(swing)), most = 3.2*dt;
          poses[i*8+4] = heading[i]+max(-most,min(most,turn));
        }
        moment = t; meal = feed;
        gl.bindBuffer(gl.ARRAY_BUFFER,instances);
        gl.bufferSubData(gl.ARRAY_BUFFER,0,poses);
        gl.bindBuffer(gl.ARRAY_BUFFER,null);
      }
      for (let i=0;i<koi;i++) {
        const o = i*8, drop = poses[o+2]-pondBed(poses[o],poses[o+1]), size = 2.2/poses[o+3];
        shade[i*4] = poses[o]-frame[0]*drop; shade[i*4+1] = poses[o+1]-frame[1]*drop;
        shade[i*4+2] = cos(poses[o+4])*size; shade[i*4+3] = sin(poses[o+4])*size;
      }
      return shade;
    },
    // The clear wings, drawn after everything they may be seen against, with blending on.
    film(pick) {
      gl.useProgram(program);
      gl.uniform1i(clear,1);
      for (const k of [2,3]) {
        gl.uniform1i(chosen,pick>=starts[k] && pick<starts[k]+counts[k] ? pick-starts[k] : -1);
        gl.bindVertexArray(models[k].vao);
        gl.drawElementsInstanced(gl.TRIANGLES,models[k].count,models[k].type,0,counts[k]);
      }
      gl.uniform1i(clear,0);
      gl.bindVertexArray(null);
      gl.useProgram(scene.program);
    },
    draw(t,camera,zoom,frame,pick,feed,raise) {
      gl.useProgram(program);
      gl.uniform4f(eye,...camera.slice(0,4));
      gl.uniform1f(stature,camera[4]);
      gl.uniform2f(scale,...zoom);
      gl.uniform4f(sun,...frame);
      gl.uniform1f(clock,t);
      gl.uniform1f(lift,raise);
      gl.uniform4f(fed,feed ? feed.x : 0,feed ? feed.y : 0,feed ? t-feed.at : 0,feed && t-feed.at<feedingLasts ? 1 : 0);
      models.forEach(({vao,count,type},k) => {
        gl.uniform1i(chosen,pick>=starts[k] && pick<starts[k]+counts[k] ? pick-starts[k] : -1);
        gl.bindVertexArray(vao);
        gl.drawElementsInstanced(gl.TRIANGLES,count,type,0,counts[k]);
      });
      gl.bindVertexArray(null);
      gl.useProgram(scene.program);
    }
  };
}
