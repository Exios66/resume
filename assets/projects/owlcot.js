// Plays Hermes's coffee break on a wall of dots. owlcot-scene.js paints each frame small, one
// pixel to a dot. This file turns brightness into dots, adds the glow and runs the clock. Lettering
// and screens are too fine for dots, so a second canvas over the wall carries them as smooth curves.
// The scene loads when the reader comes near, so the page opens without it.
const CELL = 5, ROWS = 90;

const scene = document.querySelector(".projects-owlcot");
const canvas = scene.querySelector("canvas");
const brewDots = scene.querySelector(".brew-dots");
const button = scene.querySelector("button");
const ctx = canvas.getContext("2d");
const glass = document.createElement("canvas"), print = glass.getContext("2d");
glass.className = "owlcot-glass";
glass.setAttribute("aria-hidden", "true");
canvas.after(glass);
const forced = matchMedia("(forced-colors: active)");
const still = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active), print");
const systemDark = matchMedia("(prefers-color-scheme: dark)");

// Dark to bright. By night bright dots grow on a dark wall; by day dark dots grow on paper.
const NIGHT = ["#04141a","#0c3039","#1d5a64","#3d949f","#83d4d8","#e4fffd"];
const DAY = ["#063a42","#1b6068","#4d9599","#92c3c1","#c8e2df","#eef7f5"];
const TONES = 48, PINKS = 12;

const surface = (width, height, options) => {
  const c = document.createElement("canvas");
  c.width = width; c.height = height;
  return c.getContext("2d", options);
};
let film, night, look, tiles, wall, small, light, blur, mask, printed = [], elapsed = 0, last, timer;
let paused = false, visible = false, cost = 0;

const rgb = colour => {
  const [r, g, b] = colour[0]==="#" ? [1,3,5].map(i => parseInt(colour.slice(i,i+2),16)) : colour.match(/[\d.]+/g).map(Number);
  return [r, g, b];
};
const blend = (a, b, t) => a.map((v, i) => v+(b[i]-v)*t);

// Resolve system colours in the document before drawing them as pixels.
function systemColours() {
  const probe = document.createElement("span");
  probe.style.cssText = "display:none;forced-color-adjust:none;background:Canvas;color:CanvasText;border-color:GrayText;outline-color:LinkText";
  scene.append(probe);
  const style = getComputedStyle(probe);
  const colours = [style.backgroundColor, style.borderTopColor, style.color, style.outlineColor].map(rgb);
  probe.remove();
  return colours;
}

// The colour of a dot, and how much ink it has: 0 leaves the wall bare.
function dotStyles() {
  if (forced.matches) {
    const [back, grey, text, link] = systemColours();
    night = back[0]+back[1]+back[2]<383;
    return {back, dot: (tone, pink) => {
      const ink = night ? tone : 1-tone;
      return pink>.4 ? [link, 1] : [ink>.6 ? text : grey, ink<.16 ? 0 : ink];
    }};
  }
  night = getComputedStyle(scene).colorScheme==="dark";
  const ramp = (night ? NIGHT : DAY).map(rgb), pop = rgb(getComputedStyle(scene).getPropertyValue("--pop").trim());
  return {back: ramp[night ? 0 : 5], dot: (tone, pink) => {
    const step = Math.min(4, Math.floor(tone*5));
    return [blend(blend(ramp[step], ramp[step+1], tone*5-step), pop, pink), Math.max(night ? tone : 1-tone, pink)];
  }};
}

// Every dot is stamped from a tile drawn once: a circle whose size and colour follow its tone.
function drawTiles() {
  look = dotStyles();
  shades.clear();
  const {back, dot} = look;
  tiles = [];
  for (let p = 0; p<=PINKS; p++) {
    for (let l = 0; l<TONES; l++) {
      const [colour, ink] = dot(l/(TONES-1), p/PINKS), radius = CELL*(.2+.36*Math.sqrt(ink));
      const tile = new Uint32Array(CELL*CELL);
      for (let i = 0; i<tile.length; i++) {
        let inside = 0;
        for (let k = 0; k<16; k++) {
          inside += Math.hypot(i%CELL+(k%4+.5)/4-CELL/2, Math.floor(i/CELL)+(Math.floor(k/4)+.5)/4-CELL/2)<=radius;
        }
        const [r, g, b] = blend(back, colour, inside/16*Math.min(1, ink*8)).map(Math.round);
        tile[i] = 255<<24|b<<16|g<<8|r;
      }
      tiles.push(tile);
    }
  }
}

function stamp(data) {
  const {pixels, seen, count} = wall, stride = count*CELL;
  for (let i = 0; i<seen.length; i++) {
    const tone = data[4*i]*TONES>>8, pink = Math.round(data[4*i+1]*PINKS/255), index = pink*TONES+tone;
    if (seen[i]===index) continue;
    seen[i] = index;
    const tile = tiles[index];
    let at = Math.floor(i/count)*CELL*stride+i%count*CELL;
    for (let k = 0; k<tile.length; at += stride-CELL) for (let n = 0; n<CELL; n++) pixels[at++] = tile[k++];
  }
  ctx.putImageData(wall.image, 0, 0);
}

// Bright dots spill light on their neighbours at night.
function bloom(data) {
  const out = light.frame.data;
  for (let i = 0; i<data.length; i += 4) {
    const pink = data[i+1]/255, lit = Math.max(0, data[i]/255-.5)*.9*(1-pink);
    out[i] = 120*lit+178*pink; out[i+1] = 215*lit; out[i+2] = 222*lit+124*pink; out[i+3] = 255;
  }
  light.ctx.putImageData(light.frame, 0, 0);
  const {width, height} = blur.canvas;
  blur.drawImage(light.ctx.canvas, 0, 0, width, height);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.imageSmoothingQuality = "high";
  ctx.globalAlpha = .42; ctx.drawImage(blur.canvas, 0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = .16; ctx.drawImage(light.ctx.canvas, 0, 0, canvas.width, canvas.height);
  ctx.restore();
}

// The colour on the glass for a tone of the wall, or for a colour of its own.
const shades = new Map();
function shade(value, alpha, pink) {
  const key = value+"/"+pink;
  if (!shades.has(key)) {
    let [colour, strength] = typeof value==="string" ? [rgb(value), 1] : look.dot(value, pink);
    // Readers who set their own colours get those: their brightest, their darkest and the grey between.
    if (typeof value==="string" && forced.matches) {
      const bright = (colour[0]+colour[1]+colour[2])/765, end = bright>.7 ? 1 : bright<.2 ? 0 : .5;
      [colour, strength] = look.dot(end, 0);
    }
    shades.set(key, blend(look.back, colour, Math.min(1, strength*8)).map(Math.round).join());
  }
  return `rgba(${shades.get(key)},${alpha})`;
}

// Draws the fine print, then keeps only what the wall shows of it: the blue of each dot says how much.
function press(prints, data) {
  const {count} = wall, size = glass.width/count, veil = mask.frame.data;
  for (const spot of printed) print.clearRect(...spot);
  printed = [];
  if (!prints.length) return;
  // It stays legible a little longer than the wall where the corners fall away.
  for (let i = 0; i<veil.length; i += 4) veil[i+3] = 1.6*data[i+2];
  mask.ctx.putImageData(mask.frame, 0, 0);
  for (const part of prints) {
    const left = Math.max(0, Math.floor(part.left)-1), top = Math.max(0, Math.floor(part.top)-1);
    const wide = Math.min(count, Math.ceil(part.left+part.width)+1)-left, high = Math.min(ROWS, Math.ceil(part.top+part.height)+1)-top;
    if (wide<=0 || high<=0) continue;
    const spot = [left*size, top*size, wide*size, high*size];
    print.save();
    print.beginPath(); print.rect(...spot); print.clip();
    part.draw(print, shade, size, surface);
    print.globalCompositeOperation = "destination-in";
    print.drawImage(mask.ctx.canvas, left, top, wide, high, ...spot);
    print.restore();
    printed.push(spot);
  }
}

function draw(time) {
  const dots = ".".repeat(still.matches ? 3 : 1+Math.floor(time/500)%3);
  if (brewDots.textContent!==dots) brewDots.textContent = dots;
  const prints = film.paint(small, wall.count, ROWS, time, night);
  const {data} = small.getImageData(0, 0, wall.count, ROWS);
  stamp(data);
  if (night && !forced.matches) bloom(data);
  press(prints, data);
}

function refresh() {
  if (!film) return;
  drawTiles();
  const {count, css} = film.columns(scene.clientWidth, devicePixelRatio, CELL);
  canvas.width = count*CELL;
  canvas.height = ROWS*CELL;
  // The last column can run past the frame, which clips it.
  canvas.style.width = css ? css+"px" : "";
  canvas.style.aspectRatio = count+" / "+ROWS;
  // The glass is as sharp as the reader's screen, up to twice the wall.
  const sharp = Math.min(2, Math.max(1, (css || scene.clientWidth)*devicePixelRatio/canvas.width));
  glass.width = Math.round(canvas.width*sharp);
  glass.height = Math.round(canvas.height*sharp);
  printed = [];
  glass.style.width = canvas.style.width;
  glass.style.aspectRatio = canvas.style.aspectRatio;
  small = surface(count, ROWS, {willReadFrequently: true});
  blur = surface(count>>2, ROWS>>2);
  const glow = surface(count, ROWS);
  light = {ctx: glow, frame: glow.createImageData(count, ROWS)};
  const veil = surface(count, ROWS);
  mask = {ctx: veil, frame: veil.createImageData(count, ROWS)};
  const image = ctx.createImageData(canvas.width, canvas.height);
  wall = {count, image, pixels: new Uint32Array(image.data.buffer), seen: new Int16Array(count*ROWS).fill(-1)};
  draw(still.matches ? film.poster : elapsed);
}

function sync() {
  cancelAnimationFrame(timer);
  last = undefined;
  if (film && visible && !document.hidden && !paused && !still.matches) timer = requestAnimationFrame(tick);
}

function tick(now) {
  // A frame can already be queued when the visitor changes motion preferences.
  // Stop the chain before scheduling another callback or advancing the clock.
  if (still.matches) {
    refresh();
    return;
  }
  if (paused || !visible || document.hidden) return;
  timer = requestAnimationFrame(tick);
  // Up to 60 frames a second, or 30 where a frame takes this machine long to draw.
  const since = last===undefined ? 1000/60 : now-last;
  if (last!==undefined && since<(cost>10 ? 30 : 15)) return;
  elapsed = (elapsed+Math.min(since,150))%film.cycle;
  last = now;
  const start = performance.now();
  draw(elapsed);
  cost += (performance.now()-start-cost)*.1;
}

async function load() {
  try {
    film = await import("./owlcot-scene.js");
  } catch {
    scene.hidden = true;
    return;
  }
  const start = Number(scene.dataset?.startMs);
  if (start>=0 && start<film.cycle) elapsed = start;
  refresh();
  sync();
}

if (ctx) {
  scene.hidden = false;
  const near = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    load();
  }, {rootMargin: "60% 0px"});
  near.observe(scene);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(scene);
  // Redraw in the next frame: refresh() can change the height that this observer is reporting.
  new ResizeObserver(() => requestAnimationFrame(refresh)).observe(scene);
  new MutationObserver(refresh).observe(document.documentElement, {attributes:true,attributeFilter:["data-theme"]});
  systemDark.addEventListener("change",refresh);
  // The combined still query stays true when reduced motion is already on.
  forced.addEventListener("change",refresh);
  still.addEventListener("change",() => { refresh(); sync(); });
  document.addEventListener("visibilitychange",sync);
  button.addEventListener("click",() => {
    paused = !paused;
    button.classList.toggle("paused",paused);
    button.setAttribute("aria-label",(paused ? "Play" : "Pause")+" Owlcot animation");
    sync();
  });
}
