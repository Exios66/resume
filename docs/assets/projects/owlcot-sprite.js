// The small pixel-art Hermes who dances on the racks' screen while the chat loads.
// One of his squares is as big as one of the wall's dots, so he is never finer than the Hermes he is modelled on. He is built from a
// few plain shapes in the units of the big one: feet at y = 0, up negative, ears at -28.6. Each is lit by one lamp from the upper
// left, shaded by what stands above it on that side and rounded to a few inks. Eyes, beak and feet are set square by square.
// dance(step, full) and corner(mood) give a picture as {wide, high, cells}: one ink number for each square, 0 where it is clear.

// His inks, each a ramp from dark to light. He wears what the big Hermes wears: the teal and ice of the room, so he belongs on
// its screens. The clay and gold are kept for his eyes, beak, feet and cheeks. By night his shadows sink into the dark of the
// screen, and by day every tone is lifted to stand clear of its teal.
const SKINS = {
  night: {
    coat: ["#061c24", "#0c3039", "#184c56", "#2c727b", "#4b9ca3", "#7fc6c9", "#b9e8e6"],
    face: ["#2f4b54", "#64898d", "#a2c0be", "#dbece7", "#f2fcf8"],
    gold: ["#2d1c21", "#733e24", "#c2823a", "#ebc778"],
    eye: ["#0d1118", "#352121", "#8c5227", "#dba355", "#ebf8f9"],
    blush: ["#6a3f50", "#c47488", "#eaa5a8"],
    rim: ["#1d5a64", "#83d4d8"],
    trough: ["#061f28", "#0c2e38", "#225e68", "#489ea8"],
    charge: ["#13404a", "#317a85", "#79c6cb", "#d4f8f7"]
  },
  day: {
    coat: ["#04292f", "#0b4a53", "#1f6a72", "#418b92", "#74aeb1", "#a8d0cf", "#d6ebe8"],
    face: ["#43656b", "#7d9fa1", "#b3cbc7", "#ecf3ee", "#ffffff"],
    gold: ["#362529", "#7e4527", "#cd8437", "#fec871"],
    eye: ["#10181f", "#3a2624", "#955527", "#e8a551", "#fefefe"],
    blush: ["#8a5560", "#dc8492", "#f7b0ae"],
    rim: ["#4d9599", "#c8e2df"],
    trough: ["#04292f", "#0a4a52", "#2c7177", "#4d9599"],
    charge: ["#4d9599", "#92c3c1", "#c8e2df", "#ffffff"]
  }
};
export const INKS = {night: [null, ...Object.values(SKINS.night).flat()], day: [null, ...Object.values(SKINS.day).flat()]};
// Where each ramp starts in that list. Both skins have the same ones, equally long.
const RAMPS = SKINS.night, FIRST = {};
Object.entries(RAMPS).reduce((n, [name, tones]) => { FIRST[name] = n; return n+tones.length; }, 1);

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a+(b-a)*t;
const ease = t => t*t*(3-2*t);
const LAMP = [-.5, -.64, .58];
// How bright a rounded surface is where it leans by nx, ny. 0 is turned away from the lamp and 1 faces it.
const lit = (nx, ny) => {
  const flat = nx*nx+ny*ny, k = flat>1 ? 1/Math.sqrt(flat) : 1, nz = Math.sqrt(Math.max(0, 1-flat));
  return Math.max(0, nx*k*LAMP[0]+ny*k*LAMP[1]+nz*LAMP[2]);
};

// ---------------------------------------------------------------- a page of squares
function page(wide, high) {
  const n = wide*high, ramp = Array(n).fill(null), tone = new Float32Array(n), rise = new Float32Array(n), part = new Uint8Array(n);
  let parts = 0;
  const near = (x, y) => x<0 || y<0 || x>=wide || y>=high ? -1 : y*wide+x, clear = (x, y) => { const i = near(x, y); return i<0 || !ramp[i] || !rise[i]; };
  return {
    wide, high, middle: wide/2,
    // Lays one shape over the rest. draw gets the middle of a square in the shape's own space, and says [ramp, tone, height] there.
    // Height 0 is the stage: it takes no shadow and no edge.
    lay([left, top, right, bottom], place, draw) {
      parts++;
      for (let y = Math.max(0, Math.floor(top)); y<Math.min(high, bottom); y++) for (let x = Math.max(0, Math.floor(left)); x<Math.min(wide, right); x++) {
        const ink = draw(...place(x+.5, y+.5)), i = y*wide+x;
        if (ink) { [ramp[i], tone[i], rise[i]] = ink; part[i] = parts; }
      }
    },
    // Sets rows of letters, each one an ink, with their middle at x and their top at y.
    set(rows, x, y, up) {
      parts++;
      const left = Math.round(x-rows[0].length/2);
      rows.forEach((row, dy) => [...row].forEach((letter, dx) => {
        const i = near(left+dx, Math.round(y)+dy);
        if (letter!=="." && i>=0) { ramp[i] = LETTERS[letter].slice(0, -1); tone[i] = Number(LETTERS[letter].at(-1)); rise[i] = up; part[i] = parts; }
      }));
    },
    // Casts the shadows, inks the edges and rounds every tone to its ramp.
    press() {
      const cells = new Uint8Array(n), ends = Array.from({length: high}, (_, y) => { let x = wide-1; while (x>=0 && clear(x, y)) x--; return x; });
      for (let y = 0; y<high; y++) for (let x = 0; x<wide; x++) {
        const i = y*wide+x;
        if (!ramp[i]) continue;
        let name = ramp[i], value = tone[i];
        if (rise[i] && (name==="coat" || name==="face")) {
          const smooth = [y-1, y+1].every(at => Math.abs((ends[at] ?? -9)-x)<2);
          const above = [near(x-1, y-1), near(x, y-1)].some(j => j>=0 && part[j]!==part[i] && rise[j]-rise[i]>.6);
          if (above) value -= name==="face" ? .9 : 1.2;
          if (x===ends[y] && x>this.middle && smooth) { name = "rim"; value = value>2 ? 1 : 0; }
          else if (clear(x, y+1) || clear(x+1, y)) { if (name==="face") value = 1; else value = Math.min(value-1, 2); }
        }
        cells[i] = FIRST[name]+clamp(Math.round(value), 0, RAMPS[name].length-1);
      }
      return {wide, high, cells};
    }
  };
}
// A letter for each ink that is set by hand
const LETTERS = {d: "coat2", c: "coat3", C: "coat4", l: "coat5", h: "coat6", m: "face1", s: "face2", w: "face3", b: "blush2", n: "gold0", o: "gold1", G: "gold2", g: "gold3", k: "eye0", x: "eye4", r: "rim0", R: "rim1", t: "trough3"};

// ---------------------------------------------------------------- Hermes
const EYES = {
  open: [".kkk.", "kxxkk", "kxxkk", "kkkkk", "kkkkk", ".kkk."],
  shut: ["k...k", ".kkk."],
  glad: [".kkk.", "k...k"]
};
const BEAK = ["gGo", "gGo", ".o."], FOOT = ["GgGg", "o.oo"];

// A pose: lift, squash and lean of the whole of him, tilt and turn of his head, turn of his body, [angle, spread, lag] of each wing,
// lift of each foot, where he looks, and his eyes. Angles are in radians, the rest in his own units.
const STILL = {x: 0, lift: 0, squash: 0, lean: 0, tilt: 0, turn: 0, wings: [[.1, 0, 0], [.1, 0, 0]], feet: [0, 0], look: [0, 0], eyes: "open"};
function owl(sheet, middle, floor, scale, pose) {
  const p = {...STILL, ...pose}, sx = scale*(1+p.squash*.6), sy = scale*(1-p.squash), foot = floor-Math.round(p.lift*scale), centre = Math.round(middle+p.x*scale);
  const round = Math.cos(p.turn), side = Math.sin(p.turn);
  sheet.middle = centre;
  // He leans by sliding each row sideways a whole square at a time, which keeps every edge clean. His head slides on top of that,
  // and his ears go with the crown in one piece.
  const slide = y => Math.round(-y*scale*p.lean), nod = y => { const up = Math.max(y, -21); return slide(up)+Math.round((-10-up)*scale*p.tilt); };
  const on = shift => (px, py) => { const y = (py-foot)/sy; return [(px-centre-shift(y))/sx, y]; };
  const around = (x, y, far, shift = slide) => { const px = centre+x*sx+shift(y), py = foot+y*sy, r = far*scale*1.35+1; return [px-r, py-r, px+r, py+r]; };
  // Where a point of his head lands on the page
  const spot = (x, y) => [centre+x*sx+nod(y), foot+y*sy];

  // Three broad feathers, longest in the middle, under a round shoulder
  const wing = (k, front) => {
    const [angle, spread, lag] = p.wings[k<0 ? 0 : 1], depth = -k*side, down = clamp(1-(angle-.2)/.7);
    if (front!==(angle<.75 ? depth>-.3 : depth>.3)) return;
    const jx = k*mix(11.6, 12.4, down)*round, jy = -mix(14, 12, down), flip = k*(round<0 ? -1 : 1), base = front ? 5 : 1, high = clamp(-Math.cos(angle));
    [-1, 1, 0].forEach((i, order) => {
      const a = angle+i*mix(.16, .34, spread)-lag, dx = Math.sin(a), dy = Math.cos(a), long = (i ? 11 : 12.6)*mix(.84, 1.12, spread), broad = 3;
      sheet.lay(around(jx+flip*dx*long/2, jy+dy*long/2, long/2+2), on(slide), (px, py) => {
        const x = (px-jx)*flip, y = py-jy, u = (x*dx+y*dy)/long, v = (x*dy-y*dx)/broad;
        return u>0 && u<1 && v*v<1-Math.max(0, (u-.6)/.4)**2.2 ? ["coat", mix(2.7, 3.7, high)+(order-1)*.45+.5*v*k-(u>.75 ? .5 : 0), base+order*.4] : null;
      });
    });
    sheet.lay(around(jx, jy, 4.4), on(slide), (px, py) => { const x = (px-jx)/4.2, y = (py-jy-Math.cos(angle)*1.4)/4.2; return x*x+y*y<1 ? ["coat", mix(3.6, 4.4, high)+1.3*(lit(x, y)-.5), base+1.6] : null; });
  };
  const feet = () => {
    for (const k of [-1, 1]) sheet.set(FOOT, centre+Math.round(k*5*scale*(.35+.65*Math.abs(round))), foot-2-Math.round(Math.max(0, p.feet[k<0 ? 0 : 1])*scale), 1);
  };
  const torso = () => sheet.lay(around(0, -11, 13), on(slide), (x, y) => {
    const nx = x/13.8, ny = (y+11)/9.4;
    if (nx*nx+ny*ny*(ny>0 ? ny*ny : 1)>1 || y>-1.9) return null;
    const bx = (x-12*side)/(9.6*Math.max(.05, round)), by = (y+7.8)/7;
    return round>.05 && bx*bx+by*by<1 ? ["face", 2.2+1.1*lit(nx, ny), 2.4] : ["coat", 1.7+3.4*lit(nx, ny), 2];
  });
  const head = () => {
    const low = on(nod), far = 13.4;
    sheet.lay(around(0, -18.5, 15.5, nod), low, (x, y) => {
      const wide = Math.abs(x);
      // Two ears over a broad, square head with rounded corners. They swing round with him.
      if (y<-23) {
        const up = -23-y, ear = Math.abs(x/mix(1, .6, Math.abs(side)))-9, inner = up*1.02-3.8, outer = 5.1-up*.2;
        return up<5.8 && ear>inner && ear<outer ? ["coat", (x<0 ? 3.4 : 2.4)+(ear>mix(inner, outer, .45) ? 1.5 : 0), 6] : null;
      }
      if (y>-7.6 || wide>14.6 || (wide/14.6)**4+Math.max(0, (y+17)/9.6)**4>1 || (y<-21.6 && wide>14.6-1.6*Math.abs(side))) return null;
      return ["coat", 1.9+3.7*lit(x/16, (y+15.5)/11), 6];
    });
    // Things on his face slide round with it.
    const slideTo = at => { const a = p.turn+at; return [far*Math.sin(a), Math.max(0, Math.cos(a))/Math.cos(at)]; };
    const sides = [-1, 1].map(k => [k, ...slideTo(k*.43)]).filter(([, , near]) => near>.2);
    for (const [k, dx, near] of sides) sheet.lay(around(dx, -15.8, 8.4, nod), low, (x, y) => {
      const u = (x-dx)/(7.2*near), v = (y+15.6)/6.9;
      if (u*u+v*v*(v>0 ? .9 : 1)>1 || Math.abs(x)>14.2 || y>-7.6) return null;
      // The brow cuts down between them to his beak.
      if (Math.abs(x-far*side)<(-16-y)*.42*near) return null;
      return ["face", 2.15+1.3*lit(u*.7, v*.7), 5.6];
    });
    if (round>.2) sheet.lay(around(far*side, -10, 8, nod), low, (x, y) => Math.abs(x-far*side)<7*round && y>-12.4 && y<-7.6 ? ["face", 2.6, 5.6] : null);
    for (const [k, dx, near] of sides) {
      const mood = EYES[p.eyes], [ex, ey] = spot(dx*.95+p.look[0]*near, -16.2+p.look[1]), narrow = near<.72;
      sheet.set(narrow ? mood.map(row => row.slice(1, 4)) : mood, ex, ey-mood.length/2, 5.8);
      if (!narrow) sheet.set(["bb"], ...spot(dx+k*3.6, -11.4), 5.7);
    }
    if (round>.1) sheet.set(BEAK, ...spot(15*side, -14.2), 7);
    else if (round>-.1) sheet.set(["gG", "oo"], ...spot(15.4*side, -13.6), 7);
  };
  wing(-1, false); wing(1, false); feet(); torso(); wing(-1, true); wing(1, true); head();
}

// ---------------------------------------------------------------- the dance
// The whole screen is one page of squares, 60 by 45, and he dances on the loading bar. BEATEN poses make a beat.
export const BEATEN = 6, WIDE = 60;
const HIGH = 45, FLOOR = 39, TALL = .95;
const REST = [.1, 0, 0];
const HOP = [0, .55, 1, .95, .6, .15], SQUASH = [.17, -.07, -.05, 0, -.06, -.03];
// One pose for each step: he drops in, steps from side to side, throws both wings up, spins, shimmies low, and cheers. The last
// part keeps his ears down, because the film's top edge fades there.
export const LENGTH = 78;
function pose(step) {
  const beat = Math.floor(step/BEATEN), k = step%BEATEN, hop = HOP[k], squash = SQUASH[k], way = beat%2 ? 1 : -1, blink = [14, 27, 57].includes(step) ? "shut" : "open";
  // From the last pose to this one a wing's tips trail behind.
  const swing = (up, out, late = 0) => { const at = HOP[(k+6-late)%6], was = HOP[(k+5-late)%6]; return [mix(out, up, at), mix(.25, 1, at), .5*(at-was)]; };
  if (step<0) return {lift: 40};
  if (beat===0) return {lift: [26, 13, 0, 0, 0, 0][k], squash: [-.14, -.18, .24, .1, -.05, 0][k], wings: Array(2).fill([[2.5, .9, .3], [2.5, 1, .3], [1.5, .8, .5], [.7, .4, .3], [.2, .1, .1], REST][k]), eyes: k===2 ? "shut" : "open"};
  if (step>=LENGTH) { const u = step-LENGTH; return {lift: [7, 19, 34, 60][u] ?? 60, squash: -.2, wings: Array(2).fill([[2.6, 1, -.3], [1.5, 1, -.5], [.8, .9, -.5]][u] ?? [.6, .8, -.3]), feet: [-1, -1], eyes: "glad"}; }
  if (step>=LENGTH-2) return {squash: step===LENGTH-1 ? .27 : .14, wings: Array(2).fill([.55, .5, .3]), look: [0, -.8]};
  if (beat<5) {
    // Side to side, waving on the way up
    const wave = swing(2.35, .8), low = [.16+.12*hop, .1*hop, 0];
    return {x: way*mix(.6, 2.4, hop), lift: 1.9*hop, squash, lean: way*.1*hop, tilt: way*.1*hop, wings: way<0 ? [low, wave] : [wave, low], feet: way<0 ? [0, 1.7*hop] : [1.7*hop, 0], look: [way*-.7*hop, 0], eyes: blink};
  }
  if (beat<7) return {lift: 4.2*hop, squash: squash*1.2, wings: [swing(2.6, .9), swing(2.6, .9)], feet: [-.9*hop, -.9*hop], eyes: "glad"};
  if (beat<9) {
    // Once round in ten steps, wings out, then a beat to find his feet
    const u = step-7*BEATEN, round = clamp(u/10);
    return {turn: -Math.PI*2*mix(round, ease(round), .5)%(Math.PI*2), lift: 1.6*Math.sin(Math.PI*round), squash: u>9 ? [.13, .04][u-10] : -.03, wings: Array(2).fill([mix(.4, 1.35, Math.sin(Math.PI*round)), .75*Math.sin(Math.PI*round), .25]), eyes: u>8 ? "shut" : "open"};
  }
  if (beat<11) {
    // Down low, shoulders going
    const s = [1, 1, 0, -1, -1, 0][k];
    return {x: s*.7, squash: .09+.04*Math.abs(s), lean: s*.07, tilt: -s*.13, wings: [[1.25+.45*s, .55, .3*s], [1.25-.45*s, .55, -.3*s]], feet: [Math.max(0, -s), Math.max(0, s)], look: [s*.6, 0], eyes: blink};
  }
  return {x: way*.8*hop, lift: 1.1*hop, squash, tilt: way*.09*hop, wings: [swing(2.5, 1.5), swing(2.5, 1.5)], eyes: "glad"};
}

// The loading bar he stands on is the meter of the museum's terminal: a pair of brackets round thirteen cells, which light one after
// another. FIRST_CELL is the column of the first one, and each is 2 wide and 3 high with a gap of 1 to the next.
export const CELLS = 13;
const FIRST_CELL = 11, BRACKET = 8;
function meter(sheet, full, {lift = 0, x: along = 0}) {
  const count = Math.floor(CELLS*full+1e-6), shadow = 10*(1-clamp(lift/16, 0, .75)), under = WIDE/2+along*TALL;
  sheet.lay([FIRST_CELL, FLOOR, FIRST_CELL+CELLS*3-1, FLOOR+3], (x, y) => [x-.5, y-FLOOR-.5], (x, row) => {
    const n = Math.floor((x-FIRST_CELL)/3), dark = row===0 && Math.abs(x+.5-under)<shadow ? 1 : 0;
    if ((x-FIRST_CELL)%3===2) return null;
    // The charge glows in the film's own light, brightest in the cell that has just lit. A cell still to come is a light screen of dots.
    if (n<count) return ["charge", (n===count-1 && full<1 ? 3 : 3-row)-dark, 0];
    return ["trough", ((x-FIRST_CELL)%3+row)%2 ? 1-dark : 2-dark, 0];
  });
}
function brackets(sheet, out) {
  const rows = [".tt", ".t.", ".t.", ".t.", ".tt"];
  sheet.set(rows, BRACKET+.5-out, FLOOR-1, 0);
  sheet.set(rows.map(row => [...row].reverse().join("")), WIDE-BRACKET+.5+out, FLOOR-1, 0);
}
// Once it is full its cells break up and fly apart, and the brackets slide out to become the ends of the box to type in.
export const BURST = 10;
function burst(sheet, age) {
  let seed = 183;
  const next = () => (seed = seed*16807%2147483647)/2147483647;
  if (age<4) brackets(sheet, age);
  for (let i = 0; i<CELLS*6; i++) {
    const x = FIRST_CELL+Math.floor(i/6)*3+i%2, y = FLOOR+Math.floor(i%6/2), gone = 5+next()*(BURST-5), u = clamp((age+1-next()*2)/BURST), dx = (next()-.5)*46, dy = -34*next();
    if (age>=gone) continue;
    const px = Math.round(x+dx*u), py = Math.round(y+dy*u+(i%4<2 ? 3 : -3)*Math.sin(u*Math.PI));
    sheet.lay([px, py, px+1, py+1], (x, y) => [x, y], () => ["charge", age>gone-2 ? 1 : i%3 ? 2 : 3, 0]);
  }
}
// Puffs of dust where he lands
function dust(sheet, age) {
  if (age<0 || age>1) return;
  for (const k of [-1, 1]) sheet.set([[".h", "ll"], ["l."]][age].map(row => k<0 ? row : [...row].reverse().join("")), WIDE/2+k*(17+age*2), FLOOR-3-age, .1);
}
// The picture for one step of the dance, with the bar so far full
export function dance(step, full) {
  const sheet = page(WIDE, HIGH), now = pose(step);
  if (step<LENGTH) { meter(sheet, full, now); brackets(sheet, 0); } else burst(sheet, step-LENGTH);
  dust(sheet, step-2);
  owl(sheet, WIDE/2, FLOOR, TALL, now);
  return sheet.press();
}

// ---------------------------------------------------------------- beside the name
// The same Hermes at rest, smaller still, set square by square under the same lamp
const SMALL = [
  "lC........Cr",
  "lCCllCCCCCcR",
  "lCCCCCCCCccR",
  "lwwwwCCwwwsr",
  "lwxkwCcwxksR",
  "lwkkwgGwkksR",
  "CbwwsGosswbr",
  "clwwwwwwsscr",
  "dcwwwwwwscdr",
  "dcCwwwwsscdr",
  ".dccssssccd.",
  "..gG....gG.."
];
const MOODS = {shut: ["lwwwwCcwwwsR", "lwkkwgGwkksR"], glad: ["lwkkwCcwkksR", "lkwwkgkwwksR"]};
export function corner(mood) {
  const rows = SMALL.map((row, i) => MOODS[mood]?.[i-4] ?? row), wide = rows[0].length;
  const cells = Uint8Array.from(rows.join(""), letter => letter==="." ? 0 : FIRST[LETTERS[letter].slice(0, -1)]+Number(LETTERS[letter].at(-1)));
  return {wide, high: rows.length, cells};
}
