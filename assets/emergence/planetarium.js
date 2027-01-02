// The planetarium upstairs: every neuron of a small language model as a star, and what the model wrote when that neuron
// was pushed. The model is TinyStories-8M, whose 8,192 neurons lie in eight layers; everything told here was recorded
// beforehand by the owner's Neuron Atlas (scripts/build/make-atlas.py), so no visitor's phone has to run a model.
// This file is the room's plan, its sky and what its console does. dome.js draws it.
import { inPassage } from "./threshold.js";
const { sin, cos, PI, hypot, abs, max, min, atan2, floor, sqrt } = Math;
const tau = PI*2;

export const layers = 8, neurons = 1024;
// A round room: how far the wall is from the middle, and how high the dome springs from it.
export const room = { r:7.25, spring:2.55, walk:6.05 };
// The projector in the middle, and the console before it: the middle of its sloping top, the slope, and how near its foot one may walk.
export const projector = { r:.98, z:1.92 };
export const desk = { x:0, y:-2.42, z:1.03, slope:.46, half:.80, deep:.33, clear:[1.02,.55] };
// The controls on it, by how far along the top each is.
export const controls = [["star",-.56],["push",-.14],["random",.22],["sift",.58]];
// A point of the console's top, given across it, up its slope and out from it.
export const onDesk = (u, v, w = 0) => [desk.x+u,desk.y+v*cos(desk.slope)-w*sin(desk.slope),desk.z+v*sin(desk.slope)+w*cos(desk.slope)];
const benches = [-1,1].flatMap(s => [s*.95,s*2.08]), bench = { r:6.72, half:1.15, deep:.56, high:.45 };
export const seats = { turns:benches, ...bench };

export function skyPath(x, y) {
  if (inPassage(11,x,y)) return true;
  const far = hypot(x,y);
  if (far > room.walk || far < projector.r) return false;
  return abs(x-desk.x) > desk.clear[0] || abs(y-desk.y) > desk.clear[1];
}
const swing = (from, to) => atan2(sin(to-from),cos(to-from));
const spot = (turn, along, out) => [out*sin(turn)+along*cos(turn),out*cos(turn)-along*sin(turn)];
// The bench within reach: where to sit on it, and the way it faces. From a seat here one looks up.
export function skySeat(x, y, within = 1.9) {
  const at = atan2(x,y), near = benches.reduce((a,b) => abs(swing(at,b)) < abs(swing(at,a)) ? b : a);
  const along = max(-bench.half+.5,min(bench.half-.5,hypot(x,y)*sin(swing(near,at)))), [u,v] = spot(near,along,bench.r-.12);
  return hypot(u-x,v-y) < within ? { x:u, y:v, eye:bench.high+.72, face:near+PI, aim:-.46 } : null;
}
export const onSkySeat = (x, y) => benches.some(turn => {
  const out = x*sin(turn)+y*cos(turn), along = x*cos(turn)-y*sin(turn);
  return abs(along) < bench.half && out > bench.r-bench.deep/2-.1 && out < room.r;
});

// The way on foot from one place to another: straight there, or round the middle where the projector or the console is in between.
export function skyWay(x, y, u, v) {
  const clear = (a,b,c,d) => { for (let k=1;k<24;k++) if (!skyPath(a+(c-a)*k/24,b+(d-b)*k/24)) return false; return true; };
  if (clear(x,y,u,v)) return [[u,v]];
  // The round way starts and ends at the bearing nearest to one's own from which nothing is in between: beside the console
  // and close to the projector, that is not straight outward.
  const ring = (a,b) => {
    const own = atan2(a,b);
    for (let k=0;k<24;k++) { const at = own+(k%2 ? 1 : -1)*floor((k+1)/2)*.13; if (clear(a,b,...spot(at,0,4.4))) return at; }
    return own;
  };
  const from = ring(x,y), turn = swing(from,ring(u,v)), n = floor(abs(turn)/.5)+1;
  return [...Array.from({ length:n+1 },(_,k) => spot(from+turn*k/n,0,4.4)),[u,v]];
}

// --- The sky ---
// Each layer of the model has a band of the dome to itself, the first by the horizon and the last overhead, all of one
// height and so of one area. Within its band a star stands where the atlas put its neuron: near those with a like effect.
// The atlas keeps its neurons on a square grid, which a sky must not show, so each is moved a little off its corner.
const low = .055, high = .985;
function scatter(k, salt) {
  let h = Math.imul(k+1,374761393)^Math.imul(salt+1,668265263);
  h = Math.imul(h^h>>>13,1274126177);
  return ((h^h>>>16)>>>0)/4294967296;
}
// For every star: its bearing at the start, its height as a share of the dome's, the share of random pushes it outscores,
// and 1 if it beat them all, 2 if it did so again on new stories.
export function charted(bytes) {
  if (bytes.length !== layers*neurons*4) throw Error("The atlas has the wrong size");
  const stars = new Float32Array(layers*neurons*4);
  for (let k=0;k<layers*neurons;k++) {
    const [u,v,share,mark] = bytes.subarray(4*k,4*k+4), layer = floor(k/neurons), off = i => (scatter(k,i)-.5)*1.7/32;
    const up = max(.01,min(.99,(v+.5)/256+off(1)));
    stars.set([((u+.5)/256+off(0))*tau+layer*.7,low+(high-low)*(layer+up)/layers,share/100,mark===3 ? 2 : mark],4*k);
  }
  return stars;
}
// The bands turn like the sky does, the ones overhead a little slower.
export const turning = layer => .0105-.0008*layer;
export function starAt(stars, k, time) {
  const a = stars[4*k]+turning(floor(k/neurons))*time, h = stars[4*k+1], R = room.r-.03, out = R*sqrt(1-h*h);
  return [out*sin(a),out*cos(a),room.spring+R*h];
}
// How much of a star is left when all but the strongest have been put out: 0 all, 1 the best against chance, 2 the best twice.
export const left = (mark, sift) => sift<=1 ? 1-sift*(mark<1) : (mark>=1)*(1-(sift-1)*(mark<2));

// --- What the console does ---
const lined = text => text.split(" ").map(whole).join(", ").replace(/, (\S+)$/," and $1");
// Everything the room says comes from here: name and note for the placard, and what is written in the air before the visitor.
// The model cuts some words short: "didn" is the front of "didn't".
const whole = word => /^(did|could|would|should|was|were|does|do|is|are|had|has|have|wo|ca)n$/.test(word) ? word+"’t" : word;
export function guide({ counts, openings, opening, curated }) {
  const n = count => count.toLocaleString("en-US");
  const known = new Map(curated.map(card => [card.layer*neurons+card.neuron,card]));
  const about = k => ({ layer:floor(k/neurons), neuron:k%neurons, card:known.get(k) });
  const named = k => { const { layer, neuron, card } = about(k); return card ? card.title : "Layer "+layer+", neuron "+neuron; };
  return {
    // The stars that have a name, in the order the dial goes through them.
    dial:curated.map(card => card.layer*neurons+card.neuron),
    named,
    chosen(k) {
      const { layer, neuron, card } = about(k), { text, plain } = openings[card?.opening ?? opening];
      return { name:named(k), note:"Layer "+layer+", neuron "+neuron+". The story overhead is what the AI writes when nobody touches it. Now push this star.",
        page:{ lead:text, after:"The AI goes on by itself", story:plain, tone:0 } };
    },
    pushed(k, share, ring) {
      const { layer, neuron, card } = about(k), [theme,story] = ring.neurons[neuron];
      const beats = share>=100 ? "It outdoes every random push tried in its layer" : "It outdoes "+share+"% of random pushes in its layer";
      return { name:named(k), note:"Its words: "+lined(theme)+". "+beats+(card?.again ? ", and "+card.again+"% on new stories." : "."),
        page:{ lead:openings[card?.opening ?? opening].text, after:"The AI goes on, this star pushed", story:card?.story ?? story, tone:1 } };
    },
    random(k, pick, ring) {
      const [,theme,story] = ring.random[pick];
      return { name:"A push at random", note:"No neuron, just a random direction. It has words too: "+lined(theme)+". A quick test finds a theme in "+counts.themeControls+"% of random pushes, and in "+counts.themeNeurons+"% of neurons.",
        page:{ lead:openings[opening].text, after:"The AI goes on, pushed at random", story, tone:2 } };
    },
    sifted:[
      { name:n(counts.neurons)+" stars", note:"Every neuron is back in the sky." },
      { name:counts.above+" stars left", note:"Each outdid all "+counts.controls/layers+" random pushes tried in its layer. Luck alone would leave about "+counts.chance+"." },
      { name:counts.held+" stars left", note:"Tried again on new stories, these still stand out. Luck would leave 2 or 3 of the "+counts.above+"." }
    ]
  };
}
// Breaks a text into lines of so many letters. A pushed AI can get stuck in a word, which then goes on over several lines.
const filled = (text, wide) => {
  const lines = [], longer = new RegExp(".{1,"+wide+"}","g");
  for (const word of text.split(" ").flatMap(word => word.length>wide ? word.match(longer) : [word])) {
    const last = lines.length-1;
    if (last>=0 && (lines[last]+" "+word).length<=wide) lines[last] += " "+word;
    else lines.push(word);
  }
  return lines;
};
// A story in lines of about one length: no more of them than are needed, and no last word left on a line of its own.
export function wrapped(text, wide) {
  const { length } = filled(text,wide);
  let width = wide;
  while (width>1 && filled(text,width-1).length === length) width--;
  const lines = filled(text,width), end = lines.length-1, before = end>0 ? lines[end-1].lastIndexOf(" ") : -1;
  if (before>0 && !lines[end].includes(" ")) {
    lines[end] = lines[end-1].slice(before+1)+" "+lines[end];
    lines[end-1] = lines[end-1].slice(0,before);
  }
  return lines;
}
// How a page is set in a space so many pixels wide and high: the opening the AI was given, then what it wrote, each under a
// line that says which it is. The letters are as large as the space allows, up to most. wide(text, size, small) measures.
export function laid({ lead, after, story }, w, h, wide, most = 30) {
  for (let size = most;; size -= .5) {
    const rows = [], small = max(14,size*.62), across = max(12,floor(w/(size*.43)));
    let y = 0;
    const row = (text, part, tall) => { rows.push({ text, part, y:y+tall/2, tall, size:part ? size : small }); y += tall; };
    row("The story begins",0,small*1.55);
    for (const text of wrapped(lead,across)) row(text,1,size*1.34);
    y += size*.55;
    row(after,0,small*1.55);
    for (const text of wrapped(story,across)) row(text,2,size*1.34);
    if (size <= 12 || y <= h && rows.every(({ text, part, size:of }) => wide(text,of,!part) <= w)) return { rows, size, high:y, wide:max(...rows.map(({ text, part, size:of }) => wide(text,of,!part))) };
  }
}
// The star nearest a point of the picture, of those that are lit. project gives a place's point, or nothing if it is out of view.
export function nearest(stars, time, sift, project, px, py, reach) {
  let best = -1, close = reach;
  for (let k=0;k<layers*neurons;k++) {
    if (left(stars[4*k+3],sift)<.5) continue;
    const at = project(starAt(stars,k,time));
    if (!at) continue;
    // Bright stars are easier to hit, as they are to see.
    const gap = hypot(at.x-px,at.y-py)-(stars[4*k+3] ? 5 : stars[4*k+2]*2);
    if (gap<close) { close = gap; best = k; }
  }
  return best;
}
// Which control of the console a line of sight from an eye meets, if any.
export function controlAt([x,y,z], [dx,dy,dz]) {
  const N = [0,-sin(desk.slope),cos(desk.slope)], c = [desk.x,desk.y,desk.z+.05], along = dy*N[1]+dz*N[2];
  if (along >= 0) return null;
  const t = ((c[1]-y)*N[1]+(c[2]-z)*N[2])/along, u = x+dx*t-desk.x, v = (y+dy*t-c[1])*cos(desk.slope)+(z+dz*t-c[2])*sin(desk.slope);
  if (t<0 || abs(u)>desk.half || v<-desk.deep-.03 || v>desk.deep+.22) return null;
  return controls.reduce((a,b) => abs(b[1]-u) < abs(a[1]-u) ? b : a)[0];
}
