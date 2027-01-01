// How the museum sets what it prints (prints.js): the site's own typefaces, one set of colours, and the few things its
// plates, pages and labels are made of. A print is drawn in its own measure, a thousand across and h down.
const { max, min } = Math;
export const serif = "Newsreader, Georgia, 'Times New Roman', serif", sans = "Inter, system-ui, sans-serif";
export const mono = "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace";
// The type a print is set in may not have been needed on the page yet.
let coming;
export const typefaces = () => coming ??= Promise.all(["500 60px Newsreader","600 20px Inter","400 20px 'JetBrains Mono'"].map(font => document.fonts.load(font))).catch(() => {});
export const inks = { paper:"#f7f0e1", mat:"#ece2cd", ink:"#1c2130", soft:"#575264", rule:"#cdbf9f", gilt:"#84571f", teal:"#0f5f68", red:"#b23a26", night:"#0b1b30", cream:"#f6ead2", pale:"#c7c4da" };

// Words in one line, no wider than they may be: a long line is set a little smaller. Gives how wide it came out.
export function line(ctx, text, x, y, size, { font = sans, weight = 400, color = inks.ink, align = "left", wide = 880, apart = 0 } = {}) {
  ctx.letterSpacing = apart+"px";
  const set = s => { ctx.font = weight+" "+s+"px "+font; return ctx.measureText(text).width; };
  let long = set(size);
  if (long > wide) long = set(size*wide/long);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text,x,y);
  ctx.letterSpacing = "0px";
  return long;
}
// Words in as many lines as they need. Gives where the next one would go.
export function lines(ctx, text, x, y, size, how = {}) {
  const { font = sans, weight = 400, wide = 880, lead = 1.4 } = how, rows = [];
  ctx.font = weight+" "+size+"px "+font;
  let row = "";
  for (const word of text.split(" ")) {
    if (row && ctx.measureText(row+" "+word).width > wide) { rows.push(row); row = word; }
    else row = row ? row+" "+word : word;
  }
  rows.push(row);
  // No word is left alone on the last line.
  if (rows.length > 1 && !rows.at(-1).includes(" ")) {
    const above = rows.at(-2).split(" ");
    if (above.length > 2) { rows[rows.length-1] = above.pop()+" "+rows.at(-1); rows[rows.length-2] = above.join(" "); }
  }
  for (const said of rows) { line(ctx,said,x,y,size,{ ...how, wide:4000 }); y += size*lead; }
  return y;
}
// The small line over a heading, and the heading.
export function heading(ctx, over, said, x, y, size = 44, { color = inks.ink, accent = inks.gilt, wide = 880 } = {}) {
  line(ctx,over.toUpperCase(),x,y,size*.30,{ weight:600, color:accent, apart:size*.045, wide });
  line(ctx,said,x,y+size*1.02,size,{ font:serif, weight:500, color, apart:-size*.012, wide });
}
export function slab(ctx, x, y, w, h, r, color) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x,y,w,h,r); else ctx.rect(x,y,w,h);
  ctx.fillStyle = color;
  ctx.fill();
}
export function rule(ctx, x, y, w, color = inks.rule, thick = 1.2) { ctx.fillStyle = color; ctx.fillRect(x,y-thick/2,w,thick); }
// The tooth of good paper: faint fibres, the same on every visit.
function fibres(ctx, x, y, w, h, n) {
  let seed = 7;
  const next = () => (seed = seed*16807%2147483647)/2147483647;
  ctx.lineWidth = .8;
  for (let k=0;k<n;k++) {
    const u = x+next()*w, v = y+next()*h, a = next()*6.3, long = 2+7*next();
    ctx.strokeStyle = k%2 ? "#fffdf6" : "#8a744d";
    ctx.globalAlpha = k%2 ? .30 : .08;
    ctx.beginPath(); ctx.moveTo(u,v); ctx.lineTo(u+long*Math.cos(a),v+long*Math.sin(a)); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
// A print in its mount: a card mat with a cut edge, and the sheet behind it a little in its shade. Gives the sheet's place.
export function mounted(ctx, w, h, mat = 30) {
  ctx.fillStyle = inks.mat; ctx.fillRect(0,0,w,h);
  // The frame's own shade on the mat, under its top and its left.
  for (const [x1,y1,deep] of [[0,1,22],[1,0,14]]) {
    const shade = ctx.createLinearGradient(0,0,x1*deep,y1*deep);
    shade.addColorStop(0,"#3a2a1455"); shade.addColorStop(1,"#3a2a1400");
    ctx.fillStyle = shade; ctx.fillRect(0,0,x1 ? deep : w,y1 ? deep : h);
  }
  const cut = 3.2, [x,y,W,H] = [mat,mat,w-2*mat,h-2*mat];
  ctx.fillStyle = "#fffdf7"; ctx.fillRect(x-cut,y-cut,W+2*cut,H+2*cut);
  ctx.fillStyle = "#b7a581"; ctx.fillRect(x-cut,y-cut,W+2*cut,cut*.55); ctx.fillRect(x-cut,y-cut,cut*.55,H+2*cut);
  ctx.fillStyle = inks.paper; ctx.fillRect(x,y,W,H);
  const shade = ctx.createLinearGradient(0,y,0,y+7);
  shade.addColorStop(0,"#3a2a1440"); shade.addColorStop(1,"#3a2a1400");
  ctx.fillStyle = shade; ctx.fillRect(x,y,W,7);
  fibres(ctx,x,y,W,H,1400);
  return { x, y, w:W, h:H };
}
// A sheet of paper with nothing round it.
export function sheet(ctx, x, y, w, h, color = "#fdf9ef") {
  ctx.save();
  ctx.shadowColor = "#3a2a1466"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  ctx.fillStyle = color; ctx.fillRect(x,y,w,h);
  ctx.restore();
  ctx.fillStyle = color; ctx.fillRect(x,y,w,h);
  fibres(ctx,x,y,w,h,w*h/900);
}
// An enamelled plate with a brass edge, which every name and caption in the museum's own rooms is set on.
export function enamel(ctx, w, h, color = inks.night) {
  // Polished bevel, dark inner lip and a fine second inlay. Scale the work to the shortest edge.
  const e = min(10,h*.036), brass = ctx.createLinearGradient(0,0,w*.86,h);
  for (const [stop,ink] of [[0,"#936732"],[.14,"#ffe5a8"],[.34,"#aa7737"],[.57,"#ebc27d"],[.76,"#88602f"],[1,"#f6d294"]]) brass.addColorStop(stop,ink);
  ctx.fillStyle = brass; ctx.fillRect(0,0,w,h);
  ctx.fillStyle = "#352617"; ctx.fillRect(e*.75,e*.75,w-e*1.5,h-e*1.5);
  ctx.fillStyle = color; ctx.fillRect(e,e,w-2*e,h-2*e);
  const sheen = ctx.createLinearGradient(0,0,w*.24,h);
  sheen.addColorStop(0,"#94c8e427"); sheen.addColorStop(.55,"#ffffff02"); sheen.addColorStop(1,"#0009134d");
  ctx.fillStyle = sheen; ctx.fillRect(e,e,w-2*e,h-2*e);
  ctx.strokeStyle = brass; ctx.lineWidth = max(1.5,e*.2);
  const inset = e*2.55;
  ctx.strokeRect(inset,inset,w-2*inset,h-2*inset);
  for (const x of [inset,w-inset]) for (const y of [inset,h-inset]) {
    ctx.save(); ctx.translate(x,y); ctx.rotate(Math.PI/4);
    ctx.fillStyle = brass; ctx.fillRect(-e*.47,-e*.47,e*.94,e*.94); ctx.restore();
  }
}
// An arrow through points, its corners rounded.
export function arrow(ctx, points, { color = inks.ink, thick = 2.2, head = 9, round = 14, dash } = {}) {
  const [[a,b],[c,d]] = points.slice(-2), t = Math.atan2(d-b,c-a), end = [c-head*.8*Math.cos(t),d-head*.8*Math.sin(t)];
  ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = thick; ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(...points[0]);
  points.slice(1,-1).forEach((p,i) => ctx.arcTo(...p,...points[i+2],round));
  ctx.lineTo(...end); ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(c,d);
  for (const s of [2.72,-2.72]) ctx.lineTo(c+head*1.35*Math.cos(t+s),d+head*1.35*Math.sin(t+s));
  ctx.closePath(); ctx.fill();
}
