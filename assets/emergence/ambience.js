// The wave room layers two locally hosted water samples over the generated ambience.
// Moving between rooms crossfades over about two seconds.
//   hall:     the rotunda. A slow open-fifth pad and, now and then, a distant chime in a long reverb.
//   aquarium: muffled deep water that swells and settles, and long, slow chords that rise and sink in it.
//   garden:   a glasshouse on a moonlit night: slow warm chords, a breath of air in the leaves, now and then
//             a nightingale, a few plucked strings and, rarely, a bamboo flute.
//   waves:    a tiled pool hall, and the one place led by its water: waves lap along the walls and run up the steps.
//   the study rooms: each made from its exhibit's own subject, in scores.js.
// Over each bed lie sources with a place of their own: the falls, a stream of
// bubbles, the wind chime. stand() tells them where the visitor is and which way
// they face, so each grows as they walk up to it and moves across as they turn.
import { airStones, falls, skeleton, jellies, outlets, pools, chimes, frogs, shore, spout, fountain, immersed } from "./places.js";
import { sorting } from "./mailroom.js";
import { spikes } from "./exhibits.js";
import { instruments } from "./instruments.js";
import { scores } from "./scores.js";
export { spaceOf } from "./scores.js";
const { random, sin, cos, PI, hypot, min, max } = Math;
const pick = list => list[random()*list.length|0];

export function createAmbience(ctx) {
  // Keep the procedural water running during download and if decoding fails.
  let splash;
  // Both recordings are bright: as they are, they run on as hiss on a phone's small speaker. This takes the treble off.
  const mellow = (frequency, to) => {
    const first = filter("lowpass", frequency, -3);
    first.connect(filter("lowpass", frequency, -3)).connect(to);
    return first;
  };
  function poolAudio(out) {
    if (!ctx.decodeAudioData) return;
    async function sample(file) {
      const response = await fetch(new URL(file, import.meta.url));
      if (!response.ok) throw new Error(file);
      return ctx.decodeAudioData(await response.arrayBuffer());
    }
    sample("./pool-touch.mp3").then(buffer => { splash = buffer; }).catch(() => {});
    sample("./pool-hall.mp3").then(buffer => {
      const water = gain(0);
      water.connect(mellow(500, out));
      loop(buffer, water);
      water.gain.setTargetAtTime(.26, ctx.currentTime, .65);
    }).catch(() => {});
  }
  function touch(to, at, rate) {
    if (!splash) return false;
    const source = ctx.createBufferSource();
    source.buffer = splash;
    source.playbackRate.value = rate;
    const level = gain(.5);
    level.connect(to);
    source.connect(mellow(800, level));
    source.start(at);
    return true;
  }

  const master = ctx.createGain();
  master.gain.value = 0;
  // One soft edge for everything: no rumble below what a speaker can play, and little of what is bright.
  const floor = ctx.createBiquadFilter(), lid = ctx.createBiquadFilter();
  floor.type = "highpass";
  floor.frequency.value = 48;
  lid.type = "lowpass";
  lid.frequency.value = 1900;
  lid.Q.value = -3;
  master.connect(floor).connect(lid).connect(ctx.destination);
  // A long tail shared by every space; each sets how much it sends. It opens softly and darkens as it dies, as a large
  // room's does: an echo that stays bright rings like a metal tank.
  const reverb = ctx.createConvolver();
  reverb.buffer = (() => {
    const rate = ctx.sampleRate, length = rate*3, b = ctx.createBuffer(2, length, rate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let last = 0;
      for (let i = 0; i < length; i++) {
        const t = i/rate, open = .30*Math.exp(-t*1.6)+.025;
        last += open*(random()*2-1-last);
        d[i] = last/Math.sqrt(open)*Math.exp(-t*1.9)*(1-i/length)*min(1, t/.045);
      }
    }
    return b;
  })();
  reverb.connect(master);
  const { noise, struck, held } = instruments(ctx);
  // Two beds may share a noise; each hears it from its own moment, so they do not move together.
  function loop(buffer, to, rate = 1) {
    const s = ctx.createBufferSource();
    s.buffer = buffer;
    s.loop = true;
    s.playbackRate.value = rate;
    s.connect(to);
    s.start(0, random()*5);
    return to;
  }
  function filter(type, frequency, q = .7) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    return f;
  }
  function gain(value) {
    const g = ctx.createGain();
    g.gain.value = value;
    return g;
  }
  // A slow sine that moves a parameter around its set value.
  function sway(param, rate, depth) {
    const o = ctx.createOscillator(), g = gain(depth);
    o.frequency.value = rate;
    o.connect(g).connect(param);
    o.start();
  }
  function tone(type, frequency, to) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = frequency;
    o.connect(to);
    o.start();
    return to;
  }
  // A way into to that stands to one side: -1 left, 1 right. Without a stereo panner it is the middle.
  function aside(to, side) {
    const p = ctx.createStereoPanner?.() ?? gain(1);
    if (p.pan) p.pan.value = side;
    p.connect(to);
    return p;
  }
  // One note of a struck or plucked instrument. bend: how far above its pitch it starts.
  function strike(to, at, name, frequency, level, bend = 0) {
    const { buffer, base } = struck(name), s = ctx.createBufferSource(), g = gain(level);
    s.buffer = buffer;
    s.playbackRate.value = frequency/base;
    if (bend) {
      s.playbackRate.setValueAtTime(frequency/base*(1+bend), at);
      s.playbackRate.linearRampToValueAtTime(frequency/base, at+.18);
    }
    s.connect(g).connect(to);
    s.start(at);
  }
  // A held note that grows out of nothing, stays and sinks back.
  function swell(to, at, name, frequency, level, rise, stay, fall) {
    const { buffer, base } = held(name), s = ctx.createBufferSource(), g = gain(0);
    s.buffer = buffer;
    s.loop = true;
    s.playbackRate.value = frequency/base;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at+rise);
    g.gain.setValueAtTime(level, at+rise+stay);
    g.gain.linearRampToValueAtTime(0, at+rise+stay+fall);
    s.connect(g).connect(to);
    s.start(at, random()*5);
    s.stop(at+rise+stay+fall+.05);
  }
  // Notes start from a silent gain. A new gain node passes everything until its first event, and a source that
  // starts within the same sample would let one through at full level: a click.
  // A short note: a sine that glides from one pitch to another under an envelope.
  function note(to, at, from, glide, length, level, attack = .014) {
    const o = ctx.createOscillator(), g = gain(0);
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(glide, at+length);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at+attack);
    g.gain.exponentialRampToValueAtTime(.0001, at+length+.05);
    o.connect(g).connect(to);
    o.start(at);
    o.stop(at+length+.08);
  }

  // Air or water that comes and goes: soft noise that swells over some seconds, opens as it grows and sinks back to
  // nothing before the next. low: how open it is at rest and at its height, in Hz. A source for a bed's list.
  function breath({ level, low = [180,520], every, rise = 1.6, stay = 1, fall = 2, side, kind = "soft", ...where }) {
    return { ...where, every, build(to) {
      this.lid = filter("lowpass", low[0], .4);
      this.over = gain(0);
      loop(noise(kind), this.lid, .8+.2*random());
      this.lid.connect(this.over).connect(side === undefined ? to : aside(to, side));
    }, event(to, at) {
      const size = .6+.4*random(), turn = at+2.2*rise+stay;
      this.over.gain.setTargetAtTime(level*size, at, rise);
      this.over.gain.setTargetAtTime(0, turn, fall);
      this.lid.frequency.setTargetAtTime(low[0]+(low[1]-low[0])*size, at, rise);
      this.lid.frequency.setTargetAtTime(low[0], turn, fall);
    } };
  }
  // Slow chords, each handing over to the next while both still sound. notes: a list of chords, low to high.
  // first: the one to open on, for a room that always opens on the same one.
  function chords({ notes, level, every = [13,13], voice = "pad", open = 800, rise = 5, stay = 3.5, fall = 8, echo = .5, first }) {
    let k = first ?? random()*notes.length|0;
    return { every, echo, build(to) {
      this.lid = filter("lowpass", open, .5);
      sway(this.lid.frequency, .041, open*.3);
      this.sides = [-.35,.35].map(side => aside(to, side));
      for (const side of this.sides) this.lid.connect(side);
    }, event(to, at) {
      notes[k++%notes.length].forEach((f, i, all) => swell(this.lid, at+i*.5, voice, f, level*(1-.55*i/all.length), rise, stay, fall));
    } };
  }

  // Breath through a gap: a burst of noise under a soft envelope, for steps and splashes.
  function puff(to, at, length, level, rate = 1) {
    const s = ctx.createBufferSource(), g = gain(0);
    s.buffer = noise("soft");
    s.loop = true;
    s.playbackRate.value = rate;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at+length*.12);
    g.gain.exponentialRampToValueAtTime(.0001, at+length);
    s.connect(g).connect(to);
    s.start(at, random()*7);
    s.stop(at+length+.02);
  }
  // One wave of water: it gathers over `rise` seconds, runs up to its height and slips away over `fall`. It is made of
  // bubbles, which quicken as it climbs and slow as it drains, so it is heard as water and not as a breath of noise.
  function wash(to, at, rise, fall, level, rate = 1) {
    const s = ctx.createBufferSource(), g = gain(0), top = at+rise;
    s.buffer = noise("water");
    s.loop = true;
    s.playbackRate.setValueAtTime(rate*.72, at);
    s.playbackRate.linearRampToValueAtTime(rate, top);
    s.playbackRate.setTargetAtTime(rate*.62, top, fall*.4);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level*.35, at+rise*.6);
    g.gain.linearRampToValueAtTime(level, top);
    g.gain.exponentialRampToValueAtTime(.0001, top+fall);
    s.connect(g).connect(to);
    s.start(at, random()*6);
    s.stop(top+fall+.02);
  }
  // A gliding call: up to a height, then down, with a softer octave above it.
  function call(to, at, from, high, end, length, level) {
    for (const [ratio, share] of [[1,1],[2.01,.22],[3.02,.07]]) {
      const o = ctx.createOscillator(), g = gain(0);
      o.frequency.setValueAtTime(from*ratio, at);
      o.frequency.exponentialRampToValueAtTime(high*ratio, at+length*.45);
      o.frequency.exponentialRampToValueAtTime(end*ratio, at+length);
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(level*share, at+length*.3);
      g.gain.exponentialRampToValueAtTime(.0001, at+length+.1);
      o.connect(g).connect(to);
      o.start(at);
      o.stop(at+length+.12);
    }
  }
  const beds = {
    hall: {
      sources: [
        // The pool in the middle of the rotunda can be heard from its six doorways, and not from the rooms.
        { at:fountain, reach:2.2, level:.04, only:-1, build(to) { loop(noise("brook"), to, .9); } },
        chords({ notes:[[110,164.8,220,261.6],[87.3,130.8,220,329.6],[98,130.8,196,329.6],[110,164.8,196,261.6]], level:.013, every:[15,15] })
      ],
      send: .55,
      build(out) {
        // An open fifth on A, each voice breathing at its own pace.
        const pad = filter("lowpass", 900);
        pad.connect(out);
        [[110,.010,.07],[164.8,.007,.053],[220,.005,.041]].forEach(([f,level,rate]) => {
          const g = gain(level);
          sway(g.gain, rate, level*.8);
          tone("sine", f, g);
          g.connect(pad);
        });
      },
      every: [14, 30],
      event(out, at) { strike(out, at, "glass", pick([261.6,293.7,329.6,392,440,523.3]), .012); }
    },
    aquarium: {
      level:.62,
      send: .3,
      // Stone halls ring; under the glass the water is close on every side and nothing does.
      feel(send, now) {
        const under = immersed(here.x, here.y);
        send.gain.setTargetAtTime(.42-.26*under, now, .4);
        this.weight.gain.setTargetAtTime(.85+.22*under, now, .4);
      },
      build(out) {
        // Deep water: brown noise under a low lid that opens and closes with the surge.
        const deep = filter("lowpass", 150), surge = gain(.026);
        sway(deep.frequency, .09, 50);
        sway(surge.gain, .06, .021);
        loop(noise("brown"), deep);
        const weight = this.weight = gain(1);
        deep.connect(surge).connect(weight).connect(out);
        // What a visitor hears when something enormous goes by: a slow push of water, felt more than heard.
        const push = filter("lowpass", 130), mass = this.mass = gain(0);
        loop(noise("brown"), push, .9);
        push.connect(mass).connect(out);
        // Every bubble shares one soft lid, built once with the bed.
        this.lid = filter("lowpass", 900);
        this.lid.connect(out);
      },
      every: [1.8, 6],
      event(out, at) {
        const lid = this.lid;
        const count = 1+random()*3|0;
        for (let k = 0; k < count; k++) {
          const f = 210+random()*300, t = at+k*(.08+random()*.15);
          note(lid, t, f, f*(1.3+random()*.3), .10+random()*.10, .007+random()*.007, .03);
        }
      },
      sources: [
        // Air rising from the stones on the bed, heard through the glass.
        { at:airStones, reach:1.7, level:.13, build(to, k) { loop(noise("brook"), to, 1.05+.08*k); } },
        // A song under the whale's skeleton. It carries a long way.
        { at:skeleton, reach:5, level:.5, every:[16, 34], build() {}, event(to, at) {
          let t = at;
          for (let k = 0, n = 2+random()*3|0; k < n; k++) {
            const low = 130+random()*80, length = 1.9+random()*2.1;
            call(to, t, low, low*(1.3+random()*.5), low*(.75+random()*.3), length, .022);
            t += length+.5+random()*.9;
          }
        } },
        // The jellies move without a sound; the gallery gives them one, slow and glassy.
        { at:jellies, reach:2.6, level:.5, every:[3.4, 8], build() {}, event(to, at) {
          const f = pick([261.6,293.7,349.2,392,440,523.3]);
          for (const [ratio, level] of [[1,.022],[2,.005]]) note(to, at, f*ratio, f*ratio*1.003, 3.8, level, 1.3);
        } },
        // Water returning to the small tanks.
        { at:outlets, reach:1.8, level:.10, build(to) { loop(noise("brook"), to, .8); } },
        // Water moving past the glass.
        breath({ level:.020, low:[130,260], every:[9,16], rise:2.4, fall:3, side:-.4 }),
        breath({ level:.016, low:[130,300], every:[11,21], rise:2.8, fall:3.4, side:.4 }),
        // The music of the deep: slow chords, and over them long glass notes that come up through the water and sink.
        chords({ notes:[[98,174.6,261.6,392],[116.5,174.6,261.6,349.2],[130.8,196,293.7,349.2],[87.3,174.6,261.6,392]], level:.022, every:[14,14], open:560 }),
        { every:[9, 15], echo:.6, build(to) { this.sides = [aside(to,-.5), aside(to,.5)]; }, event(to, at) {
          swell(this.sides[0], at, "air", pick([261.6,293.7,349.2]), .015, 4.5, 1.5, 6);
          swell(this.sides[1], at+2.2, "air", pick([349.2,392,523.3]), .008, 4, 1, 6);
        } }
      ]
    },
    garden: {
      level:.44,
      send: .4,
      build(out) {
        // The warm night itself, low and wide, so that what is above it rests on something.
        const warm = gain(.006);
        sway(warm.gain, .05, .005);
        loop(noise("brown"), warm);
        warm.connect(filter("lowpass", 170)).connect(out);
      },
      // A nightingale, a long way off among the trees.
      every: [16, 38],
      event(out, at) {
        const notes = 2+random()*2|0, base = 880+random()*260;
        let t = at;
        for (let k = 0; k < notes; k++) {
          const length = .20+random()*.18;
          note(out, t, base*(1+.04*k), base*(1.08+random()*.12), length, .0022+random()*.0014, .07);
          t += length+.14+random()*.2;
        }
      },
      sources: [
        // The four pools murmur; the falls carry over half the garden.
        { at:pools, reach:2.1, level:.12, build(to, k) { loop(noise("brook"), to, .82+.07*k); } },
        // The falls: water that pours in slow waves, heard as many small drops and never as a rush of air.
        { at:falls, reach:3.1, level:.20, build(to) {
          const pour = gain(.10);
          sway(pour.gain, .11, .05);
          sway(pour.gain, .067, .04);
          loop(noise("water"), pour, .7).connect(to);
          loop(noise("brook"), gain(.7), .7).connect(to);
        } },
        // Air in the leaves, now on one side and now on the other.
        breath({ level:.016, low:[140,300], every:[13,24], rise:2.8, fall:3.4, side:-.5 }),
        breath({ level:.013, low:[140,320], every:[17,31], rise:3, fall:3.6, side:.5 }),
        // Slow, warm chords carry the garden. Everything else is laid into them.
        chords({ notes:[[98,146.8,196,246.9,293.7],[82.4,123.5,196,246.9,329.6],[130.8,196,246.9,293.7,329.6],[110,146.8,196,246.9,329.6]], level:.018, every:[14,14] }),
        // Koi turning at the surface.
        { at:shore, reach:3, level:.8, every:[7,19], build() {}, event(to, at) {
          note(to, at, 180+random()*60, 290+random()*90, .20, .014, .04);
          if (random() < .5) note(to, at+.16, 280, 400, .13, .005, .03);
        } },
        // Three frogs take turns (fauna.js keeps their time): a low creak of five round pulses, each frog at its own pitch.
        ...frogs.map((place, k) => ({ at:[place], reach:2.6, level:.5, cue:"frog"+k, build() {}, event(to, at) {
          const g = gain(0), pitch = [330, 392, 294][k];
          g.gain.setValueAtTime(0, at);
          for (let j = 0; j < 5; j++) {
            // Each pulse sinks into the next rather than to nothing, and the whole creak swells and fades.
            const swell = .026*Math.sin((j+.5)*PI/5);
            g.gain.linearRampToValueAtTime(swell, at+j*.056+.028);
            g.gain.linearRampToValueAtTime(j < 4 ? swell*.45 : 0, at+j*.056+.056);
          }
          const o = ctx.createOscillator();
          o.frequency.setValueAtTime(pitch*.93, at);
          o.frequency.linearRampToValueAtTime(pitch, at+.12);
          o.connect(g).connect(to);
          o.start(at);
          o.stop(at+.31);
        } })),
        // The bamboo spout fills, tips and knocks, hollow, on its stone.
        { at:spout, reach:3.4, level:.9, cue:"spout", build() {}, event(to, at) {
          for (const [f, length, level] of [[165,.30,.020],[330,.16,.007]]) note(to, at, f*1.03, f, length, level, .018);
        } },
        // Glass tubes under the pavilion's eaves, stirred by the same air that moves the leaves.
        { at:chimes, reach:3.6, level:.6, every:[8, 20], echo:.5, build() {}, event(to, at) {
          let t = at;
          for (let k = 0, n = 1+random()*3|0; k < n; k++) {
            strike(to, t, "glass", pick([392,440,493.9,587.3,659.3]), .010+random()*.006);
            t += .5+random()**2*1.4;
          }
        } },
        // Someone at a koto, across the water: a few notes, and a long rest.
        { every:[13, 24], echo:.6, build(to) { this.over = aside(to,-.3); }, event(to, at) {
          const strings = [147,165,196,220,247,294,330,392,440];
          let t = at, i = 2+random()*5|0;
          for (let k = 0, n = 3+random()*4|0; k < n; k++) {
            strike(this.over, t, "koto", strings[i], .019+.007*random(), k && random() < .3 ? -.055 : .004);
            if (k === 0) strike(this.over, t+.05, "koto", strings[i > 4 ? i-5 : 0], .014);
            t += pick([.44,.44,.88,1.32]);
            i = max(0, min(8, i+pick([-2,-1,-1,1,1,2])));
          }
        } },
        // And rarely, a bamboo flute: three long breaths.
        { every:[44, 85], echo:1, build(to) { this.over = aside(to,.35); this.lid = filter("lowpass", 900); this.lid.connect(this.over); }, event(to, at) {
          let t = at;
          for (const f of pick([[440,392,294],[330,392,330],[294,440,392]])) {
            swell(this.lid, t, "bamboo", f, .012, .9, .5+random(), 1.7);
            t += 2.6+random()*.8;
          }
        } }
      ]
    }
  };
  const { later, ...rooms } = scores({ poolAudio, touch, gain, filter, loop, tone, sway, note, puff, wash, breath, chords, strike, swell, noise, aside, hour:() => here.hour ?? 0, where:() => here });
  Object.assign(beds,rooms);
  // Where the visitor stands: position, the way they face, the room, and how closely something huge is passing.
  let here = { x:0, y:0, angle:0, room:-1, mass:0 }, walked = 0;
  // How loud a source is from here, and how far to one side.
  function place({ spot:[x,y], reach, only }) {
    const dx = x-here.x, dy = y-here.y, d = hypot(dx,dy);
    if (only !== undefined && only !== here.room) return [0, 0];
    const side = d < 1e-3 ? 0 : (dx*cos(here.angle)-dy*sin(here.angle))/d;
    return [1/(1+(d/reach)**2), side*.8*min(1, d/1.2)];
  }
  function settle(bed, soon) {
    const now = ctx.currentTime;
    for (const v of bed.voices) {
      if (!v.spot) continue;
      const [near, side] = place(v);
      v.gain.gain.setTargetAtTime(near*v.level, now, soon);
      v.pan?.pan.setTargetAtTime(side, now, soon);
    }
    bed.mass?.gain.setTargetAtTime(.10*here.mass, now, .9);
    bed.feel?.(bed.wet, now);
  }
  // What a sole meets: stone rings a little, a boardwalk knocks, and both are quiet.
  const steps = {
    stone(to, at) { note(to, at, 132, 88, .08, .016, .012); puff(to, at, .09, .0055, .6); },
    wood(to, at) { note(to, at, 168, 112, .10, .018, .012); note(to, at, 300, 240, .06, .004, .012); puff(to, at, .08, .0035, .5); }
  };
  // Regular phrases enter one second into the crossfade, including after a long absence.
  // Keep irregular sounds scattered so the whole room doesn't call at once.
  const firstBeat = ([low, high], spatial) => low === high ? 1 : (spatial ? high : low)*random();
  function ready(name) {
    const bed = beds[name];
    if (!bed.gain) {
      bed.gain = gain(0);
      // What a voice sends to the reverb over and above the bed's own share.
      bed.echo = gain(0);
      bed.wet = gain(bed.send);
      bed.gain.connect(bed.wet);
      bed.build(bed.gain);
      // A source is built once for every place it has. One without a place is the room's music: it is heard the same
      // from everywhere. Browsers without a stereo panner hear all of it in the middle.
      bed.voices = (bed.sources || []).flatMap(source => (source.at || [undefined]).map((spot, k) => {
        const g = gain(spot ? 0 : source.level ?? 1), pan = spot && ctx.createStereoPanner?.();
        (pan ? (g.connect(pan), pan) : g).connect(bed.gain);
        if (source.echo) g.connect(gain(source.echo)).connect(bed.echo);
        source.build(g, k);
        return { ...source, spot, gain:g, pan, next: source.every && ctx.currentTime+firstBeat(source.every, spot) };
      }));
      settle(bed, .05);
      bed.next = bed.every && ctx.currentTime+bed.every[0]*random();
    }
    return bed;
  }
  // A bed that has faded out is unplugged, so its loops cost nothing until the visitor is back.
  function plug(bed) {
    clearTimeout(bed.idle);
    if (bed.live) return;
    bed.live = true;
    bed.gain.connect(master);
    bed.wet.connect(reverb);
    bed.echo.connect(reverb);
  }
  function unplug(bed) {
    clearTimeout(bed.idle);
    bed.idle = setTimeout(() => {
      bed.live = false;
      bed.gain.disconnect(master);
      bed.wet.disconnect();
      bed.echo.disconnect();
    }, 5000);
  }
  let current, timer, hush, playing = false;
  // Events are scheduled a moment ahead from a coarse timer, on the audio clock.
  function tick() {
    const bed = beds[current], now = ctx.currentTime;
    if (!bed?.gain) return;
    for (const v of [bed, ...bed.voices]) {
      if (!v.every) continue;
      // A bed returned to after a while starts afresh rather than catching up.
      if (v.next < now-1) v.next = now+firstBeat(v.every, v.spot);
      while (v.next < now+.5) {
        v.event(v.gain, max(v.next, now+.02));
        v.next += v.every[0]+random()*(v.every[1]-v.every[0]);
      }
    }
  }
  const awake = () => playing && !document.hidden && beds[current]?.gain;
  // The visitor has moved or turned. on is what they walk on.
  function stand(x, y, angle, room, mass = 0, on = "stone", hour = 0) {
    const step = room === here.room ? hypot(x-here.x, y-here.y) : 0;
    here = { x, y, angle, room, mass, hour };
    if (!awake()) return;
    settle(beds[current], .12);
    // A stride is about seventy centimetres. A leap is a cut to another place, not a step.
    walked = step > 1.5 ? 0 : walked+step;
    if (walked > .72) { walked = 0; steps[on](beds[current].gain, ctx.currentTime+.01); }
  }
  // Something the visitor can see has made its sound.
  // What a visitor's own hands do at the review desk: a stamp coming down on paper, and a sheet turned over.
  const hands = {
    stamp(to, at) { note(to, at, 150, 86, .15, .026, .014); puff(to, at, .09, .005, .5); },
    sheet(to, at) { puff(to, at, .20, .0045, .6); }
  };
  function cue(name) {
    if (awake() && Object.hasOwn(hands,name)) return hands[name](beds[current].gain, ctx.currentTime+.01);
    if (awake()) for (const v of beds[current].voices) if (v.cue === name) v.event(v.gain, ctx.currentTime+.01);
  }
  function scene(name) {
    beds[name] ??= later[name]?.();
    if (!beds[name] || name === current) return;
    current = name;
    const now = ctx.currentTime;
    settle(ready(name), .05);
    plug(beds[name]);
    for (const [key, bed] of Object.entries(beds)) if (bed.live) {
      const level = key === name ? bed.level ?? 1 : 0;
      bed.gain.gain.setTargetAtTime(level, now, key === "waves" && level ? .12 : .6);
      bed.echo.gain.setTargetAtTime(level, now, key === "waves" && level ? .12 : .6);
      if (!level) unplug(bed);
    }
  }
  // What each study room's exhibit sounds like as it sets off, laid over the room's own bed.
  const marks = [
    // Two voices in unison until one drifts away from the other.
    (out, t) => { for (const end of [330, 415]) { note(out, t, 330, 330, 3.5, .009, .5); note(out, t+3.4, 330, end, 5, .009, .5); } },
    // Engines opening up, a long way off.
    (out, t) => { note(out, t, 82, 123, 7, .017, 2.6); note(out, t, 123, 185, 7, .009, 3); },
    // One burst, at the pace its spikes climb the fibers.
    (out, t) => { for (const at of spikes.filter(at => at < 4)) note(out, t+at, 196, 294, .26, .016, .03); },
    // The group arriving: two swells, the second higher.
    (out, t) => { note(out, t+1, 82, 98, 5, .019, 2.2); note(out, t+5, 98, 123, 5, .019, 2.2); },
    // A turn that widens, then falls back to where it began.
    (out, t) => { [220,247,277,330,370,440,220].forEach((f, k) => note(out, t+k*.55, f, f, 1.6, .014, .05)); },
    // Many small steps, then an even climb.
    (out, t) => {
      for (let k = 0; k < 14; k++) note(out, t+k*.13, 294+random()*300|0, 294+random()*300|0, .14, .007, .02);
      [247,294,330,370,440,494].forEach((f, k) => note(out, t+2+k*.2, f, f, .8, .010, .03));
    }
  ];
  // Letters: a soft tap at the gate for each, and a small bell on the desk when one needs a person.
  marks[8] = (out, t) => {
    for (let k = 0; k < 24; k++) { const f = 392+50*(k*5%7); note(out, t+1.5+k*.36, f, f*.86, .12, .009, .014); }
    for (const [f, level] of [[784, .009], [1176, .004]]) note(out, t+sorting.person, f, f, 2.4, level, .02);
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) ctx.suspend();
    else if (playing) ctx.resume();
  });
  return {
    play(name) {
      playing = true;
      clearTimeout(hush);
      scene(name);
      // A hidden tab stays silent; the visibility handler resumes on return.
      if (document.hidden) ctx.suspend();
      else ctx.resume();
      master.gain.setTargetAtTime(1, ctx.currentTime, name === "waves" ? .06 : 1.1);
      clearInterval(timer);
      timer = setInterval(tick, 250);
    },
    scene,
    stand,
    cue,
    mark(room) { if (awake()) marks[room]?.(beds[current].gain, ctx.currentTime+.03); },
    stop() {
      playing = false;
      clearInterval(timer);
      master.gain.setTargetAtTime(0, ctx.currentTime, .15);
      // Only the latest stop suspends, once its own fade has run.
      clearTimeout(hush);
      hush = setTimeout(() => { if (!playing) ctx.suspend(); }, 700);
    }
  };
}
