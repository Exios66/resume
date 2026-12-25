// Generated ambience for the museum. Nothing is recorded or downloaded, and
// nothing plays until the visitor presses Sound. Every space has its own bed:
// its own air, and its own music. Moving between them crossfades over about two seconds.
//   hall:     the rotunda. Soft room tone, a slow open-fifth pad and, now and
//             then, a distant chime in a long reverb.
//   aquarium: muffled deep water that swells and settles, the low hum of the
//             life-support pumps, and long glass notes that rise and sink in it.
//   garden:   a glasshouse on a moonlit night: warm air under the roof, far-off
//             crickets, now and then a nightingale, a few plucked strings and, rarely, a bamboo flute.
//   waves:    a tiled pool hall. Swells cross the water, turn over on the steps and drain back; drops, slaps and, far behind, slow chords.
//   the study rooms: each made from its exhibit's own subject, in scores.js.
// It is there to be under the pictures, never over them. Every space sits near the same quiet level, nothing the
// visitor walks up to is much louder than its bed, nothing starts abruptly, and little lies between 2 and 5 kHz, where
// the ear tires first. test_museum_sound_stays_gentle in tests/browser/test_browser.py holds each of these to a number.
// Over each bed lie sources with a place of their own: the falls, a stream of
// bubbles, the wind chime. stand() tells them where the visitor is and which way
// they face, so each grows as they walk up to it and moves across as they turn.
import { airStones, falls, skeleton, jellies, outlets, pools, chimes, frogs, shore, spout, fountain, immersed } from "./places.js?v=3e5dd04de5";
import { sorting } from "./mailroom.js?v=9912c6b08e";
import { instruments } from "./instruments.js?v=0d90e559fe";
import { scores } from "./scores.js?v=929267308b";
export { spaceOf } from "./scores.js?v=929267308b";
const { random, sin, cos, PI, hypot, min, max } = Math;
const pick = list => list[random()*list.length|0];

export function createAmbience(ctx) {
  const master = ctx.createGain();
  master.gain.value = 0;
  // One soft edge for everything: no rumble below what a speaker can play, and less of what is bright.
  const floor = ctx.createBiquadFilter(), lid = ctx.createBiquadFilter();
  floor.type = "highpass";
  floor.frequency.value = 48;
  lid.type = "highshelf";
  lid.frequency.value = 2600;
  lid.gain.value = -7;
  master.connect(floor).connect(lid).connect(ctx.destination);
  // A long, dark tail shared by every space; each sets how much it sends.
  const reverb = ctx.createConvolver();
  reverb.buffer = (() => {
    const rate = ctx.sampleRate, length = rate*3, b = ctx.createBuffer(2, length, rate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < length; i++) d[i] = (random()*2-1)*Math.exp(-i/rate*2.2)*(1-.6*i/length);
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

  // Breath through a gap: a burst of noise under a soft envelope, for steps and splashes.
  function puff(to, at, length, level, rate = 1) {
    const s = ctx.createBufferSource(), g = gain(0);
    s.buffer = noise("white");
    s.loop = true;
    s.playbackRate.value = rate;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at+length*.12);
    g.gain.exponentialRampToValueAtTime(.0001, at+length);
    s.connect(g).connect(to);
    s.start(at, random()*7);
    s.stop(at+length+.02);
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
      // The pool in the middle of the rotunda can be heard from its six doorways, and not from the rooms.
      sources: [{ at:fountain, reach:2.2, level:.075, only:-1, build(to) {
        const pool = filter("bandpass", 1150, .9);
        loop(noise("trickle"), pool, .8);
        pool.connect(to);
      } }],
      send: .55,
      build(out) {
        const room = gain(.05);
        loop(noise("brown"), room);
        room.connect(filter("lowpass", 320)).connect(out);
        // An open fifth on A, each voice breathing at its own pace.
        const pad = filter("lowpass", 900);
        pad.connect(out);
        [[110,.011,.07],[164.8,.008,.053],[220,.005,.041]].forEach(([f,level,rate]) => {
          const g = gain(level);
          sway(g.gain, rate, level*.8);
          tone("sine", f, g);
          g.connect(pad);
        });
      },
      every: [14, 30],
      event(out, at) {
        const f = [261.6,293.7,329.6,392,440][random()*5|0]*(random() < .5 ? 1 : 2);
        for (const [ratio, level] of [[1,.015],[2.76,.004],[5.4,.001]]) note(out, at, f*ratio, f*ratio*.999, 4.5/ratio, level, .03);
      }
    },
    aquarium: {
      send: .2,
      // Stone halls ring; under the glass the water is close on every side and nothing does.
      feel(send, now) {
        const under = immersed(here.x, here.y);
        send.gain.setTargetAtTime(.42-.32*under, now, .4);
        this.weight.gain.setTargetAtTime(.85+.22*under, now, .4);
      },
      build(out) {
        // Deep water: brown noise under a low lid that opens and closes with the surge.
        const deep = filter("lowpass", 240), surge = gain(.105);
        sway(deep.frequency, .09, 90);
        sway(surge.gain, .06, .035);
        loop(noise("brown"), deep);
        const weight = this.weight = gain(1);
        deep.connect(surge).connect(weight).connect(out);
        // Water moving past the glass.
        const flow = filter("bandpass", 520, .8), wash = gain(.021);
        sway(wash.gain, .13, .008);
        loop(noise("white"), flow);
        flow.connect(wash).connect(out);
        // The pumps: a quiet hum with its second harmonic.
        const hum = gain(.006);
        tone("sine", 55, hum);
        const second = gain(.0025);
        tone("sine", 110.4, second);
        second.connect(hum);
        hum.connect(out);
        // What a visitor hears when something enormous goes by: a slow push of water, felt more than heard.
        const push = filter("lowpass", 130), mass = this.mass = gain(0);
        loop(noise("brown"), push, .9);
        push.connect(mass).connect(out);
        // Every bubble shares one soft lid, built once with the bed.
        this.lid = filter("lowpass", 1500);
        this.lid.connect(out);
      },
      every: [1.2, 5],
      event(out, at) {
        const lid = this.lid;
        const count = 1+random()*4|0;
        for (let k = 0; k < count; k++) {
          const f = 260+random()*520, t = at+k*(.05+random()*.11);
          note(lid, t, f, f*(1.5+random()*.5), .07+random()*.08, .012+random()*.012);
        }
      },
      sources: [
        // Air rising from the stones on the bed, heard through the glass.
        { at:airStones, reach:1.7, level:.16, build(to, k) {
          const lid = filter("lowpass", 1100);
          loop(noise("fizz"), lid, .82+.07*k);
          lid.connect(to);
        } },
        // A song under the whale's skeleton. It carries a long way.
        { at:skeleton, reach:5, level:.5, every:[16, 34], build() {}, event(to, at) {
          let t = at;
          for (let k = 0, n = 2+random()*3|0; k < n; k++) {
            const low = 130+random()*80, length = 1.9+random()*2.1;
            call(to, t, low, low*(1.3+random()*.5), low*(.75+random()*.3), length, .030);
            t += length+.5+random()*.9;
          }
        } },
        // The jellies move without a sound; the gallery gives them one, slow and glassy.
        { at:jellies, reach:2.6, level:.5, every:[2.4, 6], build() {}, event(to, at) {
          const f = [392,440,523.3,587.3,659.3,784][random()*6|0];
          for (const [ratio, level] of [[1,.03],[2,.011],[3.01,.004]]) note(to, at, f*ratio, f*ratio*1.003, 3.6, level, 1.2);
        } },
        // Water returning to the small tanks.
        { at:outlets, reach:1.8, level:.22, build(to) {
          const pipe = filter("bandpass", 900, 1.4);
          loop(noise("trickle"), pipe, .7);
          pipe.connect(to);
        } },
        // The music of the deep: long glass notes, one or two at a time, that come up through the water and sink.
        { every:[7, 12], echo:.6, build(to) { this.sides = [aside(to,-.5), aside(to,.5)]; }, event(to, at) {
          swell(this.sides[0], at, "air", pick([174.6,220,261.6]), .036, 4.5, 1.5, 6);
          swell(this.sides[1], at+2.2, "air", pick([329.6,392,440,493.9]), .017, 4, 1, 6);
        } }
      ]
    },
    garden: {
      // Lighter sounds than the halls', lifted a little so that the garden is no quieter to walk into.
      level: 1.45,
      send: .32,
      build(out) {
        // Air under the glass roof.
        const air = filter("bandpass", 600, .5), breeze = gain(.034);
        sway(breeze.gain, .11, .012);
        loop(noise("white"), air);
        air.connect(breeze).connect(out);
        // The warm night itself, low and wide, so that what is above it rests on something.
        const warm = gain(.019);
        sway(warm.gain, .05, .006);
        loop(noise("brown"), warm);
        warm.connect(filter("lowpass", 360)).connect(out);
        const field = filter("lowpass", 2600), night = gain(.019);
        sway(night.gain, .037, .009);
        loop(noise("crickets"), field);
        field.connect(night).connect(out);
      },
      // A nightingale, somewhere above.
      every: [7, 19],
      event(out, at) {
        const notes = 2+random()*3|0, base = 1350+random()*650;
        let t = at;
        for (let k = 0; k < notes; k++) {
          const length = .10+random()*.14;
          note(out, t, base*(1+.05*k), base*(1.12+random()*.2), length, .008+random()*.006, .03);
          t += length+.07+random()*.13;
        }
      },
      sources: [
        // The four pools murmur; the falls carry over half the garden.
        { at:pools, reach:2.1, level:.30, build(to, k) {
          const pool = filter("bandpass", 980+120*k, .9);
          loop(noise("trickle"), pool, .82+.06*k);
          pool.connect(to);
        } },
        { at:falls, reach:3.1, level:.16, build(to) {
          const body = filter("bandpass", 460, .5), spray = filter("bandpass", 1900, .6), fine = gain(.05);
          const rush = noise("white");
          const drop = gain(.36);
          sway(drop.gain, .23, .05);
          loop(rush, body, .7);
          body.connect(drop).connect(to);
          loop(rush, spray);
          spray.connect(fine).connect(to);
          const stones = filter("lowpass", 1400), splash = gain(.55);
          loop(noise("trickle"), stones, .55);
          stones.connect(splash).connect(to);
        } },
        // Koi turning at the surface.
        { at:shore, reach:3, level:.8, every:[4, 13], build() {}, event(to, at) {
          note(to, at, 200+random()*70, 380+random()*140, .16, .030, .02);
          if (random() < .5) note(to, at+.13, 340, 560, .10, .010, .02);
          puff(to, at+.02, .26, .006, .5);
        } },
        // Three frogs take turns (fauna.js keeps their time): a low creak of nine quick pulses, each frog at its own pitch.
        ...frogs.map((place, k) => ({ at:[place], reach:2.6, level:.5, cue:"frog"+k, build() {}, event(to, at) {
          const g = gain(0), pitch = [840, 950, 750][k];
          g.gain.setValueAtTime(0, at);
          for (let j = 0; j < 9; j++) {
            // Each pulse sinks into the next rather than to nothing, and the whole creak swells and fades.
            const swell = .05*Math.sin((j+.5)*PI/9);
            g.gain.linearRampToValueAtTime(swell, at+j*.028+.014);
            g.gain.linearRampToValueAtTime(j < 8 ? swell*.3 : 0, at+j*.028+.028);
          }
          for (const [ratio, share] of [[1,1],[2.02,.25]]) {
            const o = ctx.createOscillator(), part = gain(share);
            o.frequency.setValueAtTime(pitch*ratio*.93, at);
            o.frequency.linearRampToValueAtTime(pitch*ratio, at+.11);
            o.connect(part).connect(g);
            o.start(at);
            o.stop(at+.28);
          }
          g.connect(to);
        } })),
        // The bamboo spout fills, tips and knocks, hollow, on its stone.
        { at:spout, reach:3.4, level:.9, cue:"spout", build() {}, event(to, at) {
          for (const [f, length, level] of [[165,.26,.028],[440,.13,.014],[830,.07,.004]]) note(to, at, f*1.04, f, length, level, .01);
          puff(to, at, .6, .006, .4);
        } },
        // Glass tubes under the pavilion's eaves, stirred by the same air that moves the leaves.
        { at:chimes, reach:3.6, level:.6, every:[5, 15], build() {}, event(to, at) {
          let t = at;
          for (let k = 0, n = 1+random()*5|0; k < n; k++) {
            const f = [587.3,659.3,784,880,1046.5][random()*5|0], level = .015+random()*.013;
            for (const [ratio, share] of [[1,1],[2.74,.16]]) note(to, t, f*ratio, f*ratio*.9995, 3/ratio, level*share, .02);
            t += .22+random()**2*.9;
          }
        } },
        // Someone at a koto, across the water: a few notes, and a long rest.
        { every:[11, 20], echo:.5, build(to) { this.over = aside(to,-.3); }, event(to, at) {
          const strings = [147,165,196,220,247,294,330,392,440];
          let t = at, i = 2+random()*5|0;
          for (let k = 0, n = 3+random()*4|0; k < n; k++) {
            strike(this.over, t, "koto", strings[i], .032+.012*random(), k && random() < .3 ? -.055 : .004);
            if (k === 0) strike(this.over, t+.05, "koto", strings[i > 4 ? i-5 : 0], .022);
            t += pick([.34,.34,.68,1.02]);
            i = max(0, min(8, i+pick([-2,-1,-1,1,1,2])));
          }
        } },
        // And rarely, a bamboo flute: three long breaths.
        { every:[44, 85], echo:1, build(to) { this.over = aside(to,.35); this.lid = filter("lowpass", 1300); this.lid.connect(this.over); }, event(to, at) {
          let t = at;
          for (const f of pick([[440,392,294],[330,392,330],[294,440,392]])) {
            swell(this.lid, t, "bamboo", f, .020, .7, .5+random(), 1.5);
            t += 2.4+random()*.8;
          }
        } }
      ]
    },
    ...scores({ gain, filter, loop, tone, sway, note, puff, strike, swell, noise, aside, hour:() => here.hour ?? 0, where:() => here })
  };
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
        return { ...source, spot, gain:g, pan, next: source.every && ctx.currentTime+(source.every[0] === source.every[1] ? 1 : source.every[spot ? 1 : 0]*random()) };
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
      if (v.next < now-1) v.next = now+v.every[0]*random();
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
  function cue(name) {
    if (awake()) for (const v of beds[current].voices) if (v.cue === name) v.event(v.gain, ctx.currentTime+.01);
  }
  function scene(name) {
    if (!beds[name] || name === current) return;
    current = name;
    const now = ctx.currentTime;
    settle(ready(name), .05);
    plug(beds[name]);
    for (const [key, bed] of Object.entries(beds)) if (bed.live) {
      const level = key === name ? bed.level ?? 1 : 0;
      bed.gain.gain.setTargetAtTime(level, now, .6);
      bed.echo.gain.setTargetAtTime(level, now, .6);
      if (!level) unplug(bed);
    }
  }
  // What each study room's exhibit sounds like as it sets off, laid over the room's own bed.
  const marks = [
    // Two voices in unison until one drifts away from the other.
    (out, t) => { for (const end of [330, 415]) { note(out, t, 330, 330, 3.5, .009, .5); note(out, t+3.4, 330, end, 5, .009, .5); } },
    // Engines opening up, a long way off.
    (out, t) => { note(out, t, 82, 123, 7, .017, 2.6); note(out, t, 123, 185, 7, .009, 3); },
    // Six spikes at the pace they climb the fibers.
    (out, t) => { for (let k = 0; k < 6; k++) note(out, t+k*.42, 196, 294, .26, .016, .03); },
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
      master.gain.setTargetAtTime(1.8, ctx.currentTime, .4);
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
