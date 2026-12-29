// Hermes's coffee break, as a pure function of time: paint(g, width, height, time, night).
// The player turns the picture into dots, so only two channels matter here. Red is brightness and
// green is how pink a spot is. World units are cells at zoom 1, with the floor at y = 0 and up negative.
export const cycle = 15000;
export const poster = 9600;

const TAU = Math.PI*2;
const HOME = 104, BAR = 268;
const T = {enter: 2.05, racks: 3.1, pour: 4.55, poured: 6.5, crouch: 4.95, leap: 5.35, land: 7.05,
           swap: 7.25, swapped: 7.85, raise: 8.0, sip: 8.45, lower: 9.75, crouchBack: 10.35, leapBack: 10.7,
           landBack: 12.4, setDown: 12.6, down: 13.05, done: 12.2, clear: 14.35, end: 15};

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

let g, night;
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
  [0, 78, 1.34, .93], [1.7, 82, 1.5, .95], [2.15, 88, 1.44, .94], [3.25, 184, 1.22, .92], [3.9, 194, 1.26, .92],
  [4.95, 180, .68, .84], [5.4, 174, .7, .84], [6.2, 202, .92, .95], [7.0, 272, 1.2, .92], [7.9, 281, 1.36, .93],
  [8.6, 281, 1.6, .945], [9.8, 278, 1.7, .95], [10.45, 260, 1.24, .93], [11.4, 186, .84, .92], [12.4, 110, 1.1, .92],
  [13.4, 86, 1.3, .92], [15, 78, 1.34, .93]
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

// ---------------------------------------------------------------- outside the window
function heavens(t) {
  const sky = g.createLinearGradient(0, -110, 0, -14);
  sky.addColorStop(0, tone([.03, .62])); sky.addColorStop(1, tone([.27, .97]));
  g.fillStyle = sky;
  g.fillRect(-300, -160, 1000, 160);
  for (let i = 0; i<70; i++) {
    const x = -60+i*7.3+rand(i)*6, y = -112+rand(i+90)*84;
    if (night) box(x, y, .8, .8, 1, .25+.55*(.5+.5*Math.sin(t*TAU/T.end*(2+i%5)+i)));
  }
  // The moon by night and the sun by day hang where the flight passes.
  const mx = 222, my = -58;
  glow(mx, my, 44, .34);
  for (const r of night ? [] : [26, 19]) { oval(mx, my, r, r); fill(1, .3); }
  oval(mx, my, 11, 11); fill([.9, 1]);
  if (night) { for (const [x, y, r] of [[-4, -2, 2.6], [3, 3.4, 2], [3.6, -4.4, 1.5], [-1, 5, 1.2]]) { oval(mx+x, my+y, r, r); fill(.72); } }
  if (!night) for (const [x, y, s] of [[70, -78, 1.2], [150, -92, .8], [286, -84, 1.1], [360, -70, .9]]) {
    const drift = 8*Math.sin(t*TAU/T.end+x);
    for (const [dx, dy, r] of [[-9, 0, 5], [0, -3, 7], [9, 0, 5.5]]) { oval(x+drift+dx*s, y+dy*s, r*s*1.5, r*s*.8); fill(1); }
  }
  // A meteor crosses during the flight.
  const m = seg(t, 5.5, 6.25);
  if (night && m>0 && m<1) {
    g.beginPath(); g.moveTo(262-90*m, -104+36*m); g.lineTo(262-90*m+18, -104+36*m-7.2); stroke(1, 1, Math.sin(m*Math.PI));
  }
}

// Madison: low roofs and the Capitol dome.
function roofs(t) {
  for (let i = 0; i<34; i++) {
    const x = -40+i*12, h = 9+rand(i+7)*17*(Math.abs(x-146)<32 ? .35 : 1);
    box(x, -15-h, 12.5, h+4, [.1, .72]);
    for (let k = 0; k<5; k++) if (rand(i*9+k)>.5) {
      const lit = rand(i*9+k+Math.floor(t/3+rand(k+i)*5)%5*31)>.25;
      box(x+2+(k%3)*3.4, -12-h+3+Math.floor(k/3)*5, 1.3, 1.7, [lit ? .66 : .2, .94]);
    }
  }
}

function capitol() {
  const c = 146, stone = [.55, .6], line = [.75, .2];
  glow(c, -34, 34, .2);
  box(c-26, -24, 52, 12, stone); box(c-15, -29, 30, 6, stone);
  for (let i = -5; i<=5; i++) box(c+i*4.6-.5, -22, 1, 9, [.2, .9]);
  box(c-9, -38, 18, 10, stone);
  for (let i = -3; i<=3; i++) box(c+i*2.6-.4, -37, .8, 8, [.2, .9]);
  g.beginPath(); g.ellipse(c, -38, 9, 12, 0, Math.PI, 0); fill([.62, .54]); stroke(line, .8);
  box(c-2.2, -54, 4.4, 5, stone); box(c-.5, -59, 1, 6, line);
}

function wall(t) {
  // A loft wall below a steel-framed window.
  box(-200, -14, 800, 14, WALL);
  box(-200, -15, 800, 1.6, [.26, .4]);
  for (let x = -20; x<420; x += 46) box(x-.9, -150, 1.8, 136, [.13, .35]);
  for (const y of [-52, -94]) box(-200, y, 800, 1.3, [.12, .4]);
  if (night) glow(222, -30, 95, .1);
  // Moonlight or sunlight falls across the wall in slanted panes.
  for (let x = 20; x<400; x += 46) { shape([x, 0], [x+22, 0], [x+34, -14], [x+12, -14]); fill([.5, 1], [.08, .75]); }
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
const CABLE = [[86, -1.5], [128, -1.5], [150, -1.5], [234, -1.5], [282, -1.5]];
function cable(t) {
  g.beginPath(); CABLE.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); stroke([.24, .55], 1.2);
  for (const [start, end, from, to] of [[T.enter, T.racks-.1, 86, 152], [3.95, T.pour, 234, 286]]) {
    const u = seg(t, start, end);
    if (u<=0 || u>=1) continue;
    const x = mix(from, to, ease(u));
    for (let i = 0; i<12; i++) if (x-i*2.2>from) box(x-i*2.2, -2.3, 2.4, 1.6, [1, .05], (1-i/12)*Math.sin(u*Math.PI)**.4);
    glow(x, -2, 20, .75);
  }
}

const INK = [.95, .98], SOFT = [.42, .55];
function prompt(typed, t) {
  shape([38, -42], [40.6, -40.4], [38, -38.8]); fill(INK);
  for (let i = 0; i<9; i++) {
    const u = seg(typed, .2+i*.18, .32+i*.18);
    if (u) box(42.5+i*3, -41.3, 2.2, 1.8, INK, u);
  }
  const caret = 42.5+3*clamp(Math.floor((typed-.14)/.18), 0, 9);
  if (Math.floor(t*2+.5)%2===0 || typed>.2) box(caret, -42.2, 1.3, 3.4, INK);
}

// A log scrolls on the left while a curve settles on the right.
function results(t) {
  const age = t-T.enter, scroll = Math.min(age, T.done-T.enter)*5.5;
  for (let i = 0; i<18; i++) {
    const y = -27+i*3.1-Math.max(0, scroll-15);
    if (i*3.1<scroll && y>-44) box(38, y-(i*3.1<15 ? 15 : 15), 4+rand(i)*9, 1.4, i%4===0 ? INK : SOFT);
  }
  const drawn = seg(t, T.enter+.2, T.done);
  g.beginPath();
  for (let i = 0; i<=60*drawn; i++) {
    const u = i/60, y = -25.5-15*Math.exp(-3.6*u)-1.1*Math.sin(u*31)*(1-u);
    i ? g.lineTo(54+u*20, y) : g.moveTo(54, y);
  }
  stroke(INK, 1.1);
  box(53, -43, .7, 18.5, SOFT); box(53, -24.8, 22, .7, SOFT);
  if (t>T.done) { const p = ramp(t, T.done, T.done+.25); g.beginPath(); g.moveTo(62, -36); g.lineTo(64.5, -33.4); g.lineTo(69, -39); stroke(INK, 1.7, p); }
}

function desk(t) {
  const flash = pulse(t, T.enter-.02, T.enter+.05, T.enter+.1, T.enter+.6);
  box(30, -15, 66, 2.4, [.42, .2]); box(34, -13, 2.4, 13, STEEL); box(89, -13, 2.4, 13, STEEL);
  box(36, -9, 12, 9, [.13, .6]); box(39, -6.5, 6, 1, EDGE);
  box(53, -20, 6, 5, STEEL); box(48, -16.4, 16, 1.6, [.4, .4]);
  round(33, -47, 46, 28, 2); fill([.17, .3]); stroke(EDGE, .9);
  round(35.2, -45, 41.6, 23.6, 1); fill([.05, .1]);
  g.save(); g.clip();
  if (t>=T.enter && t<T.clear) results(t); else prompt(t<T.enter ? t : 0, t);
  box(33, -47, 46, 28, 1, flash*(night ? .45 : .14));
  g.restore();
  glow(56, -33, 44, .3+(night ? .25 : 0)*flash);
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
    const x = 152+column*28;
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
  // In a fast pan the fans blur into their cases, which also keeps the picture from flickering.
  if (haste) for (let column = 0; column<3; column++) box(153+column*28, -51, 24, 50, [.16, .52], haste);
  // Warm air rises off the racks.
  for (let i = 0; i<9; i++) {
    const on = pulse(t, T.racks+.8, T.racks+2, T.done, T.done+1);
    const u = ((t/T.end)*9+i/9)%1;
    if (on) box(156+i*9+2*Math.sin(u*7+i), -54-u*20, .9, 3, [1, .4], on*.35*Math.sin(u*Math.PI));
  }
}

function steam(x, y, t, amount, size = 1) {
  if (amount<=0) return;
  for (let i = 0; i<9; i++) {
    const u = (t*8/T.end*1.5+i/9)%1, a = Math.sin(u*Math.PI)*amount;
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

const SPOUT = [300, -16.6];
function bar(t) {
  const x = 282, pouring = pulse(t, T.pour, T.pour+.12, T.poured-.1, T.poured), hum = pouring*.25*Math.sin(t*90);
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
function wing(side, angle, reach, held) {
  at(side*12.6, held ? -12.5 : -15.5, 0, side, 1, () => {
    g.rotate(-angle);
    const long = 13.5*reach;
    g.beginPath(); g.moveTo(-2, -3); g.quadraticCurveTo(5, -3.5, 4.6, 4);
    // Three broad feathers
    g.quadraticCurveTo(6.4, long*.62, 3.8, long); g.quadraticCurveTo(2.4, long*.92, 1.9, long*.8);
    g.quadraticCurveTo(1.4, long*.98, -.6, long*.92); g.quadraticCurveTo(-1.2, long*.8, -1.2, long*.68);
    g.quadraticCurveTo(-2.6, long*.8, -3.4, long*.62); g.quadraticCurveTo(-3.4, 3, -2, -3); g.closePath();
    stroke(PAPER, 1.5); fill([.36, .4]); stroke([.74, .1], .8);
    for (const k of [0, 1, 2]) { g.beginPath(); g.moveTo(2.6-k*2.3, long*.42); g.lineTo(3-k*2.3, long*(.8-k*.06)); stroke([.72, .25], .7, .8); }
  });
}

// Feet tuck back in flight, and the tail shows.
function stance(feet) {
  for (const side of [-1, 1]) {
    const tuck = feet*5;
    at(side*5, -1.6+tuck*.2, feet*.9, 1, 1+feet*.4, () => { oval(0, 0, 3.4, 1.9); stroke(PAPER, 1); fill([.62, .4]); for (const d of [-1.7, 0, 1.7]) box(d-.3, .2, .6, 1.6, [.2, .85]); });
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

function owl(pose) {
  const {x, y, turn = 0, squash = 0, wings: [left, right], reach = 1, eyes = "open", look = [0, 0], feet = 0, blush = 0, rim = 0, mug = null} = pose;
  // Contact shadow
  const height = Math.max(0, -y);
  oval(x, .6, 14*(1-height/75), 1.8*(1-height/75)); fill([0, .35], [.75, .45*(1-height/60)]);
  at(x, y, turn, 1+squash*.55, 1-squash, () => {
    stance(feet);
    body(); stroke(PAPER, 2); fill([.4, .45]);
    g.save(); body(); g.clip();
    oval(0, -6, 10.4, 7.4); fill([.74, .94]);
    for (const [fx, fy] of [[-3.6, -5.6], [0, -4], [3.6, -5.6], [-1.8, -2.4], [1.8, -2.4]]) { g.beginPath(); g.moveTo(fx-1, fy-.6); g.lineTo(fx, fy+.5); g.lineTo(fx+1, fy-.6); stroke([.45, .4], .6); }
    for (const side of [-1, 1]) { oval(side*5.7+look[0]*.35, -16.2+look[1]*.3, 7.5, 6.9); fill([.86, .99]); }
    shape([-4.6, -25.5], [4.6, -25.5], [0, -15.6]); fill([.4, .45]);
    if (rim) sideLight(rim);
    if (blush) for (const side of [-1, 1]) { oval(side*9.2, -11.6, 2.8, 1.7); fill(.6, blush*.9, 1); }
    g.restore();
    body(); stroke(EDGE, .9);
    for (const side of [-1, 1]) eye(side*5.4+look[0], -16.4+look[1], eyes);
    shape([-1.7+look[0]*.6, -13.4+look[1]], [1.7+look[0]*.6, -13.4+look[1]], [look[0]*.7, -10.4+look[1]]); fill([.12, .1]);
    wing(-1, left, reach, mug && mug.held); wing(1, right, reach, mug && mug.held);
    if (mug && mug.held) cup(mug.x-.6, mug.y, mug.turn, mug.full, 1.12);
  });
}

// He crosses the room in three beats: crouch, fly, land.
function crouching(pose, u, side) {
  const dip = Math.sin(Math.min(1, u*1.25)*Math.PI*.5)*(1-ramp(u, .82, 1)), lift = mix(.25, 2.5, ramp(u, .1, .75));
  pose.squash = .24*dip-.16*ramp(u, .85, 1);
  pose.wings = [lift, lift];
  pose.look = [side*1.6, -.6]; pose.eyes = "wide";
}
function flying(pose, u, side) {
  const beat = Math.sin(u*TAU*4.5+.8), glide = pulse(u, .36, .46, .7, .82);
  const flap = mix(1.35+1.05*beat, 1.62+.1*Math.sin(u*40), glide);
  pose.y = -33*Math.sin(Math.PI*u**.82)**.85-1.6*beat*(1-glide);
  pose.wings = [flap+side*.12, flap-side*.12]; pose.reach = 1.35;
  pose.turn = side*mix(.42, -.34, ramp(u, .25, .95));
  pose.squash = -.12*pulse(u, 0, .1, .3, .6);
  pose.feet = pulse(u, .02, .16, .78, .95);
  pose.look = [side*1.7, .2]; pose.eyes = glide>.5 ? "happy" : "open";
}
function crossing(pose, t, [crouch, leap, land, from, to]) {
  const side = Math.sign(to-from);
  if (t<crouch || t>=land+1) return;
  if (t<leap) { pose.x = from; crouching(pose, seg(t, crouch, leap), side); return; }
  if (t<land) { const u = seg(t, leap, land); pose.x = mix(from, to, mix(u, ease(u), .72)); flying(pose, u, side); return; }
  const settle = mix(.25, 2.1, Math.exp((land-t)*7));
  pose.x = to; pose.squash = spring(t, land, .34, 13, 6.5); pose.wings = [settle, settle];
}

function atTheKeys(pose, t) {
  const typing = pulse(t, .08, .2, 1.72, 1.8), windUp = pulse(t, 1.7, 1.92, 1.96, T.enter), tap = Math.sin(t*TAU*2.8);
  pose.turn = -.05*typing; pose.look = [-1.7, .9];
  pose.wings = [.85+typing*.22*tap+windUp*1.5, .28+typing*.05*tap+windUp*.4];
  pose.squash = .025*typing*tap-.09*windUp+spring(t, T.enter, .17, 15, 7);
  if (t<=T.enter || t>T.crouch) return;
  const u = ramp(t, T.enter, T.enter+.5);
  pose.look = [mix(-1.7, 1.9, u), mix(.9, 0, u)]; pose.wings = [mix(.85, .25, u), .25]; pose.eyes = "wide";
}
// A little dance as the racks wake
function dancing(pose, t) {
  const beat = Math.abs(Math.sin((t-3)*TAU*.9));
  pose.look = [1.8, -.2]; pose.eyes = "happy";
  pose.y = -2.6*beat*pulse(t, 3, 3.2, 4.5, 4.7); pose.squash = .06*(1-beat);
}
function atTheBar(pose, t) {
  const up = pulse(t, T.raise, T.sip, T.lower, T.lower+.45), taste = pulse(t, T.sip, T.sip+.3, 10.1, 10.4);
  if (t>=T.swap) pose.look = t<T.swapped ? [1.5, .4] : [0, 0];
  if (t>=T.swapped-.2) { const hold = mix(.25, -.62, ramp(t, T.swapped-.2, T.swapped)); pose.wings = [hold, hold]; }
  pose.blush = taste;
  pose.turn += .035*Math.sin((t-T.sip)*4.6)*taste;
  pose.squash += -.03*up+.018*Math.sin((t-T.sip)*9.2)*taste;
  if (t>T.sip-.05 && t<10.2) pose.eyes = "happy";
}
// A stretch, then back to the keys
function settling(pose, t) {
  const turn = ramp(t, 13.1, 13.5), stretch = pulse(t, 13.5, 13.8, 14, 14.4);
  pose.look = [-1.7*turn, .9*turn];
  pose.wings = [mix(.25, .85, ramp(t, 14.3, 14.9))+stretch, .28+stretch]; pose.squash = -.05*stretch;
}

const blinkAt = [1.2, 3.6, 4.7, 7.6, 11.6, 13.6];
const FLIGHTS = [[T.crouch, T.leap, T.land, HOME, BAR], [T.crouchBack, T.leapBack, T.landBack, BAR, HOME]];
function hermes(t) {
  const pose = {x: t>=T.leap && t<T.leapBack ? BAR : HOME, y: 0, turn: 0, squash: 0, wings: [.25, .25], look: [0, 0], feet: 0, eyes: "open"};
  for (const flight of FLIGHTS) crossing(pose, t, flight);
  if (t<T.enter+.9 || t>T.end-.4) atTheKeys(pose, t);
  else if (t<T.crouch) dancing(pose, t);
  if (t>=T.land && t<T.crouchBack) atTheBar(pose, t);
  if (t>T.landBack+.75) settling(pose, t);
  if (pose.eyes==="open" && blinkAt.some(b => t>b && t<b+.13)) pose.eyes = "shut";
  // Light comes from whatever he faces.
  pose.rim = pose.x<150 ? -.9 : pose.x<235 ? .5 : .9;
  return pose;
}

// The empty cup goes out and the full one comes back, so each loop starts with one cup on each side.
const DESK = {x: 84, y: -17.2}, TRAY = {x: SPOUT[0], y: SPOUT[1]}, GRAB = {x: HOME-16, y: -3}, DROP = {x: BAR+12, y: -4};
const carry = (a, b, u, arc) => ({x: mix(a.x, b.x, u), y: mix(a.y, b.y, u)-arc*4*u*(1-u), turn: mix(a.turn || 0, b.turn || 0, u)});
// In flight a cup hangs from his talons.
function flown(t, pose, from, to, leap, land) {
  const talons = {x: pose.x-Math.sin(pose.turn)*3, y: pose.y+9.4-1.5*(1-pose.feet), turn: -pose.turn*.5+.08*Math.sin(t*9)};
  return carry(carry(from, talons, ramp(t, leap, leap+(leap===T.leap ? .18 : .2)), 0), to, ramp(t, land-.16, land), 0);
}
function emptyCup(t, pose) {
  if (t<T.crouch-.35) return {...DESK, full: 0};
  if (t<T.leap) return {...carry(DESK, GRAB, ramp(t, T.crouch-.35, T.crouch+.1), 6), full: 0, front: true};
  if (t<T.land) return {...flown(t, pose, GRAB, DROP, T.leap, T.land), full: 0, front: true};
  return {...carry(DROP, TRAY, ramp(t, T.swap, T.swapped), 5), full: 0, front: t<T.swapped};
}
function fullCup(t, pose) {
  const chest = {x: 0, y: -1.2-3.6*pulse(t, T.raise, T.sip, T.lower, T.lower+.45), turn: 0};
  const held = {x: pose.x+chest.x, y: pose.y+chest.y};
  if (t<T.swap) return {...TRAY, full: ramp(t, T.pour+.15, T.poured)};
  if (t<T.swapped) return {...carry(TRAY, held, ramp(t, T.swap, T.swapped), 15), full: 1, front: true};
  if (t<T.leapBack) { pose.mug = {held: true, ...chest, full: t<T.sip+.4 ? 1 : .8}; return null; }
  if (t<T.landBack) return {...flown(t, pose, held, GRAB, T.leapBack, T.landBack), full: .8, front: true};
  return {...carry(GRAB, DESK, ramp(t, T.setDown, T.down), 9), full: .8*(1-ramp(t, 13.9, 14.7)), front: t<T.down};
}
// Drawn left to right, whichever cup is which.
const mugs = (t, pose) => [emptyCup(t, pose), fullCup(t, pose)].filter(Boolean).sort((a, b) => a.x-b.x);

const HEART = () => { g.beginPath(); g.moveTo(0, 3.6); g.bezierCurveTo(-6.4, -.8, -3.4, -5.2, 0, -2.1); g.bezierCurveTo(3.4, -5.2, 6.4, -.8, 0, 3.6); g.closePath(); };
function hearts(t, pose) {
  // One big heart beats above him, then small ones scatter and trail him home.
  const big = pulse(t, T.sip+.1, T.sip+.4, 9.95, 10.3);
  if (big) {
    const beat = 1+.16*Math.max(0, Math.sin((t-T.sip)*TAU*1.15))**3, pop = 1+spring(t, T.sip+.1, .5, 16, 6);
    at(BAR-21, -31-3*ramp(t, T.sip, 10.2), .06*Math.sin(t*3), big*beat*pop*1.35, big*beat*pop*1.35, () => { HEART(); stroke(PAPER, 1.2, .8); fill(.62, 1, 1); });
    glow(BAR-21, -32, 22, .13*big, 1);
  }
  for (let i = 0; i<12; i++) {
    const born = T.leapBack+.12+i*.12, u = seg(t, born, born+1.1);
    if (u<=0 || u>=1) continue;
    const from = hermes(born);
    at(from.x+4, from.y-12+u*7+3*Math.sin(i*2), .3*Math.sin(i), 1, 1, () => { const s = .5*(1-u); g.scale(s, s); HEART(); fill(.62, 1, 1); });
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
  for (const [when, x] of [[T.leap, HOME], [T.land, BAR], [T.leapBack, BAR], [T.landBack, HOME]]) {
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
    const edge = g.createLinearGradient(side ? width : 0, 0, side ? width*.88 : width*.12, 0);
    edge.addColorStop(0, tone(PAPER, .8)); edge.addColorStop(1, tone(PAPER, 0));
    g.fillStyle = edge; g.fillRect(side ? width*.88 : 0, 0, width*.12, height);
  }
}

export function paint(context, width, height, ms, isNight) {
  g = context; night = isNight;
  const t = ((ms/1000)%T.end+T.end)%T.end;
  const [cx, z, fy] = camera(t);
  const zoom = z*Math.min(1, width/224)**.75;
  const haste = .72*clamp((Math.abs(camera(Math.min(T.end, t+.02))[0]-camera(Math.max(0, t-.02))[0])/.04*z-45)/70);
  const jolt = spring(t, T.enter, 1.1, 34, 9)+spring(t, T.land, 1.6, 30, 8)+spring(t, T.landBack, 1.3, 30, 8);
  const floor = fy*height+jolt;
  const view = (px, pz) => g.setTransform(zoom*pz, 0, 0, zoom*pz, width/2-px*zoom*pz, floor);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.lineJoin = g.lineCap = "round";
  box(0, 0, width, height, PAPER);
  // Far to near: city, wall, machines, Hermes, lamps
  const far = mix(1, 1/z, .45);
  view(mix(184, cx, .42), far); heavens(t); roofs(t); capitol();
  view(cx, 1); wall(t); cable(t); desk(t); racks(t, haste); bar(t);
  const pose = hermes(t), cups = mugs(t, pose);
  for (const m of cups) if (!m.front) cup(m.x, m.y, m.turn, m.full);
  steam(SPOUT[0], -23, t, pulse(t, T.pour+.4, 5.6, T.swap, T.swap+.3));
  steam(84, -24, t, pulse(t, T.down, T.down+.3, 13.9, 14.6));
  dust(t); streaks(t, pose); sparks(t); burst(t); owl(pose);
  for (const m of cups) if (m.front) cup(m.x, m.y, m.turn, m.full);
  if (pose.mug) steam(pose.x, pose.y-12, t, .9*pulse(t, T.swapped-.1, T.raise-.05, T.sip-.15, T.sip+.1)+.8*pulse(t, T.lower, T.lower+.3, 10.3, 10.6), .8);
  hearts(t, pose);
  const kick = spring(t, T.land-.6, .12, 4, 1.1)*(1-ramp(t, 9.5, 10.5));
  lamp(118, -72, t, 0); lamp(262, -72, t, kick);
  finish(width, height, floor);
}
