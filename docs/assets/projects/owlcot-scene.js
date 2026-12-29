// Hermes's coffee break, as a pure function of time: paint(g, width, height, time, night).
// The player turns the picture into dots, so only two channels matter here. Red is brightness and
// green is how pink a spot is. World units are cells at zoom 1, with the floor at y = 0 and up negative.
export const cycle = 30000;
export const poster = 9600;

const TAU = Math.PI*2;
const HOME = 104, LOOK = 160, RACKS = 218, BAR = 334;
const T = {enter: 2.05, dark: 3.5, racks: 3.1, pour: 4.55, poured: 6.5, crouch: 4.95, leap: 5.35, land: 7.05,
           swap: 7.25, swapped: 7.85, raise: 8.0, sip: 8.45, lower: 9.75, ping: 10.35, reply: 11.1, told: 12.35, tap: 12.62, crouchBack: 13.35, leapBack: 13.7,
           landBack: 15.4, done: 15.2, away: 15.86, gaze: 16.56, turnBack: 20.2, reach: 20.73, lifted: 21.18,
           taste: 21.54, tasted: 22.46, peek: 22.84, admire: 23.05, again: 25.3, drained: 26.3, sated: 26.7, release: 27.06,
           crouchHome: 27.35, leapHome: 27.65, landHome: 28.3, setDown: 28.4, down: 28.8, end: 30};

// The dots across a frame of a given CSS width. On wide frames one canvas pixel covers a whole
// number of screen pixels, because scaling by a fraction makes the dots uneven.
export function columns(width, ratio, cell) {
  if (width<600) return {count: 184, css: 0};
  const zoom = [1, 2, 3].find(n => width*ratio/n>=960 && width*ratio/n<=1400);
  if (!zoom) return {count: 224, css: 0};
  const count = Math.ceil(width*ratio/zoom/cell);
  return {count, css: count*cell*zoom/ratio};
}

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a+(b-a)*t;
const ease = t => t*t*(3-2*t);
const seg = (t, a, b) => clamp((t-a)/(b-a));
const ramp = (t, a, b) => ease(seg(t, a, b));
const pulse = (t, a, b, c, d) => ramp(t, a, b)*(1-ramp(t, c, d));
const spring = (t, at, size, pace = 15, fade = 6) => t<at ? 0 : size*Math.sin((t-at)*pace)*Math.exp((at-t)*fade);
const rand = n => { const s = Math.sin(n*127.1+311.7)*43758.5453; return s-Math.floor(s); };

let g, night, lens;
// Every value is a pair: by night, by day.
const pick = v => Array.isArray(v) ? v[night ? 0 : 1] : v;
const tone = (v, a = 1, p = 0) => `rgba(${Math.round(255*pick(v))},${Math.round(255*p)},0,${pick(a)})`;
const fill = (v, a, p) => { g.fillStyle = tone(v, a, p); g.fill(); };
const stroke = (v, w, a, p) => { g.strokeStyle = tone(v, a, p); g.lineWidth = w; g.stroke(); };
const box = (x, y, w, h, v, a, p) => { g.fillStyle = tone(v, a, p); g.fillRect(x, y, w, h); };
const shape = (...points) => { g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
const oval = (x, y, rx, ry, turn = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), turn, 0, TAU); };
const round = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const at = (x, y, turn, sx, sy, draw) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(sx, sy); draw(); g.restore(); };
// Light is added by night. By day it only lifts the shade a little.
const glow = (x, y, r, a, p = 0) => {
  const strength = a*(night ? 1 : .25);
  if (strength<.004) return;
  g.save();
  g.globalCompositeOperation = "lighter";
  const light = g.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, tone(1, strength, p)); light.addColorStop(.4, tone(1, strength*.4, p)); light.addColorStop(1, tone(1, 0, p));
  g.fillStyle = light;
  g.fillRect(x-r, y-r, 2*r, 2*r);
  g.restore();
};

const PAPER = [0, 1], WALL = [.05, .8], EDGE = [.62, .1], STEEL = [.2, .5], BRIGHT = [.92, .96];

// ---------------------------------------------------------------- camera
// time, world x, zoom, screen height of the floor (as a share of the frame)
const SHOTS = [
  [0, 65, 1.34, .93], [1.7, 66, 1.45, .95], [2.1, 72, 1.4, .94], [3.5, 238, 1.12, .92], [4.1, 264, 1.2, .92],
  [4.95, 214, .6, .84], [5.4, 208, .62, .84], [6.2, 246, .9, .95], [7, 338, 1.2, .92], [7.9, 347, 1.36, .93],
  [8.6, 347, 1.6, .945], [9.8, 344, 1.7, .95], [10.6, 318, 1.4, .965], [12.75, 316, 1.46, .97], [13.45, 326, 1.24, .93],
  [14.4, 236, .84, .92], [15.4, 162, 1.2, .93], [16.4, 159, 1.36, .94], [17.5, 152, .97, .92], [19.9, 149, .91, .915],
  [21.2, 162, 1.28, .94], [22.4, 160, 1.42, .94], [23.5, 152, .98, .92], [25, 153, 1.02, .925], [25.9, 160, 1.34, .94],
  [27.1, 158, 1.12, .93], [28.3, 108, 1.26, .92], [30, 65, 1.34, .93]
];
function camera(t) {
  let i = 0;
  while (i<SHOTS.length-2 && t>=SHOTS[i+1][0]) i++;
  const n = SHOTS.length-1, a = SHOTS[i], b = SHOTS[i+1];
  const before = i ? SHOTS[i-1] : SHOTS[n-1].with(0, SHOTS[n-1][0]-T.end);
  const after = i<n-1 ? SHOTS[i+2] : SHOTS[1].with(0, SHOTS[1][0]+T.end);
  const span = b[0]-a[0], u = (t-a[0])/span, u2 = u*u, u3 = u2*u;
  return [1, 2, 3].map(k => {
    // A cubic that never overshoots a shot.
    const slope = (p, q, r) => {
      const s0 = (q[k]-p[k])/(q[0]-p[0]), s1 = (r[k]-q[k])/(r[0]-q[0]);
      return s0*s1<=0 ? 0 : 2*s0*s1/(s0+s1);
    };
    return (2*u3-3*u2+1)*a[k]+(u3-2*u2+u)*span*slope(before, a, b)+(3*u2-2*u3)*b[k]+(u3-u2)*span*slope(a, b, after);
  });
}

// ---------------------------------------------------------------- outside the glass
// Madison after dark, some decades on. Each layer slides and scales less the farther away it is.
function heavens(t) {
  const sky = g.createLinearGradient(0, -120, 0, 0);
  sky.addColorStop(0, tone([.04, .7])); sky.addColorStop(.5, tone([.24, .9])); sky.addColorStop(1, tone([.46, 1]));
  g.fillStyle = sky;
  g.fillRect(-400, -260, 1300, 262);
  if (night) for (let i = 0; i<46; i++) box(-60+i*11+rand(i)*9, -128+rand(i+90)*66, .8, .8, 1, .2+.4*(.5+.5*Math.sin(t*TAU/T.end*(2+i%5)+i)));
  // The moon by night and the sun by day hang where the flight passes.
  const mx = 226, my = -60;
  glow(mx, my, 50, .34);
  for (const r of night ? [] : [30, 23]) { oval(mx, my, r, r); fill(1, .3); }
  oval(mx, my, 14, 14); fill([.9, 1]);
  if (night) for (const [x, y, r] of [[-5, -2, 3.2], [4, 4, 2.5], [4.6, -5.4, 1.9], [-1, 7, 1.5]]) { oval(mx+x, my+y, r, r); fill(.72); }
  // Searchlights sweep the haze.
  if (night) for (const [x, phase] of [[128, 0], [196, 2], [292, 4]]) at(x, 0, .34*Math.sin(t*TAU/T.end*2+phase), 1, 1, () => {
    const beam = g.createLinearGradient(0, 0, 0, -120);
    beam.addColorStop(0, tone(1, .16)); beam.addColorStop(1, tone(1, 0));
    shape([-1, 0], [1, 0], [9, -120], [-9, -120]); g.fillStyle = beam; g.fill();
  });
}

function rooftop(kind, x, top, w, h, face) {
  if (kind===0) { box(x+w*.22, top-6, w*.56, 7, face); box(x+w*.48, top-15, .9, 10, face); }
  if (kind===1) { shape([x, top+.2], [x+w, top+.2], [x+w, top-w*.55]); fill(face); }
  if (kind===2) { box(x+w*.14, top-4, w*.2, 5, face); box(x+w*.6, top-11, 1, 12, face); box(x+w*.76, top-7, 1, 8, face); }
  if (kind===3) { box(x-1.4, top+h*.18, w+2.8, 3, face); box(x+w*.3, top-3, w*.4, 4, face); }
}

// A block of towers. Lit windows are gathered into one path, so a whole skyline costs a few fills.
function towers(t, [left, right], {seed, from, step, count, low, high, face, lamps, neon, gap = [0, 0], hidden = 0}) {
  const lit = [], dim = [];
  for (let i = 0; i<count; i++) {
    const r = k => rand(seed+i*7+k), w = step*(.62+.5*r(0)), x = from+i*step+(step-w)*r(1);
    if (x>right+2 || x+w<left-2) continue;
    const h = (low+(high-low)*r(2)**1.4)*(x+w>gap[0] && x<gap[1] ? .5 : 1), top = -h, kind = Math.floor(r(3)*4);
    box(x, top, w, h+2, face);
    rooftop(kind, x, top, w, h, face);
    const cols = Math.max(2, Math.floor((w-2)/2.7)), rows = Math.floor(h/3.6-hidden);
    for (let k = 0; k<cols*rows; k++) {
      if (rand(seed+i*31+k)<.6) continue;
      const shift = Math.floor(t*5/T.end+rand(k+i)*5)%5, on = rand(seed+i*9+k+shift*31)>.22;
      (on ? lit : dim).push(x+1.4+k%cols*2.7, top+2.6+Math.floor(k/cols)*3.6);
    }
    // A strip of light runs up one edge.
    if (r(4)>.45) box(r(5)>.5 ? x : x+w-.9, top+1, .9, h, [.72, .35], neon, r(6)>.5 ? .75 : 0);
  }
  for (const [spots, v] of [[lit, lamps], [dim, [pick(face)+.06, pick(face)-.07]]]) {
    g.beginPath();
    for (let i = 0; i<spots.length; i += 2) g.rect(spots[i], spots[i+1], 1.3, 1.7);
    fill(v);
  }
}

// Madison plays Las Vegas: the Capitol headlines, ringed in marquee lamps, with rays swaying behind the dome.
const chase = (t, i, laps) => .35+.65*Math.max(0, Math.sin(t*TAU/T.end*laps-i*.9));
function capitol(t) {
  const c = 157, stone = [.5, .55], line = [.95, .15];
  for (let i = 0; i<9; i++) at(c, -40, i*TAU/9+.6*Math.sin(t*TAU/T.end*2), 1, 1, () => {
    const ray = g.createLinearGradient(0, 0, 0, -46);
    ray.addColorStop(0, tone([.9, .5], .26, i%3 ? 0 : .8)); ray.addColorStop(1, tone([.9, .5], 0, i%3 ? 0 : .8));
    shape([0, 0], [4.5, -46], [-4.5, -46]); g.fillStyle = ray; g.fill();
  });
  glow(c, -34, 40, .3);
  box(c-28, -14, 56, 16, [.3, .66]);
  box(c-26, -24, 52, 12, stone); box(c-15, -29, 30, 6, stone);
  for (let i = -5; i<=5; i++) box(c+i*4.6-.5, -22, 1, 9, [.2, .9]);
  box(c-9, -38, 18, 10, stone);
  for (let i = -3; i<=3; i++) box(c+i*2.6-.4, -37, .8, 8, [.2, .9]);
  g.beginPath(); g.ellipse(c, -38, 9, 12, 0, Math.PI, 0); fill([.62, .54]); stroke(line, .9);
  for (let i = 0; i<14; i++) box(c-26+i*3.9, -25.6, 1.7, 1.7, [1, .3], chase(t, i, 24), .8);
  box(c-9.6, -38.4, 19.2, .9, [.95, .3], 1, .8); box(c-2.2, -54, 4.4, 5, stone); box(c-.5, -59, 1, 6, line);
  glow(c, -59, 9, .3+.1*Math.sin(t*TAU/T.end*9));
}

// A tower on three legs, with a lit pod and a needle
function needle(t) {
  const x = 84;
  shape([x-5, 0], [x-1.6, -30], [x-1.2, -62], [x+1.2, -62], [x+1.6, -30], [x+5, 0]); fill([.16, .6]); stroke([.6, .3], .5);
  shape([x-4, -61], [x+4, -61], [x+7.5, -67], [x-7.5, -67]); fill([.2, .55]); shape([x-7.5, -68], [x+7.5, -68], [x+4, -73], [x-4, -73]); fill([.3, .5]);
  box(x-8, -68.2, 16, 1.5, [.95, .3], .8+.2*Math.sin(t*TAU/T.end*7), .85); box(x-4, -73.6, 8, .8, [.9, .3]);
  box(x-.6, -88, 1.2, 15, [.7, .3]); glow(x, -88, 7, .3+.2*Math.sin(t*TAU/T.end*11), .8);
}

// The great sphere shows bands of light. When Hermes comes to the glass it opens as an owl's eye and looks at him.
function sphere(t) {
  const x = 116, y = -15, r = 13, open = pulse(t, T.gaze-.3, T.gaze+.4, T.crouchHome-.4, T.crouchHome+.1);
  const blink = 1-Math.max(pulse(t, 18.6, 18.72, 18.76, 18.9), pulse(t, 24.2, 24.32, 24.36, 24.5));
  glow(x, y, 26, .34, .6);
  g.save(); oval(x, y, r, r); fill([.13, .85]); g.clip();
  for (let i = 0; i<6; i++) {
    const v = (i+.5+t*12/T.end)%6/6, h = y-r+2*r*v;
    g.beginPath(); g.ellipse(x, h, r, 3, 0, 0, Math.PI); stroke([.8, .4], 1.1, .85*Math.sin(v*Math.PI)*(1-open), i%2 ? .85 : 0);
  }
  if (open) {
    oval(x, y, 11*open, 11*open*blink); fill([.8, .75], 1, .55);
    oval(x+1.6, y-.4, 6*open, 6.2*open*blink); fill([.03, .05]); oval(x-.4, y-2.8, 1.9*open, 2*open*blink); fill(1);
  }
  g.restore(); oval(x, y, r, r); stroke([.85, .3], .7, 1, .6);
}

function wheel(t) {
  const x = 236, y = -52, r = 21, turn = (10*ramp(t, 2.5, 29.6)+1e-6)%2*TAU/14;
  glow(x, y, 32, .2, .85);
  g.beginPath(); g.moveTo(x-12, 0); g.lineTo(x, y); g.lineTo(x+12, 0); stroke([.55, .4], 1.4);
  for (let i = 0; i<7; i++) { const a = turn+i*TAU/14; g.beginPath(); g.moveTo(x-Math.cos(a)*r, y-Math.sin(a)*r); g.lineTo(x+Math.cos(a)*r, y+Math.sin(a)*r); stroke([.45, .5], .45, .8); }
  oval(x, y, r, r); stroke([.9, .3], 1.3, 1, .85); oval(x, y, r-3.4, r-3.4); stroke([.6, .4], .5, .9);
  for (let i = 0; i<14; i++) { const a = turn+i*TAU/14; oval(x+Math.cos(a)*(r+1.4), y+Math.sin(a)*(r+1.4), 1.5, 1.5); fill([1, .15], 1, i%2 ? .5 : 0); }
  oval(x, y, 2.2, 2.2); fill([1, .2]);
}

function pyramid(t) {
  const x = 268, top = -62, half = 34, beam = g.createLinearGradient(0, top, 0, top-90);
  beam.addColorStop(0, tone([1, .35], .75)); beam.addColorStop(1, tone([1, .5], 0));
  shape([x-.9, top], [x+.9, top], [x+3.4, top-90], [x-3.4, top-90]); g.fillStyle = beam; g.fill();
  shape([x-half, 0], [x+half, 0], [x, top]); fill([.07, .72]);
  for (let i = 1; i<11; i++) { const w = half*i/11; box(x-w+.6, top-top*i/11, 2*w-1.2, .7, [.55, .45], chase(t, i, 14)); }
  shape([x-half, 0], [x, top], [x+half, 0]); stroke([.95, .3], .9, 1, .7);
  glow(x, top, 13, .5);
}

// The lake at their feet doubles the lights, and its fountains dance hardest while Hermes watches.
function lake(t, [left, right]) {
  const deep = g.createLinearGradient(0, -8, 0, 0);
  deep.addColorStop(0, tone([.26, .74])); deep.addColorStop(1, tone([.07, .86]));
  g.fillStyle = deep; g.fillRect(-400, -8, 1300, 10);
  for (let i = Math.max(0, Math.floor((left+16)/6)); i<62 && i*6-20<right; i++) {
    const x = -20+i*6+rand(i)*5, long = 2+4*rand(i+7), glint = .5+.5*Math.sin(t*TAU/T.end*(8+i%5)+i*2);
    box(x-long/2, -7.2+6.4*rand(i+3), long, .8, [.85, .4], .25+.5*glint, rand(i+11)>.6 ? .8 : 0);
  }
  const dance = .3+.7*pulse(t, T.landBack, T.gaze+.6, T.crouchHome-.3, T.crouchHome+.5);
  for (let i = 0; i<23; i++) {
    const x = 74+i*9;
    if (x<left-4 || x>right+4) continue;
    const wave = .5+.5*Math.sin(t*TAU/T.end*16-Math.abs(i-11)*.6), h = dance*(6+22*wave*wave*(i%2 ? .6 : 1)), lean = 3*Math.sin(t*TAU/T.end*7+i*.4);
    // Each jet goes up as one stem and falls to both sides.
    g.beginPath(); g.moveTo(x, -4); g.lineTo(x+lean*.5, -4-h); stroke([1, .3], 1.3, .8);
    g.beginPath(); for (const side of [-1, 1]) { g.moveTo(x+lean*.5, -4-h); g.quadraticCurveTo(x+lean*.5+side*3.2, -5-h, x+lean*.5+side*4, -4-h*.35); } stroke([.95, .4], 1, .5);
    box(x-2.4, -4.6, 4.8, 1, [1, .3], .5, i%3 ? 0 : .8);
  }
}

// Fireworks open over the isthmus while he looks out. By day, balloons drift there instead.
const SHOWS = [[17, 186, -66, .85], [17.5, 100, -62, 0], [18, 146, -70, .7], [18.4, 240, -72, 0], [18.8, 92, -70, .85], [19.2, 182, -72, 0], [19.6, 136, -66, .85],
  [23.4, 236, -72, .85], [23.9, 98, -66, 0], [24.4, 184, -70, .7]];
function spectacle(t) {
  if (!night) {
    for (const [x, y, p, k] of [[112, -80, .8, 1], [246, -88, 0, 2], [186, -96, .5, 3]]) at(x+5*Math.sin(t*TAU/T.end+k), y+2*Math.sin(t*TAU/T.end*2+k), 0, 1, 1, () => {
      oval(0, 0, 6, 6.6); fill([.5, .4], .8, p); oval(0, 0, 2.4, 6.6); fill([.5, .75], .7, p); box(-1.3, 8.6, 2.6, 2, [.5, .3], .9);
    });
    return;
  }
  for (const [born, x, y, p] of SHOWS) {
    const u = seg(t, born, born+1.7), up = seg(t, born-.45, born);
    if (up>0 && up<1) box(x-.6, mix(-30, y, 1-(1-up)**2), 1.2, 4*(1-up)+1, [1, .3], up*.8, p);
    if (u<=0 || u>=1) continue;
    const far = 17*(1-(1-u)**3), fade = ramp(u, 0, .08)*(1-ramp(u, .45, 1));
    glow(x, y, 24, .4*fade, p);
    for (let i = 0; i<16; i++) for (const ring of [1, .55]) {
      const a = i*TAU/16+ring, fx = x+Math.cos(a)*far*ring, fy = y+Math.sin(a)*far*ring+7*u*u;
      g.beginPath(); g.moveTo(fx-Math.cos(a)*3*(1-u), fy-Math.sin(a)*3*(1-u)); g.lineTo(fx, fy); stroke([1, .3], 1.2, fade, ring<1 ? 0 : p);
    }
  }
}

// Signs hang down the nearer towers, in letters nobody here can read.
function sign(x, y, glyphs, seed, p, t) {
  const h = glyphs*5.4+1.6, hum = .86+.14*Math.sin(t*TAU/T.end*(5+seed%4)+seed);
  glow(x+3, y+h/2, h*.62, .2*hum, p);
  round(x, y, 6, h, .8); fill([.05, .92]); stroke([.75, .4], .7, hum, p);
  for (let i = 0; i<glyphs; i++) {
    const r = k => rand(seed*17+i*5+k), top = y+1.5+i*5.4;
    box(x+1.3, top+(r(0)>.5 ? 0 : 3), 3.4, .9, [.95, .3], hum, p);
    box(x+(r(1)>.5 ? 1.3 : 3.8), top, .9, 3.9, [.95, .3], hum, p);
    if (r(2)>.35) box(x+1.6, top+1.6, 3, .9, [.95, .3], hum, p);
  }
}

// A screen across a tower sells coffee until Hermes looks round. Then it shows a heart.
function billboard(t) {
  const x = 188, y = -53, love = pulse(t, T.peek+.1, T.peek+.4, T.crouchHome-.05, T.crouchHome+.45);
  box(x-4, y-7, 34, 64, [.09, .7]);
  glow(x+13, y+11, 32, .28, .8);
  round(x, y, 26, 22, 1); fill([.12, .97]); stroke([.8, .3], .9, 1, .75);
  g.save(); g.clip();
  if (love<1) {
    g.save(); g.globalAlpha = 1-love;
    round(x+7, y+10, 10, 8, [.6, .6, 3.4, 3.4]); fill([.9, .3], 1, .8);
    oval(x+18, y+13, 2.2, 2.4); stroke([.9, .3], 1.2, 1, .8);
    for (const k of [0, 1, 2]) {
      const sway = 1.1*Math.sin(t*TAU/T.end*8+k);
      g.beginPath(); g.moveTo(x+9+k*3, y+8.4); g.quadraticCurveTo(x+9+k*3+sway, y+6, x+9+k*3-sway*.6, y+3.4); stroke([.95, .3], .9, 1, .8);
    }
    g.restore();
  }
  if (love) at(x+13, y+11.4, 0, love*(1.7+.2*Math.sin(t*9)), love*(1.7+.2*Math.sin(t*9)), () => { HEART(); fill(.62, 1, 1); });
  // A scan line slides down the screen.
  box(x, y+(t*6/T.end+.5)%1*26-2, 26, 1.4, 1, .16);
  g.restore();
}

// Traffic flies in lanes: white lights one way, pink the other. Each car laps a whole number of times.
const LANES = [[-31, 1, 4, 7, .06], [-39, -1, 3, 6, -.05], [-70, 1, 3, 4, -.08], [-21, -1, 4, 6, .03]];
function traffic(t, lanes) {
  for (const [y, way, laps, cars, slope] of lanes) for (let i = 0; i<cars; i++) {
    const u = (t/T.end*laps+i/cars+.6*rand(i+y*y)/cars)%1, x = way>0 ? mix(20, 330, u) : mix(330, 20, u);
    const h = y+(x-175)*slope+1.2*Math.sin(u*TAU*2+i), p = way>0 ? 0 : .85, a = Math.sin(u*Math.PI)**.3;
    for (let k = 1; k<6; k++) box(x-way*k*1.9-.9, h+.1, 1.9, .9, [.8, .4], a*(1-k/6)*.6, p);
    box(x-1.5, h-.7, 3, 1.7, [1, .1], a, p);
  }
}

// Haze between the layers, thickest at street level
function haze(a) {
  const mist = g.createLinearGradient(0, -64, 0, 0);
  mist.addColorStop(0, tone([.4, 1], 0)); mist.addColorStop(1, tone([.4, 1], a));
  g.fillStyle = mist; g.fillRect(-400, -64, 1300, 66);
}

// Where each landmark stands, back to front
const LANDMARKS = [[74, 94, needle], [232, 304, pyramid], [203, 269, wheel], [108, 206, capitol]];
function city(t, cx, z, view, zoom) {
  let edges;
  const layer = (slide, scale) => {
    const middle = mix(176, cx, slide), size = mix(1, 1/z, scale), reach = lens.width/2/zoom/size;
    view(middle, size); edges = [middle-reach, middle+reach];
  };
  layer(.26, .6); heavens(t);
  layer(.32, .52); towers(t, edges, {seed: 3, from: 10, step: 13, count: 26, low: 22, high: 66, face: [.13, .8], lamps: [.42, .62], neon: .3, gap: [196, 256], hidden: 2}); haze([.5, .6]);
  spectacle(t);
  layer(.42, .45); towers(t, edges, {seed: 57, from: 96, step: 17, count: 3, low: 44, high: 68, face: [.1, .72], lamps: [.55, .5], neon: .5});
  for (const [from, to, draw] of LANDMARKS) if (to>edges[0] && from<edges[1]) draw(t);
  traffic(t, LANES.slice(1, 3));
  towers(t, edges, {seed: 41, from: -10, step: 21, count: 4, low: 26, high: 62, face: [.08, .66], lamps: [.7, .46], neon: .8});
  towers(t, edges, {seed: 73, from: 300, step: 21, count: 6, low: 30, high: 78, face: [.08, .66], lamps: [.7, .46], neon: .8}); if (edges[0]<143 && edges[1]>89) sphere(t);
  haze([.4, .5]);
  layer(.52, .38); billboard(t); traffic(t, LANES.slice(0, 1));
  sign(306, -62, 7, 5, 0, t); sign(262, -54, 6, 4, .85, t); sign(58, -52, 6, 9, .85, t);
  towers(t, edges, {seed: 11, from: 0, step: 17, count: 22, low: 5, high: 13, face: [.03, .5], lamps: [.85, .9], neon: .9});
  traffic(t, LANES.slice(3)); lake(t, edges);
}

// One sheet of glass from floor to ceiling, in thin steel.
function wall(a) {
  for (let x = -70; x<520; x += 142) box(x-.7, -190, 1.4, 190, [.05, .3], a);
  box(-300, -98, 1000, 1.2, [.05, .35]);
  box(-300, -2.2, 1000, 2.2, [.2, .45]);
  // The room lies faintly on the glass.
  for (let x = -70; x<520; x += 142) { shape([x+16, 0], [x+30, 0], [x+66, -98], [x+52, -98]); fill(1, [.035*a, .16*a]); }
}

function lamp(x, y, t, kick) {
  const swing = .05*Math.sin(t*TAU/T.end*3+x)+kick;
  at(x, y-60, swing, 1, 1, () => {
    box(-.4, -60, .8, 112, [.3, .5]);
    if (night) {
      const cone = g.createLinearGradient(0, 60, 0, 124);
      cone.addColorStop(0, tone(1, .2)); cone.addColorStop(1, tone(1, 0));
      g.save(); g.globalCompositeOperation = "lighter";
      shape([-5, 60], [5, 60], [27, 126], [-27, 126]); g.fillStyle = cone; g.fill(); g.restore();
    }
    if (night) { oval(0, 131, 30, 2.6); fill(1, .1); }
    g.beginPath(); g.moveTo(-9, 60); g.quadraticCurveTo(-8, 51, 0, 50); g.quadraticCurveTo(8, 51, 9, 60); g.closePath();
    fill([.4, .3]);
    oval(0, 60, 6, 1.6); fill([1, .75]);
  });
}

// ---------------------------------------------------------------- machines
// Energy runs from the keyboard to the racks, then on to the espresso machine.
const CABLE = [[86, -1.5], [128, -1.5], [RACKS-2, -1.5], [RACKS+82, -1.5], [BAR+14, -1.5]];
function cable(t) {
  g.beginPath(); CABLE.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); stroke([.24, .55], 1.2);
  for (const [start, end, from, to] of [[T.enter, T.racks-.1, 86, RACKS], [3.95, T.pour, RACKS+82, BAR+18]]) {
    const u = seg(t, start, end);
    if (u<=0 || u>=1) continue;
    const x = mix(from, to, ease(u));
    for (let i = 0; i<12; i++) if (x-i*2.2>from) box(x-i*2.2, -2.3, 2.4, 1.6, [1, .05], (1-i/12)*Math.sin(u*Math.PI)**.4);
    glow(x, -2, 20, .75);
  }
}

const INK = [.95, .98], SOFT = [.42, .55];
// MORNINGSTAR in two widths. A frame with room takes the wide one, a phone the narrow one.
const WIDE = [
  "#...#..##..###..#...#.#.#...#..###..###.#####..##..###.",
  "##.##.#..#.#..#.##..#.#.##..#.#....#......#...#..#.#..#",
  "#.#.#.#..#.#..#.##..#.#.##..#.#....#......#...#..#.#..#",
  "#.#.#.#..#.###..#.#.#.#.#.#.#.#.##..##....#...####.###.",
  "#...#.#..#.#.#..#..##.#.#..##.#..#....#...#...#..#.#.#.",
  "#...#.#..#.#..#.#..##.#.#..##.#..#....#...#...#..#.#..#",
  "#...#..##..#..#.#...#.#.#...#..##..###....#...#..#.#..#"
];
const NARROW = [
  "#...#.###.##..#..#.#.#..#.###.###.###.###.##.",
  "##.##.#.#.#.#.##.#.#.##.#.#...#....#..#.#.#.#",
  "#.#.#.#.#.#.#.##.#.#.##.#.#...#....#..#.#.#.#",
  "#.#.#.#.#.##..#.##.#.#.##.#.#.###..#..###.##.",
  "#...#.#.#.#.#.#.##.#.#.##.#.#...#..#..#.#.#.#",
  "#...#.#.#.#.#.#..#.#.#..#.#.#...#..#..#.#.#.#",
  "#...#.###.#.#.#..#.#.#..#.###.###..#..#.#.#.#"
];
// One dot of the wall for each dot of a letter, wherever the camera stands, so the strokes stay even.
function sharp(rows, x, y, ink, written = 1) {
  const columns = rows[0].length;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  lettering(rows.map(row => row.slice(0, Math.round(columns*written))), Math.round(lens.x+x*lens.zoom-columns/2), Math.round(lens.y+y*lens.zoom), ink);
  g.restore();
}

// The line climbs through a few dips. The morning star leads it, and shines once it is up.
const CHART = {x: 47.5, y: -20.5, w: 27, h: 14.4}, CLIMB = [0, .2, .11, .38, .27, .56, .45, .77, .67, 1], STEPS = 63;
function climb(u) {
  const i = Math.min(CLIMB.length-2, Math.floor(u*(CLIMB.length-1)+1e-6));
  return [CHART.x+1.4+u*(CHART.w-3.6), CHART.y-1.6-(CHART.h-3.6)*mix(CLIMB[i], CLIMB[i+1], u*(CLIMB.length-1)-i)];
}
function chart(drawn, t) {
  const {x, y, w, h} = CHART;
  box(x, y-h, .8, h, SOFT); box(x, y, w, .8, SOFT);
  g.beginPath();
  for (let i = 0; i<=STEPS*drawn; i++) i ? g.lineTo(...climb(i/STEPS)) : g.moveTo(...climb(0));
  stroke(INK, 1.1);
  const [sx, sy] = climb(Math.floor(STEPS*drawn)/STEPS), risen = ramp(drawn, .85, 1);
  const r = 1.9+1.1*risen+.3*Math.sin(t*TAU*.75), waist = .5+.15*risen;
  glow(sx, sy, 5+2*risen, .35+.3*risen);
  shape([sx, sy-r], [sx+waist, sy-waist], [sx+r, sy], [sx+waist, sy+waist], [sx, sy+r], [sx-waist, sy+waist], [sx-r, sy], [sx-waist, sy-waist]); fill(1);
}

// He types, and the chart follows the keys.
function prompt(typed, t) {
  if (typed>.14) chart(seg(typed, .3, 1.84), t);
  shape([31.5, -36.4], [34.1, -34.8], [31.5, -33.2]); fill(INK);
  const keys = clamp(Math.floor((typed-.14)/.18), 0, 9), place = i => i<4 ? [35.5+i*2.6, -35.7] : [32+(i-4)*2.6, -31.7];
  for (let i = 0; i<9; i++) {
    const u = seg(typed, .2+i*.18, .32+i*.18);
    if (u) box(...place(i), 1.8, 1.8, INK, u);
  }
  if (Math.floor(t*2+.5)%2===0 || typed>.2) { const [x, y] = place(keys); box(x, y-.9, 1.3, 3.4, INK); }
}

// A log scrolls beside the finished chart.
function results(t) {
  const scroll = (t-T.enter)*5.5;
  for (let i = 0; i<18; i++) {
    const y = -39-Math.max(0, scroll-15)+i*3.1;
    if (i*3.1<scroll && y>-38) box(31.5, y, 4+rand(i)*8, 1.4, i%4===0 ? INK : SOFT);
  }
  chart(1, t);
}

// Hand-lettered Wisconsin keepsake, drawn on the same dot grid as the terminal.
const alumni = [
  ".#..#...#.#.#.#.#...#.###",
  "#.#.#...#.#.###.##..#..#.",
  "###.#...#.#.###.#.#.#..#.",
  "#.#.#...#.#.#.#.#..##..#.",
  "#.#.###.###.#.#.#...#.###"
];
const varsity = [
  "##.......##",
  "##.......##",
  "##...#...##",
  ".##.###.##.",
  ".##.#.#.##.",
  "..##...##..",
  "..##...##.."
];
// Jack's own signature from the About page, without its underline, in three shades. Its letters are too fine
// for the wall's dots, so paint only says where it goes, and the player engraves it in smaller ones.
const SIGNED = [
  "................................................233333..............................",
  "..................................11.........133211..32.............................",
  "................................13331.......231..13..31.............23..............",
  "........233....................23..31......31....32.23.............323..............",
  ".......32131............1.....22..13......31..1323.13.............2221..............",
  ".....131..31...........33....23...23.....22..13132131............1313...............",
  ".....31..23...........322...13....31.....32133.1323332...........313................",
  "....31...32..........133....3....13......2331..321...3......132.22312331321331.1....",
  "...22...13...........331...22..2.32...........13.....3..1.21332.332321123.33213323.1",
  "..13....23..........232....3..1313............31.12333.2313.233132133.13313333333222",
  "..31..3.31..........3333..13.13.32...........13333123323231233133133123333331131331.",
  "..3..2223...231.23323232..1333.1322..........232..13.23333312332332331233.21........",
  ".13.22.31.1313.2321332111..21.1332312.......33..132...1112...1......................",
  ".1331.2333323223.1333132.....333.13.3.......333331..................................",
  "....1331.3333323323122......3131.............11.....................................",
  "...1332.111................3113.....................................................",
  "..1313....................22.3......................................................",
  ".13.31....................3.31......................................................",
  ".3113....................3112.......................................................",
  "13.3.....................313........................................................",
  "3131.....................33.........................................................",
  "332.................................................................................",
  "21.................................................................................."
];
function signature(t) {
  const {width, zoom, x, y} = lens, across = Math.floor(33*zoom-3), left = Math.round(x+8.5*zoom-across/2);
  return left+across<0 ? null : {rows: SIGNED, left, top: Math.round(y-28.4*zoom), across, fade: width*.06, alpha: night ? 1 : 1-1.6*sweep(t)};
}

function lettering(rows, x, y, ink) {
  rows.forEach((row, j) => {
    for (let i=0; i<row.length; i++) if (row[i]==="#") box(x+i, y+j, 1, 1, ink);
  });
}

// By day the plaque and the screen wash out as the camera sweeps off, so their fine lines do not flicker past.
const sweep = t => .6*pulse(t, 1.95, 2.2, 3, 3.4);

function plaque(t) {
  shape([-6,-50], [8.5,-57], [23,-50]); stroke(EDGE, 1);
  box(7.5,-58,2,2,BRIGHT);
  box(-9,-50,35,32,EDGE);
  box(-8,-49,33,30,PAPER);
  box(1,-48,15,10,EDGE);
  box(3,-38,11,1,EDGE);
  box(6,-37,5,1,EDGE);
  lettering(varsity, 3, -47, PAPER);
  sharp(alumni, 8.5, -34.6, night ? 1 : 0);
  if (!night) box(-9, -50, 35, 32, 1, 1.4*sweep(t));
}

function desk(t) {
  const flash = pulse(t, T.enter-.02, T.enter+.05, T.enter+.1, T.enter+.6);
  box(24, -15, 72, 2.4, [.42, .2]); box(28, -13, 2.4, 13, STEEL); box(89, -13, 2.4, 13, STEEL);
  box(36, -9, 12, 9, [.13, .6]); box(39, -6.5, 6, 1, EDGE);
  box(50.5, -19, 6, 4, STEEL); box(45.5, -16.4, 16, 1.6, [.4, .4]);
  round(28, -47, 51, 29.4, 2); fill([.17, .3]); stroke(EDGE, .9);
  round(29.8, -45.2, 47.4, 25.8, 1); fill([.05, .1]);
  g.save(); g.clip();
  // Morningstar has the screen from his first keys until the camera leaves. Then the terminal waits at an empty prompt.
  const word = lens.width<219 ? NARROW : WIDE, lit = pulse(t, .14, .6, 3, T.dark);
  if (t<T.enter || t>=T.dark) prompt(t<T.enter ? t : 0, t); else results(t);
  if (t>.14 && t<T.dark) sharp(word, 53.5, -43.9, INK, seg(t, .14, .8));
  if (t>=3 && t<T.dark) box(28, -47, 51, 29.4, [.05, .1], 1-lit);
  box(28, -47, 51, 29.4, 1, night ? .45*flash : sweep(t));
  g.restore();
  glow(53.5, -33, 44, .14+.16*lit+(night ? .25 : 0)*flash);
  // Keyboard
  round(74, -17.2, 19, 2.2, .8); fill([.55, .25]);
  for (let i = 0; i<6; i++) box(75.6+i*2.8, -17, 1.7, .8, [.9, .8], .8);
}

function fan(x, y, r, angle, speed) {
  oval(x, y, r, r); fill([.03, .16]); stroke([.42, .75], .8);
  const blur = clamp(speed*1.2-.2);
  if (blur>0) { oval(x, y, r*.82, r*.82); fill([.42, .5], blur*.55); }
  for (let i = 0; i<5; i++) {
    at(x, y, angle+i*TAU/5, 1, 1, () => {
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r*.55, -r*.55, r*.86, -r*.12); g.quadraticCurveTo(r*.5, r*.12, 0, 0);
      fill([.72, .92], 1-blur*.45);
    });
  }
  oval(x, y, r*.2, r*.2); fill(BRIGHT);
}

function racks(t, haste) {
  for (let column = 0; column<3; column++) {
    const x = RACKS+column*28;
    round(x, -52, 26, 52, 1.4); fill([.1, .5]); stroke([.36, .1], .9);
    box(x+1.4, -51, 23.2, 1, [.55, .85]);
    for (let row = 0; row<4; row++) {
      const y = -49+row*12, order = column*.16+(3-row)*.12;
      const start = T.racks+order, stop = T.done+.1+order*.7;
      const age = clamp(t-start, 0, 60), up = clamp(age, 0, .9), coast = clamp(t-stop, 0, 1.3);
      // The turns come to a whole number of blades, so the last frame meets the first.
      const span = stop-start-.45+.65, blade = TAU/5, peak = Math.round(15*span/blade)*blade/span;
      const speed = clamp(age/.9)*(1-coast/1.3);
      const turned = peak*(up*up/1.8+Math.max(0, Math.min(t, stop)-start-.9)+coast-coast*coast/2.6);
      const angle = (turned+1e-6)%blade;
      const on = pulse(t, start, start+.12, stop, stop+.5);
      const wave = .55+.45*Math.sin(t*5.2-column*1.1-row*.8);
      box(x+1.6, y, 22.8, 11, [.05+.09*on*wave, .3+.12*on*wave]);
      fan(x+7.4, y+5.5, 4.7, angle, speed); fan(x+17.4, y+5.5, 4.7, -angle, speed);
      for (let k = 0; k<3; k++) {
        const lit = on*(rand(k+row*3+column*13+Math.floor(t*7)%40)>.3 ? 1 : .25);
        box(x+23, y+1.6+k*3, 1.3, 1.7, [.14+.86*lit, .2+.8*lit]);
      }
      const hit = pulse(t, start, start+.08, start+.1, start+.55);
      if (hit>0) { box(x+1.6, y, 22.8, 11, [1, 1], hit*.26); }
      if (on) glow(x+13, y+6, 21, .1*on*(.6+.4*wave)+.14*hit);
    }
  }
  // In the whip pan the fans blur into their cases, which also keeps the picture from flickering.
  if (haste) for (let column = 0; column<3; column++) box(RACKS+1+column*28, -51, 24, 50, [.16, .52], haste);
  // Warm air rises off the racks.
  for (let i = 0; i<9; i++) {
    const on = pulse(t, T.racks+.8, T.racks+2, T.done, T.done+1);
    const u = ((t/T.end)*16+i/9)%1;
    if (on) box(RACKS+4+i*9+2*Math.sin(u*7+i), -54-u*20, .9, 3, [1, .4], on*.35*Math.sin(u*Math.PI));
  }
}

function steam(x, y, t, amount, size = 1) {
  if (amount<=0) return;
  for (let i = 0; i<9; i++) {
    const u = (t*22/T.end+i/9)%1, a = Math.sin(u*Math.PI)*amount;
    const drift = (2.4*Math.sin(u*5+i*2.1)+(i%3-1)*1.7)*size*(0.3+u);
    oval(x+drift, y-u*17*size, (1+u*2.2)*size, (1.5+u*2)*size); fill([.95, .55], a*(night ? .3 : .28));
  }
}

function cup(x, y, turn = 0, full = 0, scale = 1) {
  at(x, y, turn, scale, scale, () => {
    oval(5.2, -3.6, 2.2, 2); stroke(PAPER, 2.8); stroke([.95, .15], 1.2);
    g.beginPath(); g.moveTo(-5, -6.4); g.quadraticCurveTo(-4.8, 0, -1.8, .2); g.lineTo(1.8, .2); g.quadraticCurveTo(4.8, 0, 5, -6.4); g.closePath();
    stroke(PAPER, 1.8); fill([.8, .9]); stroke([.98, .15], .7);
    g.beginPath(); g.moveTo(.8, -5.4); g.quadraticCurveTo(3.7, -1, 1.4, -.3); g.lineTo(3, -1.2); g.lineTo(4.2, -5.6); g.closePath(); fill([.6, .55], .8);
    oval(0, -6.4, 5, 1.3); fill([.75, .7]); stroke([1, .15], .6);
    if (full) { oval(0, -6.2, 4*full, .95*full); fill([.12, .1]); }
  });
}

// ---------------------------------------------------------------- the chatbot
// A second screen hangs off the racks. The job wakes them, they wake it, and it opens a chat. Once Hermes has his coffee
// a question comes in, and the racks answer it a few words at a time.
const CHAT = {x: 281, y: -49.5, w: 36, h: 27}, WAKE = T.racks+.42, PRESS = {x: CHAT.x+27, y: CHAT.y+18.4};
const CHAT_WORD = [
  "###.#.#.###.###",
  "#...#.#.#.#..#.",
  "#...###.###..#.",
  "#...#.#.#.#..#.",
  "###.#.#.#.#..#."
];
const FEED = [[301, -6], [306, -6], [306, -23]];
// The words of the answer: how long each one is, line by line.
const ANSWER = [[4, 2, 5, 3, 4], [3, 5, 2, 4, 4], [5, 3, 4]], WORDS = ANSWER.flat().length;
const spark = (x, y, r) => { const w = .3*r; shape([x, y-r], [x+w, y-w], [x+r, y], [x+w, y+w], [x, y+r], [x-w, y+w], [x-r, y], [x-w, y-w]); };
function chatbot(t) {
  const {x, y, w, h} = CHAT, on = pulse(t, WAKE, WAKE+.12, T.done+.9, T.done+1.5), open = ramp(t, WAKE+.62, WAKE+.86);
  // It hooks over the last rack, and one pulse up its cable starts it.
  for (const hook of [286, 296]) { box(hook, -53.6, 2.4, 6, EDGE); box(hook, -53.6, 2.4, 1, BRIGHT); }
  g.beginPath(); FEED.forEach(([fx, fy], i) => i ? g.lineTo(fx, fy) : g.moveTo(fx, fy)); stroke([.24, .55], 1.2);
  const climb = seg(t, WAKE-.32, WAKE);
  if (climb>0 && climb<1) { const u = climb*22, [px, py] = u<5 ? [301+u, -6] : [306, -1-u]; box(px-1, py-1, 2, 2, 1); glow(px, py, 14, .7); }
  round(x, y, w, h, 2); fill([.17, .3]); stroke(EDGE, .9);
  round(x+1.5, y+1.5, w-3, h-3, 1); fill([.05, .1]);
  if (!on) { box(x+w-4, y+h-1.2, 1.4, .7, [.5, .8]); return; }
  g.save(); g.clip(); g.globalAlpha = on;
  const mx = x+w/2, asked = ramp(t, T.ping, T.ping+.18), thinking = pulse(t, T.ping+.3, T.ping+.45, T.reply-.08, T.reply), loved = ramp(t, T.tap, T.tap+.12);
  // Starting up: a spark and a bar that fills.
  if (open<1) {
    g.save(); g.globalAlpha = on*(1-open);
    spark(mx, y+11, 4.4*ramp(t, WAKE+.05, WAKE+.3)); fill(1);
    box(x+8, y+19, 18, 1.6, [.2, .3]); box(x+8, y+19, 18*ramp(t, WAKE+.12, WAKE+.6), 1.6, INK);
    g.restore();
  }
  g.globalAlpha = on*open;
  // The window: a name, a line and a box to type in.
  // From far off there is only room for the name.
  spark(x+5, y+5, 2.1); fill(.62, ramp(lens.zoom, .8, 1), .8);
  if (open>.5) sharp(CHAT_WORD, x+16.5, y+2.9, INK);
  box(x+1.5, y+7.6, w-3, .7, SOFT);
  round(x+3, y+h-5.4, w-6, 3, 1.4); stroke(SOFT, .7);
  if (Math.sin(t*TAU*1.1)>0) box(x+4.6, y+h-4.8, .8, 1.8, INK);
  // Until someone writes, the spark waits.
  if (asked<1) { spark(mx, y+14, 3+.4*Math.sin(t*TAU*.5)); fill(INK, .75*(1-asked)); }
  if (asked) {
    // The question, on the right
    const ax = x+w-3, wide = 14*asked;
    round(ax-wide, y+9.3, wide, 3.8, 1.4); fill(.62, asked, 1);
    if (asked===1) { box(ax-12.2, y+10.6, 4, 1.2, [.05, .1]); box(ax-7.2, y+10.6, 5.2, 1.2, [.05, .1]); }
  }
  if (thinking) for (let k = 0; k<3; k++) oval(x+5+k*2.8, y+16.4-1.1*Math.max(0, Math.sin(t*TAU*1.6-k*.9)), .9, .9), fill(INK, thinking);
  // The answer, on the left
  const said = Math.floor(WORDS*seg(t, T.reply, T.told)+1e-6);
  let n = 0;
  if (t>=T.reply) ANSWER.forEach((words, row) => {
    let at = x+4;
    for (const long of words) { if (n++<said) box(at, y+14.9+row*2.2, long, 1.1, INK); at += long+1; }
  });
  if (loved) at(PRESS.x+3, PRESS.y-.6, 0, .5*loved*(1+spring(t, T.tap, .6, 18, 6)), .5*loved*(1+spring(t, T.tap, .6, 18, 6)), () => { HEART(); fill(.62, 1, 1); });
  g.restore();
  const flash = pulse(t, WAKE, WAKE+.05, WAKE+.08, WAKE+.5);
  glow(mx, y+h/2, 30, on*(.13+.3*flash+.08*pulse(t, T.ping, T.ping+.1, T.ping+.15, T.ping+.6)));
}

const SPOUT = [BAR+32, -16.6];
function bar(t) {
  const x = BAR+14, pouring = pulse(t, T.pour, T.pour+.12, T.poured-.1, T.poured), hum = pouring*.25*Math.sin(t*90);
  box(x-6, -15, 58, 2.6, [.45, .2]); box(x-3, -12.4, 52, 12.4, [.1, .62]);
  for (let i = 0; i<5; i++) box(x+1+i*10, -10, 7, 8, [.16, .52]);
  g.save(); g.translate(hum, 0);
  // Body, group head and drip tray
  box(x+30, -36, 12, 20, [.2, .45]);
  round(x+4, -51, 40, 18, 2.4); fill([.26, .56]); stroke(EDGE, 1);
  box(x+6, -49.6, 36, 1.4, [.8, .95]); box(x+6, -36.4, 36, 1, [.12, .3]);
  const sheen = seg(t, 7.2, 8);
  if (sheen>0 && sheen<1) { g.save(); round(x+4, -51, 40, 18, 2.4); g.clip(); shape([x-6+56*sheen, -52], [x-1+56*sheen, -52], [x-9+56*sheen, -32], [x-14+56*sheen, -32]); fill(1, .55); g.restore(); }
  oval(x+13, -42, 4.6, 4.6); fill([.95, 1]); stroke([.5, .2], .9);
  const needle = -2.3+3.1*pulse(t, T.pour-.35, T.pour+.4, T.poured, T.poured+.8)+.06*Math.sin(t*37)*pouring;
  g.beginPath(); g.moveTo(x+13, -42); g.lineTo(x+13+3.6*Math.cos(needle), -42+3.6*Math.sin(needle)); stroke(.05, 1);
  for (let i = 0; i<3; i++) { oval(x+24+i*6, -42, 1.7, 1.7); fill(i===0 ? [.35+.65*pouring, .7-.6*pouring] : [.4, .55]); }
  round(x+11, -33.5, 14, 4, 1); fill([.5, .3]); box(x+16.4, -29.6, 3.4, 2.4, [.65, .3]);
  g.beginPath(); g.moveTo(x+12, -31.6); g.lineTo(x+1, -30); stroke([.12, .15], 2.2);
  box(x+4, -16.4, 38, 1.5, [.75, .3]);
  for (let i = 0; i<9; i++) box(x+6+i*3.4, -16, 1.6, .7, [.1, .8]);
  g.beginPath(); g.moveTo(x+36, -33); g.quadraticCurveTo(x+33, -26, x+31, -21); stroke([.7, .35], 1.3);
  // Cups keep warm on top.
  for (let i = 0; i<3; i++) { round(x+9+i*9.5, -56.4, 7.6, 5.4, [1, 1, 2.4, 2.4]); fill([.55, .9]); stroke([.75, .3], .6); }
  g.restore();
  if (pouring) {
    for (const dx of [-1.1, 1.1]) {
      g.beginPath(); g.moveTo(SPOUT[0]+dx, -27.4);
      const tail = ramp(t, T.pour, T.pour+.2)*7.2;
      g.quadraticCurveTo(SPOUT[0]+dx*(1+.4*Math.sin(t*23)), -24, SPOUT[0]+dx*.6, -27.4+tail); stroke([1, .1], 1);
    }
    glow(SPOUT[0], -24, 20, .22*pouring);
  }
  glow(x+24, -40, 36, .12+.12*pouring);
}

// ---------------------------------------------------------------- Hermes
// One outline, folded against his flank and spread for flight: [along, across] for each point, from the shoulder down the
// leading edge to the tip and back over the flight feathers. Along runs from 0 at the shoulder to 1 at the tip.
const FOLDED = [[-.1, 0], [-.1, 2.4], [.1, 3.1], [.3, 3.7], [.48, 3.5], [.68, 3.1], [.82, 2.2], [.96, 1.4], [1.04, 0], [1.1, -.9],
  [1, -1.3], [1, -2.6], [.86, -2.2], [.86, -3.8], [.7, -3], [.68, -4.5], [.5, -3.4], [.4, -4.4], [.18, -3.2], [-.06, -2.6]];
const SPREAD = [[-.06, .2], [-.05, 3.2], [.1, 3.6], [.26, 4], [.44, 3.8], [.6, 3.6], [.76, 2.7], [.92, 2], [1.02, .3], [1.12, -1.2],
  [.95, -2], [1.08, -5.8], [.79, -4.6], [.88, -9.4], [.6, -6.6], [.6, -11.6], [.36, -7.4], [.28, -11], [.12, -6.4], [-.04, -4.4]];
// The small feathers over the arm, and the shafts of the flight feathers
const COVERTS = [[-.14, 0], [.1, 2.4], [.5, 2.4], [.66, .4], [.5, -1.9], [.4, -3], [.3, -2.2], [.2, -3.2], [.08, -2.1], [-.06, -2.6]];
const SHAFTS = [[10, .62], [12, .5], [14, .36], [16, .2]];
const SHOULDER = {x: 12, y: -14};
// The line a wing follows from the shoulder. curl turns its tip: above 0 the tip rises, below 0 it folds in. A resting
// wing curves evenly, and a spread one bends at the wrist, so the hand can trail the arm.
function spine({open, span, curl}) {
  const heading = u => curl*mix(u, ease(seg(u, .2, .75)), open), line = [[0, 0]], steps = 14, wide = Math.min(1, mix(span/13.6, 1, open));
  for (let i = 0; i<steps; i++) { const a = heading((i+.5)/steps), [px, py] = line[i]; line.push([px+Math.sin(a)*span/steps, py+Math.cos(a)*span/steps]); }
  return ([along, across]) => {
    const u = clamp(along), i = Math.min(steps-1, Math.floor(u*steps)), f = u*steps-i, a = heading(u), past = (along-u)*span, w = across*wide;
    return [mix(line[i][0], line[i+1][0], f)+past*Math.sin(a)+w*Math.cos(a), mix(line[i][1], line[i+1][1], f)+past*Math.cos(a)-w*Math.sin(a)];
  };
}
// facing runs from -1, a left wing, to 1, a right one. The outline reshapes on the way, so it never flips or folds flat.
// from is how far along the wing comes into view: its root melts into the plumage, or passes behind him.
function wing(x, facing, arm, from = -1) {
  const {angle, open, span} = arm, right = (1+facing)/2, place = spine(arm);
  const outline = points => {
    const placed = points.map(place), n = placed.length;
    return placed.map(([px, py], i) => { const [qx, qy] = placed[(n-i)%n]; return [mix(-qx, px, right), mix(qy, py, right)]; });
  };
  const trace = points => { g.beginPath(); g.moveTo(...points[0]); for (let i = 1; i<points.length; i += 2) g.quadraticCurveTo(...points[i], ...points[(i+1)%points.length]); g.closePath(); };
  const [tx, ty] = place([1, 0]), far = Math.hypot(tx, ty) || 1;
  const shade = (v, a = 1) => {
    if (from<0) return tone(v, a);
    const fade = g.createLinearGradient(0, 0, facing*tx, ty);
    fade.addColorStop(clamp(from), tone(v, 0)); fade.addColorStop(clamp(from+3.6/far), tone(v, a));
    return fade;
  };
  const ink = (v, w, a) => { g.strokeStyle = shade(v, a); g.lineWidth = w; g.stroke(); }, paint = (v, a) => { g.fillStyle = shade(v, a); g.fill(); };
  at(x, SHOULDER.y, -facing*angle, 1, 1, () => {
    const edge = outline(FOLDED.map((point, i) => point.map((v, k) => mix(v, SPREAD[i][k], open))));
    trace(edge); ink(PAPER, 1.6); paint([mix(.34, .46, open), .42]); ink([mix(.76, .95, open), .1], mix(.8, 1, open));
    for (const [notch, root] of SHAFTS) {
      const [sx, sy] = place([root+.12*(1-open), -1]);
      g.beginPath(); g.moveTo(...edge[facing<0 ? 20-notch : notch]); g.lineTo(facing*sx, sy); ink([.62, .22], .6, .8*Math.abs(facing));
    }
    trace(outline(COVERTS.map(([along, across]) => [along, across*mix(1.05, 1, open)]))); paint([mix(.47, .6, open), .54]); ink([.68, .2], .5, .7);
  });
}
// As he turns, the near wing rides across his flank to the other side. The far one narrows away at the edge, and only
// changes sides once it is out of sight behind him. Each wing's shoulder, facing and width, left then right:
function sockets({torso = 0}) {
  const round = Math.cos(torso), far = Math.sign(round) || 1;
  return [{x: -SHOULDER.x*round, facing: -round, wide: 1}, {x: far*SHOULDER.x, facing: far, wide: Math.max(0, Math.abs(round)-.15)/.85}];
}
// The last feathers close over whatever a wing holds.
function fingers(pose) {
  const held = sockets(pose);
  pose.arms.forEach((arm, i) => {
    if (!arm.hold) return;
    const {x, facing, wide} = held[i], place = spine(arm);
    at(x, SHOULDER.y, 0, wide, 1, () => at(0, 0, -facing*arm.angle, facing, 1, () => {
      // Outlined where they cross the cup, and one with the wing behind it.
      const draw = (start, ...ink) => {
        for (const [across, reach] of [[-1.6, .9], [1.6, .7], [0, 1.7]]) { g.beginPath(); g.moveTo(...place([1-start/arm.span, across])); g.lineTo(...place([1+reach*arm.hold/arm.span, across*.9])); stroke(...ink); }
      };
      draw(.4, PAPER, 2.8*arm.hold); draw(3.4, [.44, .42], 1.9*arm.hold);
    }));
  });
}

// Feet tuck back in flight, and the tail shows.
function stance(feet, step) {
  for (const side of [-1, 1]) {
    const tuck = feet*5;
    at(side*5, -1.6+tuck*.2-Math.max(0, side*step), feet*.9, 1, 1+feet*.4, () => { oval(0, 0, 3.4, 1.9); stroke(PAPER, 1); fill([.62, .4]); for (const d of [-1.7, 0, 1.7]) box(d-.3, .2, .6, 1.6, [.2, .85]); });
  }
  if (feet) { shape([-5, -4], [5, -4], [3.4, 5*feet], [0, 7*feet], [-3.4, 5*feet]); fill([.34, .5]); stroke([.6, .2], .6); }
}

function body() {
  g.beginPath(); g.moveTo(-13, -28.6);
  g.quadraticCurveTo(-9.6, -24.6, -5, -24.4); g.lineTo(5, -24.4); g.quadraticCurveTo(9.6, -24.6, 13, -28.6);
  g.bezierCurveTo(13.6, -23, 15, -18, 14, -12); g.bezierCurveTo(13, -4, 8, -1.2, 0, -1.2);
  g.bezierCurveTo(-8, -1.2, -13, -4, -14, -12); g.bezierCurveTo(-15, -18, -13.6, -23, -13, -28.6); g.closePath();
}

// Light from one side shapes him.
function sideLight(rim) {
  const edge = g.createLinearGradient(rim>0 ? 15 : -15, 0, rim>0 ? 1 : -1, 0);
  edge.addColorStop(0, tone(1, Math.abs(rim)*(night ? .55 : .2))); edge.addColorStop(1, tone(1, 0));
  g.fillStyle = edge; g.fillRect(-16, -30, 32, 32);
  const shade = g.createLinearGradient(rim>0 ? -15 : 15, 0, 0, 0);
  shade.addColorStop(0, tone([0, .1], night ? .42 : .22)); shade.addColorStop(1, tone([0, .1], 0));
  g.fillStyle = shade; g.fillRect(-16, -30, 32, 32);
}

function eye(ex, ey, mood) {
  if (mood==="open" || mood==="wide") {
    const big = mood==="wide" ? 1.16 : 1;
    oval(ex, ey, 2.5*big, 3.3*big); fill([.01, .04]);
    oval(ex-.8, ey-1.3, 1*big, 1.1*big); fill(1);
    oval(ex+.9, ey+1.3, .5, .5); fill([.6, .8]);
  } else {
    g.beginPath(); g.arc(ex, ey+(mood==="happy" ? 1.4 : -.6), 2.7, mood==="happy" ? Math.PI*1.08 : .15, mood==="happy" ? Math.PI*1.92 : Math.PI-.15); stroke([.02, .05], 1.3);
  }
}

// He turns like a globe: what faces us slides round the edge and out of sight.
function turned(angle, draw) {
  const near = Math.cos(angle);
  if (near<.04) return;
  if (!angle) { draw(); return; }
  g.save(); body(); g.clip(); g.translate(-13*Math.sin(angle), 0); g.scale(near, 1); draw(); g.restore();
}

function plumage() {
  oval(0, -6, 10.4, 7.4); fill([.74, .94]);
  for (const [fx, fy] of [[-3.6, -5.6], [0, -4], [3.6, -5.6], [-1.8, -2.4], [1.8, -2.4]]) { g.beginPath(); g.moveTo(fx-1, fy-.6); g.lineTo(fx, fy+.5); g.lineTo(fx+1, fy-.6); stroke([.45, .4], .6); }
}
function mantle() {
  // His back: rows of feathers under a pale collar.
  for (let row = 0; row<4; row++) for (let i = 0; i<4-row%2; i++) {
    const fx = (i-(3-row%2)/2)*4.6, fy = -12.4+row*3;
    g.beginPath(); g.arc(fx, fy, 1.9, .15*Math.PI, .85*Math.PI); stroke([.68, .16], .8);
  }
  g.beginPath(); g.moveTo(-9, -17.4); g.quadraticCurveTo(0, -12.6, 9, -17.4); stroke([.78, .14], 1);
}
function mask([lx, ly]) {
  for (const side of [-1, 1]) { oval(side*5.7+lx*.35, -16.2+ly*.3, 7.5, 6.9); fill([.86, .99]); }
  shape([-4.6, -25.5], [4.6, -25.5], [0, -15.6]); fill([.4, .45]);
}
function features([lx, ly], eyes) {
  for (const side of [-1, 1]) eye(side*5.4+lx, -16.4+ly, eyes);
  shape([-1.7+lx*.6, -13.4+ly], [1.7+lx*.6, -13.4+ly], [lx*.7, -10.4+ly]); fill([.12, .1]);
}

// Carry the near cheek and eye through the side view as the far eye disappears.
function profile(head) {
  const u = pulse(head, -2.18, -1.64, -1.23, -.78);
  if (!u) return;
  at(12, -16, 0, u, 1, () => {
    oval(-1, 0, 3.5, 5.7); fill([.86,.99]);
    oval(0, 0, 1.5, 2.8); fill([.01,.04]);
    oval(-.3, -1, .55, .8); fill(1);
    shape([1,2], [4,4], [1,5]); fill(EDGE);
  });
}

// Each wing is drawn behind his body, and again over his flank while it is folded or holding something. On its way up the
// near one slips behind him from the shoulder down, so it is never see-through.
function drawWings(pose, front) {
  const [left, right] = pose.arms, [one, other] = sockets(pose);
  const layer = (arm, draw) => {
    const behind = Math.max(ramp(arm.open, .1, .55), ramp(arm.angle, .6, 1.2))*(1-arm.near);
    if (!front) draw(arm);
    else if (behind<1) draw(arm, mix(0, .95, behind));
  };
  layer(right, (arm, from) => at(other.x, 0, 0, other.wide, 1, () => wing(0, other.facing, arm, from)));
  layer(left, (arm, from) => wing(one.x, one.facing, arm, from));
}
function drawMug(pose) {
  const {mug} = pose;
  if (!mug) return;
  cup(mug.x, mug.y, mug.turn, mug.full);
  fingers(pose);
}

// torso and head are how far each has turned from us, in radians.
function owl(pose) {
  const {x, y, turn = 0, squash = 0, eyes = "open", look = [0, 0], feet = 0, blush = 0, rim = 0, torso = 0, head = 0} = pose;
  // Contact shadow
  const height = Math.max(0, -y), away = clamp(-Math.cos(torso));
  oval(x, .6, 14*(1-height/75), 1.8*(1-height/75)); fill([0, .35], [.75, .45*(1-height/60)]);
  at(x, y, turn, ...stretch(pose), () => {
    drawWings(pose, false);
    stance(feet, pose.step || 0);
    body(); stroke(PAPER, 2); fill([mix(.4, .33, away), mix(.45, .36, away)]);
    g.save(); body(); g.clip();
    turned(torso, plumage); if (torso) turned(torso-Math.PI, mantle);
    turned(head, () => mask(look));
    if (rim) sideLight(rim*(1-away));
    if (blush) for (const side of [-1, 1]) { oval(side*9.2, -11.6, 2.8, 1.7); fill(.6, blush*.9, 1); }
    g.restore();
    // The city lights his edge when he faces it.
    body(); stroke(EDGE, .9); if (away) stroke([.95, .05], 1.05, away);
    turned(head, () => features(look, eyes));
    profile(head);
    drawWings(pose, true); drawMug(pose);
  });
}

// He crosses the room in three beats: crouch, fly, land. Each beat starts from the pose the last one ends in.
const REST = -.04, RAISED = 2.25;
function crouching(pose, u, side, from) {
  const dip = Math.sin(Math.min(1, u*1.25)*Math.PI*.5)*(1-ramp(u, .6, 1)), glance = ramp(u, 0, .4);
  pose.squash = .24*dip-.16*ramp(u, .6, 1);
  pose.wings = [0, 0].fill(mix(REST, RAISED, ramp(u, .15, 1))); pose.open = [0, 0].fill(ramp(u, .1, .75));
  pose.look = [mix(from===HOME ? 1.8 : 0, side*1.6, glance), -.6*glance]; pose.eyes = "wide";
}
function flying(pose, u, side, high) {
  // Whole beats, so the wings leave and arrive raised. A long flight glides in the middle.
  const long = high>20, phase = u*TAU*(long ? 4 : 1), glide = long ? pulse(u, .38, .5, .62, .76) : 0;
  const flap = mix(RAISED-.76*(1-Math.cos(phase)), 1.62, glide), lean = .12*side*pulse(u, 0, .25, .75, 1);
  pose.y = -high*Math.sin(Math.PI*u**.82)**.85-1.6*Math.sin(phase)*(1-glide);
  // They close a little on the way up, and open wide to press down.
  pose.wings = [flap+lean, flap-lean]; pose.open = [0, 0].fill(1-.3*Math.max(0, -Math.sin(phase))*(1-glide));
  pose.squash = -.16*(1-ramp(u, 0, .3));
  pose.feet = pulse(u, 0, .3, .7, 1);
  pose.look = [side*1.7, .2]; pose.eyes = glide>.5 ? "happy" : "open";
}
function crossing(pose, t, [crouch, leap, land, from, to, high]) {
  const side = Math.sign(to-from), u = seg(t, leap, land);
  if (t<crouch || t>=land+1) return;
  pose.turn = side*mix(.42, -.34, ramp(u, .25, .95))*pulse(t, leap-.12, leap+.14, land-.1, land+.18);
  if (t<leap) { pose.x = from; crouching(pose, seg(t, crouch, leap), side, from); return; }
  if (t<land) { pose.x = mix(from, to, mix(u, ease(u), .72)); flying(pose, u, side, high); return; }
  pose.x = to; pose.squash = spring(t, land, .34, 13, 6.5);
  pose.wings = [0, 0].fill(mix(RAISED, REST, ramp(t, land, land+.5))); pose.open = [0, 0].fill(1-ramp(t, land+.08, land+.5));
  pose.look = [side*1.7*(1-ramp(t, land, land+.3)), 0];
}

const KEYS = 1.5;
function atTheKeys(pose, t) {
  const typing = pulse(t, .08, .2, 1.72, 1.8), windUp = pulse(t, 1.62, 1.88, 1.91, T.enter), tap = Math.sin(t*TAU*2.8);
  pose.turn = -.05*typing; pose.look = [-1.7, .9];
  // One wing lies along the keys, taps, then swings up for Enter.
  pose.wings = [KEYS+.13*typing*tap+windUp*.85, REST+typing*.05*tap+windUp*.35];
  pose.squash = .025*typing*tap-.09*windUp+spring(t, T.enter, .17, 15, 7);
  if (t<=T.enter || t>T.crouch) return;
  const u = ramp(t, T.enter, T.enter+.5);
  pose.look = [mix(-1.7, 1.9, u), mix(.9, 0, u)]; pose.wings = [mix(KEYS, REST, u), REST]; pose.eyes = "wide";
}
// A little dance as the racks wake
function dancing(pose, t) {
  const beat = Math.abs(Math.sin((t-3)*TAU*.9));
  pose.look = [1.8, -.2]; pose.eyes = "happy";
  pose.y = -2.6*beat*pulse(t, 3, 3.2, 4.5, 4.7); pose.squash = .06*(1-beat);
  pose.wings = [0, 0].fill(REST+.5*beat*pulse(t, 3, 3.3, 4.3, 4.6));
}
// Between sips one wing holds the cup out at his side, handle showing. Right under his beak it would look like an open mouth.
const ASIDE = 9.5, HELD = -3.2;
// He takes it on his right as we see him. At the window it changes sides during the first sip, so he can lean round to the lights.
const aside = t => ASIDE*(1-2*ramp(t, T.taste, T.tasted));
// Lift first, tip only after contact, then level the rim before lowering.
function drink(pose, t, start, end, up, remaining) {
  const tilt = pulse(t, start, start+.26, end-.22, end);
  const swallow = pulse(t, start+.18, start+.32, start+.34, start+.49);
  const turn = -.23*tilt;
  const rim = mix(-8, -11.2, up) - .35*swallow;
  const y = rim+6.4*Math.cos(turn);
  pose.grip = 1-(t<T.away ? ramp(t, T.crouchBack-.19, T.crouchBack) : ramp(t, T.release, T.crouchHome));
  const side = aside(t)*(1-up); pose.beside = side/ASIDE;
  pose.mug = {x: side-6.4*Math.sin(turn), y: y+(HELD+1.6)*Math.abs(pose.beside)*pose.grip, turn, full: remaining-.2*ramp(t, start+.12, end)};
  pose.look = [0,.65*(1-up)-.35*swallow];
  pose.squash += -.025*tilt+.02*swallow;
  pose.blush = pulse(t, start-.06, start+.23, end, end+.32);
  if (t>start-.07 && t<end+.18) pose.eyes = "happy";
}

// How a squash or a turn stretches him, and a point in the room as it sits on his own body.
const stretch = ({squash = 0, torso = 0}) => [1+squash*.55-.14*Math.sin(torso)**2, 1-squash];
function onHim(pose, x, y) {
  const dx = x-pose.x, dy = y-pose.y, c = Math.cos(pose.turn), s = Math.sin(pose.turn), [wide, tall] = stretch(pose);
  return [(c*dx+s*dy)/wide, (c*dy-s*dx)/tall];
}
// A wing bends to put its tip on a point beside him. The elbow points out, and swings under when he reaches up.
function toward(side, x, y) {
  const out = side*x-SHOULDER.x, down = y-SHOULDER.y, chord = Math.max(4, Math.hypot(out, down)), aim = Math.atan2(out, down);
  const slack = 1-Math.min(.96, chord/11), half = Math.sqrt(10-Math.sqrt(100-120*Math.min(slack, .3)))*mix(-1, 1, ramp(aim, .9, 1.9));
  return {angle: aim-half, curl: 2*half, span: half ? chord*half/Math.sin(half) : chord, open: 0};
}
// The same on his turned body, where the left wing swings less and the right one is drawn narrower.
function reaching(pose, side, x, y) {
  const [left, right] = sockets(pose);
  if (side>0) return toward(side, SHOULDER.x+(x-SHOULDER.x)/Math.max(.75, right.facing*right.wide), y);
  const arm = toward(side, x-left.x-SHOULDER.x, y);
  return {...arm, angle: arm.angle/Math.max(.75, -left.facing)};
}
const mixed = (a, b, u) => Object.fromEntries(Object.keys(a).map(key => [key, mix(a[key], b[key], u)]));

function atTheBar(pose, t) {
  const reach = ramp(t, T.swap, T.swapped);
  pose.look = [1.7*(1-reach), .65*reach];
  // One wing brings the cup from the tray to his side.
  pose.grip = ramp(t, T.swapped-.2, T.swapped);
  pose.beside = 1;
  if (t>=T.swapped-.2) pose.mug = grasp(pose, pickedUp(t), 1, ramp(t, T.swapped-.2, T.swapped));
  if (t>=T.swapped) drink(pose, t, T.sip, T.lower, pulse(t,T.raise, T.sip, T.lower, 10.22), 1);
  reading(pose, t);
}
// The screen calls him. He leans round to it with his cup, follows the answer down, and gives it a heart.
function reading(pose, t) {
  const turn = pulse(t, T.ping+.08, T.ping+.45, T.tap+.4, T.crouchBack);
  if (!turn) return;
  const down = seg(t, T.reply, T.told), line = down*3%1*(down<1 ? 1 : 0);
  pose.torso = .3*turn; pose.head = .52*turn;
  pose.look = [mix(pose.look[0], -1.5+.9*line, turn), mix(pose.look[1], -1.3+.5*down, turn)];
  pose.eyes = t<T.reply-.2 ? "wide" : t>T.told ? "happy" : pose.eyes;
  pose.squash += spring(t, T.ping+.05, -.07, 16, 7)+spring(t, T.tap, .09, 15, 6);
}

// A cup on its way into his wings, and the last stretch of it as he sees it, where his feather tips close round it.
// Off the tray it goes up and over the empty cup, comes down along his flank, clear of his eyes, and in to his side.
function pickedUp(t) {
  const over = ramp(t, T.swap, T.swap+.38), down = ramp(t, T.swap+.24, T.swapped), home = ramp(t, T.swapped-.16, T.swapped), up = pulse(t, T.swap, T.swap+.2, T.swap+.24, T.swapped);
  return {x: mix(TRAY.x, BAR+14, over)+(ASIDE-14)*home, y: mix(TRAY.y, HELD, down)-2*up, turn: 0};
}
const offTheSill = t => carry(SILL, {x: LOOK+ASIDE, y: HELD}, ramp(t, T.reach, T.lifted), 3);
const grasp = (pose, cup, full, hold) => ({...cup, x: cup.x-pose.x, full, hold});

// The head leads each pivot by a fraction of a beat. Step onto the planted foot.
function atTheGlass(pose, t) {
  const pivot = pulse(t, T.away, T.gaze, T.turnBack, T.turnBack+.78);
  // He takes in the view, and turns his head along the shore once.
  const along = pulse(t, 17.9, 18.5, 19.2, 19.8);
  pose.torso = -Math.PI*pivot;
  pose.head = -Math.PI*pulse(t, T.away-.14, T.gaze-.11, T.turnBack-.11, T.turnBack+.66)+1.62*along;
  pose.wings = pose.wings.map(angle => angle+.3*pulse(t, 17.1, 17.4, 17.5, 17.9));
  const weight = Math.sin(pivot*Math.PI);
  pose.step = 2*Math.sin(pivot*TAU);
  pose.turn += .085*weight;
  pose.squash += .07*weight;
  pose.look = [pose.look[0]+1.3*Math.max(weight, ramp(t,T.turnBack+.21,T.reach)), .75*weight];
  if (t<T.reach) return;
  const reach = ramp(t, T.reach, T.lifted);
  pose.look = [1.3*(1-reach),.65];
  pose.grip = ramp(t, T.lifted-.2, T.lifted);
  pose.beside = 1;
  if (t>=T.lifted-.12) pose.mug = grasp(pose, offTheSill(t), .8, ramp(t, T.lifted-.12, T.lifted));
  if (t>=T.lifted) {
    if (t<T.peek) drink(pose, t, T.taste, T.tasted, pulse(t, T.lifted, T.taste, T.tasted, T.peek), .8);
    else drink(pose, t, T.again, T.drained, pulse(t, T.again-.4, T.again, T.drained, T.sated), .6);
    // Between sips he leans back round to the lights, cup in his wings.
    const lean = pulse(t, T.admire, T.admire+.6, T.again-.85, T.again-.35);
    pose.torso = -.3*lean; pose.head = -.52*lean;
    pose.look = [pose.look[0]+1.1*lean, mix(pose.look[1], -1, lean)];
    if (t>T.peek+.2 && (t<T.admire+.2 || t>T.drained)) pose.eyes = "happy";
  }
}

// A stretch, then back to the keys
function settling(pose, t) {
  const u = t-T.landHome, turn = ramp(u, .3, .65), stretch = pulse(u, .5, .8, .95, 1.3), type = ramp(u, 1.1, 1.65);
  pose.look = [mix(pose.look[0], -1.7, turn), .9*turn];
  pose.wings = pose.wings.map((angle, i) => angle+(i ? 0 : (KEYS-REST)*type)+1.5*stretch); pose.open = pose.open.map(open => Math.max(open, .9*stretch)); pose.squash += -.05*stretch;
}

function groundPose(pose, t) {
  if (t<T.enter+.9) atTheKeys(pose, t);
  else if (t<T.crouch) dancing(pose, t);
  if (t>=T.land && t<T.crouchBack) atTheBar(pose, t);
  if (t>=T.landBack && t<T.crouchHome) atTheGlass(pose, t);
  if (t>T.landHome+.3) settling(pose, t);
}

const blinkAt = [1.2, 3.6, 4.7, 7.6, 15.55, 23.9, 24.7, 28.75];
const FLIGHTS = [[T.crouch, T.leap, T.land, HOME, BAR, 33], [T.crouchBack, T.leapBack, T.landBack, BAR, LOOK, 33], [T.crouchHome, T.leapHome, T.landHome, LOOK, HOME, 13]];
function posed(t) {
  const x = t<T.leap || t>=T.leapHome ? HOME : t<T.leapBack ? BAR : LOOK;
  const pose = {x, y: 0, turn: 0, squash: 0, wings: [REST, REST], open: [0, 0], look: [0, 0], feet: 0, eyes: "open"};
  for (const flight of FLIGHTS) crossing(pose, t, flight);
  groundPose(pose, t);
  if (pose.eyes==="open" && blinkAt.some(b => t>b && t<b+.13)) pose.eyes = "shut";
  // Light comes from whatever he faces.
  pose.rim = mix(pose.x<150 ? -.9 : pose.x<300 ? .5 : .9, -.8, pulse(t, T.ping, T.ping+.4, T.tap+.4, T.crouchBack));
  return pose;
}

// The wing that leaves the cup for the screen, from when to when
const TAPS = [T.told-.3, T.tap, T.tap+.12, T.tap+.5];
// Which wing is on which cup, and how firmly: [side, cup, reach out, touch, let go, back].
const HANDS = [[-1, emptyCup, T.crouch-.75, T.crouch-.5, T.crouch-.05, T.crouch+.1], [1, fullCup, T.swap-.3, T.swap-.06, T.swapped-.02, T.swapped],
  [1, fullCup, T.reach-.2, T.reach, T.lifted-.02, T.lifted], [-1, fullCup, T.setDown-.2, T.setDown, T.down, T.down+.25]];
// Folded wings curl in along his flanks. near keeps a wing in front of him while it carries, and hold closes its feathers. In flight the tips follow the shoulder a moment late, so a beat rolls out along the wing.
function hermes(t) {
  const pose = posed(t), before = posed((t+T.end-.05)%T.end).wings;
  pose.arms = pose.wings.map((angle, i) => {
    const side = i ? 1 : -1, open = pose.open[i], lag = mix(.6, 1.2, open)*Math.tanh(1.5*(before[i]-angle));
    let near = 0, arm = {angle, open, span: mix(13.6, 25, open), curl: mix(-.55+.48*ramp(angle, .3, 1.3), -.3, open)+lag};
    for (const [hand, mug, out, touch, off, back] of HANDS) {
      const hold = hand===side ? pulse(t, out, touch, off, back) : 0;
      if (!hold) continue;
      const {x, y} = mug(t, {...pose, mug: null});
      arm = mixed(arm, reaching(pose, side, ...onHim(pose, x, y-1)), hold); near = hold;
    }
    if (pose.mug) {
      // Both wings close round it for a sip. Beside him, the nearer one cradles it and the other rests.
      const beside = side*(pose.beside || 0), grip = pose.grip*(1-Math.max(0, -beside)), cradle = Math.max(0, beside);
      arm = mixed(arm, reaching(pose, side, pose.mug.x+side*mix(6.6, 2.2, cradle), pose.mug.y-mix(2.6, .2, cradle)), grip);
      near = Math.max(near, grip);
    }
    const tap = side<0 ? pulse(t, ...TAPS) : 0;
    if (tap) arm = mixed(arm, reaching(pose, side, ...onHim(pose, PRESS.x, PRESS.y)), tap);
    near *= 1-tap;
    return {...arm, near, hold: ramp(near, .5, 1)};
  });
  return pose;
}

// The empty cup goes out and the full one comes back, so each loop starts with one cup on each side. He leaves the empty one
// beside the tray, and it moves under the spout while the camera is away.
const DESK = {x: 84, y: -17.2}, TRAY = {x: SPOUT[0], y: SPOUT[1]}, GRAB = {x: HOME-16, y: -3}, SPARE = {x: BAR+21, y: -16.6}, SILL = {x: LOOK+19, y: 0};
const carry = (a, b, u, arc) => ({x: mix(a.x, b.x, u), y: mix(a.y, b.y, u)-arc*4*u*(1-u), turn: mix(a.turn || 0, b.turn || 0, u)});
// In flight a cup hangs from his talons.
function flown(t, pose, from, to, leap, land) {
  const talons = {x: pose.x-Math.sin(pose.turn)*3, y: pose.y+9.4-1.5*(1-pose.feet), turn: -pose.turn*.5+.08*Math.sin(t*9)};
  return carry(carry(from, talons, ramp(t, leap, leap+(leap===T.leap ? .18 : .2)), 0), to, ramp(t, land-.16, land), 0);
}
function emptyCup(t, pose) {
  if (t<T.crouch-.5) return {...DESK, full: 0};
  if (t<T.leap) return {...carry(DESK, GRAB, ramp(t, T.crouch-.5, T.crouch-.05), 6), full: 0, front: true};
  if (t<T.land) return {...flown(t, pose, GRAB, SPARE, T.leap, T.land), full: 0, front: true};
  return {...(t<T.gaze ? SPARE : TRAY), full: 0};
}
function fullCup(t, pose) {
  if (pose.mug) return null;
  const held = {x: pose.x+aside(t<T.landBack ? T.crouchBack : T.crouchHome), y: pose.y-1.6};
  if (t<T.swap) return {...TRAY, full: ramp(t, T.pour+.15, T.poured)};
  if (t<T.swapped) return {...pickedUp(t), full: 1, front: true};
  if (t<T.leapBack) return {...held, full: .8, front: true};
  if (t<T.landBack) return {...flown(t, pose, held, SILL, T.leapBack, T.landBack), full: .8, front: true};
  if (t<T.lifted) {
    const lift = ramp(t, T.reach, T.lifted);
    return {...offTheSill(t), full:.8, front:true, steams:.6*(1-lift)};
  }
  if (t<T.leapHome) return {...held, full: .4, front: true};
  if (t<T.landHome) return {...flown(t, pose, held, GRAB, T.leapHome, T.landHome), full: .4, front: true};
  return {...carry(GRAB, DESK, ramp(t, T.setDown, T.down), 9), full: .4*(1-ramp(t, T.down+.2, T.down+.9)), front: t<T.down};
}
// Drawn left to right, whichever cup is which.
const mugs = (t, pose) => [emptyCup(t, pose), fullCup(t, pose)].filter(Boolean).sort((a, b) => a.x-b.x);

const HEART = () => { g.beginPath(); g.moveTo(0, 3.6); g.bezierCurveTo(-6.4, -.8, -3.4, -5.2, 0, -2.1); g.bezierCurveTo(3.4, -5.2, 6.4, -.8, 0, 3.6); g.closePath(); };
function hearts(t, pose) {
  // One big heart beats above him, then small ones scatter and trail him home.
  const big = pulse(t, T.sip+.1, T.sip+.4, 9.95, 10.3);
  if (big) {
    const beat = 1+.16*Math.max(0, Math.sin((t-T.sip)*TAU*1.15))**3, pop = 1+spring(t, T.sip+.1, .5, 16, 6);
    at(BAR+1, -36-3*ramp(t, T.sip, 10.2), .06*Math.sin(t*3), big*beat*pop*1.35, big*beat*pop*1.35, () => { HEART(); stroke(PAPER, 1.2, .8); fill(.62, 1, 1); });
    glow(BAR+1, -38, 22, .13*big, 1);
  }
  for (let i = 0; i<12; i++) {
    const born = T.leapBack+.12+i*.12, u = seg(t, born, born+1.1);
    if (u<=0 || u>=1) continue;
    const from = hermes(born);
    at(from.x+4, from.y-12+u*7+3*Math.sin(i*2), .3*Math.sin(i), 1, 1, () => { const s = .5*(1-u); g.scale(s, s); HEART(); fill(.62, 1, 1); });
  }
}

// Three small ones rise from the last sip at the window.
function afterglow(t) {
  for (let i = 0; i<3; i++) {
    const u = seg(t, T.drained-.3+i*.24, T.drained+.8+i*.24);
    if (u>0 && u<1) at(LOOK-7+i*7+2*Math.sin(u*5+i), -29-u*13, .2*Math.sin(u*4+i), 1, 1, () => { const s = .62*Math.sin(u*Math.PI)**.6; g.scale(s, s); HEART(); fill(.62, 1, 1); });
  }
}

// The burst opens behind his head and frames it.
function burst(t) {
  for (let i = 0; i<16; i++) {
    const born = T.sip+.2+i*.09, u = seg(t, born, born+1.5);
    if (u<=0 || u>=1) continue;
    const way = -Math.PI*(.02+.62*((i*7)%16)/15), far = (25+rand(i)*17)*(1-(1-u)**2.2);
    at(BAR+Math.cos(way)*far*1.3, -18+Math.sin(way)*far*.8+u*u*7, rand(i)*1.2-.6, 1, 1, () => { const s = (.3+.35*rand(i+9))*Math.sin(Math.PI*Math.min(1, u*1.25+.12))**.5; g.scale(s, s); HEART(); fill(.62, 1, 1); });
  }
}

function dust(t) {
  // Dust on each take-off and landing
  for (const [when, x] of [[T.leap, HOME], [T.land, BAR], [T.leapBack, BAR], [T.landBack, LOOK], [T.landHome, HOME]]) {
    const u = seg(t, when, when+.6);
    if (u<=0 || u>=1) continue;
    for (let i = 0; i<10; i++) { const side = i%2 ? 1 : -1, far = (5+rand(i)*16)*(1-(1-u)**3); oval(x+side*(8+far), -1.2-rand(i+4)*6*u, 1.5*(1-u)+.4, 1.2*(1-u)+.3); fill([.8, .4], (1-u)*.7); }
  }
}
function streaks(t, pose) {
  // Air streaks behind him in flight
  for (const [leap, land, side] of [[T.leap, T.land, 1], [T.leapBack, T.landBack, -1]]) {
    const u = seg(t, leap, land), a = pulse(u, .1, .3, .6, .85);
    if (a>0) for (let i = 0; i<5; i++) box(pose.x-side*(20+i*5+12*rand(i))-(side>0 ? 14 : 0), pose.y-24+i*5.4, 10+8*rand(i+2), .7, [.8, .35], a*.5);
  }
}
function sparks(t) {
  // Keystrokes fly off as sparks
  for (let i = 0; i<9; i++) {
    const u = seg(t, .26+i*.18, .76+i*.18);
    if (u>0 && u<1) box(82+4*rand(i)-10*u, -18-14*u+3*u*u, 1.6*(1-u)+.5, 1.6*(1-u)+.5, [1, .1], 1-u);
  }
}

// ---------------------------------------------------------------- the frame
function finish(width, height, floor) {
  // A polished floor mirrors the room.
  g.setTransform(1, 0, 0, 1, 0, 0);
  const deep = Math.ceil(height-floor);
  if (deep>0) {
    box(0, floor, width, deep, [.035, .95]);
    g.save(); g.beginPath(); g.rect(0, floor, width, deep); g.clip();
    g.globalAlpha = night ? .42 : .3;
    g.setTransform(1, 0, 0, -.8, 0, floor+.8*floor);
    g.drawImage(g.canvas, 0, 0, width, floor, 0, 0, width, floor);
    g.restore();
    const fade = g.createLinearGradient(0, floor, 0, height+2);
    fade.addColorStop(0, tone(PAPER, 0)); fade.addColorStop(1, tone(PAPER, .85));
    g.fillStyle = fade; g.fillRect(0, floor, width, deep);
    box(0, floor-.4, width, .9, [.5, .35]);
  }
  // The caption sits on calm air, and the corners fall away.
  const veil = g.createLinearGradient(0, 0, 0, height*.27);
  veil.addColorStop(0, tone(PAPER, 1)); veil.addColorStop(.45, tone(PAPER, .8)); veil.addColorStop(1, tone(PAPER, 0));
  g.fillStyle = veil; g.fillRect(0, 0, width, height*.27);
  for (const side of [0, 1]) {
    const edge = g.createLinearGradient(side ? width : 0, 0, side ? width*.88 : width*.06, 0);
    edge.addColorStop(0, tone(PAPER, .8)); edge.addColorStop(1, tone(PAPER, 0));
    g.fillStyle = edge; g.fillRect(side ? width*.88 : 0, 0, side ? width*.12 : width*.06, height);
  }
}

// Paints one frame, and returns the signature to engrave on it, if the plaque is in view.
export function paint(context, width, height, ms, isNight) {
  g = context; night = isNight;
  const t = ((ms/1000)%T.end+T.end)%T.end;
  const [cx, z, fy] = camera(t);
  const zoom = z*Math.min(1, width/224)**.75;
  const haste = .72*pulse(t, 2.05, 2.35, 3.05, 3.4);
  const jolt = spring(t, T.enter, 1.1, 34, 9)+spring(t, T.land, 1.6, 30, 8)+spring(t, T.landBack, 1.3, 30, 8)+spring(t, T.landHome, .8, 30, 9);
  const floor = fy*height+jolt;
  lens = {width, zoom, x: width/2-cx*zoom, y: floor};
  const view = (px, pz) => g.setTransform(zoom*pz, 0, 0, zoom*pz, width/2-px*zoom*pz, floor);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.lineJoin = g.lineCap = "round";
  box(0, 0, width, height, PAPER);
  // Far to near: city, wall, machines, Hermes, lamps
  city(t, cx, z, view, zoom);
  // The city dims while the racks draw their power. That also keeps the quick pan from flickering.
  if (haste) { g.setTransform(1, 0, 0, 1, 0, 0); box(0, 0, width, height, [.12, .93], haste*1.2); }
  view(cx, 1); wall(1-haste); cable(t); plaque(t); desk(t); racks(t, haste); bar(t); chatbot(t);
  const pose = hermes(t), cups = mugs(t, pose);
  for (const m of cups) if (!m.front) cup(m.x, m.y, m.turn, m.full);
  steam(SPOUT[0], -23, t, pulse(t, T.pour+.4, 5.6, T.swap, T.swap+.3));
  steam(84, -24, t, pulse(t, T.down, T.down+.2, T.down+.3, T.down+.8));
  for (const m of cups) if (m.steams) steam(m.x, m.y-6, t, m.steams, .8);
  dust(t); streaks(t, pose); sparks(t); burst(t); owl(pose);
  for (const m of cups) if (m.front) cup(m.x, m.y, m.turn, m.full);
  if (!pose.mug) at(pose.x, pose.y, pose.turn, ...stretch(pose), () => fingers(pose));
  if (pose.mug) steam(pose.x+pose.mug.x, pose.y+pose.mug.y-7, t, .55*ramp(pose.mug.y,-4.8,-1.6), .8);
  hearts(t, pose); afterglow(t);
  const kick = spring(t, T.land-.6, .12, 4, 1.1)*(1-ramp(t, 9.5, 10.5));
  lamp(58, -72, t, 0); lamp(BAR+10, -72, t, kick);
  finish(width, height, floor);
  return signature(t);
}
