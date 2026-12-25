// What each study room sounds like: its own air, and its own music, made from what the exhibit is about.
//   orbits    a clear night over an observatory. Two glass bells play one tune until a tiny lag grows and parts them.
//   flight    a field at night. Slow chords on an electric piano, wind, and the airliners outside.
//   grove     warm and close. A thumb piano fires in short climbing bursts, and a second one answers.
//   tide      swell under a pier, a reed organ breathing with it, a bell buoy.
//   pavilion  a harbour at sunset. A harp's figure opens a little wider each time round, then folds back to its start.
//   lattice   an even patter of tiles that follows the ant: wandering at first, then the same steps for ever.
//   waves     a tiled pool hall at rest. Water first: swells that cross the pool, turn over on its steps and drain back,
//             slaps under its lip, drops from the ceiling. Far behind them, the slow chords of the owner's Wave Gen films.
//   sorting   a post office lobby in the 1930s. A vibraphone, a clock, paper and brass.
// Every room keeps to notes that sit with the hall's open fifth on A, so a door can be crossed in the middle of a phrase,
// and no two are tuned alike: the thumb piano once had the garden's own five notes.
import { berth } from "./exhibits.js?v=2a0920c326";
import { pivots } from "./landmarks.js?v=1f7e2870e5";
import { pool, drips, bells as ringing, desk } from "./poolroom.js?v=616e312ac5";
const { random, sin, exp, floor, min, max, abs, hypot } = Math;

// The rooms by the number the walk gives them. Anywhere else is the hall.
export const spaces = ["orbits","flight","grove","tide","pavilion","lattice","aquarium","garden","sorting","waves"];
export const spaceOf = room => spaces[room] ?? "hall";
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

export function scores({ gain, filter, loop, tone, sway, note, puff, strike, swell, noise, aside, hour, where }) {
  // Wind, water or room: a noise through a filter, breathing.
  const layer = (out, name, type, frequency, level, { q = .7, speed = 1, rate = .07, depth = .3 } = {}) => {
    const f = filter(type, frequency, q), g = gain(level);
    sway(g.gain, rate, level*depth);
    loop(noise(name), f, speed);
    f.connect(g).connect(out);
    return g;
  };
  // A few notes together, each let go a moment after the last.
  const roll = (to, at, name, notes, level, gap) => notes.forEach((f, k) => strike(to, at+k*gap*(.8+random()*.4), name, f, level*(k ? 1 : 1.15)));

  // Engines a long way off: noise that swells to a level over so many seconds, holds, and dies away.
  const breath = (to, frequency) => {
    const over = gain(0);
    loop(noise("brown"), filter("bandpass", frequency, .6), .9).connect(over).connect(to);
    return (at, level, rise, stay, fall) => { over.gain.setTargetAtTime(level, at, rise); over.gain.setTargetAtTime(0, at+stay, fall); };
  };

  let beats = 0, turn = 0, burst = 0, chord = 0, tide = 0, card = 0, tock = 0, steps;
  const bells = [494,415,554,370,330,415,494,740];
  const field = [[147,220,277,330,370],[123.5,185,220,277,330],[98,147,185,247,370],[110,165,247,277,330]];
  const spikes = [165,196,220,277,330,392,440,554,659,784];
  const sea = [[147,220,330],[131,196,330],[98,147,247],[110,165,262]];
  const strings = [82.4,110,123.5,138.6,165,208,247,277,330,415,494,554,659];
  const tiles = [247,294,330,370,440,494,587,659];
  // The wave room's chords, open voicings over a slow bass.
  const major = [[98,146.8,185,246.9,440],[82.4,123.5,196,293.7,370],[130.8,196,246.9,329.6,370],[73.4,110,164.8,185,261.6]];
  const dusk = [[87.3,130.8,164.8,220,392],[73.4,110,174.6,261.6,329.6],[116.5,174.6,220,293.7,329.6],[130.8,196,233.1,293.7,349.2]];
  const chords = () => hour()===1 ? dusk : major, tuned = () => tunings[hour()];
  // Bells that sit with every one of those chords, low to high.
  const bellsOf = () => hour()===1 ? [261.6,293.7,349.2,392,440,523.3,587.3,698.5] : [293.7,329.6,392,440,493.9,587.3,659.3,784];
  let wave = 0;
  const lobby = [[87.3,131,220,330,392],[73.4,147,220,262,349],[98,147,233,349,440],[65.4,131,233,294,392]];

  return {
    orbits: {
      send:.75,
      build(out) {
        // Fifths stacked on fifths, very quiet, and the cold behind them.
        layer(out, "brown", "lowpass", 170, .060, { rate:.04 });
        layer(out, "white", "bandpass", 760, .0045, { rate:.031, depth:.6 });
        [[82.4,.009,.043],[123.5,.007,.057],[185,.0042,.036],[277.2,.0024,.049]].forEach(([f,level,rate]) => { const g = gain(level); sway(g.gain, rate, level*.7); tone("sine", f, g); g.connect(out); });
      },
      sources: [
        // Both bells are struck from one event, so nothing but the lag can part them.
        { every:[1.3,1.3], echo:.5, build(to) { this.left = aside(to,-.5); this.right = aside(to,.5); }, event(to, at) {
          const k = beats++%104, late = lag(k), i = k%bells.length;
          if (k > 98) return;
          strike(this.left, at, "glass", bells[i], .023);
          // Once they are clearly apart the second goes its own way.
          strike(this.right, at+late, "glass", late > .3 ? bells[(i+(k*k*7>>3))%7] : bells[i], .020);
        } },
        // The orrery's clockwork, overhead.
        { at:[pivots[0] ?? [0,3]], reach:3, level:.6, every:[2.6,2.6], build() {}, event(to, at) { note(to, at, 247, 220, .06, .004, .012); note(to, at+1.3, 220, 196, .06, .003, .012); } }
      ]
    },
    flight: {
      send:.42,
      build(out) {
        layer(out, "brown", "lowpass", 420, .062, { rate:.05, depth:.45 });
        layer(out, "white", "bandpass", 520, .011, { rate:.083, depth:.6 });
        // The apron's own hum, a long way across the concrete.
        const hum = gain(.0045);
        sway(hum.gain, .03, .002);
        tone("sine", 73.4, hum); tone("sine", 147.1, gain(.3)).connect(hum);
        hum.connect(out);
      },
      sources: [
        { every:[8.5,11], echo:.35, level:1, build() {}, event(to, at) {
          const notes = field[chord++%field.length];
          roll(to, at, "keys", notes.slice(0,3), .024, .34);
          roll(to, at+1.5+random()*.8, "keys", notes.slice(3), .021, .7);
          if (random() < .7) strike(to, at+5+random()*1.6, "keys", pick([440,494,370,554]), .015);
        } },
        // The airliners outside, heard when they are seen (airport.js): a breath of engines that opens up on the runway
        // to the west and thins as the lights climb away, and a softer one that settles onto the runway to the east.
        { cue:"roll", at:[[-14,8]], reach:16, level:1, build(to) { this.over = breath(to, 190); }, event(to, at) { this.over(at, .17, 2.8, 9.5, 4.2); } },
        { cue:"land", at:[[14,8]], reach:16, level:1, build(to) { this.over = breath(to, 250); }, event(to, at) { this.over(at, .12, 2.6, 7.5, 2.0); } },
        // Two notes from the terminal, before an announcement nobody can make out.
        { every:[52,95], echo:1.2, level:.5, build(to) { this.far = aside(to,.55); }, event(to, at) { strike(this.far, at, "vibes", 440, .016); strike(this.far, at+.75, "vibes", 370, .016); } }
      ]
    },
    grove: {
      send:.26,
      build(out) {
        // Close, warm air that breathes in and out.
        layer(out, "brown", "lowpass", 260, .080, { rate:.19, depth:.35 });
        layer(out, "white", "bandpass", 430, .009, { rate:.19, depth:.7 });
        // Channels opening and closing in the fibers: a soft, irregular patter.
        layer(out, "patter", "lowpass", 900, .020, { rate:.06, depth:.5 });
      },
      sources: [
        // A slow double beat, more felt than heard.
        { every:[3.4,3.4], build() {}, event(to, at) { note(to, at, 74, 58, .30, .030, .05); note(to, at+.36, 66, 52, .30, .018, .05); } },
        { every:[4.6,8.4], echo:.3, build(to) { this.near = aside(to,-.45); this.far = aside(to,.5); }, event(to, at) {
          // A burst runs up the fiber, then crosses the gap and sets off a smaller one.
          const from = burst++*3%5, n = 4+random()*3|0;
          for (let k = 0; k < n; k++) strike(this.near, at+k*.19, "thumb", spikes[min(9,from+k)], .040-.003*k);
          for (let k = 0; k < n-2; k++) strike(this.far, at+n*.19+.55+k*.22, "thumb", spikes[min(9,from+k+2)], .026-.003*k);
        } },
        { every:[11,15], echo:.4, build() {}, event(to, at) { swell(to, at, "air", pick([165,196,277]), .022, 4, 2, 5); } }
      ]
    },
    tide: {
      send:.34,
      build(out) {
        // Two trains of swell at their own pace, the weight under them, and the foam on their crests.
        layer(out, "brown", "lowpass", 230, .080, { rate:.071, depth:.3 });
        layer(out, "white", "lowpass", 640, .017, { rate:.111, depth:.75 });
        layer(out, "white", "bandpass", 900, .013, { rate:.077, depth:.85, speed:.8 });
      },
      sources: [
        // Water among the piles, and the boat easing against its rope.
        { at:[[-1.9,1],[1.9,4]], reach:2, level:.22, build(to, k) { loop(noise("trickle"), filter("bandpass", 620+90*k, .8), .62+.08*k).connect(to); } },
        { at:[[0,berth]], reach:2.6, level:.8, every:[6,14], build() {}, event(to, at) { note(to, at, 138, 104, .42, .009, .09); note(to, at+.5, 116, 128, .34, .006, .08); puff(to, at+.1, .5, .003, .35); } },
        // A reed organ that breathes with the sea.
        { every:[10.5,10.5], echo:.5, build(to) { this.lid = filter("lowpass", 1100); this.lid.connect(to); }, event(to, at) {
          for (const [k,f] of sea[tide++%sea.length].entries()) swell(this.lid, at+k*.9, "reeds", f, .030-.006*k, 4.2, 1.8, 5.5);
        } },
        // A bell buoy, off beyond the rail. The sea rings it, so it keeps no time.
        { at:[[-8,9]], reach:5, level:.7, echo:.9, every:[7,17], build() {}, event(to, at) {
          for (let k = 0, n = 1+random()*3|0; k < n; k++) for (const [ratio, share] of [[1,1],[2.41,.24],[3.9,.05]]) note(to, at+k*(1.2+random()*.5), 220*ratio, 219.6*ratio, 3.4/ratio, .020*share*(1-.25*k), .03);
        } }
      ]
    },
    pavilion: {
      send:.4,
      build(out) {
        layer(out, "brown", "lowpass", 340, .050, { rate:.043, depth:.35 });
        // An evening breeze through the open sides.
        layer(out, "white", "bandpass", 480, .021, { rate:.092, depth:.65 });
        layer(out, "trickle", "lowpass", 520, .030, { rate:.12, depth:.6, speed:.55 });
      },
      sources: [
        { every:[7.5,9.5], echo:.45, build(to) { this.round = aside(to,0); }, event(to, at) {
          const steps = widening(turn++), p = this.round.pan;
          steps.forEach((step, k) => {
            const when = at+k*.42;
            // Each note stands a little further round the listener.
            p?.setTargetAtTime(.6*sin(k*.9), when, .15);
            strike(this.round, when, "harp", strings[6+step], .060*(k === 0 || k === steps.length-1 ? .8 : .64));
          });
          strike(to, at, "harp", pick([110,138.6,165]), .034);
        } },
        { every:[13,17], echo:.4, build() {}, event(to, at) { const [low, high] = pick([[165,277],[208,277],[165,247]]); swell(to, at, "air", low, .022, 5, 1.5, 6); swell(to, at+1.6, "air", high, .011, 5, 1, 6); } },
        // A rope bridge taking up its slack.
        { at:[[-3.4,3],[3.4,5]], reach:2.4, level:.6, every:[14,31], build() {}, event(to, at) { note(to, at, 196, 233, .5, .005, .12); puff(to, at, .6, .003, .4); } }
      ]
    },
    lattice: {
      send:.36,
      build(out) {
        // The hush of a large, clean, empty place, with two tones that beat against each other.
        layer(out, "brown", "lowpass", 200, .058, { rate:.037 });
        layer(out, "white", "bandpass", 640, .008, { rate:.05, depth:.5 });
        [[123.5,.0065],[123.78,.0045],[185,.003]].forEach(([f,level]) => { const g = gain(level); tone("sine", f, g); g.connect(out); });
      },
      sources: [
        { every:[6.2,6.2], echo:.4, build(to) { this.left = aside(to,-.4); this.right = aside(to,.4); }, event(to, at) {
          steps ??= langton();
          const walk = steps.next().value, low = min(...walk.map(step => step[1]));
          walk.forEach(([right, across], k) => strike(right ? this.right : this.left, at+k*.25, "tile", tiles[abs(across-low)%tiles.length]*(right ? 1 : .5), (right ? .032 : .044)*(k%4 ? .8 : 1)));
        } },
        { every:[12,16], echo:.5, build() {}, event(to, at) { swell(to, at, "air", pick([247,294,370]), .014, 4, 1.5, 5); } }
      ]
    },
    waves: {
      level:.74,
      send:.5,
      // Close to the water everything in it is clear. Back in an alcove only the low part of it comes round the corner.
      feel(send, now) {
        const { x, y } = where(), away = hypot(max(pool.x[0]-x,0,x-pool.x[1]), max(pool.y[0]-y,0,y-pool.y[1]));
        this.open.frequency.setTargetAtTime(560+2600/(1+(away/3)**2), now, .5);
      },
      build(out) {
        // The hall itself: a low, wide hush.
        layer(out, "brown", "lowpass", 210, .030, { rate:.036, depth:.25 });
        // The water that never lies still, different at each ear. Its swells take nine seconds and twenty-one, as in Wave
        // Gen, so that they never meet twice in the same way.
        const water = this.open = filter("lowpass", 1400, .5);
        water.connect(out);
        [-.75,.75].forEach((side, k) => {
          const to = aside(water, side);
          layer(to, "brown", "bandpass", 230, .062, { rate:1/(9+k*1.7), depth:.55, q:.5, speed:1-.12*k });
          layer(to, "white", "bandpass", 560+120*k, .034, { rate:1/(21-k*4), depth:.75, q:.5, speed:.9 });
          layer(to, "trickle", "lowpass", 1700, .046, { rate:1/(13+k*3), depth:.7, speed:.55+.1*k });
        });
      },
      sources: [
        // The music is far behind the water. One chord hands over to the next while both still sound.
        { every:[14,14], echo:.5, build(to) { this.lid = filter("lowpass", 760); sway(this.lid.frequency, .043, 300); this.lid.connect(to); }, event(to, at) {
          const notes = chords()[wave++%4], k = tuned();
          notes.forEach((f, i) => swell(this.lid, at+i*.55, "pad", f*k, [.0125,.0095,.008,.006,.0035][i], 5.5, 4, 8.5));
        } },
        // As one swell reaches the steps, the next is passing the middle of the pool: a long, low push on its way here.
        { cue:"lap", at:[[pool.x[0]+2,6.4],[pool.x[1]-2,5.6]], reach:6, level:.9, build(to) {
          const lid = filter("lowpass", 300, .6);
          this.push = gain(0);
          loop(noise("brown"), lid, .9);
          lid.connect(this.push).connect(to);
        }, event(to, at) {
          this.push.gain.setTargetAtTime(.115*(.7+.3*random()), at+.2, .9);
          this.push.gain.setTargetAtTime(0, at+2.5, 1.3);
        } },
        // The swell reaches the steps, heard as it is seen. It gathers, turns over on the treads and spreads, and no two are
        // of one size. Then it drains back in a long sigh, with the bubbles it left behind.
        ...[pool.x[0]+2,pool.x[1]-2].map((x, k) => ({ cue:"lap", at:[[x,.3]], reach:7, level:1, echo:.35, build(to) {
          const part = (name, lid, speed) => { const g = gain(0); loop(noise(name), lid, speed); lid.connect(g).connect(to); return g.gain; };
          this.lid = filter("lowpass", 340, .5);
          this.weight = part("brown", filter("lowpass", 230, .6), .8);
          this.wash = part("white", this.lid, .85-.1*k);
          this.foam = part("fizz", filter("lowpass", 2400, .5), .62+.1*k);
        }, event(to, at) {
          const size = .55+.45*random(), late = at+k*(.25+.35*random()), { weight, wash, foam, lid:{ frequency } } = this;
          weight.setTargetAtTime(.13*size, late, .5); weight.setTargetAtTime(0, late+1.1, .8);
          wash.setTargetAtTime(.25*size, late+.15, .55); wash.setTargetAtTime(.075*size, late+1.5, .7); wash.setTargetAtTime(0, late+3.1, 1);
          frequency.setTargetAtTime(1000+1100*size, late+.1, .5); frequency.setTargetAtTime(620, late+1.4, .8); frequency.setTargetAtTime(340, late+3.4, .6);
          foam.setTargetAtTime(.24*size, late+1.1, .4); foam.setTargetAtTime(0, late+2.4, 1.1);
        } })),
        // Water slapping under the lip of the pool, here and there along its walls: a hollow gulp and a few round bubbles.
        { every:[1.6,5.2], at:[[pool.x[0],2.6],[pool.x[1],4.4],[pool.x[0],8.6],[pool.x[1],9.6]], reach:4, level:.9, echo:.5, build() {}, event(to, at) {
          const low = 118+random()*70;
          note(to, at, low, low*1.5, .20+random()*.12, .030+random()*.022, .03);
          puff(to, at+.02, .34, .007, .35);
          for (let k = 0, n = random()*4|0; k < n; k++) { const f = 240+random()*260; note(to, at+.14+k*(.07+random()*.1), f, f*1.6, .07, .008+random()*.007, .012); }
        } },
        // A drop from the ceiling: a small round note that rises as the hole it made closes.
        ...drips.map((spot, k) => ({ cue:"drip"+k, at:[spot], reach:6, level:.8, echo:1.1, build() {}, event(to, at) {
          note(to, at, 560+60*k, 900+80*k, .10, .022, .012); note(to, at+.13, 820+50*k, 1180, .07, .008, .012);
        } })),
        // Under a fingertip, a bell: low and near at the steps, high at the far end.
        ...ringing.map((spot, k) => ({ cue:"bell"+k, at:[spot], reach:9, level:1, echo:.9, build() {}, event(to, at) {
          const f = bellsOf()[k]*tuned();
          strike(to, at, "glass", f, .050); note(to, at, 190, 300, .16, .020, .02);
        } })),
        // Seldom, one rings by itself, and another may answer.
        { every:[19,44], echo:.8, build(to) { this.left = aside(to,-.45); this.right = aside(to,.45); }, event(to, at) {
          const own = bellsOf(), k = random()*5|0;
          strike(this.left, at, "glass", own[k]*tuned(), .013);
          if (random() < .6) strike(this.right, at+.9+random()*.8, "glass", own[k+1+(random()*2|0)]*tuned(), .009);
        } },
        // The old computer hums to itself.
        { at:[[desk.x,desk.y]], reach:1.1, level:.5, build(to) { tone("sine", 60, gain(.030)).connect(to); tone("sine", 120, gain(.012)).connect(to); } }
      ]
    },
    sorting: {
      send:.3,
      build(out) {
        // A high room with a wooden floor, long after closing.
        layer(out, "brown", "lowpass", 380, .062, { rate:.03, depth:.2 });
        layer(out, "white", "bandpass", 340, .008, { rate:.05, depth:.4 });
      },
      sources: [
        { every:[7.6,9.4], echo:.4, build() {}, event(to, at) {
          const notes = lobby[card++%lobby.length];
          strike(to, at, "keys", notes[0]*2, .017);
          roll(to, at+.06, "vibes", notes.slice(1), .016, .16);
          if (random() < .75) [0,1,2].slice(0,2+random()*2|0).forEach(k => strike(to, at+3.4+k*.62, "vibes", notes[4-k%3]*(notes[4-k%3] < 300 ? 2 : 1), .014));
        } },
        // The lobby clock.
        { at:[[0,3]], reach:3.2, level:.6, every:[1,1], build() {}, event(to, at) { const f = tock++%2 ? 392 : 466; note(to, at, f, f*.8, .05, .0055, .012); } },
        // Paper squared up on the desk, and now and then a sigh from the brass.
        { at:[[3.1,.4]], reach:2.4, level:.8, every:[6,15], build() {}, event(to, at) { for (let k = 0, n = 2+random()*2|0; k < n; k++) puff(to, at+k*.24, .2, .006, .42); note(to, at+.8, 120, 92, .12, .010, .014); } },
        { every:[17,38], echo:.5, build() {}, event(to, at) { puff(to, at, 1.6, .009, .16); note(to, at+1.2, 98, 65, .22, .016, .03); } }
      ]
    }
  };
}
