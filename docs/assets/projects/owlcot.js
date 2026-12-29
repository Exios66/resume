// A short, silent pixel-art scene for the end of Projects.
const scene = document.querySelector(".projects-owlcot");
const canvas = scene.querySelector("canvas");
const replay = scene.querySelector("button");
const ctx = canvas.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
const colorScheme = matchMedia("(prefers-color-scheme: dark)");
const duration = 4800;
const frameTime = 1000/12;
let visible = false, elapsed = 0, previous, frame, painted, colors;

const owl = [
  "D..........D", "DD........DD", "DDDDDDDDDDDD", "DDPPDDDDPPDD",
  "DPPPPDDPPPPD", "DPIIPDDPIIPD", "DOPPDOODPPOD", ".DDDDOODDDD.",
  ".DDPPPPPPDD.", "DDPPPPPPPPDD", "DDPPPPPPPPDD", ".DDPPPPPPDD.",
  "..DDDDDDDD..", "...O....O..."
];
const sky = [[79,12],[95,25],[118,11],[143,18],[161,9],[181,25],[201,13],[225,23],[239,9]];
function box(color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x,y,w,h);
}
function packet(x,y) {
  box(colors.ink,x+2,y,4,8);
  box(colors.ink,x,y+2,8,4);
  box(colors.point,x+2,y+1,4,6);
  box(colors.point,x+1,y+2,6,4);
  box(colors.paper,x+3,y+2,2,2);
}
function draw(time) {
  const { paper, bg, soft, ink, rule, brand, accent, point } = colors;
  box(bg,0,0,320,96);
  box(soft,0,72,320,24);
  box(rule,0,72,320,2);
  for (let x=0;x<320;x+=20) box(rule,x,84,12,1);
  for (const [x,y] of sky) box(brand,x,y,2,2);
  box(rule,23,13,37,23);
  box(paper,25,15,33,19);
  box(brand,29,21,8,1);
  box(rule,40,21,14,1);
  box(brand,29,25,14,1);
  box(rule,46,25,8,1);

  // Left workbench and terminal.
  box(ink,18,53,47,4);
  box(accent,21,57,4,15);
  box(accent,58,57,4,15);
  box(ink,32,38,21,14);
  box(paper,34,40,17,10);
  box(brand,36,43,5,2);
  box(point,43,46,5,1);
  box(ink,40,52,5,3);

  // Espresso station: a pressure display, group head and a cup on the drip tray.
  box(ink,254,57,47,4);
  box(accent,258,61,4,11);
  box(accent,294,61,4,11);
  box(ink,265,29,32,11);
  box(accent,294,40,3,15);
  box(ink,265,53,32,4);
  box(paper,267,31,16,7);
  const heights = time>=3600 ? [2,4,6,5] : [1,1,1,1];
  for (let i=0;i<4;i++) {
    box(i===3 ? point : brand,268+3*i,37-heights[i],2,heights[i]);
  }
  box(point,290,33,3,2);
  box(ink,285,40,6,2);
  box(ink,291,41,3,1);
  box(paper,283,48,9,4);
  box(paper,284,52,7,1);
  box(paper,292,49,2,2);
  if (time>=3800 && time<4400) box("#a75b30",287,42,1,6);
  if (time>=4250) box("#cc8a4c",284,48,7,1);
  if (time>=4400) {
    box(brand,284,44,1,2);
    box(brand,289,42,1,3);
  }
  box(brand,304,62,8,10);
  box(accent,305,60,6,2);
  box(brand,307,53,2,8);
  box(brand,303,53,4,3);
  box(brand,309,50,4,3);

  const walk = Math.max(0,Math.min(1,(time-650)/2950));
  const x = Math.round(72+158*walk);
  const stride = Math.floor((time-650)/125);
  const y = 42-(walk>0 && walk<1 && stride%2 ? 2 : 0);
  box(rule,x-2,70,28,2);
  const feathers = { D:accent, P:paper, I:ink, O:point };
  owl.forEach((line,row) => [...line].forEach((pixel,col) => {
    if (pixel!==".") box(feathers[pixel],x+2*col,y+2*row,2,2);
  }));
  if (time<650) packet(58,44);
  else if (time<3600) packet(x+19,y+17);
  else packet(255,49);
}

function refreshColors() {
  const style = getComputedStyle(scene);
  colors = Object.fromEntries(Object.entries({
    bg:"--accent-soft", soft:"--bg", paper:"--paper", ink:"--ink", rule:"--rule",
    brand:"--brand", accent:"--accent", point:"--point"
  }).map(([key,token]) => [key,style.getPropertyValue(token).trim()]));
  draw(still.matches ? duration : elapsed);
}
function sync() {
  const running = visible && !document.hidden && !still.matches && elapsed<duration;
  if (running && frame===undefined) frame = requestAnimationFrame(tick);
  if (!running) {
    cancelAnimationFrame(frame);
    frame = previous = undefined;
  }
}
function tick(now) {
  frame = undefined;
  elapsed = Math.min(duration,elapsed+(previous===undefined ? 0 : now-previous));
  previous = now;
  if (painted===undefined || elapsed-painted>=frameTime || elapsed===duration) {
    draw(elapsed);
    painted = elapsed;
  }
  sync();
}

if (ctx) {
  canvas.hidden = false;
  replay.hidden = false;
  refreshColors();
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(scene);
  new MutationObserver(refreshColors).observe(document.documentElement, {
    attributes:true, attributeFilter:["data-theme"]
  });
  colorScheme.addEventListener("change",refreshColors);
  still.addEventListener("change",() => { refreshColors(); sync(); });
  document.addEventListener("visibilitychange",sync);
  replay.addEventListener("click",() => {
    elapsed = 0;
    previous = painted = undefined;
    draw(0);
    sync();
  });
}
