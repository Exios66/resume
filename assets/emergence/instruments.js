// What the museum's sounds are made from: the raw noises of air and water, and the instruments that play in each
// room. Each is written into a short buffer the first time it is needed and shared from then on, so a room costs
// memory only once a visitor has heard it. Nothing is recorded or downloaded.
const { random, sin, cos, exp, PI, min, max, round } = Math;
const tau = 2*PI;

// Everything here is dark by design, so half the usual rate carries it, in half the memory.
const rateFor = ctx => min(ctx.sampleRate, 22050);

// A stereo buffer whose end runs smoothly into its start, so it can loop.
function seamless(ctx, seconds, fill) {
  const rate = rateFor(ctx), length = round(rate*seconds), fade = round(rate*.5);
  const out = ctx.createBuffer(2, length, rate);
  for (let c = 0; c < 2; c++) {
    const data = new Float32Array(length+fade);
    fill(data, rate);
    for (let i = 0; i < fade; i++) data[i] = data[i]*i/fade + data[length+i]*(1-i/fade);
    out.copyToChannel(data.subarray(0, length), c);
  }
  return out;
}

const noises = {
  // Deep and soft: distance, weather, weight of water.
  brown: [11, data => {
    let last = 0;
    for (let i = 0; i < data.length; i++) data[i] = 2.47*(last = (last+.04*(random()*2-1))/1.04);
  }],
  white: [9, data => { for (let i = 0; i < data.length; i++) data[i] = .707*(random()*2-1); }],
  // The same with its edge taken off: moving air, and water a little way away.
  soft: [12, (data, rate) => {
    const keep = exp(-tau*420/rate), gain = 1.9*Math.sqrt(1-keep*keep);
    let last = 0;
    for (let i = 0; i < data.length; i++) data[i] = gain*(last = keep*last+random()-.5);
  }],
  // A brook: round bubbles, a few a second, each a small note that rises as it closes. No hiss between them.
  brook: [13, (data, rate) => {
    for (let b = 0; b < data.length/rate*6; b++) {
      const at = random()*data.length|0, f = 230+random()**2*480, span = rate*(.07+random()*.12)|0, level = (.2+random()*.8)*300/(f+120);
      let phase = 0;
      for (let i = 0; i < span && at+i < data.length; i++) {
        const u = i/span;
        phase += tau*f*(1+.3*u*u)/rate;
        data[at+i] += sin(phase)*level*sin(PI*Math.sqrt(u))**2;
      }
    }
  }],
  // Water on the move: the same bubbles, some seventy a second and smaller. They run together, and each can still be heard in it.
  water: [7, (data, rate) => {
    let sum = 0;
    for (let b = 0; b < data.length/rate*70; b++) {
      const at = random()*data.length|0, f = 210+random()**2*560, span = rate*(.05+random()*.09)|0, level = (.15+random()**2)*300/(f+90);
      const start = random()*tau;
      for (let i = 0; i < span && at+i < data.length; i++) {
        const u = i/span;
        data[at+i] += sin(start+tau*f*i*(1+.12*u*u)/rate)*level*sin(PI*Math.sqrt(u))**2;
      }
    }
    for (const v of data) sum += v*v;
    const even = .2/Math.sqrt(sum/data.length);
    for (let i = 0; i < data.length; i++) data[i] *= even;
  }],
  // Something small and alive, or many small things settling: sparse, round ticks.
  patter: [8, (data, rate) => {
    for (let g = 0; g < data.length/rate*5; g++) {
      const at = random()*data.length|0, f = 260+random()*340, span = rate*(.03+random()*.03)|0, level = .1+random()**2*.6;
      for (let i = 0; i < span && at+i < data.length; i++) data[at+i] += sin(tau*f*i/rate)*level*sin(PI*i/span)**2;
    }
  }]
};

// Struck things: a pitch, a length, and partials as [ratio, level, seconds to fall to a third]. No note
// begins at once: the first moments rise over `rise` seconds. wobble is a slow tremble, [times a second, depth].
// What rings like metal in a real bell or bar, its high partials out of tune with the note, is left out.
const struck = {
  glass:  { base:494, seconds:4.6, rise:.05, parts:[[1,1,1.35],[1.0019,.36,1.6],[2,.07,.8],[3,.015,.45]] },
  keys:   { base:294, seconds:5.2, rise:.035, parts:[[1,1,1.5],[1.0022,.34,1.8],[2,.18,.8],[3,.04,.5]] },
  thumb:  { base:330, seconds:2.4, rise:.025, parts:[[1,1,.55],[1.004,.22,.65],[2,.08,.2]] },
  tile:   { base:392, seconds:1.5, rise:.022, parts:[[1,1,.34],[2,.06,.12]] },
  vibes:  { base:349, seconds:5, rise:.04, wobble:[2.6,.12], parts:[[1,1,1.7],[4,.025,.4]] }
};
// Plucked strings: the delay in samples that sets the pitch, how much each pass keeps, and how soft the finger is.
const plucked = { harp:{ delay:84, keep:.9968, soft:9, seconds:4.5 }, koto:{ delay:70, keep:.9955, soft:8, seconds:4 } };
// Held tones, looped for as long as they are wanted. Every partial makes a whole number of turns in the loop.
const held = {
  // Three voices a hair apart, each partial much weaker than the last: the wide, slow chords of the wave room.
  pad:    { base:220, spread:[-.375,0,.5], partials:[1,.29,.14,.08,.05,.035] },
  reeds:  { base:220, spread:[-.375,0,.5], partials:[1,.42,.30,.13,.08,.03] },
  air:    { base:262, spread:[-.25,.25], partials:[1,.05,.09,0,.015] },
  bamboo: { base:392, spread:[0], partials:[1,.24,.10,.03], vibrato:[4.875,.055], breath:.05 }
};

function strike(ctx, { base, seconds, rise, parts, wobble }) {
  const rate = rateFor(ctx), n = round(rate*seconds), data = new Float32Array(n);
  for (const [ratio, level, fall] of parts) {
    // A decaying sine, one multiply and one add from the two samples before it.
    const w = tau*base*ratio/rate, r = exp(-1/(fall*rate)), a = 2*r*cos(w), b = r*r;
    if (w >= PI) continue;
    let y1 = 0, y0 = level*r*sin(w);
    for (let i = 1; i < n; i++) { data[i] += y0; const y = a*y0-b*y1; y1 = y0; y0 = y; }
  }
  return finish(ctx, data, rate, rise, wobble);
}
function pluck(ctx, { delay, keep, soft, seconds }) {
  const rate = rateFor(ctx), n = round(rate*seconds), data = new Float32Array(n), string = new Float32Array(delay);
  for (let i = 0; i < delay; i++) string[i] = (random()*2-1)*.5+(i < delay*.28 ? .5 : -.19);
  // The pad of a finger, not a plectrum: the shape it leaves on the string is smooth.
  for (let pass = 0; pass < soft; pass++) for (let i = 0, last = string[delay-1]; i < delay; i++) last = string[i] = (string[i]+last)/2;
  const mean = string.reduce((a, b) => a+b, 0)/delay;
  let last = 0;
  for (let i = 0; i < n; i++) {
    const k = i%delay, v = string[k]-(i < delay ? mean : 0);
    data[i] = v;
    string[k] = keep*(v+last)/2;
    last = v;
  }
  return finish(ctx, data, rate, .02);
}
// Level the loudest moment, ease the beginning in and the end out.
function finish(ctx, data, rate, rise, wobble) {
  const n = data.length, first = rate*rise|0, end = rate*.25|0;
  let peak = 1e-6;
  for (let i = 0; i < n; i++) {
    if (i < first) data[i] *= .5-.5*cos(PI*i/first);
    if (n-i < end) data[i] *= (n-i)/end;
    if (wobble) data[i] *= 1-wobble[1]*(.5-.5*cos(tau*wobble[0]*i/rate));
    peak = max(peak, Math.abs(data[i]));
  }
  const out = ctx.createBuffer(1, n, rate);
  for (let i = 0; i < n; i++) data[i] /= peak;
  out.copyToChannel(data, 0);
  return out;
}
function hold(ctx, { base, spread, partials, vibrato = [0,0], breath = 0 }) {
  const seconds = 8, rate = rateFor(ctx), n = rate*seconds, out = ctx.createBuffer(2, n, rate);
  const wave = new Float32Array(2048).map((_, i) => partials.reduce((sum, level, k) => sum+level*sin(tau*(k+1)*i/2048), 0));
  const whole = partials.reduce((a, b) => a+b, 0)*spread.length;
  for (let c = 0; c < 2; c++) {
    const data = new Float32Array(n);
    spread.forEach((off, v) => {
      const turns = round((base+off)*seconds), start = (v*.37+c*.21)*2048;
      for (let i = 0; i < n; i++) {
        const u = start+(turns*i/n+vibrato[1]*sin(tau*vibrato[0]*i/rate))*2048, k = Math.floor(u), f = u-k;
        data[i] += (wave[k&2047]*(1-f)+wave[k+1&2047]*f)/whole;
      }
    });
    if (breath) for (let i = 0, y = 0, z = 0, w = 2*.985*cos(tau*base*2/rate); i < n; i++) { const next = (random()*2-1)*breath+w*y-.985**2*z; z = y; y = next; data[i] += next*.22; }
    out.copyToChannel(data, c);
  }
  return out;
}

export const names = { noises:Object.keys(noises), struck:[...Object.keys(struck),...Object.keys(plucked)], held:Object.keys(held) };
export function instruments(ctx) {
  const made = {};
  return {
    noise: name => made[name] ??= seamless(ctx, ...noises[name]),
    // A buffer and the pitch it sounds at when played at its own speed.
    struck: name => made[name] ??= name in plucked
      ? { buffer:pluck(ctx, plucked[name]), base:rateFor(ctx)/(plucked[name].delay+.5) }
      : { buffer:strike(ctx, struck[name]), base:struck[name].base },
    held: name => made[name] ??= { buffer:hold(ctx, held[name]), base:held[name].base }
  };
}
