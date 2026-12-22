// Generated ambience for the museum. Nothing is recorded or downloaded, and
// nothing plays until the visitor presses Sound. Each kind of space has its own
// bed of sound; moving between them crossfades over about two seconds.
//   hall:     the rotunda and project rooms. Soft room tone, a slow open-fifth
//             pad and, now and then, a distant chime in a long reverb.
//   aquarium: muffled deep water that swells and settles, the low hum of the
//             life-support pumps and small clusters of rising bubbles.
//   garden:   air moving through the glasshouse, water trickling into the
//             reflecting pools and occasional birdsong under the roof.
const { random, sin, PI } = Math;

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
  // A short note: a sine that glides from one pitch to another under an envelope.
  function note(to, at, from, glide, length, level, attack = .006) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(glide, at+length);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at+attack);
    g.gain.exponentialRampToValueAtTime(.0001, at+length+.05);
    o.connect(g).connect(to);
    o.start(at);
    o.stop(at+length+.08);
  }

  const beds = {
    hall: {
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
      build(out) {
        // Deep water: brown noise under a low lid that opens and closes with the surge.
        const deep = filter("lowpass", 240), surge = gain(.16);
        sway(deep.frequency, .09, 90);
        sway(surge.gain, .06, .05);
        loop(seamless(ctx, 11, brown), deep);
        deep.connect(surge).connect(out);
        // Water moving past the glass.
        const flow = filter("bandpass", 520, .8), wash = gain(.012);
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
      }
    },
    garden: {
      send: .32,
      build(out) {
        // Air under the glass roof.
        const air = filter("bandpass", 1500, .4), breeze = gain(.05);
        sway(breeze.gain, .11, .028);
        loop(seamless(ctx, 9, white), air);
        air.connect(breeze).connect(out);
        // A trickle into the pools, softened and placed low.
        const pool = filter("bandpass", 2600, 1.4), water = gain(.14);
        loop(seamless(ctx, 6, trickle), pool, .9);
        pool.connect(water).connect(out);
      },
      every: [6, 16],
      event(out, at) {
        const notes = 2+random()*4|0, base = 2300+random()*1500;
        let t = at;
        for (let k = 0; k < notes; k++) {
          const length = .05+random()*.09;
          note(out, t, base*(1+.08*k), base*(1.2+random()*.35), length, .006+random()*.006, .01);
          t += length+.04+random()*.09;
        }
      }
    }
  };
  function ready(name) {
    const bed = beds[name];
    if (!bed.gain) {
      bed.gain = gain(0);
      bed.gain.connect(master);
      const send = gain(bed.send);
      bed.gain.connect(send).connect(reverb);
      bed.build(bed.gain);
      bed.next = ctx.currentTime+bed.every[0]*random();
    }
    return bed;
  }
  let current, timer, hush, playing = false;
  // Events are scheduled a moment ahead from a coarse timer, on the audio clock.
  function tick() {
    const bed = beds[current];
    // A bed returned to after a while starts afresh rather than catching up.
    if (bed?.gain && bed.next < ctx.currentTime-1) bed.next = ctx.currentTime+bed.every[0]*random();
    if (bed?.gain) while (bed.next < ctx.currentTime+.5) {
      bed.event(bed.gain, Math.max(bed.next, ctx.currentTime+.02));
      bed.next += bed.every[0]+random()*(bed.every[1]-bed.every[0]);
    }
  }
  function scene(name) {
    if (!beds[name] || name === current) return;
    current = name;
    const now = ctx.currentTime;
    for (const [key, bed] of Object.entries(beds)) {
      if (key === name) ready(key);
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
