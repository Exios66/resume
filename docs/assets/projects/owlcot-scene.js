// Hermes's coffee break, as a pure function of time: paint(g, width, height, time, night).
// The player turns the picture into dots, so only two channels matter here. Red is brightness and
// green is how pink a spot is. World units are cells at zoom 1, with the floor at y = 0 and up negative.
export const cycle = 30000;
export const poster = 9600;

import {BEATEN, BURST, CELLS, INKS, LENGTH, WIDE, corner, dance} from "./owlcot-sprite.js?v=ef65030280";

const TAU = Math.PI*2;
const HOME = 104, LOOK = 160, RACKS = 218, BAR = 334;
const T = {enter: 2.05, dark: 3.5, racks: 3.1, pour: 4.55, poured: 6.5, crouch: 4.95, leap: 5.35, land: 7.05,
           swap: 7.25, swapped: 7.85, raise: 8.0, sip: 8.45, lower: 9.75, open: 9.85, ping: 10.35, reply: 11.1, told: 12.35, tap: 12.62, crouchBack: 13.35, leapBack: 13.7,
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

let g, night, lens, spot, prints, fine, easel;
// Every value is a pair: by night, by day.
const pick = v => Array.isArray(v) ? v[night ? 0 : 1] : v;
const tone = (v, a = 1, p = 0) => fine ? fine(pick(v), pick(a), p) : `rgba(${Math.round(255*pick(v))},${Math.round(255*p)},0,${pick(a)})`;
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

// Lettering and screens are finer than the wall's dots, so they are drawn as curves on a sheet of glass over it, at the
// full resolution of the reader's screen. draw runs later, on that sheet. Until then the blue of the wall marks where the
// print shows: whatever is painted on top of it here also hides it there.
function print(name, [x, y, w, h], draw) {
  const here = spot, pad = 1.2/here.zoom, left = here.x+x*here.zoom, wide = w*here.zoom;
  if (left>lens.width || left+wide<0) return;
  g.save();
  g.globalCompositeOperation = "lighter"; g.globalAlpha = 1; g.fillStyle = "rgba(0,0,255,1)";
  g.fillRect(x-pad, y-pad, w+2*pad, h+2*pad);
  g.restore();
  prints.push({name, left, top: here.y+y*here.zoom, width: wide, height: h*here.zoom, draw(context, shade, size, surface) {
    const wall = g;
    g = context; fine = shade; easel = {surface, scale: size*here.zoom};
    g.save(); g.setTransform(size*here.zoom, 0, 0, size*here.zoom, size*here.x, size*here.y); g.lineJoin = g.lineCap = "round";
    // A screen hides the signs behind it.
    g.clearRect(x, y, w, h);
    draw();
    g.restore(); g = wall; fine = null;
  }});
}
const curves = new Map();
const curve = d => { if (!curves.has(d)) curves.set(d, new Path2D(d)); return curves.get(d); };

// ---------------------------------------------------------------- lettering
// Capitals from the site's own typefaces, 100 high: Inter Semibold on the screens, Newsreader Semibold on the plaque.
// Each is [how far to the next letter, its outline].
const INTER = {
  M: [126.8, "M10.1 0V-100H37L56 -48.4Q57 -45.5 58.3 -41Q59.5 -36.4 60.8 -31.2Q62.1 -26 63.3 -21Q64.5 -16 65.3 -12.1H61.7Q62.5 -15.9 63.7 -20.8Q64.8 -25.8 66.1 -31Q67.4 -36.3 68.7 -40.9Q69.9 -45.4 70.9 -48.4L89.7 -100H116.7V0H98.9V-50.5Q98.9 -53.7 98.9 -58.3Q99 -62.8 99.1 -68.1Q99.3 -73.3 99.4 -78.6Q99.5 -84 99.5 -88.8H100.8Q99.5 -83.5 97.9 -78Q96.3 -72.4 94.8 -67.2Q93.2 -62 91.8 -57.7Q90.5 -53.3 89.5 -50.5L71 0H55.8L37 -50.5Q36 -53.3 34.7 -57.6Q33.3 -61.8 31.7 -67Q30.1 -72.1 28.6 -77.8Q27 -83.4 25.4 -88.8H26.9Q27 -84.3 27.1 -79Q27.2 -73.8 27.3 -68.5Q27.4 -63.2 27.6 -58.5Q27.7 -53.8 27.7 -50.5V0Z"],
  O: [105.6, "M52.9 1.3Q39.7 1.3 29.3 -4.8Q18.9 -10.9 12.9 -22.3Q6.9 -33.8 6.9 -49.9Q6.9 -66.1 12.9 -77.6Q18.9 -89.1 29.3 -95.2Q39.7 -101.3 52.9 -101.3Q66 -101.3 76.3 -95.2Q86.7 -89.1 92.7 -77.6Q98.7 -66.1 98.7 -49.9Q98.7 -33.8 92.7 -22.3Q86.7 -10.8 76.3 -4.7Q66 1.3 52.9 1.3ZM52.9 -14.7Q61 -14.7 67.3 -18.8Q73.6 -22.8 77.1 -30.7Q80.7 -38.6 80.7 -49.9Q80.7 -61.4 77.1 -69.3Q73.6 -77.2 67.3 -81.2Q61 -85.3 52.9 -85.3Q44.7 -85.3 38.4 -81.2Q32.1 -77.1 28.5 -69.2Q24.9 -61.3 24.9 -49.9Q24.9 -38.6 28.5 -30.7Q32.1 -22.9 38.4 -18.8Q44.7 -14.7 52.9 -14.7Z"],
  R: [89.7, "M10.1 0V-100H47.4Q58.9 -100 66.8 -96Q74.6 -91.9 78.7 -84.7Q82.7 -77.5 82.7 -68Q82.7 -58.5 78.6 -51.4Q74.6 -44.4 66.6 -40.5Q58.7 -36.7 47.2 -36.7H20.5V-51.5H44.8Q51.6 -51.5 55.9 -53.5Q60.2 -55.4 62.3 -59.1Q64.4 -62.8 64.4 -68Q64.4 -73.4 62.3 -77.1Q60.2 -80.9 55.9 -83Q51.5 -85 44.7 -85H28V0ZM66.3 0 42 -45.4H61.6L86.4 0Z"],
  N: [104.4, "M10.1 0V-100H30.3L64.9 -44.9Q67 -41.5 69.5 -37.1Q71.9 -32.8 74.5 -27.5Q77.1 -22.1 79.7 -15.6H77.7Q77.2 -21.3 76.8 -27.2Q76.4 -33.2 76.3 -38.5Q76.1 -43.8 76.1 -47.5V-100H94.3V0H74L42.8 -49.6Q39.8 -54.4 37.2 -59Q34.6 -63.6 31.5 -69.5Q28.5 -75.3 24.2 -83.6H26.8Q27.2 -76.2 27.5 -69.7Q27.9 -63.2 28.1 -58Q28.3 -52.8 28.3 -49.7V0Z"],
  I: [38.1, "M28 -100V0H10.1V-100Z"],
  G: [103.0, "M53.2 1.3Q39.4 1.3 29 -4.9Q18.6 -11.1 12.8 -22.6Q6.9 -34.1 6.9 -49.9Q6.9 -66 12.9 -77.6Q18.9 -89.1 29.3 -95.2Q39.6 -101.3 52.7 -101.3Q60.9 -101.3 68.1 -98.9Q75.2 -96.5 80.8 -92Q86.4 -87.6 90 -81.5Q93.6 -75.4 94.8 -68.1H76.4Q75.2 -72.1 73.1 -75.2Q71 -78.4 68 -80.7Q65 -83 61.2 -84.1Q57.4 -85.3 52.9 -85.3Q44.8 -85.3 38.5 -81.2Q32.1 -77.1 28.5 -69.3Q24.9 -61.4 24.9 -50Q24.9 -38.7 28.5 -30.8Q32.1 -23 38.5 -18.8Q44.9 -14.7 53.3 -14.7Q60.9 -14.7 66.5 -17.7Q72.1 -20.6 75.2 -26Q78.3 -31.5 78.3 -38.9L82.3 -38.2H55.2V-52.3H95.6V-40.3Q95.6 -27.4 90.2 -18.1Q84.7 -8.7 75.1 -3.7Q65.6 1.3 53.2 1.3Z"],
  S: [89.4, "M45.2 1.5Q33.6 1.5 25 -2.1Q16.4 -5.7 11.6 -12.6Q6.8 -19.5 6.4 -29.4H24Q24.5 -24.2 27.3 -20.7Q30.1 -17.2 34.8 -15.5Q39.4 -13.8 45 -13.8Q50.9 -13.8 55.5 -15.6Q60 -17.4 62.6 -20.6Q65.1 -23.9 65.1 -28.2Q65.1 -32.1 62.9 -34.6Q60.6 -37.2 56.5 -39Q52.5 -40.7 47 -42.1L35.7 -45Q23.2 -48.3 16.1 -54.8Q9.1 -61.3 9.1 -71.9Q9.1 -80.7 13.9 -87.4Q18.7 -94 26.9 -97.7Q35.2 -101.3 45.6 -101.3Q56.3 -101.3 64.4 -97.7Q72.4 -94 76.9 -87.4Q81.5 -80.9 81.7 -72.6H64.3Q63.6 -79.1 58.6 -82.6Q53.5 -86.1 45.4 -86.1Q39.7 -86.1 35.7 -84.4Q31.6 -82.7 29.4 -79.7Q27.2 -76.8 27.2 -73Q27.2 -68.8 29.8 -66.1Q32.4 -63.4 36.3 -61.8Q40.3 -60.2 44.3 -59.2L53.6 -56.8Q59.2 -55.4 64.4 -53.2Q69.7 -51 73.9 -47.6Q78.1 -44.2 80.5 -39.4Q83 -34.6 83 -28.1Q83 -19.3 78.5 -12.6Q74 -5.9 65.6 -2.2Q57.1 1.5 45.2 1.5Z"],
  T: [90.7, "M5.6 -84.9V-100H85.2V-84.9H54.4V0H36.4V-84.9Z"],
  A: [100.0, "M3.4 0 38.3 -100H61L96.7 0H77L59.3 -51.9Q56.6 -60 53.8 -70.2Q51 -80.3 47.6 -93.3H51.3Q48 -80.2 45.3 -70Q42.6 -59.7 40.1 -51.9L23 0ZM23.7 -24.8V-39.2H76.4V-24.8Z"],
  C: [101.3, "M52.7 1.3Q39.5 1.3 29.2 -4.8Q18.9 -10.9 12.9 -22.3Q6.9 -33.8 6.9 -49.9Q6.9 -66.1 12.9 -77.6Q18.9 -89.1 29.3 -95.2Q39.7 -101.3 52.7 -101.3Q60.9 -101.3 68 -99Q75.2 -96.7 80.8 -92.2Q86.4 -87.8 90 -81.3Q93.6 -74.9 94.8 -66.7H76.8Q75.9 -71.2 73.8 -74.6Q71.7 -78.1 68.5 -80.4Q65.4 -82.8 61.4 -84.1Q57.4 -85.3 53 -85.3Q44.8 -85.3 38.4 -81.2Q32.1 -77 28.5 -69.2Q24.9 -61.3 24.9 -49.9Q24.9 -38.5 28.5 -30.6Q32.1 -22.8 38.5 -18.7Q44.8 -14.7 52.9 -14.7Q57.4 -14.7 61.3 -15.9Q65.3 -17.2 68.5 -19.6Q71.7 -21.9 73.8 -25.4Q76 -28.9 76.8 -33.3H94.9Q93.9 -26.1 90.5 -19.8Q87.1 -13.6 81.6 -8.8Q76.1 -4 68.8 -1.3Q61.5 1.3 52.7 1.3Z"],
  H: [102.5, "M10.1 0V-100H28V-58.7H74.5V-100H92.4V0H74.5V-43.6H28V0Z"]
};
const NEWSREADER = {
  A: [123.3, "M30.6 -30.8V-44.2H82.2V-30.8ZM110.2 -11.1 123 -7.6V0H71.9V-7.6L84.3 -10.6L53.8 -89.6H56.9L28.6 -10.8L40.8 -7.6V0H0.9V-7.6L12.7 -10.6L47.4 -100.9H74.3Z"],
  L: [102.9, "M92.7 5.9H83.9L78.1 0H31.5L31.8 -14.1H82L74 -7.1L88.9 -37.2L99.6 -37.1ZM43.8 -89V0H7V-7.6L19.7 -11V-89L7 -92.4V-100H56.6V-92.4Z"],
  U: [123.3, "M92.2 -38.8V-89.1L79.3 -92.4V-100H119.1V-92.4L106.4 -89.1V-38.4Q106.4 -25 101.5 -16Q96.5 -7.1 86.9 -2.7Q77.2 1.7 63.2 1.7Q47.8 1.7 37.4 -2.4Q27.1 -6.6 21.9 -15.3Q16.8 -24.1 16.8 -37.7V-89.1L4.1 -92.4V-100H53.6V-92.4L40.9 -89.1V-38.5Q40.9 -30.6 43.8 -25.5Q46.6 -20.4 52.4 -17.9Q58.2 -15.5 66.8 -15.5Q75.3 -15.5 80.9 -18Q86.5 -20.5 89.3 -25.6Q92.2 -30.7 92.2 -38.8Z"],
  M: [163.1, "M145.3 -11.2 157.9 -7.6V0H109.5V-7.6L120.9 -10.9L116 -86.2L117 -86.2L88.2 0.1H64.2L35.7 -85.3L36.4 -85.4L32 -11L43.2 -7.6V0H5.8V-7.6L17.6 -11.1L22.6 -87.6L8.8 -92.4V-100H56L82 -19.9H80.7L107 -100H153.1V-92.4L140.4 -88.2Z"],
  N: [126.3, "M19.8 -10.9V-88.3L6.7 -92.4V-100H49.9L98.4 -17L93.8 -10.8V-89.1L80.6 -92.4V-100H120.5V-92.4L108.1 -89.1V0.1H81.3L28.7 -90.4L34.2 -91.8V-10.9L47.4 -7.6V0H7.4V-7.6Z"],
  I: [63.6, "M56.6 -7.6V0H7V-7.6L19.7 -11V-89L7 -92.4V-100H56.6V-92.4L43.8 -89V-11Z"]
};
const KERN = {TA: -11.9, AT: -11.9, LU: -2.1};
// Where each letter of a word starts, and how wide the word is
function spaced(face, word, track) {
  let x = 0;
  const starts = [...word].map((letter, i) => { const start = x; x += face[letter][0]+(KERN[letter+word[i+1]] || 0)+track; return start; });
  return {starts, wide: x-track};
}
// Sets a word with its middle at x and its feet at y. written is how much of it is there: each letter settles in on its turn.
function set(face, word, x, y, height, track, ink, written = 1) {
  const {starts, wide} = spaced(face, word, track), size = height/100;
  starts.forEach((start, i) => {
    const there = clamp(written*word.length-i);
    if (there) at(x+(start-wide/2)*size, y+.16*height*(1-there)**2, 0, size, size, () => { g.fillStyle = tone(ink, there); g.fill(curve(face[word[i]][1])); });
  });
}

// Light on glass and enamel: a colour that fades from one point to another
const fading = ([x, y], [to, down], v, from, until = 0, p = 0) => { const light = g.createLinearGradient(x, y, to, down); light.addColorStop(0, tone(v, from, p)); light.addColorStop(1, tone(v, until, p)); return light; };
// A screen is a little brighter where the lamp catches its top left corner.
const sheen = (x, y, w, h, a = .16) => { g.fillStyle = fading([x, y], [x+w*.55, y+h*.8], [.62, .8], a); g.fillRect(x, y, w, h); };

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

// Signs hang down the nearer towers in neon katakana: owl cafe, espresso and Madison. The strokes of each letter sit in a box
// 3.4 by 3.8. The long mark stands upright in a column and lies down in a row.
const KANA = {
  コ: "M.3 .5H3.1V3.4M.1 3.4H3.4", ヒ: "M.5 .3V2.9Q.5 3.5 1.2 3.5H3.1M.5 1.9Q2 1.8 2.9 1.2", ー: "M.2 1.9H3.2", "|": "M1.7 .2V3.6",
  フ: "M.3 .5H3.1Q2.9 2.7 .9 3.7", ク: "M1.3 .1Q1 1.2 .1 1.9M1.1 .9H3Q2.7 2.9 .8 3.7", ロ: "M.4 .6H3V3.3H.4Z", ウ: "M1.7 .1V.9M.3 1.9V.9H3.1Q3 2.9 1.2 3.7",
  カ: "M.2 1.2H3.1Q3.1 3.6 2.6 3.6Q2.3 3.6 1.9 3.3M1.6 .2Q1.6 2.6 .3 3.7", ェ: "M1 1.6H3.1M2.05 1.6V3.4M.8 3.4H3.3", エ: "M.4 .6H3M1.7 .6V3.3M.1 3.3H3.3",
  ス: "M.4 .5H2.9Q2.2 2.5 .2 3.6M1.9 2.2L3.2 3.5", プ: "M.2 .8H2.6Q2.4 2.8 .8 3.7M3.5 .4A.4 .4 0 1 1 2.7 .4A.4 .4 0 1 1 3.5 .4", レ: "M.7 .3V3.4Q2.5 2.9 3.2 1.4",
  ッ: "M.9 1.2L1.2 2.1M1.9 1L2.2 1.9M3.1 1.1Q3 2.9 1.5 3.6", ソ: "M.4 .5L.9 1.7M3.1 .4Q2.9 2.7 1 3.7", マ: "M.2 .6H3.2Q2.6 1.9 1.6 2.7M1 1.9L2.3 3.5",
  デ: "M.6 .5H2.2M.1 1.6H3M1.6 1.6Q1.6 3 .6 3.7M2.6 .1L2.8 .7M3.1 0L3.3 .6", ィ: "M3 1.2Q2.2 2.1 .9 2.6M2.1 2.1V3.7", ン: "M.4 .7L1.3 1.4M.3 3.5Q2.6 3 3.2 1.1", "・": "M1.6 1.9H1.8"
};
// Neon letters: a soft tube with a bright core
function neon(letter, x, y, size, a, p) {
  at(x, y, 0, size, size, () => { for (const [v, w, k] of [[[.7, .55], 1.15, .28], [[1, .3], .56, 1]]) { g.strokeStyle = tone(v, a*k, p); g.lineWidth = w; g.stroke(curve(KANA[letter])); } });
}
function sign(x, y, word, seed, p, t) {
  const h = word.length*5.4+1.6, hum = .86+.14*Math.sin(t*TAU/T.end*(5+seed%4)+seed);
  glow(x+3.4, y+h/2, h*.62, .24*hum, p);
  // Arms hold it off the tower. A second, plain tube runs down the side.
  for (const k of [.12, .88]) box(x-3, y+h*k, 13, .8, [.24, .5]);
  round(x, y, 6.8, h, .8); fill([.04, .94]); stroke([.8, .4], .8, hum, p);
  box(x+8, y+1, .9, h-2, [.8, .4], hum*.8, p ? 0 : .85);
  print("sign", [x+.6, y+.6, 5.6, h-1.2], () => { for (let i = 0; i<word.length; i++) neon(word[i], x+1.6, y+1.6+i*5.4, 1.08, hum, p); });
}

// The tower with the big screens. One sells coffee until Hermes looks round. Then it shows a heart. Under it runs a band of words.
const TICKER = "コーヒー・エスプレッソ・フクロウカフェ・";
function frame(x, y, w, h, p) {
  box(x-1.4, y-1.4, w+2.8, h+2.8, [.04, .56]); round(x, y, w, h, .8); fill([.09, .97]); stroke([.85, .3], .9, 1, p);
  // Steel corners, and lamps that light it from above
  for (const [cx, cy, dx, dy] of [[x-2, y-2, 1, 1], [x+w+2, y-2, -1, 1], [x-2, y+h+2, 1, -1], [x+w+2, y+h+2, -1, -1]]) { box(Math.min(cx, cx+5*dx), cy-.4, 5, .8, [.66, .3]); box(cx-.4, Math.min(cy, cy+4*dy), .8, 4, [.66, .3]); }
}
// The rows of lamps of a screen, and one brighter row that slides down it
function rows(x, y, w, h, t) {
  for (let k = 1; k<h; k += 2) box(x, y+k, w, .7, [0, 1], .26);
  box(x, y+(t*6/T.end+.5)%1*(h+4)-2, w, 1.4, 1, .16);
}
function billboard(t) {
  const x = 186, y = -57, w = 31, h = 25, love = pulse(t, T.peek+.1, T.peek+.4, T.crouchHome-.05, T.crouchHome+.45);
  box(x-4, y-6, w+8, 70, [.07, .7]); box(x-1, y-14, .9, 9, [.2, .6]); box(x+w-4, y-11, .9, 6, [.2, .6]);
  glow(x+w/2, y+h/2, 40, .3, .8);
  frame(x, y, w, h, .8);
  g.save(); round(x, y, w, h, .8); g.clip();
  // The sun rises behind the cup.
  const mx = x+20, my = y+14, turn = t*TAU/T.end;
  for (let i = 0; i<14; i++) { const a = turn+i*TAU/14; shape([mx, my], [mx+40*Math.cos(a), my+40*Math.sin(a)], [mx+40*Math.cos(a+.2), my+40*Math.sin(a+.2)]); fill([.34, .8], .42, .85); }
  oval(mx, my, 10, 10); fill([.46, .72], 1, .85);
  if (love<1) {
    g.save(); g.globalAlpha = 1-love;
    // Printed twice, a little apart, as a tired screen shows it
    for (const [dx, v, a, p] of [[-1, [.2, .4], .7, .8], [0, [1, .05], 1, 0]]) {
      round(mx-5.4+dx, my-1.6, 10, 8, [.6, .6, 3.4, 3.4]); fill(v, a, p);
      oval(mx+5.6+dx, my+1.4, 2.2, 2.4); stroke(v, 1.2, a, p);
    }
    for (const k of [0, 1, 2]) {
      const sway = 1.1*Math.sin(t*TAU/T.end*8+k), sx = mx-3.4+k*3;
      g.beginPath(); g.moveTo(sx, my-3.2); g.quadraticCurveTo(sx+sway, my-5.4, sx-sway*.6, my-8); stroke([1, .05], 1, 1, 0);
    }
    g.restore();
  }
  if (love) at(mx, my+.4, 0, love*(1.8+.2*Math.sin(t*9)), love*(1.8+.2*Math.sin(t*9)), () => { HEART(); stroke([1, .98], 1.6, 1); fill(.62, 1, 1); });
  rows(x, y, w, h, t);
  g.restore();
  box(x+1, y+1, 7.4, h-2, [.05, .94]); box(x+8.4, y+1, .6, h-2, [.8, .4], 1, .85);
  print("coffee", [x+1.2, y+1.2, 7, h-2.4], () => ["コ", "|", "ヒ", "|"].forEach((letter, i) => neon(letter, x+2.4, y+2.3+i*5.6, 1.3, 1, 0)));
  // The band wraps the tower. Its words go by three times in the film, and it has the same letters again behind them. They go
  // out while he is at the bar, where the racks would leave only slivers of them.
  const top = y+h+4, step = 5, long = TICKER.length*step, slide = (t/T.end*3+.4)%1*long, lit = 1-pulse(t, 6, 6.8, T.leapBack, T.leapBack+.7);
  glow(x+w/2, top+3, 26, .16); box(x-5, top, w+10, 6.6, [.05, .94]); box(x-5, top, w+10, .6, [.8, .35]); box(x-5, top+6, w+10, .6, [.8, .35]);
  if (lit) print("band", [x-4.6, top+.8, w+9.2, 5], () => { for (let i = 0; i<TICKER.length*2; i++) { const at0 = x-4.6+i*step-slide; if (at0>x-9 && at0<x+w+5) neon(TICKER[i%TICKER.length], at0, top+1.35, 1.02, lit, 0); } });
}

// A tall screen stands on a mast beside the dome. A koi climbs a stream on it, under a low sun.
function koi(t) {
  const x = 112, y = -73, w = 21, h = 36, cx = x+w/2, cy = y+h/2-1+1.4*Math.sin(t*TAU/T.end*2), swim = t*TAU/T.end*12;
  for (const k of [.26, .7]) box(x+w*k, y+h, 1.2, 40, [.07, .56]);
  box(x+w-1, y-10, .9, 8, [.2, .6]);
  glow(cx, y+h/2, 34, .24, .3);
  frame(x, y, w, h, 0);
  g.save(); round(x, y, w, h, .8); g.clip();
  oval(x+w-6.4, y+7, 4.8, 4.8); fill([.5, .62], .9, .8);
  for (let i = 0; i<5; i++) { const u = (t/T.end*4+i/5+.1)%1, ry = y-3+u*(h+6); g.beginPath(); g.moveTo(x, ry); g.bezierCurveTo(x+w*.3, ry-2.4, x+w*.6, ry+2.4, x+w, ry); stroke([.36, .72], .7, .7); }
  // His spine bends as he swims, more towards the tail.
  const spine = u => [cx-2.4+(.6+3*u*u)*Math.sin(swim-u*3.4), cy-9+u*18.5], width = u => 4.5*Math.sin(Math.PI*Math.min(1, .2+u*.8))**.75+.4;
  const side = k => Array.from({length: 13}, (_, i) => { const [sx, sy] = spine(i/12); return [sx+k*width(i/12), sy]; });
  const [nx, ny] = spine(.32), [ex, ey] = spine(1), wag = 1.6*Math.sin(swim-4.2);
  for (const k of [-1, 1]) { shape([nx+k*3, ny-1.4], [nx+k*8.6, ny+3.4+.6*Math.sin(swim)], [nx+k*3.4, ny+3.8]); fill([.66, .34], 1); }
  shape([ex, ey-1.8], [ex-4.6+wag, ey+6.6], [ex+wag*.6, ey+3.8], [ex+4.6+wag, ey+6.6]); fill([.72, .34], 1);
  shape(...side(-1), ...side(1).reverse()); fill([1, .9]); stroke([.5, .04], .9);
  for (const [u, k, r] of [[.12, 0, 2.1], [.46, .9, 2.7], [.78, -.5, 1.9]]) { const [sx, sy] = spine(u); oval(sx+k, sy, r, r*1.1); fill([.6, .4], 1, .85); }
  rows(x, y, w, h, t);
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
  layer(.52, .38); koi(t); billboard(t); traffic(t, LANES.slice(0, 1));
  sign(306, -62, "フクロウカフェ", 5, 0, t); sign(262, -54, "エスプレッソ", 4, .85, t); sign(58, -52, "マディソン", 9, .85, t);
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
// The line climbs through a few dips. The morning star leads it, and shines once it is up.
const CHART = {x: 47.5, y: -20.5, w: 27, h: 14.4}, CLIMB = [0, .2, .11, .38, .27, .56, .45, .77, .67, 1], STEPS = 63;
function climb(u) {
  const i = Math.min(CLIMB.length-2, Math.floor(u*(CLIMB.length-1)+1e-6));
  return [CHART.x+1.4+u*(CHART.w-3.6), CHART.y-1.6-(CHART.h-3.6)*mix(CLIMB[i], CLIMB[i+1], u*(CLIMB.length-1)-i)];
}
function chart(drawn, t) {
  const {x, y, w, h} = CHART;
  for (let i = 1; i<4; i++) box(x+1.4, y-i*h/4, w-2, .22, SOFT, .45);
  box(x, y-h, .8, h, SOFT); box(x, y, w, .8, SOFT);
  // The ground under the line fills as it climbs.
  const steps = Math.floor(STEPS*drawn), line = Array.from({length: steps+1}, (_, i) => climb(i/STEPS));
  shape([line[0][0], y], ...line, [line.at(-1)[0], y]); g.fillStyle = fading([x, y-h], [x, y], INK, [.42, .5]); g.fill();
  g.beginPath(); line.forEach((point, i) => i ? g.lineTo(...point) : g.moveTo(...point));
  stroke(INK, 2.8, .16); stroke(INK, 1.1);
  const [sx, sy] = line.at(-1), risen = ramp(drawn, .85, 1);
  const r = 1.9+1.1*risen+.3*Math.sin(t*TAU*.75), waist = .5+.15*risen;
  glow(sx, sy, 5+2*risen, .35+.3*risen);
  shape([sx, sy-r], [sx+waist, sy-waist], [sx+r, sy], [sx+waist, sy+waist], [sx, sy+r], [sx-waist, sy+waist], [sx-r, sy], [sx-waist, sy-waist]); fill(1);
}

// The meter of the museum's terminal: brackets round seven cells, which light one after another and then fly apart
function meter(full, gone) {
  const x = 31.5, y = -24.6, count = Math.floor(7*full+1e-6), left = 1-gone;
  for (const [edge, foot] of [[x-1.5*gone, 0], [x+13.6+1.5*gone, -.6]]) { box(edge, y-.4, .5, 2.8, INK, left); for (const end of [y-.4, y+1.9]) box(edge+foot, end, 1.1, .5, INK, left); }
  for (let n = 0; n<7; n++) for (let j = 0; j<4; j++) {
    const px = x+1.6+n*1.72+j%2*.65, py = y+(j>>1), k = n*4+j, u = ease(gone);
    if (gone) box(px+(rand(k)*26-9)*u, py+(rand(k+40)*18-11)*u, .6, .95, INK, left);
    else if (n<count) box(px, py, .66, 1, n===count-1 && full<1 ? 1 : INK);
    else if ((j%2)===(j>>1)) box(px, py, .66, 1, SOFT, .8);
  }
}
// He types, and the chart and the meter follow the keys.
function prompt(typed, t) {
  if (typed>.14) chart(seg(typed, .3, 1.84), t);
  shape([31.5, -36.4], [34.1, -34.8], [31.5, -33.2]); fill(INK);
  const keys = clamp(Math.floor((typed-.14)/.18), 0, 9), place = i => i<4 ? [35.5+i*2.6, -35.7] : [32+(i-4)*2.6, -31.7];
  for (let i = 0; i<9; i++) {
    const u = seg(typed, .2+i*.18, .32+i*.18);
    if (u) { round(...place(i), 1.8, 1.8, .5); fill(INK, u); }
  }
  if (typed>.14) meter(seg(typed, .3, 1.84), 0);
  if (Math.floor(t*2+.5)%2===0 || typed>.2) { const [x, y] = place(keys); round(x+2.6*seg(typed, .2+keys*.18, .24+keys*.18)*(keys<9), y-.8, 1.1, 3.4, .3); fill(INK); }
}

// A log scrolls beside the finished chart.
function results(t) {
  const scroll = (t-T.enter)*5.5;
  for (let i = 0; i<18; i++) {
    const y = -39-Math.max(0, scroll-15)+i*3.1;
    if (i*3.1<scroll && y>-38) {
      // Each line of it starts with a light in brackets, which goes bright once the next line is in.
      box(31.5, y-.3, .3, 1.8, SOFT); box(34.1, y-.3, .3, 1.8, SOFT); box(32.4, y, 1.1, 1.2, (i+1.6)*3.1<scroll ? INK : SOFT);
      round(35.4, y, 3+rand(i)*6.4, 1.2, .6); fill(i%4===0 ? INK : SOFT);
    }
  }
  const gone = seg(t, T.enter, T.enter+.55);
  if (gone<1) meter(1, Math.max(.001, gone));
  chart(1, t);
}

// A Wisconsin keepsake: a block W, and Jack's own signature from the About page, without its underline.
const BLOCK_W = "M0 0H34V14H28L36.5 47L48 13H62L73.5 47L82 14H76V0H110V14H102L84 76H68L55 41L42 76H26L8 14H0Z";
const SHIELD = "M1.6 -47.6H15.4Q16 -47.6 16 -47V-40.6C16 -37.6 11.4 -36.4 8.5 -35.2C5.6 -36.4 1 -37.6 1 -40.6V-47Q1 -47.6 1.6 -47.6Z";
const SIGNATURE = "M36.9 -6.4Q32.4 -6.4 27.7 -5Q16.8 12 7.1 23.7Q-2.6 35.4 -7 35.4Q-9.9 35.4 -9.9 32.2Q-9.9 29 -7.1 23.6Q-4.2 18.2 0.5 12.6Q5.1 6.9 11.9 1.6Q18.6 -3.6 25.6 -6.2Q34.3 -21 40.5 -34.1Q46.7 -47.2 46.7 -51Q46.7 -55.9 42.9 -55.9Q39.1 -55.9 32.5 -51.3Q26 -46.7 19.8 -40.3Q13.7 -33.9 9.2 -26.6Q4.7 -19.3 4.7 -14.9Q4.7 -10.4 9 -10.4Q13.5 -10.4 19.2 -15.8Q24.9 -21.2 25.8 -24.9Q26 -25.5 26.6 -25.5Q27.2 -25.5 27.2 -24.9Q27.2 -20.5 19.4 -14.2Q11.6 -7.8 6.1 -7.8Q1.8 -7.8 1.8 -13.1Q1.8 -18.5 6.8 -26.5Q11.8 -34.6 18.6 -41.6Q25.5 -48.6 33 -53.5Q40.5 -58.5 45.2 -58.5Q50.8 -58.5 50.8 -51.2Q50.8 -46.8 44.6 -34.4Q38.4 -21.9 29.2 -7.4Q34 -8.7 36.8 -8.7Q39.5 -8.7 41 -7.9Q42.4 -7.1 42.4 -5.8Q42.4 -3.1 40.7 -0.8Q39 1.4 36.7 1.4Q36.4 1.4 36.4 1.2Q36.4 0.3 37.5 -0.3Q39.1 -1.7 39.1 -4Q39.1 -6.4 36.9 -6.4ZM-6.5 29.7Q-6.5 31.7 -5 31.7Q-0.9 31.7 6.9 21.7Q14.8 11.7 24.1 -3.7Q16 -0.4 8.6 6.6Q1.2 13.6 -2.6 20Q-6.5 26.4 -6.5 29.7ZM60 -10Q59.5 -10 59.5 -10.6L59.7 -11.2Q61.2 -12.6 61.2 -13.6Q61.2 -14.9 59.9 -14.9Q57 -14.9 52 -10.8Q47 -6.7 47 -3.5Q47 -2.2 48.7 -2.2Q50.5 -2.2 52.8 -3.7Q55.1 -5.1 56.7 -6.6Q58.4 -8.1 58.5 -8.1Q59.4 -8 59.4 -7.2Q59.4 -6.9 58.1 -5Q56.8 -3.2 56.8 -2.1Q56.8 -1.3 58.2 -1.3Q59.6 -1.3 63.1 -2.9Q66.6 -4.5 69.3 -6.2L72 -7.9Q72.1 -7.7 72.1 -7.2Q72.1 -6.7 71.3 -6.4Q60 1.3 55.5 1.3Q53.3 1.3 53.3 -0.8Q53.3 -1.8 53.7 -2.8Q53.1 -2.1 50.2 -0.7Q47.3 0.7 45 0.7Q42.8 0.7 42.8 -1.4Q42.8 -6.4 49.6 -11.6Q56.5 -16.7 61.2 -16.7Q64 -16.7 64 -14.4Q64 -13 62.3 -11.5Q60.6 -10 60 -10ZM80.7 -2.4Q84.8 -4 89.4 -6.9L91 -7.9Q91.1 -7.7 91.1 -7.2Q91.1 -6.7 90.3 -6.4Q85.8 -3.4 81.4 -1.1Q76.9 1.2 73.2 1.2Q68.4 1.2 68.4 -2.3Q68.4 -6.4 74.1 -11.6Q79.9 -16.7 85.5 -16.7Q87.9 -16.7 87.9 -14.7Q87.9 -13.5 85.8 -11.8Q82.8 -9.3 82.1 -9.3Q81.3 -9.3 81.3 -10Q81.3 -10.2 81.6 -10.5Q82.5 -11 83.5 -12.1Q84.6 -13.1 84.6 -13.9Q84.6 -15 83.5 -15Q81.1 -15 76.6 -10.8Q72.1 -6.6 72.1 -3.9Q72.1 -1 75.3 -1Q77.4 -1 79.9 -2ZM108.5 -3.9 115.4 -7.9Q115.5 -7.7 115.5 -7.2Q115.5 -6.7 114.7 -6.4Q103.3 1.3 98.4 1.3Q94.2 1.3 94.2 -4.3Q94.2 -6.6 95 -8.4Q95.8 -10.3 97.4 -10.3Q103.2 -10.3 106.5 -12.1Q109.7 -13.9 109.7 -15.8Q109.7 -17.6 107 -17.6Q101 -17.6 91.6 -6.7Q88.8 -1.3 87.4 1.5Q86.9 2.3 86.2 2.3Q84.5 2.3 84.5 1.1Q84.5 0.6 84.8 -0.1L92.3 -13.2Q99.5 -25.8 106.9 -35.9Q114.4 -45.9 118.2 -45.9Q119.4 -45.9 120 -44.8Q120.2 -44.4 120.2 -43.8Q120.2 -40.7 115 -34.3Q109.8 -27.8 105.3 -23.4Q100.7 -18.9 96 -14.7L93.7 -10.5Q102.7 -19.7 109.5 -19.7Q113.3 -19.7 113.3 -17.2Q113.3 -14.4 109 -11.7Q104.7 -8.9 98.2 -8.9Q97.3 -7.6 97.3 -5.9Q97.3 -1.2 101 -1.2Q103.7 -1.2 108.3 -3.7Q108.4 -3.9 108.5 -3.9ZM117.4 -42.8Q117.4 -43.7 117 -43.7Q112.4 -43.7 97.8 -18Q105.2 -24.8 111.3 -31.9Q117.4 -39 117.4 -42.8ZM164.6 -6.4Q160.1 -6.4 155.4 -5Q144.5 12 134.8 23.7Q125.1 35.4 120.7 35.4Q117.8 35.4 117.8 32.2Q117.8 29 120.6 23.6Q123.5 18.2 128.1 12.6Q132.8 6.9 139.6 1.6Q146.3 -3.6 153.3 -6.2Q162 -21 168.2 -34.1Q174.4 -47.2 174.4 -51Q174.4 -55.9 170.6 -55.9Q166.7 -55.9 160.2 -51.3Q153.6 -46.7 147.5 -40.3Q141.4 -33.9 136.9 -26.6Q132.4 -19.3 132.4 -14.9Q132.4 -10.4 136.7 -10.4Q141.2 -10.4 146.9 -15.8Q152.5 -21.2 153.5 -24.9Q153.6 -25.5 154.3 -25.5Q154.9 -25.5 154.9 -24.9Q154.9 -20.5 147.1 -14.2Q139.3 -7.8 133.8 -7.8Q129.4 -7.8 129.4 -13.1Q129.4 -18.5 134.4 -26.5Q139.4 -34.6 146.3 -41.6Q153.1 -48.6 160.7 -53.5Q168.2 -58.5 172.9 -58.5Q178.5 -58.5 178.5 -51.2Q178.5 -46.8 172.3 -34.4Q166.1 -21.9 156.9 -7.4Q161.7 -8.7 164.4 -8.7Q167.2 -8.7 168.6 -7.9Q170.1 -7.1 170.1 -5.8Q170.1 -3.1 168.4 -0.8Q166.7 1.4 164.4 1.4Q164.1 1.4 164.1 1.2Q164.1 0.3 165.2 -0.3Q166.8 -1.7 166.8 -4Q166.8 -6.4 164.6 -6.4ZM121.2 29.7Q121.2 31.7 122.7 31.7Q126.8 31.7 134.6 21.7Q142.5 11.7 151.8 -3.7Q143.6 -0.4 136.2 6.6Q128.9 13.6 125 20Q121.2 26.4 121.2 29.7ZM177.9 -2.9Q179.8 -2.9 179.8 -1.3Q179.8 -0.3 179 0.5Q178.2 1.3 177.2 1.3Q176.2 1.3 175.8 0.9Q175.3 0.5 175.3 -0.5Q175.2 -1.5 176.1 -2.2Q177.1 -2.9 177.9 -2.9ZM269.1 -7.1Q269.1 -3.8 264.6 -2.7Q264.3 -2.7 264.3 -3Q264.3 -3.4 264.9 -3.8Q266.6 -5 266.6 -6.6Q266.6 -9.5 261.9 -10.8Q255.7 -3.2 244.7 1.8Q233.6 6.9 225 6.9Q216.5 6.9 216.5 3.4Q216.5 0.4 222.3 -3.7Q228.1 -7.7 237.3 -10.8Q246.5 -13.9 254.7 -13.9Q258.7 -13.9 261.6 -13.3Q264.2 -17.9 264.2 -22.9Q264.2 -25.9 261.6 -27.8Q259 -29.8 254.6 -29.8Q250.2 -29.8 246.3 -28.1Q245.4 -27.5 244.9 -27.5Q244 -27.5 244 -27.9Q244 -28.4 245.3 -29.1Q247.1 -29.7 252.4 -33.6Q257.6 -37.5 262.6 -43.2Q267.6 -48.9 267.6 -52.8Q267.6 -59.1 254 -59.1Q244.4 -59.1 233.6 -55.1Q222.9 -51.2 215.5 -45Q208.1 -38.7 208.1 -32.8Q208.1 -29.6 212 -29.6Q217.6 -29.6 223.1 -32.4Q228.6 -35.2 237.4 -42.6Q238.5 -43.8 238.9 -43.8Q239.8 -43.8 239.8 -43.3Q239.8 -43.1 239.2 -42.1Q237 -39.9 233.1 -36.8Q229.2 -33.7 225.8 -31.6Q222.4 -29.5 218.2 -27.8Q213.9 -26.1 210.5 -26.1Q204.5 -26.1 204.5 -31.4Q204.5 -38.3 213.5 -45.6Q222.5 -52.8 234.7 -57.3Q246.8 -61.8 256.4 -61.8Q271.6 -61.8 271.6 -54.3Q271.6 -48.9 264.3 -41.5Q257 -34 251.2 -31.2Q253.8 -31.8 256.1 -31.8Q261.4 -31.8 264.3 -29.7Q267.1 -27.7 267.1 -24.3Q267.1 -18.4 263.3 -12.8Q269.1 -11.1 269.1 -7.1ZM253.8 -11.8Q247.4 -11.8 239.3 -9.2Q231.3 -6.5 225.8 -3Q220.4 0.4 220.4 2.6Q220.4 4.7 225.6 4.7Q230.7 4.7 236.9 3.1Q243.1 1.4 249.9 -2.4Q256.6 -6.2 260.2 -11.3Q257 -11.8 253.8 -11.8ZM254.7 -53.7Q254.7 -53.4 244.9 -36.5Q235.1 -19.7 230.5 -11.9Q230 -10.8 228.6 -10.2Q227.3 -9.7 226.6 -9.7Q225.9 -9.7 225.9 -10Q225.9 -10.4 232.1 -20.9Q238.3 -31.3 244.5 -41.7Q250.7 -52 250.5 -52.1Q251 -52.9 252.2 -53.3L254.3 -54ZM281.2 -0.8Q281.2 -1.8 282.6 -3.9Q284 -6.1 284.5 -6.7Q284.9 -7.3 285.9 -8.6Q275.9 0.5 272.1 0.5Q270 0.5 270 -1.3Q270 -3.8 278.5 -15.5Q278.9 -16.1 279.6 -16.1Q281.5 -15.5 281.5 -15.3Q281.5 -15 281 -14.3Q273.8 -4.5 273.8 -3.3Q273.8 -2.1 274.6 -2.1Q276.9 -2.1 283 -7.5Q289 -12.9 291.6 -16.5Q292 -17.1 292.7 -17.1Q294.4 -16.7 294.4 -16.4Q293.5 -15 291.9 -12.9Q290.3 -10.7 289.3 -9.3Q288.3 -7.9 287.2 -6.3Q285.1 -3.4 284.7 -2.1Q284.7 -1.3 286.1 -1.3Q287.4 -1.3 291 -2.9Q294.5 -4.5 297.2 -6.2L299.9 -7.9Q300 -7.7 300 -7.2Q300 -6.7 299.2 -6.4Q287.9 1.3 283.4 1.3Q281.2 1.3 281.2 -0.8ZM298 -5.6Q297.7 -5.5 297.4 -5.5Q297.1 -5.5 297.1 -5.8Q297.1 -6.1 297.4 -6.4Q300.8 -8.3 304.9 -12.7Q301.1 -13.9 301.1 -16Q301.1 -18.1 304 -20.8Q306.9 -23.4 309.4 -23.4Q311.1 -23.4 311.1 -21.4Q311.1 -18.3 307.9 -14.8Q312 -14.1 312 -12.9Q312 -11.2 310.5 -10.3Q309 -9.4 307.1 -7.1Q305.2 -4.9 305.2 -2.6Q305.2 -2.1 305.5 -1.7Q305.8 -1.3 306.9 -1.3Q308 -1.3 311.6 -2.9Q315.1 -4.5 317.8 -6.2L320.5 -7.9Q320.5 -7.7 320.5 -7.2Q320.5 -6.7 319.8 -6.4Q308.4 1.3 304 1.3Q301.8 1.3 301.8 -0.8Q301.8 -2.6 303 -4.5Q304.2 -6.5 305.7 -7.7Q307.2 -9 308.4 -10.1Q309.6 -11.3 309.6 -11.6Q309.6 -11.9 308.6 -12Q307.5 -12.1 305.8 -12.4Q301.2 -7.5 298 -5.6ZM303.2 -17.3Q303.2 -15.6 306.9 -15Q309.1 -17.6 309.1 -19.6Q309.1 -21.6 307.9 -21.6Q306.6 -21.6 304.9 -20.1Q303.2 -18.6 303.2 -17.3ZM320.3 1.3Q316.5 1.3 316.5 -2.8Q316.5 -8.2 322.4 -18.4Q328.4 -28.6 336 -36.8Q343.6 -44.9 347.9 -44.9Q349.5 -44.9 349.5 -42.6Q349.5 -39.1 343.6 -31.1Q337.7 -23.1 330.9 -16.1Q324.1 -9.2 320.4 -6.6Q320.2 -5.2 320.2 -4.7Q320.2 -4.3 320.3 -3.7Q320.4 -3.1 321 -2.2Q321.6 -1.3 322.9 -1.3Q324.3 -1.3 327.9 -2.9Q331.4 -4.5 334.1 -6.2L336.8 -7.9Q336.8 -7.7 336.8 -7.2Q336.8 -6.7 336.1 -6.4Q324.7 1.3 320.3 1.3ZM346.5 -40.6Q346.4 -42.4 345.4 -42.4Q342.8 -42.4 337.5 -36.5Q332.2 -30.7 327.3 -22.5Q322.3 -14.3 320.8 -8.4Q324.3 -11.3 329.9 -16.8Q335.4 -22.3 340.8 -29.5Q346.2 -36.6 346.5 -40.6ZM338.9 -8.1Q333.9 -8.1 333.9 -10.3Q333.9 -12.9 339.9 -16.5Q345.8 -20.1 350.6 -20.1Q353.1 -20.1 353.1 -18.6Q353.1 -17.7 351.8 -16.7Q350.5 -15.7 349.4 -15.1Q348.2 -14.5 348 -14.5Q347.5 -14.5 347.3 -15Q347.2 -15.5 348.2 -16.2Q349.3 -16.8 349.3 -17.6Q349.3 -18.3 347.4 -18.3Q345.5 -18.3 341.5 -15.7Q337.4 -13 337.4 -11.3Q337.4 -10.1 340.4 -10.1Q340.9 -10.1 342.2 -10.2Q343.6 -10.2 343.6 -9.8Q343.6 -9.4 339.4 -6.8Q335.2 -4.2 335.2 -2.4Q335.2 -0.3 338 -0.3Q340.7 -0.3 344.1 -1.7Q349.7 -4.1 354.2 -6.9L355.8 -7.9Q355.9 -7.7 355.9 -7.2Q355.9 -6.7 355.2 -6.4Q350.7 -3.4 345.4 -0.6Q340.1 2.1 335.9 2.1Q331.6 2.1 331.6 -0.7Q331.6 -3.5 338.9 -8.1ZM358.5 -9.2Q354.5 -5.5 353.4 -5.5Q353.1 -5.5 353.1 -5.8Q353.1 -6.1 353.3 -6.4Q355.3 -7.5 358 -9.9Q357.6 -10.9 357.6 -12.1Q357.6 -15 360.5 -17.6Q363.5 -20.2 365.5 -20.2Q366.6 -20.2 366.6 -19.1Q366.6 -18.1 363.2 -14Q362.9 -13.6 362.5 -13.2Q362 -12.8 361.6 -12.2Q361.1 -11.7 360.9 -11.4Q361.3 -11 362.4 -10Q363.5 -8.9 364.1 -8.2Q366 -6.4 366 -3.6Q366 -0.8 362.5 1.2Q359.1 3.3 355.4 3.3Q351.6 3.3 351.6 1.1Q351.6 -1.2 355.1 -3Q358.5 -4.9 362.3 -5.5Q361.8 -6.2 360.4 -7.3Q359 -8.4 358.5 -9.2ZM362.9 -4.5Q360 -4.2 357.5 -3Q355 -1.8 355 -0.1Q355 1.5 357.3 1.5Q359.6 1.5 361.4 0.4Q363.2 -0.7 363.2 -2Q363.2 -3.4 362.9 -4.5ZM360.3 -12.1 362.5 -14.4Q364.6 -17.1 364.6 -17.6Q364.6 -18.1 364.1 -18.1Q362.7 -18.1 361.2 -16.8Q359.7 -15.4 359.7 -14.1Q359.7 -12.8 360.3 -12.1ZM388.4 -5.9Q385.8 -4.3 382.4 -4.3H381.4Q379.1 -1.7 376.5 -0Q374 1.6 372.1 1.6Q369.5 1.6 369.5 -1.8Q369.5 -5.1 373.1 -9.6Q372.8 -10.5 372.8 -11.8Q372.8 -14.8 375.4 -16.9Q377.9 -19.1 380.4 -19.1Q385.5 -19.1 385.5 -13.5Q385.5 -9.8 382.3 -5.5H383.3Q386 -5.5 387.9 -6.7Q388.2 -7 388.6 -7Q389 -7 389 -6.7Q389 -6.4 388.4 -5.9ZM380.4 -15.5Q380.8 -15.7 381 -15.7Q381.3 -15.7 381.3 -15.3Q381.3 -15 380.4 -14.3Q377 -11.7 375.3 -9.6Q377.2 -6.6 380.9 -5.7Q384.2 -9.6 384.2 -12.9Q384.2 -14.9 383 -15.9Q381.7 -16.9 379.7 -16.9Q377.7 -16.9 376.1 -15.8Q374.4 -14.6 374.4 -13.3Q374.4 -12 374.6 -11.3Q377.2 -13.9 380.4 -15.5ZM374.1 -7.7Q372.8 -5.5 372.8 -2.7Q372.8 -1.2 374.1 -1.2Q376.4 -1.2 379.8 -4.5Q376 -5.2 374.1 -7.7ZM387.3 -6.4Q388.9 -7.3 391.5 -9.3Q397.9 -14.4 398.3 -14.4Q399.6 -14.4 399.6 -13.3Q399.6 -12.2 398.3 -9.9Q397 -7.6 395.3 -5.2Q393.7 -2.8 393.5 -2.3Q393.5 -2.2 393.8 -2.2Q394.1 -2.2 397.2 -4.4Q400.2 -6.6 403.5 -9.1Q406.7 -11.6 407.3 -12Q407.9 -12.3 408.4 -12.3Q409.4 -12.3 409.4 -11.2Q409.4 -10.8 406.6 -6.9Q403.7 -3.1 403.7 -2Q403.7 -1.3 405.5 -1.3Q407.3 -1.3 410.8 -2.9Q414.4 -4.5 417.1 -6.2L419.7 -7.9Q419.8 -7.7 419.8 -7.2Q419.8 -6.7 419.1 -6.4Q407.7 1.3 403.3 1.3Q400.7 1.3 400.7 -0.7Q400.7 -2.6 401.8 -4.4Q402.9 -6.1 403.8 -7.4Q404.6 -8.6 404.6 -8.7Q400.8 -5.9 395.5 -2Q390.2 1.8 389.5 1.8Q389 1.8 389 0.7Q389 -0.5 392.3 -5.5Q395.6 -10.4 395.6 -10.8Q395.6 -11.1 395.5 -11.1L394.6 -10.7L390.4 -7.3Q390 -7 388.8 -6.2Q387.7 -5.5 387.4 -5.5Q387.1 -5.5 387.1 -5.8Q387.1 -6.2 387.3 -6.4Z";

// By day the plaque and the screen wash out as the camera sweeps off, so their fine lines do not flicker past.
const sweep = t => .6*pulse(t, 1.95, 2.2, 3, 3.4);

function plaque(t) {
  shape([-6,-50], [8.5,-57], [23,-50]); stroke(EDGE, 1);
  box(7.5,-58,2,2,BRIGHT);
  // A bevelled frame, lit from the upper left like everything on the screens
  box(-9,-50,35,32,[.44,.3]); box(-9,-50,35,1,[.86,.06]); box(-9,-50,1,32,[.86,.06]);
  box(-8,-49,33,30,PAPER);
  print("plaque", [-9, -50, 35, 32], () => {
    g.fillStyle = fading([-8, -49], [25, -19], [.3, .72], .3); g.fillRect(-8, -49, 33, 30);
    round(-6.9, -47.9, 30.8, 27.8, .7); stroke(SOFT, .24, .6);
    for (const [px, py] of [[-5.5, -46.5], [22.5, -46.5], [-5.5, -21.5], [22.5, -21.5]]) { oval(px, py, .5, .5); fill(SOFT); oval(px-.14, py-.14, .22, .22); fill([1, .8]); }
    // The enamel of the shield is lighter towards the lamp, with a keyline inside its edge.
    g.fillStyle = tone([.5, .16]); g.fill(curve(SHIELD));
    g.save(); g.clip(curve(SHIELD)); g.fillStyle = fading([1, -48], [15, -36], [.86, .5], .6); g.fillRect(1, -48, 15, 13); g.strokeStyle = tone([.95, .62], .8); g.lineWidth = .8; g.stroke(curve(SHIELD)); g.restore();
    at(3.5, -46, 0, .0909, .0909, () => { g.fillStyle = tone(PAPER); g.fill(curve(BLOCK_W)); });
    set(NEWSREADER, "ALUMNI", 8.5, -30.3, 3.1, 22, [1, 0]);
    at(8.5, -23.9, -3.5*Math.PI/180, .0715, .0715, () => {
      g.translate(-205, 10);
      g.fillStyle = tone([1, 0]); g.fill(curve(SIGNATURE)); g.strokeStyle = tone([1, 0]); g.lineWidth = 1.8; g.stroke(curve(SIGNATURE));
    });
    // One pass of light across the glass, as the terminal comes on
    const pass = seg(t, .55, 1.65);
    if (pass>0 && pass<1) {
      const px = mix(-24, 30, ease(pass));
      g.save(); g.beginPath(); g.rect(-8, -49, 33, 30); g.clip();
      for (const [from, wide] of [[0, 7], [8.6, 1.6]]) { shape([px+from+9, -49], [px+from+wide+9, -49], [px+from+wide, -19], [px+from, -19]); fill(1, [.13, .3]); }
      g.restore();
    }
  });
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
  const lit = pulse(t, .14, .6, 3, T.dark);
  print("terminal", [28, -47, 51, 29.4], () => {
    round(29.8, -45.2, 47.4, 25.8, 1); g.clip(); sheen(29.8, -45.2, 47.4, 25.8);
    if (t<T.enter || t>=T.dark) prompt(t<T.enter ? t : 0, t); else results(t);
    if (t>.14 && t<T.dark) set(INTER, "MORNINGSTAR", 53.5, -39.3, 3.6, 13, INK, seg(t, .14, .8));
  });
  if (t>=3 && t<T.dark) box(28, -47, 51, 29.4, [.05, .1], 1-lit);
  box(28, -47, 51, 29.4, 1, night ? .3*flash : sweep(t));
  g.restore();
  glow(53.5, -33, 44, .14+.16*lit+(night ? .08 : 0)*flash);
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
const FEED = [[301, -6], [306, -6], [306, -23]];
// The words of the answer: how long each one is, line by line.
const ANSWER = [[4, 2, 5, 3, 4], [3, 5, 2, 4, 4], [5, 3, 4]], WORDS = ANSWER.flat().length;
// A tiny pixel-art Hermes dances on the screen while the chatbot loads (owlcot-sprite.js draws him).
// This lays a picture made of squares with its top left corner at x, y. The squares are first enlarged by a whole number, then taken
// down smoothly to the size the camera wants, so they stay even and never crawl as it moves. A picture is only drawn again when it changes.
const canvases = new Map();
function pixels(name, key, picture, x, y, size) {
  const by = Math.max(1, Math.ceil(size*easel.scale-.01)), look = `${key}/${by}/${tone("#4b9ca3")}/${night}`;
  let kept = canvases.get(name);
  if (kept?.look!==look) {
    const {wide, high, cells} = picture(), inks = INKS[night ? "night" : "day"], sheet = kept?.wide===wide && kept.by===by ? kept.sheet : easel.surface(wide*by, high*by);
    sheet.clearRect(0, 0, wide*by, high*by);
    for (let i = 0; i<cells.length; i++) {
      const from = i, ink = cells[i];
      if (!ink) continue;
      while ((i+1)%wide && cells[i+1]===ink) i++;
      sheet.fillStyle = tone(inks[ink]); sheet.fillRect(from%wide*by, Math.floor(from/wide)*by, (i-from+1)*by, by);
    }
    canvases.set(name, kept = {look, wide, high, by, sheet});
  }
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  g.drawImage(kept.sheet.canvas, x, y, kept.wide*size, kept.high*size);
}

// Beats a second, when the dance starts, and how big a square of the small one is. The big one's squares fill the screen, 40 across.
// The screen goes off once he has flown clear of it, while the camera still has it in view.
const BEAT = 2.1, OFF = T.done-.7, DANCE = T.open-LENGTH/BEATEN/BEAT, SMALL = .5;
function chatbot(t) {
  const {x, y, w, h} = CHAT, [wide, tall] = power(t), on = Math.max(tall, .5*wide);
  // It hooks over the last rack, and one pulse up its cable starts it.
  for (const hook of [286, 296]) { box(hook, -53.6, 2.4, 6, EDGE); box(hook, -53.6, 2.4, 1, BRIGHT); }
  g.beginPath(); FEED.forEach(([fx, fy], i) => i ? g.lineTo(fx, fy) : g.moveTo(fx, fy)); stroke([.24, .55], 1.2);
  const climb = seg(t, WAKE-.32, WAKE);
  if (climb>0 && climb<1) { const u = climb*22, [px, py] = u<5 ? [301+u, -6] : [306, -1-u]; box(px-1, py-1, 2, 2, 1); glow(px, py, 14, .7); }
  round(x, y, w, h, 2); fill([.17, .3]); stroke(EDGE, .9);
  round(x+1.5, y+1.5, w-3, h-3, 1); fill([.05, .1]);
  if (!on) { box(x+w-4, y+h-1.2, 1.4, .7, [.5, .8]); return; }
  print("chat", [x, y, w, h], () => {
    const half = (h-3)/2*tall, middle = y+h/2, spark = (1-tall)**2;
    round(x+1.5, y+1.5, w-3, h-3, 1); g.clip();
    if (tall) {
      g.save(); g.beginPath(); g.rect(x, middle-half, w, half*2); g.clip();
      sheen(x+1.5, y+1.5, w-3, h-3); screen(t);
      g.restore();
      box(x, middle-half, w, half*2, .95, .7*spark);
    }
    if (tall<1) { const long = Math.max(1, (w-3)*wide); round(x+w/2-long/2, middle-.45, long, .9, .45); fill(1, spark*Math.min(1, wide*4)); }
  });
  glow(x+w/2, y+h/2, 30, on*(.13+.3*(1-tall)+.08*pulse(t, T.ping, T.ping+.1, T.ping+.15, T.ping+.6)));
}
// It comes on and goes off as the museum's terminal does: a point, a line, and the picture opens from it, then the same way back.
// [how much of the line there is, how far the picture is open]
function power(t) {
  return t<OFF ? [seg(t, WAKE, WAKE+.12), ramp(t, WAKE+.12, WAKE+.38)] : [1-seg(t, OFF+.2, OFF+.36), 1-ramp(t, OFF, OFF+.2)];
}
function screen(t) {
  const {x, y, w} = CHAT, open = ramp(t, T.open+.2, T.open+.55), step = Math.floor((t-DANCE)*BEAT*BEATEN+1e-6);
  if (step<LENGTH+BURST) {
    // He dances on the loading bar. Once it is full he leaps out over the top of the screen, and it flies apart.
    const full = Math.floor(CELLS*ramp(t, WAKE+.2, T.open-.15)+1e-6)/CELLS;
    pixels("dance", `${step},${full}`, () => dance(step, full), x, y, w/WIDE);
  }
  g.globalAlpha = open;
  if (open) conversation(t);
  // A smaller one drops in beside the name. He hops when a question comes in, and is glad of the heart. His eyes
  // are shut before the screen goes off.
  g.globalAlpha = 1;
  const drop = seg(t, T.open+.36, T.open+.56), hop = [T.ping+.15, T.tap+.1, T.tap+.4].some(start => t>=start && t<start+.14);
  const mood = t>T.tap && t<T.tap+1.1 ? "glad" : t>OFF-.15 || (t>=11.6 && t<11.73) ? "shut" : "open";
  if (drop) pixels("corner", mood, () => corner(mood), x+3, y+3-SMALL*(Math.round(16*(1-drop**2))+(hop ? 1 : 0)), SMALL);
}
function conversation(t) {
  const {x, y, w, h} = CHAT, open = ramp(t, T.open+.05, T.open+.5);
  // A name, a line that fades towards its ends, and a box to type in, which the brackets of the loading bar turn into
  set(INTER, "CHAT", x+16, y+6.6, 3.1, 12, INK);
  for (const way of [-1, 1]) { g.fillStyle = fading([x+w/2, y], [x+w/2+way*(w/2-1.5), y], SOFT, 1, .25); g.fillRect(way<0 ? x+1.5 : x+w/2, y+8.6, w/2-1.5, .35); }
  round(mix(x+3.6, x+3, open), mix(y+21.5, y+h-5, open), mix(28.8, w-6, open), 2.9, mix(.4, 1.45, open)); fill([.12, .2], .7); stroke(SOFT, .45);
  if (Math.sin(t*TAU*1.1)>0) { round(x+4.6, y+h-4.4, .55, 1.7, .25); fill(INK); }
  const asked = seg(t, T.ping, T.ping+.22), thinking = pulse(t, T.ping+.3, T.ping+.45, T.reply-.08, T.reply), loved = ramp(t, T.tap, T.tap+.12);
  // The button that sends, lit as the question goes
  const sent = pulse(t, T.ping-.16, T.ping-.08, T.ping+.1, T.ping+.5);
  oval(x+w-5, y+h-3.55, .95, .95); fill(SOFT, 1-sent); oval(x+w-5, y+h-3.55, .95+.25*sent, .95+.25*sent); fill(.62, sent, 1);
  shape([x+w-5.35, y+h-4.1], [x+w-4.4, y+h-3.55], [x+w-5.35, y+h-3]); fill([.05, .1]);
  if (asked) {
    // The question rises out of the box to its place on the right, and its last corner points back to who asked.
    const settle = 1+spring(t, T.ping+.1, .06, 22, 9), ax = x+w-3, rise = 3*(1-ease(asked));
    at(ax, y+13.4+rise, 0, ease(asked)*settle, ease(asked)*settle, () => {
      g.beginPath(); g.roundRect(-14, -3.6, 14, 3.6, [1.8, 1.8, .4, 1.8]); fill(.62, asked, 1);
      g.fillStyle = fading([-14, -3.6], [-6, 0], 1, .22*asked); g.fill();
      for (const [from, long] of [[12, 4], [7.2, 5.2]]) { round(-from, -2.3, long, 1, .5); fill([.05, .1]); }
    });
  }
  // The answer, in a bubble of its own on the left. Three dots wait in it, then each word fades in on its turn.
  const said = WORDS*seg(t, T.reply, T.told), grown = ramp(t, T.reply-.1, T.reply+.18), up = Math.max(thinking, ramp(t, T.ping+.3, T.ping+.45));
  if (up) { g.beginPath(); g.roundRect(x+2.6, y+13.9, mix(9.6, 26, grown), mix(3.6, 7.3, grown), [.4, 1.4, 1.4, 1.4]); fill([.17, .3], up); stroke([.3, .42], .22, up); }
  if (thinking) for (let k = 0; k<3; k++) { const beat = Math.max(0, Math.sin(t*TAU*1.6-k*.9)); oval(x+4.8+k*2.6, y+16.1-.7*beat, .7, .7); fill(INK, thinking*(.45+.55*beat)); }
  let n = 0;
  if (said) ANSWER.forEach((words, row) => {
    let from = x+4;
    for (const long of words) {
      const there = clamp(said-n++);
      if (there) { round(from, y+14.9+row*2.3, long, 1.1, .55); fill(INK, there); }
      // A cursor runs ahead of the words.
      if (there>0 && there<1) { round(from+long*there+.5, y+14.6+row*2.3, .5, 1.7, .2); fill(INK); }
      from += long+.95;
    }
  });
  if (loved) at(PRESS.x+3, PRESS.y-.6, 0, .5*loved*(1+spring(t, T.tap, .6, 18, 6)), .5*loved*(1+spring(t, T.tap, .6, 18, 6)), () => { HEART(); fill(.62, 1, 1); });
}

// ---------------------------------------------------------------- the kitchen
// It opens off the end of the window: a wall of veined stone with lit shelves, tall doors with two ovens, and an island that he
// lands beside, with the espresso machine on it. The city still shows between it and the racks.
const STONE = [[372, -98, 388, -78, 432, -70], [394, -49, 410, -47, 418, -54], [396, -17, 409, -24, 414, -34], [408, -23, 420, -20, 432, -30], [418, -36, 424, -27, 421, -15]];
function kitchen(t) {
  const left = 346, right = 432, top = -98, warm = night ? .04*Math.sin(t*TAU/T.end*4) : 0;
  box(left, top, right-left, 98, [.1, .76]); box(left, top, 1, 98, [.3, .4]);
  for (const [x, y, cx, cy, ex, ey] of STONE) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(cx, cy, ex, ey); stroke([.32, .6], .8); }
  // Light falls from under each shelf over the stone.
  for (const [y, from, to] of [[-37.5, 395, 430], [-52.5, 395, 430], [-68, 352, 430]]) {
    g.fillStyle = fading([0, y+1.2], [0, y+15], [.92, 1], night ? .56+warm : .8, 0); g.fillRect(from, y+1.2, to-from, 14);
    box(from, y, to-from, 1.3, [.46, .36]); box(from, y+1.2, to-from, .5, [.95, 1]);
  }
  // Stemware and a fern, with cups and a row of jars above them
  for (let i = 0; i<4; i++) { const x = 398+i*4.2; g.beginPath(); g.moveTo(x-1.5, -43.3); g.quadraticCurveTo(x-1.4, -40.6, x, -40.4); g.quadraticCurveTo(x+1.4, -40.6, x+1.5, -43.3); g.closePath(); fill([.66, .42]); box(x-.3, -40.5, .6, 2.6, [.66, .42]); box(x-1.1, -38.2, 2.2, .7, [.74, .34]); }
  round(420, -42.1, 6, 4.6, [.4, .4, 1.6, 1.6]); fill([.62, .36]);
  for (let i = 0; i<9; i++) { const way = -Math.PI*(i+1)/10, far = 5+2.4*rand(i+4), sway = .25*Math.sin(t*TAU/T.end*6+i); g.beginPath(); g.moveTo(423, -41.8); g.quadraticCurveTo(423+Math.cos(way)*far*.7, -42+Math.sin(way)*far*1.2, 423+Math.cos(way)*far+sway, -41.6+Math.sin(way)*far*.7+1.2); stroke(i%2 ? [.44, .42] : [.62, .26], .9); }
  for (let i = 0; i<4; i++) { round(397.4+i*4, -57.2+(i%2)*.9, 3, 4.8-(i%2)*.9, [.4, .4, 1.2, 1.2]); fill([.6, .4]); }
  for (let i = 0; i<3; i++) { round(417+i*4.3, -57.6, 3.4, 5.1, .7); fill([.36+.08*i, .54-.1*i]); box(417+i*4.3, -58.7, 3.4, 1.2, [.72, .24]); }
  // Tall doors. Two ovens are built into the first.
  for (const [x, w] of [[right, 28], [right+28, 28]]) {
    box(x, top, w, 98, [.13, .62]); box(x, top, .8, 98, [.34, .4]); box(x+w-3, -84, .9, 78, [.55, .32]);
  }
  for (const [y, lit] of [[-58, .5], [-37, .9]]) {
    round(right+3, y, 20, 18, 1); fill([.05, .3]); stroke([.42, .36], .8);
    round(right+5, y+5.4, 16, 10.4, .8); g.fillStyle = fading([0, y+5], [0, y+16], [.2, .42], 1, 1); g.fill();
    box(right+5, y+3.6, 16, .9, [.72, .8]); box(right+19, y+1.3, 2, .9, 1, lit); glow(right+13, y+11, 12, .2*lit);
    box(right+6.4, y+11.4, 13.2, .5, [.5, .62], .7);
  }
}
function island() {
  const left = BAR+6, right = 430;
  // A front of slim upright reeds, set back under the top, over a line of light at the floor
  box(left+4, -12.4, right-left-4, 11, [.1, .56]);
  for (let x = left+5; x<right; x += 2.7) box(x, -12.4, 1.2, 10.2, [.2, .72]);
  box(left+4, -12.4, right-left-4, 1.6, [.05, .38]);
  box(left+4, -2.2, right-left-4, .8, [.85, .95]);
  glow(left+30, -1, 26, .13); glow(left+70, -1, 26, .13);
  // The stone runs over the top and down the near end.
  box(left, -15, right-left, 2.8, [.5, .24]); box(left, -15, right-left, .8, [.88, .5]);
  box(left, -12.4, 4, 12.4, [.34, .32]); box(left, -14.2, .7, 14.2, [.66, .48]);
  // A grinder with a hopper of beans
  shape([397.4, -36], [408.6, -36], [406.4, -28.6], [399.6, -28.6]); fill([.34, .6]); stroke([.74, .24], .8);
  shape([398.6, -33.4], [407.4, -33.4], [406.1, -29], [399.9, -29]); fill([.14, .2]); box(397, -37.2, 12, 1.4, [.74, .24]);
  round(399, -28.6, 8, 11.6, 1); g.fillStyle = fading([399, 0], [407, 0], [.62, .62], 1, .55); g.fill(); stroke([.62, .24], .7); box(400, -27.8, 1, 9.6, [.9, .92]); round(396.8, -17.8, 12.4, 2.8, .8); fill([.6, .3]);
  oval(403.6, -24.2, 1.5, 1.5); fill([.92, .95]); box(396.6, -22.6, 3.2, 1.1, [.62, .3]);
  // A tall tap over the sink
  g.beginPath(); g.moveTo(418, -15); g.lineTo(418, -28); g.bezierCurveTo(418, -34.5, 426, -34.5, 426, -28); g.lineTo(426, -26); stroke([.72, .3], 1.4);
  box(416.4, -16.4, 3.2, 1.4, [.72, .3]); box(418, -20, 3.4, .9, [.72, .3]);
}

// ---------------------------------------------------------------- the espresso machine
const SPOUT = [BAR+32, -16.6];
// A group: the head, the ring, and a filter basket whose handle comes towards us and to the left
function group(x) {
  round(x-6, -34, 12, 3.4, 1); fill([.62, .84]); stroke([.5, .26], .5); box(x-5.4, -33.6, 10.8, .8, [.95, 1]);
  box(x-4.6, -30.8, 9.2, 1.7, [.34, .2]);
  shape([x-4, -29.3], [x+4, -29.3], [x+2.4, -27], [x-2.4, -27]); fill([.76, .9]); stroke([.6, .26], .5);
  g.beginPath(); g.moveTo(x-3.8, -28.7); g.lineTo(x-6.4, -28.4); stroke([.8, .36], 1.2);
  g.beginPath(); g.moveTo(x-6.6, -28.4); g.lineTo(x-13, -27.2); stroke([.1, .1], 2.4);
  g.beginPath(); g.moveTo(x-7, -28.9); g.lineTo(x-12.6, -27.9); stroke([.42, .5], .6);
}
function bar(t) {
  kitchen(t); island();
  const x = BAR+14, pouring = pulse(t, T.pour, T.pour+.12, T.poured-.1, T.poured), hum = pouring*.25*Math.sin(t*90);
  g.save(); g.translate(hum, 0);
  // Behind the cups: a polished back that catches the light of the tray
  box(x+5, -34, 40, 18, [.09, .4]); g.fillStyle = fading([0, -33], [0, -17], [.12, .42], 1, 1); g.fillRect(x+6.4, -33, 37.2, 16);
  g.fillStyle = fading([0, -24], [0, -16.6], [.5, .8], 0, .55); g.fillRect(x+6.4, -24, 37.2, 7.6);
  for (const side of [x+3.4, x+43]) { box(side, -34, 3.2, 18, [.42, .42]); box(side, -34, .8, 18, [.78, .78]); }
  // The boiler's case: a rolled top, a brushed front and a bright band under it
  round(x+2, -51, 46, 18, 3); g.fillStyle = fading([0, -51], [0, -33], [.44, .74], 1, 1); g.fill(); g.fillStyle = fading([0, -45], [0, -33], [.1, .3], 0, .75); g.fill(); stroke(EDGE, 1);
  box(x+4.6, -49.8, 40.8, 1.3, [.98, 1]); box(x+3, -35.6, 44, 1.1, [.84, .28]);
  round(x+6, -47, 38, 10, 1.4); fill([.12, .5], .85); stroke([.52, .36], .6);
  const sheen = seg(t, 7.2, 8);
  if (sheen>0 && sheen<1) { g.save(); round(x+2, -51, 46, 18, 3); g.clip(); shape([x-6+60*sheen, -52], [x-1+60*sheen, -52], [x-9+60*sheen, -32], [x-14+60*sheen, -32]); fill(1, .55); g.restore(); }
  // Two dials: one for the pump, and one for the boiler
  oval(x+13, -42, 5.4, 5.4); fill([.62, .3]); oval(x+13, -42, 4.5, 4.5); fill([.95, 1]);
  for (let i = 0; i<7; i++) { const a = -2.6+i*.52-Math.PI/2+1.57; box(x+13+3.5*Math.cos(a)-.3, -42+3.5*Math.sin(a)-.3, .6, .6, [.4, .4]); }
  const needle = -2.3+3.1*pulse(t, T.pour-.35, T.pour+.4, T.poured, T.poured+.8)+.06*Math.sin(t*37)*pouring;
  g.beginPath(); g.moveTo(x+13, -42); g.lineTo(x+13+3.4*Math.cos(needle), -42+3.4*Math.sin(needle)); stroke(.05, 1);
  oval(x+38, -42, 3.4, 3.4); fill([.62, .3]); oval(x+38, -42, 2.6, 2.6); fill([.8, .95]); g.beginPath(); g.moveTo(x+38, -42); g.lineTo(x+39.3, -43.5); stroke(.05, .8);
  for (let i = 0; i<4; i++) { round(x+20.6+i*3.6, -43.4, 2.5, 2.8, .6); fill(i===0 ? [.35+.65*pouring, .7-.6*pouring] : [.46, .66]); }
  group(SPOUT[0]); group(SPOUT[0]+17);
  // The steam wand, and a jug under it
  g.beginPath(); g.moveTo(x+46, -36); g.quadraticCurveTo(x+50, -31, x+48.6, -21.5); stroke([.8, .34], 1.2); oval(x+47, -37.6, 1.8, 1.8); fill([.2, .16]); stroke([.72, .5], .6);
  shape([x+45.4, -22], [x+51.6, -22], [x+52.6, -15], [x+44.8, -15]); fill([.56, .56]); box(x+46, -21.4, .9, 6, [.92, .95]); g.beginPath(); g.moveTo(x+51.8, -20.6); g.quadraticCurveTo(x+55.4, -19.6, x+52.4, -16.6); stroke([.7, .4], .9);
  box(x+4, -16.6, 41, 1.7, [.8, .34]);
  for (let i = 0; i<12; i++) box(x+6+i*3.2, -16.2, 1.7, .8, [.08, .82]);
  // A rail holds the cups that keep warm on top.
  for (let i = 0; i<4; i++) { round(x+7+i*9.3, -56.8, 7.6, 5.6, [1, 1, 2.4, 2.4]); fill([.6, .92]); stroke([.78, .3], .6); box(x+8+i*9.3, -56, .9, 3.4, [1, 1], .8); }
  box(x+4, -54, 42, .7, [.86, .3]); for (let i = 0; i<4; i++) box(x+4+i*13.8, -54, .7, 3.2, [.86, .3]);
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

// Paints one frame, and returns the fine print to lay over it.
export function paint(context, width, height, ms, isNight) {
  g = context; night = isNight;
  const t = ((ms/1000)%T.end+T.end)%T.end;
  const [cx, z, fy] = camera(t);
  const zoom = z*Math.min(1, width/224)**.75;
  const haste = .72*pulse(t, 2.05, 2.35, 3.05, 3.4);
  const jolt = spring(t, T.enter, 1.1, 34, 9)+spring(t, T.land, 1.6, 30, 8)+spring(t, T.landBack, 1.3, 30, 8)+spring(t, T.landHome, .8, 30, 9);
  const floor = fy*height+jolt;
  lens = {width, zoom, x: width/2-cx*zoom, y: floor}; prints = [];
  const view = (px, pz) => { spot = {x: width/2-px*zoom*pz, y: floor, zoom: zoom*pz}; g.setTransform(spot.zoom, 0, 0, spot.zoom, spot.x, spot.y); };
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.lineJoin = g.lineCap = "round";
  box(0, 0, width, height, PAPER);
  // Far to near: city, wall, machines, Hermes, lamps
  city(t, cx, z, view, zoom);
  // The city dims while the racks draw their power. That also keeps the quick pan from flickering.
  if (haste) { g.setTransform(1, 0, 0, 1, 0, 0); box(0, 0, width, height, [.12, .93], haste*1.2); }
  // By day a haze lies over the city, and then over the room, while the camera sweeps. Dark dots that race over a pale wall would
  // flicker, and Hermes stands out better in front of it. The first pan dims the city by itself, above.
  const [ax, az] = camera((t+T.end-.03)%T.end), [bx, bz] = camera((t+.03)%T.end);
  const rush = night ? 0 : ramp((Math.abs(bx-ax)*zoom+Math.abs(bz-az)*90)/.06, 32, 90)*ramp(t, 3.05, 3.4);
  const veil = () => { if (!rush) return; g.setTransform(1, 0, 0, 1, 0, 0); box(0, 0, width, height, [0, .97], rush*.4); view(cx, 1); };
  veil();
  view(cx, 1); wall(1-haste); cable(t); plaque(t); desk(t); racks(t, haste); bar(t); chatbot(t);
  veil();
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
  lamp(58, -72, t, 0); lamp(BAR+10, -72, t, kick); lamp(BAR+74, -72, t, kick*.6);
  finish(width, height, floor);
  return prints;
}
