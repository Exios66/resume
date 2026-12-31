// The block letters of the museum's terminals, MAILROOM (mailscreen.js) and MORNINGSTAR (scripts/build/make-morningstar.cjs):
// the "ANSI Shadow" alphabet of the FIGlet project, whose solid letters throw a shadow of double lines. They are drawn and not
// set, so that no typeface's missing blocks can pull them apart, and they stay sharp at any size.
const alphabet = {
  A:[" █████╗ ","██╔══██╗","███████║","██╔══██║","██║  ██║","╚═╝  ╚═╝"],
  G:[" ██████╗ ","██╔════╝ ","██║  ███╗","██║   ██║","╚██████╔╝"," ╚═════╝ "],
  I:["██╗","██║","██║","██║","██║","╚═╝"],
  L:["██╗     ","██║     ","██║     ","██║     ","███████╗","╚══════╝"],
  M:["███╗   ███╗","████╗ ████║","██╔████╔██║","██║╚██╔╝██║","██║ ╚═╝ ██║","╚═╝     ╚═╝"],
  N:["███╗   ██╗","████╗  ██║","██╔██╗ ██║","██║╚██╗██║","██║ ╚████║","╚═╝  ╚═══╝"],
  O:[" ██████╗ ","██╔═══██╗","██║   ██║","██║   ██║","╚██████╔╝"," ╚═════╝ "],
  R:["██████╗ ","██╔══██╗","██████╔╝","██╔══██╗","██║  ██║","╚═╝  ╚═╝"],
  S:["███████╗","██╔════╝","███████╗","╚════██║","███████║","╚══════╝"],
  T:["████████╗","╚══██╔══╝","   ██║   ","   ██║   ","   ██║   ","   ╚═╝   "]
};
export const lettered = word => alphabet.A.map((_,row) => [...word].map(letter => alphabet[letter][row]).join(""));

// A place on the grid is one wide and two high. A double line is two strokes in it: [x, y, w, h].
const strokes = { "═":[[0,.62,1,.16],[0,1.22,1,.16]], "║":[[.26,0,.14,2],[.60,0,.14,2]],
  "╗":[[0,.62,.74,.16],[.60,.62,.14,1.38],[0,1.22,.40,.16],[.26,1.22,.14,.78]], "╔":[[.26,.62,.74,.16],[.26,.62,.14,1.38],[.60,1.22,.40,.16],[.60,1.22,.14,.78]],
  "╝":[[.60,0,.14,1.38],[0,1.22,.74,.16],[.26,0,.14,.78],[0,.62,.40,.16]], "╚":[[.26,0,.14,1.38],[.26,1.22,.74,.16],[.60,0,.14,.78],[.60,.62,.40,.16]] };
const near = (a,b) => Math.abs(a-b) < 1e-6;
// Pieces that continue each other become one, along and then down, so that no seam shows between them.
function joined(rects) {
  let all = rects.map(rect => [...rect]);
  for (const [at,size,across,thick] of [[0,2,1,3],[1,3,0,2]]) {
    all.sort((a,b) => a[across]-b[across] || a[thick]-b[thick] || a[at]-b[at]);
    all = all.reduce((kept,rect) => {
      const last = kept.at(-1);
      if (last && near(last[across],rect[across]) && near(last[thick],rect[thick]) && rect[at]<=last[at]+last[size]+1e-6) last[size] = Math.max(last[size],rect[at]+rect[size]-last[at]);
      else kept.push(rect);
      return kept;
    },[]);
  }
  return all;
}
// The rows as rectangles: the blocks, the lines of their shadow, and the edges of the blocks that meet the light and that turn from it.
export function drawn(rows, edge = .2) {
  const block = (i,j) => rows[j]?.[i]==="█", blocks = [], lines = [], lit = [], shaded = [];
  rows.forEach((row,j) => [...row].forEach((sign,i) => {
    if (sign!=="█") return void lines.push(...(strokes[sign] ?? []).map(([x,y,w,h]) => [i+x,2*j+y,w,h]));
    blocks.push([i,2*j,1,2]);
    if (!block(i,j-1)) lit.push([i,2*j,1,edge]);
    if (!block(i,j+1)) shaded.push([i,2*j+2-edge,1,edge]);
  }));
  return { across:rows[0].length, down:2*rows.length, blocks:joined(blocks), lines:joined(lines), lit:joined(lit), shaded:joined(shaded) };
}
const short = v => String(+v.toFixed(2)).replace(/^(-?)0\./,"$1.");
export const outline = rects => rects.map(([x,y,w,h]) => "M"+short(x)+" "+short(y)+"h"+short(w)+"v"+short(h)+"h"+short(-w)+"z").join("");
