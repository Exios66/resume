// Generated ambience for the museum. Nothing is recorded or downloaded, and
// nothing plays until the visitor presses Sound. Each kind of space has its own
// bed of sound; moving between them crossfades over about two seconds.
//   hall:     the rotunda and project rooms. Soft room tone, a slow open-fifth
//             pad and, now and then, a distant chime in a long reverb.
//   aquarium: muffled deep water that swells and settles, and the low hum of
//             the life-support pumps.
//   garden:   a glasshouse on a moonlit night: air under the roof, crickets,
//             and now and then a nightingale.
// Over each bed lie sources with a place of their own: the falls, a stream of
// bubbles, the wind chime. stand() tells them where the visitor is and which way
// they face, so each grows as they walk up to it and moves across as they turn.
import { airStones, falls, skeleton, jellies, outlets, pools, chimes, frogs, shore, spout, fountain, immersed } from "./places.js?v=9f88baea87";
import { sorting } from "./mailroom.js?v=fc7f9c51ac";
const { random, sin, cos, PI, hypot, min, max } = Math;

// A stereo buffer whose end runs smoothly into its start, so it can loop.
function seamless(ctx, seconds, fill) {
  const rate = ctx.sampleRate, length = Math.round(rate*seconds), fade = Math.round(rate*.5);
  const out = ctx.createBuffer(2, length, rate);
  for (let c = 0; c < 2; c++) {
    const data = new Float32Array(length+fade);
    fill(data, rate);
    for (let i = 0; i < fade; i++) data[i] = data[i]*i/fade + data[length+i]*(1-i/fade);
    out.copyToChannel(data.subarray(0, length), c);
  }
  return out;
}
const brown = data => {
  let last = 0;
  for (let i = 0; i < data.length; i++) data[i] = 3.5*(last = (last+.02*(random()*2-1))/1.02);
};
const white = data => { for (let i = 0; i < data.length; i++) data[i] = random()*2-1; };
// Water over stones: short bright grains of noise scattered at random.
const trickle = (data, rate) => {
  for (let g = 0; g < data.length/rate*110; g++) {
    const at = random()*data.length|0, span = rate*(.003+random()*.01)|0, level = .15+random()*.85;
    for (let i = 0; i < span && at+i < data.length; i++) data[at+i] += (random()*2-1)*level*sin(PI*i/span);
  }
};

// A stream of bubbles. Each rings like a small bell that rises as the bubble shrinks its neck and lets go.
const fizz = (data, rate) => {
  for (let b = 0; b < data.length/rate*34; b++) {
    const at = random()*data.length|0, f = 380+random()**2*1900, span = rate*(.018+26/f*(.5+random()))|0, level = (.25+random()*.75)*420/(f+260);
    let phase = 0;
    for (let i = 0; i < span && at+i < data.length; i++) {
      const u = i/span;
      phase += 2*PI*f*(1+.55*u*u)/rate;
      data[at+i] += sin(phase)*level*(1-u)**2*min(1, i/40);
    }
  }
};
// Crickets: three voices, each a run of short pulses, then a rest. The loop is long enough to hide its return.
const crickets = (data, rate) => {
  for (const [f, pulse, run, rest, level] of [[4150,.031,3,.42,.5],[4420,.027,4,.61,.34],[3890,.036,3,.95,.26]]) {
    for (let t = random()*rest; t < data.length/rate; t += run*pulse+rest*(.85+random()*.3)) for (let k = 0; k < run; k++) {
      const at = (t+k*pulse)*rate|0, span = pulse*.62*rate|0;
      for (let i = 0; i < span && at+i < data.length; i++) data[at+i] += sin(2*PI*f*i/rate)*level*sin(PI*i/span)**2;
    }
  }
};

export function createAmbience(ctx) {
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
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
  function loop(buffer, to, rate = 1) {
    const s = ctx.createBufferSource();
    s.buffer = buffer;
    s.loop = true;
    s.playbackRate.value = rate;
    s.connect(to);
    s.start();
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
  }
  // Notes start from a silent gain. A new gain node passes everything until its first event, and a source that
  // starts within the same sample would let one through at full level: a click.
  // A short note: a sine that glides from one pitch to another under an envelope.
  function note(to, at, from, glide, length, level, attack = .006) {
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
  let hiss;
  function puff(to, at, length, level, rate = 1) {
    hiss ??= seamless(ctx, 1.5, white);
    const s = ctx.createBufferSource(), g = gain(0);
    s.buffer = hiss;
    s.playbackRate.value = rate;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at+length*.12);
    g.gain.exponentialRampToValueAtTime(.0001, at+length);
    s.connect(g).connect(to);
    s.start(at, random());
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
      sources: [{ at:fountain, reach:2.2, level:.055, only:-1, build(to) {
        const pool = filter("bandpass", 1900, 1.1);
        loop(seamless(ctx, 5, trickle), pool, .8);
        pool.connect(to);
      } }],
      send: .55,
      build(out) {
        const room = gain(.05);
        loop(seamless(ctx, 9, brown), room);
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
        for (const [ratio, level] of [[1,.02],[2.76,.007],[5.4,.0025]]) note(out, at, f*ratio, f*ratio*.999, 4.5/ratio, level, .01);
      }
    },
    aquarium: {
      send: .2,
      // Stone halls ring; under the glass the water is close on every side and nothing does.
      feel(send, now) {
        const under = immersed(here.x, here.y);
        send.gain.setTargetAtTime(.42-.32*under, now, .4);
        this.weight.gain.setTargetAtTime(.75+.75*under, now, .4);
      },
      build(out) {
        // Deep water: brown noise under a low lid that opens and closes with the surge.
        const deep = filter("lowpass", 240), surge = gain(.125);
        sway(deep.frequency, .09, 90);
        sway(surge.gain, .06, .05);
        loop(seamless(ctx, 11, brown), deep);
        const weight = this.weight = gain(1);
        deep.connect(surge).connect(weight).connect(out);
        // Water moving past the glass.
        const flow = filter("bandpass", 520, .8), wash = gain(.021);
        sway(wash.gain, .13, .008);
        loop(seamless(ctx, 7, white), flow);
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
        loop(seamless(ctx, 8, brown), push);
        push.connect(mass).connect(out);
        // Every bubble shares one soft lid, built once with the bed.
        this.lid = filter("lowpass", 2400);
        this.lid.connect(out);
      },
      every: [1.2, 5],
      event(out, at) {
        const lid = this.lid;
        const count = 1+random()*4|0;
        for (let k = 0; k < count; k++) {
          const f = 260+random()*520, t = at+k*(.05+random()*.11);
          note(lid, t, f, f*(1.8+random()*.8), .05+random()*.07, .018+random()*.02);
        }
      },
      sources: [
        // Air rising from the stones on the bed, heard through the glass.
        { at:airStones, reach:1.7, level:.30, build(to, k) {
          const lid = filter("lowpass", 1500);
          this.air ??= seamless(ctx, 7, fizz);
          loop(this.air, lid, .82+.07*k);
          lid.connect(to);
        } },
        // A song under the whale's skeleton. It carries a long way.
        { at:skeleton, reach:5, level:.5, every:[16, 34], build() {}, event(to, at) {
          let t = at;
          for (let k = 0, n = 2+random()*3|0; k < n; k++) {
            const low = 130+random()*90, length = 1.3+random()*1.9;
            call(to, t, low, low*(1.5+random()*.9), low*(.7+random()*.4), length, .045);
            t += length+.25+random()*.7;
          }
        } },
        // The jellies move without a sound; the gallery gives them one, slow and glassy.
        { at:jellies, reach:2.6, level:.5, every:[2.4, 6], build() {}, event(to, at) {
          const f = [523.3,587.3,659.3,784,880,1046.5][random()*6|0];
          for (const [ratio, level] of [[1,.03],[2,.011],[3.01,.004]]) note(to, at, f*ratio, f*ratio*1.003, 3.6, level, 1.1);
        } },
        // Water returning to the small tanks.
        { at:outlets, reach:1.8, level:.22, build(to) {
          const pipe = filter("bandpass", 1250, 1.6);
          this.pour ??= seamless(ctx, 5, trickle);
          loop(this.pour, pipe, .7);
          pipe.connect(to);
        } }
      ]
    },
    garden: {
      send: .32,
      build(out) {
        // Air under the glass roof.
        const air = filter("bandpass", 620, .5), breeze = gain(.026);
        sway(breeze.gain, .11, .016);
        loop(seamless(ctx, 9, white), air);
        air.connect(breeze).connect(out);
        const field = filter("bandpass", 4300, 2.2), night = gain(.05);
        sway(night.gain, .037, .022);
        loop(seamless(ctx, 13, crickets), field);
        field.connect(night).connect(out);
      },
      // A nightingale, somewhere above.
      every: [7, 19],
      event(out, at) {
        const notes = 2+random()*4|0, base = 2100+random()*1300;
        let t = at;
        for (let k = 0; k < notes; k++) {
          const length = .05+random()*.09;
          note(out, t, base*(1+.08*k), base*(1.2+random()*.35), length, .006+random()*.006, .01);
          t += length+.04+random()*.09;
        }
      },
      sources: [
        // The four pools murmur; the falls carry over half the garden.
        { at:pools, reach:2.1, level:.42, build(to, k) {
          const pool = filter("bandpass", 2300+260*k, 1.4);
          this.run ??= seamless(ctx, 6, trickle);
          loop(this.run, pool, .82+.06*k);
          pool.connect(to);
        } },
        { at:falls, reach:3.1, level:.26, build(to) {
          const body = filter("bandpass", 720, .5), spray = filter("highpass", 2600), fine = gain(.045);
          const rush = seamless(ctx, 7, white);
          const drop = gain(.34);
          sway(drop.gain, .23, .07);
          loop(rush, body, .7);
          body.connect(drop).connect(to);
          loop(rush, spray);
          spray.connect(fine).connect(to);
          loop(seamless(ctx, 6, trickle), to, .55);
        } },
        // Koi turning at the surface.
        { at:shore, reach:3, level:.8, every:[4, 13], build() {}, event(to, at) {
          note(to, at, 210+random()*90, 520+random()*260, .10, .06, .004);
          if (random() < .5) note(to, at+.09, 380, 820, .06, .018, .004);
          puff(to, at+.02, .16, .010, .7);
        } },
        // Three frogs take turns (fauna.js keeps their time): a creak of nine quick pulses, each frog at its own pitch.
        ...frogs.map((place, k) => ({ at:[place], reach:2.6, level:.5, cue:"frog"+k, build() {}, event(to, at) {
          const g = gain(0), pitch = [1720, 1960, 1540][k];
          for (let j = 0; j < 9; j++) {
            g.gain.setValueAtTime(.0001, at+j*.021);
            g.gain.linearRampToValueAtTime(.085*Math.sin((j+1.5)*.29), at+j*.021+.005);
            g.gain.linearRampToValueAtTime(.0001, at+j*.021+.017);
          }
          for (const [ratio, share] of [[1,1],[2.02,.55]]) {
            const o = ctx.createOscillator(), part = gain(share);
            o.frequency.setValueAtTime(pitch*ratio*.93, at);
            o.frequency.linearRampToValueAtTime(pitch*ratio, at+.08);
            o.connect(part).connect(g);
            o.start(at);
            o.stop(at+.21);
          }
          g.connect(to);
        } })),
        // The bamboo spout fills, tips and knocks on its stone.
        { at:spout, reach:3.4, level:.9, cue:"spout", build() {}, event(to, at) {
          for (const [f, length, level] of [[196,.16,.07],[612,.07,.05],[1190,.035,.022]]) note(to, at, f*1.06, f, length, level, .001);
          puff(to, at-.0, .5, .012, .6);
        } },
        // Glass tubes under the pavilion's eaves, stirred by the same air that moves the leaves.
        { at:chimes, reach:3.6, level:.6, every:[5, 15], build() {}, event(to, at) {
          let t = at;
          for (let k = 0, n = 1+random()*5|0; k < n; k++) {
            const f = [1318.5,1568,1760,2093,2349.3][random()*5|0], level = .024+random()*.024;
            for (const [ratio, share] of [[1,1],[2.74,.35],[5.36,.12]]) note(to, t, f*ratio, f*ratio*.9995, 2.2/ratio, level*share, .002);
            t += .09+random()**2*.8;
          }
        } }
      ]
    }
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
      const [near, side] = place(v);
      v.gain.gain.setTargetAtTime(near*v.level, now, soon);
      v.pan?.pan.setTargetAtTime(side, now, soon);
    }
    bed.mass?.gain.setTargetAtTime(.38*here.mass, now, .5);
    bed.feel?.(bed.wet, now);
  }
  // What a sole meets: stone rings a little, a boardwalk knocks, and both are quiet.
  const steps = {
    stone(to, at) { note(to, at, 150, 92, .05, .020, .002); puff(to, at, .055, .011, 1.1); },
    wood(to, at) { note(to, at, 205, 128, .075, .030, .002); note(to, at, 420, 330, .03, .008, .001); puff(to, at, .04, .006, .8); }
  };
  function ready(name) {
    const bed = beds[name];
    if (!bed.gain) {
      bed.gain = gain(0);
      bed.gain.connect(master);
      const send = bed.wet = gain(bed.send);
      bed.gain.connect(send).connect(reverb);
      bed.build(bed.gain);
      // Each source is built once for every place it has. Browsers without a stereo panner hear it in the middle.
      bed.voices = (bed.sources || []).flatMap(source => source.at.map((spot, k) => {
        const g = gain(0), pan = ctx.createStereoPanner?.();
        (pan ? (g.connect(pan), pan) : g).connect(bed.gain);
        source.build(g, k);
        return { ...source, spot, gain:g, pan, next: source.every && ctx.currentTime+source.every[1]*random() };
      }));
      settle(bed, .05);
      bed.next = ctx.currentTime+bed.every[0]*random();
    }
    return bed;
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
  function stand(x, y, angle, room, mass = 0, on = "stone") {
    const step = room === here.room ? hypot(x-here.x, y-here.y) : 0;
    here = { x, y, angle, room, mass };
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
    for (const [key, bed] of Object.entries(beds)) {
      if (key === name) settle(ready(key), .05);
      if (bed.gain) bed.gain.gain.setTargetAtTime(key === name ? 1 : 0, now, .6);
    }
  }
  // What each study room's exhibit sounds like as it sets off, laid over the hall's bed.
  const marks = [
    // Two voices in unison until one drifts away from the other.
    (out, t) => { for (const end of [330, 392]) { note(out, t, 330, 330, 3.5, .012, .4); note(out, t+3.4, 330, end, 5, .012, .3); } },
    // Engines opening up.
    (out, t) => { note(out, t, 62, 172, 5, .05, 1.2); note(out, t, 93, 259, 5, .022, 1.4); },
    // Six spikes at the pace they climb the fibers.
    (out, t) => { for (let k = 0; k < 6; k++) note(out, t+k*.42, 190, 520, .16, .035, .01); },
    // The group arriving: two swells, the second higher.
    (out, t) => { note(out, t+1, 70, 88, 5, .05, 2); note(out, t+5, 82, 118, 5, .05, 2); },
    // A turn that widens, then falls back to where it began.
    (out, t) => { [220,247,277,330,370,440,220].forEach((f, k) => note(out, t+k*.55, f, f, 1.6, .014, .05)); },
    // Many small steps, then an even climb.
    (out, t) => {
      for (let k = 0; k < 14; k++) note(out, t+k*.13, 330+random()*520|0, 330+random()*520|0, .09, .01);
      for (let k = 0; k < 6; k++) note(out, t+2+k*.2, 440*2**(k*2/12), 440*2**(k*2/12), .5, .014);
    }
  ];
  // Letters: a soft click at the gate for each, and a bell on the desk when one needs a person.
  marks[8] = (out, t) => {
    for (let k = 0; k < 24; k++) { const f = 620+90*(k*5%7); note(out, t+1.5+k*.36, f, f*.8, .07, .013, .004); }
    for (const [f, at] of [[1318, 0], [1976, .02]]) note(out, t+sorting.person+at, f, f, 1.8, .012, .004);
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
    mark(room) { if (playing && !document.hidden) marks[room]?.(ready("hall").gain, ctx.currentTime+.03); },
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
