// What each study room sounds like: its own air, and its own music, made from what the exhibit is about.
//   orbits    a clear night over an observatory. Two glass bells play one tune until a tiny lag grows and parts them.
//   flight    a field at night. Slow chords on an electric piano, wind, and the airliners outside.
//   grove     warm and close. A thumb piano fires in short climbing bursts, and a second one answers.
//   tide      swell under a pier, a reed organ breathing with it, a bell buoy.
//   pavilion  a harbour at sunset. A harp's figure opens a little wider each time round, then folds back to its start.
//   lattice   an even patter of tiles that follows the ant: wandering at first, then the same steps for ever.
//   waves     a tiled pool hall at rest. Water first: small waves lapping along its walls, swells that
//             cross it, run up its steps and drain back, drops from the ceiling.
//   gallery   the hall from above: its open fifth, wider and higher, and the lift's own sounds.
//   planetarium  a clear, still night under a dome. Glass notes far apart, one pitch to each layer of the sky.
//   mirrors   a long hall by moonlight. Low, soft pairs: a note, and a little later its reflection from the other side.
//   forecourt  before the museum at night. Fountains, a breath of wind in the cypresses, and a slow fanfare far off.
//   lower     brick vaults under the hall, after the builders have gone home. Low, slow chords, a few notes on an old piano,
//             and somewhere in a bay a mallet put to a peg.
//   sorting   a post office lobby in the 1930s. A vibraphone, a clock, paper and brass.
// Every room keeps to notes that sit with the hall's open fifth on A, so a door can be crossed in the middle of a phrase,
// and no two are tuned alike: the thumb piano once had the garden's own five notes.
import { entrance } from "./bays.js";
import { berth } from "./exhibits.js";
import { pivots } from "./landmarks.js";
import { pool, drips, bells as ringing, desk } from "./poolroom.js";
const { random, sin, exp, floor, min, max, abs, hypot } = Math;

// The rooms by the number the walk gives them. Anywhere else is the hall.
export const spaces = ["orbits","flight","grove","tide","pavilion","lattice","aquarium","garden","sorting","waves","gallery","planetarium","mirrors","lower"];
export const spaceOf = room => Number(room) === entrance ? "forecourt" : spaces[room] ?? "hall";
const pick = list => list[random()*list.length|0];

// Langton's ant, thirteen steps at a time: [the way it turned, how far across it stood]. It wanders without
// pattern for some ten thousand steps, then builds a road by repeating 104 of them: eight phrases, round and round.
export function* langton(from = 9850, phrase = 13) {
  const dark = new Set();
  let x = 0, y = 0, dx = 0, dy = 1, steps = [];
  for (let n = 0;; n++) {
    const cell = x*4096+y, right = !dark.delete(cell);
    if (right) dark.add(cell);
    [dx,dy] = right ? [dy,-dx] : [-dy,dx];
    if (n >= from) steps.push([right, x-y]);
    x += dx; y += dy;
    if (steps.length === phrase) { yield steps; steps = []; }
  }
}
// How late the second of two bells is, k beats after they were let go together: it grows by a tenth each beat,
// from a lag nobody can hear, as the gap between the exhibit's two paths does.
export const lag = k => min(.62, .0011*exp(.1*k));
// The harp's figure: steps up and down the scale from the middle, wider each turn until it folds.
export const widening = turn => {
  const reach = turn%5+1, out = [0];
  for (let k = 1; k <= reach; k++) out.push(k,-k);
  return out.concat(turn%5 === 4 ? [3,2,1,0] : 0);
};

// How far below concert pitch each hour of the wave room is tuned: noon, dusk and neon as in the owner's films, and
// lavender, on its way to sleep, the lowest.
export const tunings = [.975,.955,.94,.92];

export function scores({ poolAudio, touch, gain, filter, loop, tone, sway, note, puff, wash, breath, chords:slow, strike, swell, noise, aside, hour, where }) {
  // The weight of a place, felt more than heard: deep noise that swells and all but dies away. What is higher than that
  // comes and goes in breaths, among the sources.
  const depth = (out, frequency, level, rate = .06) => {
    const f = filter("lowpass", frequency), g = gain(level);
    sway(g.gain, rate, level*.8);
    loop(noise("brown"), f);
    f.connect(g).connect(out);
  };
  // A few notes together, each let go a moment after the last.
  const roll = (to, at, name, notes, level, gap) => notes.forEach((f, k) => strike(to, at+k*gap*(.8+random()*.4), name, f, level*(k ? 1 : 1.15)));

  // Engines a long way off: noise that swells to a level over so many seconds, holds, and dies away.
  const engines = (to, frequency) => {
    const over = gain(0);
    loop(noise("brown"), filter("lowpass", frequency, .5), .9).connect(over).connect(to);
    return (at, level, rise, stay, fall) => { over.gain.setTargetAtTime(level, at, rise); over.gain.setTargetAtTime(0, at+stay, fall); };
  };

  // A wave lapping at an edge: a hollow gulp as it meets the wall, the water running up, and a few bubbles as it slips
  // back. Often a smaller one follows on its heels, as real ones do.
  const lap = (to, at, size) => {
    const low = 112+random()*56;
    note(to, at, low, low*1.45, .26+random()*.12, .020*size, .05);
    wash(to, at, .20+.16*random(), .9+.7*random(), .22*size, .85+.3*random());
    for (let k = 0, n = 1+random()*3|0; k < n; k++) { const f = 220+random()*200; note(to, at+.34+k*(.09+random()*.15), f, f*1.4, .10, (.005+random()*.004)*size, .025); }
    if (size > .5 && random() < .45) lap(to, at+.55+.35*random(), size*.5);
  };

  let beats = 0, turn = 0, burst = 0, chord = 0, tide = 0, card = 0, tock = 0, phrase = 0, steps;
  const bells = [494,415,554,370,330,415,494,277];
  const field = [[147,220,277,330,370],[123.5,185,220,277,330],[98,147,185,247,370],[110,165,247,277,330]];
  const spikes = [165,196,220,277,330,370,440,494,554,659];
  const sea = [[147,220,330],[131,196,330],[98,147,247],[110,165,262]];
  const strings = [82.4,110,123.5,138.6,165,208,247,277,330,415,494,554,622];
  const tiles = [247,277,311,370,415,494,370,554];
  const under = [[123.5,185,146.8,196],[164.8,146.8,123.5],[92.5,146.8,185,164.8],[196,185,146.8]];
  let lastTouch = -Infinity;
  const lobby = [[87.3,131,220,330,392],[73.4,147,220,262,349],[98,147,233,349,440],[65.4,131,233,294,392]];

  // The lift is heard alike on the two floors it leaves the hall for.
  const cab = [
    // The lift: a soft clunk, then a low hum that rises with the cab and settles.
    { cue:"lift", echo:.3, build() {}, event(to, at) {
      note(to, at, 150, 96, .14, .020, .010); note(to, at+1.05, 128, 90, .12, .014, .010);
      note(to, at+1.1, 73, 98, 4.6, .016, 1.4); note(to, at+4.6, 98, 73, 4.6, .016, 1.6);
      note(to, at+1.3, 147, 196, 4.4, .0045, 1.6);
    } },
    // It has arrived: two notes on a small wooden bar.
    { cue:"arrive", echo:.7, build() {}, event(to, at) { note(to, at, 440, 439, .9, .012, .008); note(to, at+.34, 329.6, 329, 1.3, .012, .008); } }
  ];

  return {
    orbits: {
      level:.85,
      send:.75,
      build(out) {
        // Fifths stacked on fifths, very quiet.
        depth(out, 140, .012, .04);
        [[82.4,.009,.043],[123.5,.007,.057],[185,.0042,.036],[277.2,.0024,.049]].forEach(([f,level,rate]) => { const g = gain(level); sway(g.gain, rate, level*.7); tone("sine", f, g); g.connect(out); });
      },
      sources: [
        // Both bells are struck from one event, so nothing but the lag can part them.
        { every:[1.3,1.3], echo:.5, build(to) { this.left = aside(to,-.5); this.right = aside(to,.5); }, event(to, at) {
          const k = beats++%104, late = lag(k), i = k%bells.length;
          if (k > 98) return;
          strike(this.left, at, "glass", bells[i], .013);
          // Once they are clearly apart the second goes its own way.
          strike(this.right, at+late, "glass", late > .3 ? bells[(i+(k*k*7>>3))%7] : bells[i], .011);
        } },
        // The orrery's clockwork, overhead.
        { at:[pivots[0] ?? [0,3]], reach:3, level:.6, every:[2.6,2.6], build() {}, event(to, at) { note(to, at, 247, 220, .10, .003, .03); note(to, at+1.3, 220, 196, .10, .0025, .03); } }
      ]
    },
    flight: {
      level:1.15,
      send:.42,
      build(out) {
        depth(out, 170, .013, .05);
        // The apron's own hum, a long way across the concrete.
        const hum = gain(.0045);
        sway(hum.gain, .03, .002);
        tone("sine", 73.4, hum); tone("sine", 147.1, gain(.3)).connect(hum);
        hum.connect(out);
      },
      sources: [
        // Wind over the grass, in long gusts.
        breath({ level:.017, low:[130,300], every:[12,22], rise:2.8, fall:3.4, side:-.4 }),
        slow({ notes:[[73.4,146.8,220,277.2],[82.4,123.5,220,277.2],[98,146.8,185,246.9],[110,164.8,246.9,277.2]], level:.012, every:[17,17], open:620 }),
        { every:[8.5,11], echo:.35, level:1, build() {}, event(to, at) {
          const notes = field[chord++%field.length];
          roll(to, at, "keys", notes.slice(0,3), .015, .42);
          roll(to, at+1.5+random()*.8, "keys", notes.slice(3), .012, .8);
          if (random() < .7) strike(to, at+5+random()*1.6, "keys", pick([440,494,370,330]), .009);
        } },
        // The airliners outside, heard when they are seen (airport.js): a breath of engines that opens up on the runway
        // to the west and thins as the lights climb away, and a softer one that settles onto the runway to the east.
        { cue:"roll", at:[[-14,8]], reach:16, level:1, build(to) { this.over = engines(to, 170); }, event(to, at) { this.over(at, .050, 2.8, 9.5, 4.2); } },
        { cue:"land", at:[[14,8]], reach:16, level:1, build(to) { this.over = engines(to, 210); }, event(to, at) { this.over(at, .038, 2.6, 7.5, 2.0); } },
        // Two notes from the terminal, before an announcement nobody can make out.
        { every:[52,95], echo:1.2, level:.5, build(to) { this.far = aside(to,.55); }, event(to, at) { strike(this.far, at, "vibes", 440, .010); strike(this.far, at+.9, "vibes", 370, .010); } }
      ]
    },
    grove: {
      level:1.2,
      send:.26,
      build(out) {
        // Close, warm air that breathes in and out.
        depth(out, 160, .015, .11);
        // Channels opening and closing in the fibers: a soft, irregular patter.
        loop(noise("patter"), gain(.007)).connect(out);
      },
      sources: [
        // A slow double beat, more felt than heard.
        { every:[3.4,3.4], build() {}, event(to, at) { note(to, at, 74, 58, .34, .022, .07); note(to, at+.40, 66, 52, .34, .013, .07); } },
        slow({ notes:[[82.4,164.8,196,293.7],[73.4,146.8,220,277.2],[110,164.8,196,329.6],[98,164.8,220,277.2]], level:.015, every:[13,13], open:520 }),
        { every:[4.6,8.4], echo:.3, build(to) { this.near = aside(to,-.45); this.far = aside(to,.5); }, event(to, at) {
          // A burst runs up the fiber, then crosses the gap and sets off a smaller one.
          const from = burst++*3%5, n = 4+random()*3|0;
          for (let k = 0; k < n; k++) strike(this.near, at+k*.24, "thumb", spikes[min(9,from+k)], .017-.0012*k);
          for (let k = 0; k < n-2; k++) strike(this.far, at+n*.24+.6+k*.27, "thumb", spikes[min(9,from+k+2)], .011-.0012*k);
        } },
        { every:[11,15], echo:.4, build() {}, event(to, at) { swell(to, at, "air", pick([165,196,277]), .012, 4, 2, 5); } }
      ]
    },
    tide: {
      level:1.2,
      send:.34,
      build(out) {
        depth(out, 160, .018, .071);
      },
      sources: [
        // Two trains of swell, each at its own pace: every wave gathers, breaks softly and draws back before the next.
        ...[[-.45,[7.5,10.5],.62],[.45,[10.5,15],.72]].map(([side, every, rate]) => ({ every, build(to) { this.over = aside(to, side); }, event(to, at) { wash(this.over, at, 1.7+.6*random(), 3.2+random(), .135*(.6+.4*random()), rate); } })),
        // Water lapping at the piles, and the boat easing against its rope.
        { at:[[-1.9,1],[1.9,4]], reach:2, level:.65, every:[3.2,7.4], build(to, k) { loop(noise("brook"), gain(.05), .66+.09*k).connect(to); }, event(to, at) { lap(to, at, .6+.4*random()); } },
        { at:[[0,berth]], reach:2.6, level:.8, every:[6,14], build() {}, event(to, at) { note(to, at, 138, 104, .46, .007, .12); note(to, at+.5, 116, 128, .38, .005, .10); } },
        // A reed organ that breathes with the sea.
        { every:[10.5,10.5], echo:.5, build(to) { this.lid = filter("lowpass", 640); this.lid.connect(to); }, event(to, at) {
          for (const [k,f] of sea[tide++%sea.length].entries()) swell(this.lid, at+k*.9, "reeds", f, .021-.004*k, 4.6, 1.8, 5.8);
        } },
        // A bell buoy, off beyond the rail. The sea rings it, so it keeps no time.
        { at:[[-8,9]], reach:5, level:.7, echo:.9, every:[7,17], build() {}, event(to, at) {
          for (let k = 0, n = 1+random()*3|0; k < n; k++) strike(to, at+k*(1.5+random()*.6), "glass", 220, .015*(1-.25*k));
        } }
      ]
    },
    pavilion: {
      level:.95,
      send:.4,
      build(out) {
        depth(out, 170, .012, .043);
        loop(noise("brook"), gain(.009), .7).connect(out);
      },
      sources: [
        // An evening breeze through the open sides.
        breath({ level:.017, low:[130,300], every:[12,21], rise:2.6, fall:3.2 }),
        slow({ notes:[[82.4,123.5,207.7,277.2],[110,164.8,207.7,277.2],[92.5,138.6,207.7,329.6],[82.4,164.8,246.9,277.2]], level:.013, every:[16,16], open:600 }),
        { every:[7.5,9.5], echo:.45, build(to) { this.round = aside(to,0); }, event(to, at) {
          const steps = widening(turn++), p = this.round.pan;
          steps.forEach((step, k) => {
            const when = at+k*.42;
            // Each note stands a little further round the listener.
            p?.setTargetAtTime(.6*sin(k*.9), when, .15);
            strike(this.round, when, "harp", strings[6+step], .024*(k === 0 || k === steps.length-1 ? .8 : .64));
          });
          strike(to, at, "harp", pick([110,138.6,165]), .018);
        } },
        { every:[13,17], echo:.4, build() {}, event(to, at) { const [low, high] = pick([[165,277],[208,277],[165,247]]); swell(to, at, "air", low, .012, 5, 1.5, 6); swell(to, at+1.6, "air", high, .007, 5, 1, 6); } },
        // A rope bridge taking up its slack.
        { at:[[-3.4,3],[3.4,5]], reach:2.4, level:.6, every:[14,31], build() {}, event(to, at) { note(to, at, 165, 185, .6, .004, .16); } }
      ]
    },
    lattice: {
      level:1.1,
      send:.36,
      build(out) {
        // The hush of a large, clean, empty place, with two tones that beat against each other.
        depth(out, 140, .012, .037);
        [[123.5,.0065],[123.78,.0045],[185,.003]].forEach(([f,level]) => { const g = gain(level); tone("sine", f, g); g.connect(out); });
      },
      sources: [
        { every:[6.2,6.2], echo:.4, build(to) { this.left = aside(to,-.4); this.right = aside(to,.4); }, event(to, at) {
          steps ??= langton();
          const walk = steps.next().value, low = min(...walk.map(step => step[1]));
          walk.forEach(([right, across], k) => strike(right ? this.right : this.left, at+k*.25, "tile", tiles[abs(across-low)%tiles.length]*(right ? 1 : .5), (right ? .012 : .017)*(k%4 ? .7 : 1)));
        } },
        { every:[12,16], echo:.5, build() {}, event(to, at) { swell(to, at, "air", pick([247,311,370]), .008, 4, 1.5, 5); } },
        slow({ notes:[[123.5,185,311.1,370],[103.8,155.6,246.9,370],[92.5,185,277.2,370],[82.4,155.6,246.9,311.1]], level:.014, every:[15,15], open:640 })
      ]
    },
    gallery: {
      level:.8,
      send:.6,
      build(out) {
        // The hall's own air, coming up through the well.
        depth(out, 170, .010, .045);
      },
      sources: [
        slow({ notes:[[110,164.8,277.2,329.6],[82.4,130.8,220,329.6],[87.3,130.8,220,261.6],[110,164.8,261.6,329.6]], level:.015, every:[14,14], open:700 }),
        ...cab
      ]
    },
    planetarium: {
      level:.85,
      send:.7,
      build(out) { depth(out, 140, .010, .031); },
      sources: [
        // One note is held all night while the bass moves under it.
        slow({ notes:[[73.4,146.8,207.7,277.2],[82.4,146.8,207.7,329.6],[92.5,138.6,207.7,277.2],[73.4,164.8,207.7,329.6]], level:.0138, every:[16,16], open:520, rise:6, stay:4, fall:9 }),
        // Now and then a star is heard: one glass note, a long way up.
        { every:[7,16], echo:1, build(to) { this.sides = [aside(to,-.6), aside(to,.6)]; }, event(to, at) {
          strike(pick(this.sides), at, "glass", pick([329.6,370,415.3,493.9,554.4]), .008+.004*random());
        } },
        // A star chosen, by its layer: the low layers low, the high ones high.
        ...[207.7,246.9,277.2,329.6,370,415.3,493.9,554.4].map((f, k) => ({ cue:"star"+k, echo:.9, build() {}, event(to, at) {
          strike(to, at, "glass", f, .017); strike(to, at+.16, "glass", f*1.5, .006);
        } })),
        // A push: a swell that runs away across the dome.
        { cue:"push", echo:1, build(to) { this.sides = [aside(to,-.5), aside(to,.5)]; }, event(to, at) {
          note(to, at, 98, 65, 1.6, .022, .05);
          [207.7,277.2,329.6,415.3].forEach((f, i) => note(this.sides[i%2], at+.12+i*.17, f, f*1.004, 1.9, .009-.0014*i, .25));
        } },
        // The sky going out, star by star, to the few that are left: a slow fall.
        { cue:"sift", echo:1, build() {}, event(to, at) {
          [554.4,415.3,329.6,277.2,207.7,164.8].forEach((f, i) => note(to, at+i*.24, f, f*.997, 1.8, .009, .12));
        } }
      ]
    },
    mirrors: {
      level:.85,
      send:.7,
      build(out) { depth(out, 130, .010, .037); },
      sources: [
        slow({ notes:[[92.5,138.6,233.1,311.1],[103.8,155.6,233.1,277.2],[77.8,155.6,207.7,311.1],[92.5,138.6,207.7,277.2]], level:.015, every:[15,15], open:480, rise:6, stay:3.5, fall:9 }),
        // Now and then a low note, and its reflection: later, softer and from the other side.
        { every:[8,17], echo:.9, build(to) { this.sides = [aside(to,-.5), aside(to,.5)]; }, event(to, at) {
          const f = pick([155.6,185,207.7,233.1,277.2]), k = random()*2|0;
          note(this.sides[k], at, f, f*.999, 2.2, .010, .09); note(this.sides[1-k], at+.55, f, f*.998, 2.4, .006, .16);
        } },
        // The machines are told more: the same pair, a step higher each time.
        ...[155.6,185,207.7,233.1].map((f, k) => ({ cue:"told"+k, echo:.9, build(to) { this.sides = [aside(to,-.5), aside(to,.5)]; }, event(to, at) {
          note(this.sides[0], at, f, f*.999, 1.9, .017, .06); note(this.sides[1], at+.42, f*1.5, f*1.497, 2.1, .010, .11);
        } })),
        // The crowd: calm, in between, nervous on the left; on the right the third never comes.
        { cue:"crowd", echo:.9, build(to) { this.sides = [aside(to,-.5), aside(to,.5)]; }, event(to, at) {
          [138.6,185,277.2].forEach((f, i) => note(this.sides[0], at+i*.34, f, f*.999, 1.8, .015-.003*i, .08));
          [138.6,185].forEach((f, i) => note(this.sides[1], at+1.5+i*.34, f, f*.999, 2.2, .012-.002*i, .10));
        } }
      ]
    },
    lower: {
      level:.95,
      send:.55,
      build(out) { depth(out, 120, .012, .034); },
      sources: [
        slow({ notes:[[61.7,92.5,146.8,196],[82.4,123.5,146.8,185],[73.4,92.5,146.8,196],[82.4,123.5,164.8,196]], level:.016, every:[17,17], open:460, rise:6, stay:4, fall:9, first:0 }),
        // A few notes on a piano that is waiting for its hall, always low and never in a hurry.
        { every:[9,15], echo:.7, build(to) { this.sides = [aside(to,-.35), aside(to,.35)]; }, event(to, at) {
          const song = under[phrase++%under.length];
          song.forEach((f, k) => strike(this.sides[k%2], at+k*1.15+(k===2 ? .3 : 0), "keys", f, .011-.0012*k));
        } },
        // A mallet and a peg, in one bay and then in another: two or three soft knocks of wood on wood.
        { at:[[-6.9,4.4],[7.4,3.1]], reach:5, level:.7, every:[13,29], echo:.8, build() {}, event(to, at) {
          for (let k = 0, n = 2+random()*2|0; k < n; k++) note(to, at+k*.46, 186+12*random(), 148, .10, .011-.002*k, .006);
        } },
        ...cab
      ]
    },
    waves: {
      level:1.2,
      send:.5,
      // Close to the water everything in it is clear. Back in an alcove only the low part of it comes round the corner.
      feel(send, now) {
        const { x, y } = where(), away = hypot(max(pool.x[0]-x,0,x-pool.x[1]), max(pool.y[0]-y,0,y-pool.y[1]));
        this.open.frequency.setTargetAtTime(420+1500/(1+(away/3)**2), now, .5);
      },
      build(out) {
        // The hall itself: a low, wide hush.
        depth(out, 150, .012, .036);
        // Small water, here and there along the pool: bubbles and no hiss.
        const water = this.open = filter("lowpass", 1400, .5);
        water.connect(out);
        poolAudio(water);
        [-.75,.75].forEach((side, k) => { const near = gain(.030); loop(noise("brook"), near, .62+.13*k).connect(aside(water, side)); });
      },
      sources: [
        // As one swell reaches the steps, the next is passing the middle of the pool: a long, low push on its way here.
        { cue:"lap", at:[[pool.x[0]+2,6.4],[pool.x[1]-2,5.6]], reach:6, level:.9, build(to) {
          const lid = filter("lowpass", 260, .4);
          this.push = gain(0);
          loop(noise("brown"), lid, .9);
          lid.connect(this.push).connect(to);
        }, event(to, at) {
          this.push.gain.setTargetAtTime(.060*(.7+.3*random()), at+.2, 1);
          this.push.gain.setTargetAtTime(0, at+2.4, 1);
        } },
        // The swell reaches the steps, heard as it is seen. It gathers, turns over on the treads and runs up them, and no two
        // are of one size. Then it drains back, lapping at the risers, before the next.
        ...[pool.x[0]+2,pool.x[1]-2].map((x, k) => ({ cue:"lap", at:[[x,.3]], reach:7, level:.68, echo:.4, build(to) {
          this.weight = gain(0);
          loop(noise("brown"), filter("lowpass", 200, .4), .8).connect(this.weight).connect(to);
        }, event(to, at) {
          const size = .6+.4*random(), late = at+k*(.35+.4*random()), weight = this.weight.gain;
          weight.setTargetAtTime(.038*size, late, .6); weight.setTargetAtTime(0, late+1.3, .6);
          wash(to, late, 1.3, 3.4, .27*size, .74);
          wash(to, late+1, .35, 2.1, .20*size, 1.02+.1*k);
          lap(to, late+1.25, .8*size); lap(to, late+2.7+.5*random(), .45*size);
        } })),
        // Small waves lapping under the lip of the pool, here and there along its walls. They never keep time, and there is
        // always one to hear: this is the sound of the room.
        { every:[2.2,5.2], at:[[pool.x[0],2.6],[pool.x[1],4.4],[pool.x[0],8.6],[pool.x[1],9.6]], reach:4.5, level:1.8, echo:.35, build() {}, event(to, at) { lap(to, at, .55+.45*random()); } },
        // A drop from the ceiling: a small round note that rises as the hole it made closes.
        ...drips.map((spot, k) => ({ cue:"drip"+k, at:[spot], reach:6, level:.8, echo:1.1, build() {}, event(to, at) {
          note(to, at, 430+40*k, 610+50*k, .13, .011, .022); note(to, at+.16, 590+35*k, 760, .09, .004, .02);
        } })),
        // Keep a touch audible across the pool. The eight existing zones place it in stereo.
        ...ringing.map((spot, k) => ({ cue:"bell"+k, at:[spot], reach:24, level:.49, echo:.32, build() {}, event(to, at) {
          if (at-lastTouch < .085) return;
          lastTouch = at;
          const rate = tunings[hour()]*(.93+.044*(k>>1)+.12*random());
          if (!touch(to, at, rate)) {
            wash(to, at, .025, .52, .5, rate);
            note(to, at, 275*rate, 470*rate, .14, .055, .009);
          }
          lap(to, at+.085, .85+.3*random());
        } })),
        // The old computer hums to itself.
        { at:[[desk.x,desk.y]], reach:1.1, level:.5, build(to) { tone("sine", 60, gain(.018)).connect(to); tone("sine", 120, gain(.006)).connect(to); } }
      ]
    },
    sorting: {
      level:1.35,
      send:.3,
      build(out) {
        // A high room with a wooden floor, long after closing.
        depth(out, 170, .012, .03);
      },
      sources: [
        { every:[7.6,9.4], echo:.4, build() {}, event(to, at) {
          const notes = lobby[card++%lobby.length];
          strike(to, at, "keys", notes[0]*2, .014);
          roll(to, at+.06, "vibes", notes.slice(1), .011, .22);
          if (random() < .75) [0,1,2].slice(0,2+random()*2|0).forEach(k => strike(to, at+3.4+k*.62, "vibes", notes[4-k%3], .009));
        } },
        // The lobby clock.
        { at:[[0,3]], reach:3.2, level:.6, every:[1,1], build() {}, event(to, at) { const f = tock++%2 ? 392 : 466; note(to, at, f*.7, f*.6, .08, .003, .022); } },
        // Paper squared up on the desk, and now and then a sigh from the brass.
        { at:[[3.1,.4]], reach:2.4, level:.8, every:[6,15], build() {}, event(to, at) { for (let k = 0, n = 2+random()*2|0; k < n; k++) puff(to, at+k*.3, .34, .006, .5); note(to, at+1, 120, 92, .16, .007, .03); } },
        { every:[17,38], echo:.5, build() {}, event(to, at) { note(to, at, 98, 65, .30, .011, .05); } },
        slow({ notes:[[87.3,130.8,220,329.6],[73.4,146.8,220,261.6],[98,146.8,233.1,349.2],[65.4,130.8,233.1,293.7]], level:.012, every:[16,16], open:560 })
      ]
    },
    // Made when somebody first goes there: a score draws lots for its first notes, and the rooms keep the lots they had.
    later: { forecourt: () => ({
      level:.9,
      send:.55,
      build(out) {
        depth(out, 210, .011, .030);
        // The two rows of fountains, one on either hand.
        [-.7,.7].forEach((side, k) => { const lid = filter("lowpass", 1900, .4), near = gain(.026); loop(noise("brook"), lid, .84+.11*k); lid.connect(near).connect(aside(out, side)); });
      },
      sources: [
        slow({ notes:[[110,164.8,220,329.6],[98,146.8,220,293.7],[110,146.8,246.9,329.6],[123.5,164.8,246.9,370]], level:.017, every:[13,13], open:620, rise:5, stay:3, fall:7 }),
        // Now and then two horns answer each other over the roofs.
        { every:[11,21], echo:1, build(to) { this.sides = [aside(to,-.6), aside(to,.6)]; }, event(to, at) {
          const [a, b] = pick([[220,329.6],[246.9,370],[293.7,440]]), k = random()*2|0;
          note(this.sides[k], at, a, a, 1.5, .010, .14); note(this.sides[k], at+.6, b, b, 2.2, .010, .16); note(this.sides[1-k], at+2.3, b/2, b/2, 2.6, .006, .22);
        } },
        // The bronze doors: a low weight that begins to move, then the hall's own fifth, let out into the night.
        { cue:"doors", echo:.9, build() {}, event(to, at) {
          note(to, at, 55, 49, 1.8, .030, .18);
          [110,164.8,220,329.6,440].forEach((f, i) => note(to, at+.5+i*.20, f, f, 2.8, .013-.0014*i, .16));
        } }
      ]
    }) }
  };
}
