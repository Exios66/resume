// The small pixel-art Hermes who dances on the racks' screen while the chat loads.
// He is flat blocks in a few solid colours, with no shading, and his squares are a little bigger than the dots of the wall. Every
// part is set by hand below, one letter for a square, and he moves by whole squares.
// dance(step, full) and corner(mood) give a picture as {wide, high, cells}: one ink number for each square, 0 where it is clear.

// He wears the teal of the room, with its clay on his beak and feet. By day each colour is lifted to stand clear of the teal screen.
const LETTERS = "CDWKGBLMN";
const SKINS = {
  //       coat       wing       face       eye        beak       blush      lit cell   bracket    empty cell
  night: ["#4b9ca3", "#2c727b", "#dbece7", "#0d1118", "#c2823a", "#c47488", "#b9e8e6", "#489ea8", "#143f49"],
  day:   ["#92c3c1", "#5fa3a6", "#f4f8f4", "#10181f", "#cd8437", "#dc8492", "#ffffff", "#92c3c1", "#2c7177"]
};
export const INKS = {night: [null, ...SKINS.night], day: [null, ...SKINS.day]};

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// ---------------------------------------------------------------- a page of squares
function page(wide, high) {
  const cells = new Uint8Array(wide*high);
  const dot = (x, y, letter) => { const ink = LETTERS.indexOf(letter)+1; if (ink && x>=0 && y>=0 && x<wide && y<high) cells[y*wide+x] = ink; };
  return {wide, high, cells, dot, set: (rows, x, y) => rows.forEach((row, dy) => [...row].forEach((letter, dx) => dot(x+dx, y+dy, letter)))};
}
const flip = rows => rows.map(row => [...row].reverse().join(""));

// ---------------------------------------------------------------- Hermes
// Two ears over a broad square head that runs straight into his body, and two feet
const BODY = [
  "C..............C",
  "CC............CC",
  "CCCCCCCCCCCCCCCC",
  "CCCCCCCCCCCCCCCC",
  "CCCCCCCCCCCCCCCC",
  "CCCCCCCCCCCCCCCC",
  "CCCCCCCCCCCCCCCC",
  "CCCCCCCCCCCCCCCC",
  "CCCCCCCCCCCCCCCC",
  "CCCCCCCCCCCCCCCC",
  "CCCCCCCCCCCCCCCC",
  "CCCCCCCCCCCCCCCC",
  ".CCCCCCCCCCCCCC."
];
// The pale mask and front, which slide round him as he turns. It starts one square in and four down.
const MASK = [
  ".WWWW....WWWW.",
  "WWWWWW..WWWWWW",
  "WWWWWWWWWWWWWW",
  "WWWWWWGGWWWWWW",
  "WWWWWWGGWWWWWW",
  "WBWWWWWWWWWWBW",
  ".WWWWWWWWWWWW.",
  "..WWWWWWWWWW.."
];
const EYES = {open: [".KK.", ".KK.", ".KK."], shut: ["....", ".KK.", "...."], glad: [".KK.", "K..K", "...."]};
// His left wing, from its place against his side to straight up: [rows, how far out, how far down]
const WINGS = [
  [[".DD", "DDD", "DDD", "DDD", ".DD"], -2, 7],
  [["..DDD", "DDDDD", "DDDD.", ".DD.."], -4, 7],
  [["DDD...", "DDDDD.", ".DDDDD", "...DDD"], -5, 5],
  [["DD..", "DDD.", "DDD.", ".DDD", ".DDD", "..DD"], -4, 1]
];
const TALL = BODY.length;

// A pose: how far along and up he is, how many rows he is squashed by, how far his head leans, how far his face has turned (null from
// behind), a number for each wing, feet lifted, and his eyes
function owl(sheet, floor, {x = 0, lift = 0, squash = 0, lean = 0, turn = 0, wings = [0, 0], feet = [0, 0], eyes = "open"}) {
  const left = sheet.wide/2-8+x, top = floor-1-TALL-lift+squash, low = floor-1-lift;
  feet.forEach((up, k) => sheet.set(["GG"], left+(k ? 11 : 3), low-up));
  const wing = (k, behind) => {
    const [rows, out, down] = WINGS[wings[k]];
    if ((wings[k]>1)===behind) sheet.set(k ? flip(rows) : rows, k ? left+16-out-rows[0].length : left+out, top+down);
  };
  wing(0, true); wing(1, true);
  // Squashed, he loses rows from his middle.
  const rows = BODY.filter((row, i) => i<9 || i>=9+squash), slide = y => y<6 ? lean : 0;
  rows.forEach((row, y) => sheet.set([row], left+slide(y), top+y));
  if (turn!==null) {
    const inside = (px, y, letter) => { if (px>=0 && px<16 && rows[y]?.[px]==="C") sheet.dot(left+slide(y)+px, top+y, letter); };
    const lay = (part, px, y) => part.forEach((row, dy) => [...row].forEach((letter, dx) => { if (letter!==".") inside(px+dx, y+dy, letter); }));
    lay(MASK.slice(0, MASK.length-squash), 1+turn, 4); lay(EYES[eyes], 2+turn, 6); lay(EYES[eyes], 10+turn, 6);
  }
  wing(0, false); wing(1, false);
}

// ---------------------------------------------------------------- the dance
// The whole screen is one page of squares, 40 by 30, and he dances on the loading bar. BEATEN steps make a beat.
export const BEATEN = 6, WIDE = 40;
const HIGH = 30, FLOOR = 23;
const HOP = [0, 1, 2, 2, 1, 0], ROUND = [0, 4, 9, null, null, null, -9, -4, 0, 0, 0, 0];
// One pose for each step: he drops in, steps from side to side, throws both wings up, spins, shimmies low, and cheers. He stays low
// enough for his ears to clear the film's top edge, which fades.
export const LENGTH = 78;
const both = wing => [wing, wing];
// Each move gives his pose from where the step falls: k steps into its beat, how high that hop is, and the way (1 or -1) he leans.
function dropIn({k}) {
  return {lift: [18, 8, 0, 0, 0, 0][k], squash: [0, 0, 2, 1, 0, 0][k], wings: both([3, 3, 2, 1, 0, 0][k]), eyes: k===2 ? "shut" : "open"};
}
// Side to side, with a wave on the way up
function sway({k, hop, way, landed, eyes}) {
  const wave = [0, 2, 3, 3, 2, 1][k];
  return {x: way*[0, 1, 2, 2, 2, 1][k], lift: hop, squash: landed, lean: way*[0, 0, 1, 1, 1, 0][k], wings: way<0 ? [0, wave] : [wave, 0], eyes};
}
function wingsUp({k, hop, landed}) {
  return {lift: 2*hop, squash: landed, wings: both([1, 2, 3, 3, 2, 1][k]), eyes: "glad"};
}
// Once round, wings out, then a beat to find his feet
function spin({step}) {
  const u = step-7*BEATEN, off = u>0 && u<8;
  return {turn: ROUND[u], lift: off ? 1 : 0, squash: u===8 ? 1 : 0, wings: both(off || u===8 ? 1 : 0), eyes: u>8 ? "shut" : "open"};
}
// Down low, one wing and then the other
function shimmy({k, eyes}) {
  return k<3 ? {x: 1, squash: 1, lean: 1, wings: [0, 2], feet: [0, 1], eyes} : {x: -1, squash: 1, lean: -1, wings: [2, 0], feet: [1, 0], eyes};
}
function cheer({k, hop, way, landed}) {
  return {x: hop>1 ? way : 0, lift: hop, squash: landed, wings: both([2, 3, 3, 3, 3, 2][k]), eyes: "glad"};
}
// The beat each move ends before
const MOVES = [[1, dropIn], [5, sway], [7, wingsUp], [9, spin], [11, shimmy], [Infinity, cheer]];
function pose(step) {
  if (step<0) return {lift: 40};
  // He crouches for the last two steps, then leaps out over the top.
  if (step>=LENGTH) return {lift: [6, 14, 24][step-LENGTH] ?? 40, wings: both(3), feet: both(-1), eyes: "glad"};
  if (step>=LENGTH-2) return {squash: step-LENGTH+3, wings: both(1)};
  const beat = Math.floor(step/BEATEN), k = step%BEATEN, [, move] = MOVES.find(([end]) => beat<end);
  return move({step, k, hop: HOP[k], way: beat%2 ? 1 : -1, landed: k===0 ? 1 : 0, eyes: [14, 27, 57].includes(step) ? "shut" : "open"});
}

// The loading bar he stands on is the meter of the museum's terminal: a pair of brackets round nine cells, which light one after
// another. FIRST_CELL is the column of the first one, and each is 2 wide and 3 high with a gap of 1 to the next.
export const CELLS = 9;
const FIRST_CELL = 7, CELL = ["LL", "LL", "LL"], EMPTY = ["NN", "NN", "NN"], BRACKET = ["MM", "M.", "M.", "M.", "MM"];
function meter(sheet, full) {
  const count = Math.floor(CELLS*full+1e-6);
  for (let n = 0; n<CELLS; n++) sheet.set(n<count ? CELL : EMPTY, FIRST_CELL+n*3, FLOOR+1);
}
function brackets(sheet, out) {
  sheet.set(BRACKET, FIRST_CELL-3-out, FLOOR); sheet.set(flip(BRACKET), WIDE-FIRST_CELL+1+out, FLOOR);
}
// Once it is full its cells break up and fly apart, and the brackets slide out to become the ends of the box to type in.
export const BURST = 10;
function burst(sheet, age) {
  let seed = 183;
  const next = () => (seed = seed*16807%2147483647)/2147483647;
  if (age<4) brackets(sheet, age>1 ? 1 : 0);
  for (let i = 0; i<CELLS*6; i++) {
    const x = FIRST_CELL+Math.floor(i/6)*3+i%2, y = FLOOR+1+Math.floor(i%6/2), gone = 5+next()*(BURST-5), u = clamp((age+1-next()*2)/BURST), dx = (next()-.5)*30, dy = -22*next();
    if (age<gone) sheet.dot(Math.round(x+dx*u), Math.round(y+dy*u+(i%4<2 ? 2 : -2)*Math.sin(u*Math.PI)), age>gone-2 ? "N" : i%3 ? "M" : "L");
  }
}
// The picture for one step of the dance, with the bar so far full
export function dance(step, full) {
  const sheet = page(WIDE, HIGH);
  if (step<LENGTH) { meter(sheet, full); brackets(sheet, 0); } else burst(sheet, step-LENGTH);
  owl(sheet, FLOOR, pose(step));
  return sheet;
}

// ---------------------------------------------------------------- beside the name
// The same Hermes at rest, smaller still
const SMALL = [
  "C........C",
  "CCCCCCCCCC",
  "CWWWCCWWWC",
  "CWKWWWWKWC",
  "CWKWGGWKWC",
  "CWWWWWWWWC",
  "DCWWWWWWCD",
  "DCCWWWWCCD",
  ".CCCCCCCC.",
  "..G....G.."
];
const MOODS = {shut: ["CWWWWWWWWC", "CWKWGGWKWC"], glad: ["CWKWWWWKWC", "CKWKGGKWKC"]};
export function corner(mood) {
  const sheet = page(10, 10);
  sheet.set(SMALL.map((row, i) => MOODS[mood]?.[i-3] ?? row), 0, 0);
  return sheet;
}
