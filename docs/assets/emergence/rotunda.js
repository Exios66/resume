// Shared atrium panorama and six tightly cropped exhibit views from Blender.
import { spaces } from "./rooms.js";
const turn = Math.PI / 3;
const radius = 5.4;

async function panorama(name) {
  const image = new Image();
  image.src = new URL(name + ".webp", import.meta.url);
  await image.decode();
  const sheet = document.createElement("canvas");
  sheet.width = image.width;
  sheet.height = image.height;
  const ink = sheet.getContext("2d");
  ink.drawImage(image, 0, 0);
  const pixels = ink.getImageData(0, 0, sheet.width, sheet.height);
  // Compress the shadows into indigo and keep a small set of highlight steps.
  for (let i = 0; i < pixels.data.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const light = pixels.data[i+c] / 255;
      pixels.data[i+c] = [6, 8, 21][c] + 8 * Math.floor(light ** 1.32 * [31, 29, 29][c]);
    }
  }
  return { width: sheet.width, height: sheet.height, pixels: new Uint32Array(pixels.data.buffer) };
}

// Project a rectilinear window into the equirectangular bake.
function room(ctx, source, yaw, focal, horizon) {
  const { width, height } = ctx.canvas;
  const frame = ctx.createImageData(width, height);
  const target = new Uint32Array(frame.data.buffer);
  const scale = source.width / (source.height === source.width ? Math.PI : 2*Math.PI);
  for (let x = 0; x < width; x++) {
    const dx = x - width/2;
    const depth = Math.hypot(dx, focal);
    const u = (Math.floor(scale * (Math.atan2(dx, focal) + yaw) + source.width/2) + source.width) % source.width;
    for (let y = 0; y < height; y++) {
      const v = Math.floor(Math.PI*scale/2 + scale * Math.atan2(y - horizon, depth));
      target[y*width+x] = source.pixels[v*source.width+u];
    }
  }
  ctx.putImageData(frame, 0, 0);
}

// Each display is a transparent 96-pixel tile, including the three model traces.
function tile(item, portrait) {
  const art = document.createElement("canvas");
  art.width = art.height = 96;
  const pen = art.getContext("2d");
  const dot = (x,y,color,size=1) => {
    pen.fillStyle = color;
    pen.fillRect(Math.round(x), Math.round(y), size, size);
  };
  const gold = "#ffc572", ice = "#abfffa", white = "#fffad9", navy = "#0a102b";
  for (let y = -46; y <= 46; y++) {
    for (let x = -46; x <= 46; x++) {
      const r = Math.hypot(x,y);
      if (r < 47) {
        const tick = Math.cos(36*Math.atan2(y,x));
        const edge = y < x ? "#ffe6a8" : "#ad7440";
        const rim = r>45 || (r>40 && r<41) || (r>42 && tick>.77);
        dot(48+x,48+y,rim ? edge : r>40 ? navy : (x+y)%13===0 ? "#203550" : "#10213a");
      }
      if (r < 41 && (x*x+3*y*y+5*x)%127 === 3) dot(48+x,48+y,"#57769c");
    }
  }
  if (item.study != null) {
    portrait(item.study).forEach((path, i) => {
      for (const [x,y,z] of path.slice(-4700)) {
        dot(48+59*x,48-59*y, i ? gold : z > 0 ? ice : "#398fda");
      }
    });
  } else if (item.slug === "aeroglobe") {
    for (let y=-30; y<=30; y++) for (let x=-30; x<=30; x++) {
      const z = Math.sqrt(900-x*x-y*y);
      if (!Number.isFinite(z)) continue;
      const land = Math.sin(x*.26+y*.16)+Math.cos(y*.34)+Math.sin(z*.6+x*.21) > .64;
      dot(x+48,y+48,z<6 ? ice : land ? (x+y<8 ? "#7cdca9" : "#26978d") :
        (x+y<8 ? "#237cc6" : "#214590"));
    }
    for (let a=-1; a<3.6; a+=.014) {
      dot(48+38*Math.cos(a),48+13*Math.sin(a)-15*Math.cos(a),gold,2);
    }
    for (let j=-6; j<=6; j++) {
      dot(76+j,27-j,white,3);
      dot(76+j,27+j*.45,white,2);
    }
  } else if (item.slug === "langtons-ant") {
    let x=0, y=0, direction=0;
    const cells = new Set();
    for (let i=0; i<11000; i++) {
      const key = x+","+y;
      const dark = cells.delete(key);
      if (!dark) cells.add(key);
      direction = (direction + (dark ? 3 : 1)) % 4;
      x += [1,0,-1,0][direction];
      y += [0,1,0,-1][direction];
    }
    for (const key of cells) {
      const [a,b] = key.split(",").map(Number);
      if (Math.hypot(a,b)<39) dot(48+a,48+b,ice);
    }
    dot(47+x,47+y,gold,3);
  } else {
    for (let row=0; row<15; row++) for (let x=-36; x<=36; x++) {
      const y = (row-7)*3 + 6*Math.sin(x*.16+row*.42) + 3*Math.cos(row-x*.09);
      if (Math.hypot(x,y)<39) dot(48+x,48+y,row%4 ? ice : gold);
    }
  }
  return art;
}

// A walkable plan shares the first-person view's bay index and distance.
function floorPlan(ctx, tiles, index, near) {
  const { width, height } = ctx.canvas;
  const size = Math.min(width*.88, height*.57);
  const cx = width/2, cy = height*.43;
  const r = size*.38;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#090e21";
  ctx.fillRect(0,0,width,height);
  const bronze = "#ac8751";
  for (let y=-size/2; y<size/2; y++) for (let x=-size/2; x<size/2; x++) {
    const d = Math.hypot(x,y)/size;
    if (d>.5) continue;
    const angle = Math.atan2(x,-y);
    const facet = Math.abs(Math.sin(3*angle));
    let color = facet<.31 ? "#244556" : "#152d3c";
    if (d<.22) color = facet<.8 ? "#235368" : "#1c394b";
    if (d<.11) color = "#102333";
    if (d>.49 || Math.abs(d-.47)<.004 || Math.abs(d-.22)<.005 ||
        Math.abs(d-.11)<.004 || (d>.42 && Math.sin(60*angle)>.83)) color = bronze;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(cx+x),Math.round(cy+y),1,1);
  }
  const dx = Math.sin(index*turn), dy = -Math.cos(index*turn);
  for (let i=0; i<r*.83; i+=4) {
    ctx.fillStyle = "#ffe398";
    ctx.fillRect(Math.round(cx+dx*i),Math.round(cy+dy*i),2,2);
  }
  tiles.forEach((tile,i) => {
    const x = cx+r*Math.sin(i*turn), y = cy-r*Math.cos(i*turn);
    const side = Math.round(size*(i === index ? .25 : .19));
    ctx.drawImage(tile,Math.round(x-side/2),Math.round(y-side/2),side,side);
  });
  const visitor = [
    "   kkkkk   ", "  krrrrrk  ", " krrooorok ", " kkkkkkkkk ",
    "  khppphk  ", "  kpkpkpk  ", "  kpppppk  ", " krroorrrk ",
    " kbgwwgbbk ", " kpbwwbbpk ", "  kbbbbbk  ", "  kkkkkkk  ",
    "  koo koo  ", "  kkk kkk  "
  ];
  const palette = {k:"#101324", r:"#cb413a", o:"#ffa84c", h:"#704333",
    p:"#ffdda4", b:"#395abb", w:"#f3f2cf", g:"#eec059"};
  const scale = Math.max(1,Math.round(size/105));
  // The central pool opens the ocean tank from the floor plan.
  ctx.fillStyle = "#0d4c69";
  ctx.beginPath();
  ctx.arc(cx,cy,size*.097,0,Math.PI*2);
  ctx.fill();
  for (let j=-1; j<=1; j++) {
    ctx.beginPath();
    for (let x=-.06; x<=.06; x+=.002) ctx.lineTo(cx+size*x,cy+size*(.036*j+.009*Math.sin(x*88)));
    ctx.strokeStyle = "#a4ecf5";
    ctx.lineWidth = size*.008;
    ctx.stroke();
  }
  const distance = near ? r*.55 : -r*.48;
  visitor.forEach((row,j) => [...row].forEach((pixel,i) => {
    if (pixel === " ") return;
    ctx.fillStyle = palette[pixel];
    ctx.fillRect(Math.round(cx+distance*dx)+(i-5)*scale,
      Math.round(cy+distance*dy)+(j-7)*scale,scale,scale);
  }));
  return { cx,cy,r };
}

export function createGallery(dialog, studies, portrait, observe) {
  const find = selector => dialog.querySelector(selector);
  const canvas = find("canvas");
  const ctx = canvas.getContext("2d");
  const step = find(".approach"), link = find("a"), open = find(".observe");
  const study = (i, caption) => ({ ...studies[i], study: i, caption });
  const exhibits = [
    study(1, "Two nearly identical starting points diverge in the Lorenz system."),
    { slug: "aeroglobe", title: "AeroGlobe", caption: "Follow recorded aircraft positions across a three-dimensional globe." },
    study(0, "Watch a model neuron switch between rapid firing and silence."),
    { slug: "wave-laboratory", title: "Wave Laboratory", caption: "See how a spectrum of ocean waves sets a ship in motion." },
    study(2, "Trace the Rössler spiral as it stretches and folds back on itself."),
    { slug: "langtons-ant", title: "Langton’s Ant", caption: "After thousands of turns, a repeating highway emerges from two simple rules." }
  ];
  const tiles = exhibits.map(item => tile(item, portrait));
  const rooms = [], pending = [];
  const view = () => near ? index+1 : 0;
  const plan = find(".plan");
  let map = false, layout;
  const targets = [];
  const reduced = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
  let animation;
  let index = 0, near = false, yaw = 0, drag;
  const walkButton = find(".walk");
  const enter = find(".enter-room");
  let walk, walking = false, target, loading;
  function setLoading(value) {
    for (const button of [enter,walkButton,find(".aquarium"),find(".garden")]) button.disabled = value;
  }
  function updateWalk(i) {
    if (target === i) return;
    target = i;
    if (i >= 0) {
      index = i;
      near = true;
      show();
    } else {
      enter.hidden = open.hidden = link.hidden = true;
      find(".ordinal").textContent = "";
      find(".collection").textContent = "The Rotunda";
      find("strong").textContent = "Free walk";
      find(".caption").textContent = "Hold arrows or WASD to move · Drag to look";
    }
  }
  function leaveWalk() {
    if (!walking) return;
    walking = false;
    walk.exit();
    canvas.hidden = false;
    dialog.classList.remove("walking","in-room");
    delete dialog.dataset.space;
    walkButton.setAttribute("aria-pressed","false");
    walkButton.textContent = "Free walk";
    show();
  }
  function unavailable() {
    leaveWalk();
    setLoading(true);
    walkButton.textContent = "Walk offline";
    find(".caption").textContent = "3D unavailable. Explore with the map or arrows.";
  }
  async function visit(destination) {
    if (loading || walkButton.disabled) return;
    const request = new AbortController();
    loading = request;
    setLoading(true);
    const selected = index;
    walkButton.textContent = "Loading…";
    try {
      const { createWalk } = await import("./walk.js");
      if (request.signal.aborted) return;
      const ready = walk || await createWalk(dialog,tiles,updateWalk,unavailable,portrait,request.signal);
      if (request.signal.aborted || !dialog.open) return;
      walk = ready;
      if (destination >= 0 && destination < 6) {
        index = selected;
        show();
      }
      cancelAnimationFrame(animation);
      walking = true;
      target = undefined;
      canvas.hidden = true;
      dialog.classList.add("walking");
      dialog.classList.toggle("in-room",destination>=0);
      dialog.dataset.space = String(destination);
      walkButton.setAttribute("aria-pressed","true");
      walkButton.textContent = destination>=0 ? "← Hall" : "End walk";
      if (destination>=0) {
        enter.hidden = true;
        open.hidden = destination>=6 || !!exhibits[index].slug;
        link.hidden = destination>=6 || !exhibits[index].slug;
        find(".ordinal").textContent = "";
        find(".collection").textContent = destination>=6 ? "Living collections" : exhibits[index].title;
        find("strong").textContent = spaces[destination][0];
        find(".caption").textContent = spaces[destination][1];
      }
      setLoading(false);
      walkButton.focus();
      walk.enter(index,near,destination);
    } catch (error) {
      if (!request.signal.aborted) {
        console.warn("Unable to open the 3D galleries",error);
        unavailable();
      }
    } finally {
      if (loading === request) loading = null;
    }
  }
  walkButton.onclick = () => walking ? leaveWalk() : visit(-1);
  enter.onclick = () => visit(index);
  find(".aquarium").onclick = () => visit(6);
  find(".garden").onclick = () => visit(7);
  dialog.addEventListener("close",() => {
    if (loading) {
      loading.abort();
      loading = null;
      setLoading(false);
      walkButton.textContent = "Free walk";
    }
    leaveWalk();
  });
  function paint() {
    if (walking || !dialog.open || (!map && !rooms[view()]) || !canvas.clientWidth || !canvas.clientHeight) return;
    const scale = Math.max(1.4, canvas.clientWidth/760, canvas.clientHeight/520);
    const w = canvas.width = Math.round(canvas.clientWidth/scale);
    const h = canvas.height = Math.round(canvas.clientHeight/scale);
    if (map) {
      layout = floorPlan(ctx, tiles, index, near);
      return;
    }
    const f = Math.min(w*.78, h*(near ? .66 : .52));
    const horizon = h * (near ? .43 : .5);
    targets.length = 0;
    room(ctx, rooms[view()], near ? 0 : index*turn+yaw, f, horizon);
    ctx.imageSmoothingEnabled = false;
    exhibits.forEach((_, i) => {
      const a = (i-index)*turn;
      const x = radius*Math.sin(a), y = radius*Math.cos(a)-(near ? 2.9 : 0);
      const depth = y*Math.cos(yaw)+x*Math.sin(yaw);
      if (depth < .5) return;
      const size = 1.87*f/depth;
      const center = w/2 + f*(x*Math.cos(yaw)-y*Math.sin(yaw))/depth;
      targets.push({ i, center, y: horizon-.485*f/depth, radius: size/2 });
      ctx.drawImage(tiles[i], Math.round(center-size/2), Math.round(horizon-1.42*f/depth),
        Math.round(size), Math.round(size));
    });
  }
  function show() {
    cancelAnimationFrame(animation);
    yaw = 0;
    const item = exhibits[index];
    enter.hidden = false;
    find(".ordinal").textContent = String(index+1).padStart(2,"0")+" / "+String(exhibits.length).padStart(2,"0");
    find(".collection").textContent = spaces[index][0];
    find("strong").textContent = item.title;
    find(".caption").textContent = near ? item.caption : "Drag to turn · Tap an artifact to approach";
    step.textContent = near ? "Back" : "Inspect";
    step.classList.toggle("back", near);
    link.hidden = !near || !item.slug;
    open.hidden = !near || !!item.slug;
    if (item.slug) link.href = "projects/"+item.slug+".html";
    else link.removeAttribute("href");
    if (walking) return;
    if (map) {
      if (!near) find(".caption").textContent = "Select a room or the central aquarium";
      paint();
    } else if (!rooms[view()]) {
      const requested = view();
      find(".caption").textContent = "Lighting the gallery…";
      if (pending[view()]) return;
      pending[view()] = panorama(near ? "plinth"+(index || "") : "atrium").then(source => {
        rooms[requested] = source;
        if (!walking && !map && requested === view()) show();
      }).catch(() => {
        if (!walking && !map && requested === view()) find(".caption").textContent = "View unavailable. Use the buttons to explore.";
      }).finally(() => { pending[requested] = null; });
    } else paint();
  }
  function move(delta, close = false) {
    const offset = yaw - delta*turn;
    const rotate = !map && !close && !near && !reduced.matches && rooms[0] &&
      Math.abs(offset) > .02 && Math.abs(offset) <= turn;
    index = (index+delta+exhibits.length)%exhibits.length;
    near = close;
    show();
    if (rotate) {
      const start = performance.now();
      function tick(now) {
        const t = Math.min(1, Math.max(0, (now-start)/300));
        yaw = offset * (1-t)*(1-t)*(1+2*t);
        paint();
        if (t < 1 && dialog.open) animation = requestAnimationFrame(tick);
      }
      tick(start);
    }
  }
  plan.onclick = () => {
    map = !map;
    plan.textContent = map ? "View" : "Map";
    plan.setAttribute("aria-pressed", String(map));
    show();
  };
  step.onclick = () => move(0, !near);
  open.onclick = () => observe(exhibits[index].study);
  find(".gallery-nav button:first-child").onclick = () => move(-1, near);
  find(".gallery-nav button:last-child").onclick = () => move(1, near);
  dialog.onkeydown = event => {
    if (walking || event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key;
    if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(key)) return;
    event.preventDefault();
    if (key === "ArrowUp" || key === "ArrowDown") move(0, key === "ArrowUp");
    else move(key === "ArrowLeft" ? -1 : 1, near);
    step.focus();
  };
  canvas.onpointerdown = event => {
    if (!event.isPrimary) return;
    cancelAnimationFrame(animation);
    canvas.setPointerCapture(event.pointerId);
    drag = event.clientX;
  };
  canvas.onpointermove = event => {
    if (drag == null || !event.isPrimary || map || near) return;
    yaw = Math.max(-turn, Math.min(turn, (drag-event.clientX)/canvas.clientWidth*2));
    paint();
  };
  canvas.onpointerup = event => {
    if (drag == null || !event.isPrimary) return;
    const dx = drag-event.clientX;
    drag = null;
    const px = event.offsetX*canvas.width/canvas.clientWidth;
    const py = event.offsetY*canvas.height/canvas.clientHeight;
    if (map) {
      const x = px-layout.cx, y = py-layout.cy;
      const d = Math.hypot(x,y)/layout.r;
      if (d < .27 && !walkButton.disabled) visit(6);
      else if (d < .45) move(0);
      else if (d < 1.4) move(Math.round(Math.atan2(x,-y)/turn)-index,true);
      return;
    }
    if (Math.abs(dx)>25) move(Math.sign(dx), near);
    else {
      const hit = targets.find(t => Math.hypot(t.center-px,t.y-py) <= t.radius);
      if (!near) move(hit ? hit.i-index : 0, true);
      else if (hit && hit.i === index) (link.hidden ? open : link).click();
    }
  };
  canvas.onpointercancel = () => { drag = null; yaw = 0; paint(); };
  new ResizeObserver(paint).observe(canvas);
  return show;
}
