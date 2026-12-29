import { sorting, wall } from "./mailroom.js?v=85c1ba6bd2";

// What each study room's exhibit does when a visitor sets it going, and what its caption says meanwhile.
// "since" is the seconds since then on the room's own clock, or below zero at rest. The camera, the depth
// pass and the shadow pass all move the exhibit through begun(), so its shadow never leaves it.

// What the hall says of itself to someone who has just come in, and the simple rule behind each exhibit with what
// comes of it, in the order of the bays (bays.js).
export const welcome = "Emergence is a pattern that simple rules make together. Each exhibit shows one.";
export const captions = [
  "Two paths start a millionth apart and follow the same Lorenz equations. They soon part, yet draw the same shape.",
  "Each of 12,760 recorded aircraft flies its own route. Together they draw the world’s air traffic.",
  "Three equations stand in for one neuron. Together they fire in bursts, a rhythm no single one contains.",
  "Many simple waves, added together, make a sea that sets a ship in motion.",
  "Three short equations stretch the Rössler spiral and fold it back on itself, again and again.",
  "Two rules move an ant. After about ten thousand steps of scribble, a repeating highway emerges.",
  "Every step asks one thing: sure or not? Easy letters take the cheapest path, and doubtful ones reach a person."
];

// When the model neuron fires, in seconds from the press: two neighbouring bursts of the study's own run
// (assets/js/emergence.js), twenty of its time units to a second. A Node test finds them there again.
export const spikes = [0, .66, 1.5, 2.77, 6.35, 6.98, 7.78, 8.93];

// The slice of a trajectory the room traces: the Lorenz pair from its very start, the others once settled.
const traceFrom = [0, null, .36, null, .36], studied = [1, null, 0, null, 2];
// The run or runs a room traces; the observatory holds both Lorenz paths.
export const runsOf = (room, portrait) => portrait(studied[room]).slice(0, room===0 ? 2 : 1);
// Where a run is at a share of its trace, in the room's metres. The whole normalized trace stays inside
// the clear volume, its tube included: the spiral staircase starts at radius 3.86.
export function tracePoint(room, run, share) {
  const at = (traceFrom[room]+Math.min(1,Math.max(0,share))*(1-traceFrom[room]))*(run.length-1), i = Math.min(run.length-2,Math.floor(at));
  const [x,y,z] = run[i].map((v,c) => v+(run[i+1][c]-v)*(at-i));
  return [x*3.6, 2.42+z*1.36, 2.23+y*2.74];
}
// A drawing finishes a little before its performance does.
const drawn = 1.06;
// The beads that lead it, one per path, as six numbers.
export const heads = (room, runs, since) => {
  const at = [0,1].flatMap(k => tracePoint(room, runs[k] ?? runs[0], since/acts[room].lasts*drawn));
  return new Float32Array(at);
};

// Where the boat lies, off the end of the pier in the Tide hall.
export const berth = 7;
// Seconds of each performance; the point and radius of the exhibit that a tap has to meet.
export const acts = [
  { label: "Release two paths", lasts: 24, at: [0,2.42,2.2], reach: 1.7, said: [[0,"Two paths set off a millionth apart. For now they travel as one."]] },
  { label: "Send a flight", lasts: 17, at: [0,3,2.4], reach: 2.3, said: [[0,"Rolling. The aircraft lifts off across the runway in front of you."],
    [6,"Climbing on its second lap of the globe."], [13,"Coming in to land where it started."]] },
  { label: "Fire the neuron", lasts: 13, at: [0,2.42,2.2], reach: 1.7, said: [[0,"A burst, timed as in the study: spike after spike runs up the fibers."],
    [4.6,"Now silence, while the cell recovers."], [6.8,"It fires again without being asked. That rhythm is the burst."]] },
  { label: "Send a wave", lasts: 19, at: [0,berth,1.1], reach: 1.6, said: [[0,"A group of waves is coming in from the far end."],
    [7,"It lifts the boat. Each crest runs forward through the group and fades at its front."]] },
  { label: "Trace the fold", lasts: 22, at: [0,2.42,2.2], reach: 1.7, said: [[0,"The path winds outward, a little wider each turn."],
    [7,"Where it glows gold it lifts off the disc and folds back toward the middle."]] },
  { label: "Start the ant", lasts: 18, at: [0,4.8,3.2], reach: 2.7, said: [[0,"The tiles return in the order the ant last turned them."],
    [15,"Out of the disorder comes the highway, and it never stops."]] }
];
// The sorting hall is room 8. Its letters are carried by mailroom.js.
acts[8] = { label: "Sort the mail", lasts: sorting.lasts, at: [0,wall.y,3.5], reach: 1.9, said: [[0,"Each letter drops to the gate, where it is read once."],
  [sorting.second,"Less than 95% sure? It goes round for a second reading."], [sorting.person,"Still in doubt, so this one goes to the desk. A person decides."]] };
const seconds = i => acts[i].lasts.toFixed(1);

// The two Lorenz runs share a line until the gap between them shows. Returns when, as a share of the run.
export function parting([a, b], gap = .05) {
  const k = a.findIndex((p,i) => Math.hypot(...p.map((v,c) => v-b[i][c])) > gap);
  return k < 0 ? 1 : k/(a.length-1);
}

const pace = i => (drawn/acts[i].lasts).toFixed(5);
// Spliced into the shared movement code. "hall" is the room; the camera's programs know it when compiled.
export const begun = `
uniform float since;
uniform vec3 heads[2];
// The traces of rooms 0 and 4, apart from the rails and rings that carry a phase of their own.
bool traced(vec3 p, float phase, int m) {
  return (hall==0 || hall==4) && phase>0. && m!=8 && p.y>1.6 && p.y<3.4 && abs(p.x)<1.9;
}
// How far along its trace a drawing has got.
float drawing() { return since*(hall==0 ? ${pace(0)} : ${pace(4)}); }
// Set going, the old trace is wiped off along its length and drawn again from its first moment. What
// is not drawn yet must not stand in front of what is, so the depth and shadow passes leave it out.
bool undrawn(vec3 p, float phase, int m) {
  // No water inside the boat, whatever the swell does around it.
  if (hall==3 && m==11) return abs(p.x)<1.45 && abs(p.y-${berth.toFixed(1)})<.47*pow(1.-pow(abs(p.x)/1.48,2.5),.8);
  return since>=0. && traced(p,phase,m) && phase>drawing() && phase<since*1.1;
}
// Two laps of the globe from its stand beside the runway and back: where the aircraft is at share u.
vec3 flight(float u) {
  float e = u*u*(3.-2.*u), a = 3.4907+12.5664*e;
  float h = 2.9*smoothstep(.12,.34,u)*(1.-smoothstep(.70,.92,u));
  return vec3(3.2*cos(a), 3.+3.2*sin(a), .25+h+.5*sin(a*1.5)*smoothstep(1.6,2.8,h));
}
vec3 flown(vec3 p) {
  float u = clamp(since/${seconds(1)},0.,1.), a = 3.4907+12.5664*u*u*(3.-2.*u);
  vec3 at = flight(u), step = flight(min(1.,u+.004))-flight(max(0.,u-.004));
  float along = length(step.xy), climb = along>1e-4 ? clamp(step.z/along,-.34,.34) : 0.;
  // Nose along the circle, raised by the climb; the wings lean into the turn once off the ground.
  vec3 nose = normalize(vec3(-sin(a),cos(a),climb)), out_ = vec3(cos(a),sin(a),0.), top = cross(out_,nose);
  float lean = .42*smoothstep(.35,1.3,at.z);
  p *= 1.5;
  return at + nose*p.y + (out_*cos(lean)+top*sin(lean))*p.x + (top*cos(lean)-out_*sin(lean))*p.z;
}
// How far the pier's end keeps the sea off a point beyond it, 0 to 1: the boat lies in quieter, lower water.
float shelter(vec2 p) { return exp(-p.x*p.x/4.8)*smoothstep(3.6,5.4,p.y)*(1.-smoothstep(7.,11.5,p.y)); }
// Close round the hull the water lies with the boat (render-passes.js). 0 there, 1 where the waves have it to themselves.
float clearOf(vec2 p) { return smoothstep(1.,1.9,length((p-vec2(0.,${berth.toFixed(1)}))/vec2(1.95,.80))); }
// A passing group fades before it reaches the planks.
float landing(vec2 p) { return 1.-exp(-p.x*p.x/4.8)*(1.-smoothstep(4.9,7.4,p.y))*smoothstep(3.6,5.4,p.y); }
// The everyday swell settles while a group passes, so the group can be read.
float hush() { return since<0. ? 1. : 1.-.74*smoothstep(0.,1.8,since)*(1.-smoothstep(${(acts[3].lasts-2.5).toFixed(1)},${seconds(3)},since)); }
// A group of deep-water waves running toward the visitor: the envelope moves at half the crests' speed.
// Returns the height it adds and its slope along the pier.
vec2 train(float y) {
  if (since < 0.) return vec2(0.);
  float k = 1.9, crest = 2.27, x = y-(14.5-.5*crest*since);
  float envelope = .92*exp(-x*x/6.6)*smoothstep(0.,1.4,since)*(1.-smoothstep(${(acts[3].lasts-2).toFixed(1)},${seconds(3)},since));
  float a = k*(y+crest*since);
  return envelope*vec2(sin(a), k*cos(a)-x/3.3*sin(a));
}
`;
// The shaded pass alone: how brightly each part of a trace or fibre glows.
export const glowing = `
// 1 while a performance runs, easing in and out so the exhibit never blinks between states.
float acting(float lasts) { return since<0. ? 0. : smoothstep(0.,.5,since)*(1.-smoothstep(lasts-1.6,lasts,since)); }
// The drawn part of a trace: how far behind the moving head a point lies, brightest at the head.
float wake(float at, float head, float reach) { return at>head ? 0. : exp((at-head)*reach); }
// The neuron's spikes, climbing past height q.
float spikeAt(float q, float at) { float d = q-(since-at)*3.1; return exp(-d*d*14.); }
float burst(float q) { return since<0. ? 0. : min(1.,${spikes.map(at => "spikeAt(q,"+at.toFixed(2)+")").join("+")}); }
`;
export const lasts = i => seconds(i);
