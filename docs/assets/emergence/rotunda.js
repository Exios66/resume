// Shared atrium panorama and six tightly cropped exhibit views from Blender.
import { spaces } from "./rooms.js?v=872667a98e";
const turn = Math.PI / 3;
const radius = 5.4;

// Compress the shadows into indigo and keep a small set of highlight steps.
function remap(data) {
  const lut = [31,29,29].map((gain,c) => Uint8Array.from({length:256},
    (_,n) => Math.min(255,[6,8,21][c]+8*Math.floor((n/255)**1.32*gain))));
  for (let i=0; i<data.length; i+=4) {
    for (let c=0;c<3;c++) data[i+c]=lut[c][data[i+c]];
  }
}

// Reading back and remapping a 4608×2304 bake held the main thread for 200–300 ms, which froze the
// museum as it opened. A worker does that work where the browser can; otherwise it runs here as before.
function painter() {
  onmessage = async ({ data: { id, url } }) => {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(response.status);
      const bitmap = await createImageBitmap(await response.blob());
      const sheet = new OffscreenCanvas(bitmap.width, bitmap.height);
      const ink = sheet.getContext("2d");
      ink.drawImage(bitmap, 0, 0);
      bitmap.close();
      const pixels = ink.getImageData(0, 0, sheet.width, sheet.height);
      remap(pixels.data);
      postMessage({ id, width: pixels.width, height: pixels.height, buffer: pixels.data.buffer }, [pixels.data.buffer]);
    } catch (error) {
      postMessage({ id, error: String(error) });
    }
  };
}
let worker, jobs = 0, inline = !("Worker" in self && "OffscreenCanvas" in self && "createImageBitmap" in self);
function offThread(url) {
  if (inline) return Promise.reject(new Error("no worker"));
  try {
    worker ||= new Worker(URL.createObjectURL(new Blob([remap + "\n(" + painter + ")();"], { type: "text/javascript" })));
  } catch (error) {
    inline = true;
    return Promise.reject(error);
  }
  const id = ++jobs, current = worker;
  return new Promise((resolve, reject) => {
    const done = () => {
      current.removeEventListener("message", reply);
      current.removeEventListener("error", fail);
    };
    const reply = ({ data }) => {
      if (data.id !== id) return;
      done();
      if (data.error) reject(new Error(data.error));
      else resolve({ width: data.width, height: data.height, pixels: new Uint32Array(data.buffer) });
    };
    // A worker that cannot start (a policy that blocks blob: scripts, say) never replies, so every
    // panorama after it is painted here instead of waiting forever.
    const fail = event => {
      event.preventDefault();
      done();
      inline = true;
      reject(new Error("worker failed"));
    };
    current.addEventListener("message", reply);
    current.addEventListener("error", fail);
    current.postMessage({ id, url });
  });
}

async function panorama(name) {
  const url = new URL(name + ".webp", import.meta.url).href;
  try {
    return await offThread(url);
  } catch {
    const image = new Image();
    image.src = url;
    await image.decode();
    const sheet = document.createElement("canvas");
    sheet.width = image.width;
    sheet.height = image.height;
    const ink = sheet.getContext("2d");
    ink.drawImage(image, 0, 0);
    const pixels = ink.getImageData(0, 0, sheet.width, sheet.height);
    remap(pixels.data);
    sheet.width=0;
    return { width: pixels.width, height: pixels.height, pixels: new Uint32Array(pixels.data.buffer) };
  }
}

// Project a rectilinear window into the equirectangular bake.
function room(ctx, source, yaw, focal, horizon) {
  const { width, height } = ctx.canvas;
  const scale = source.width / (source.height===source.width ? Math.PI : 2*Math.PI);
  // A turn changes only longitude. Reuse the latitude rows and frame buffer.
  const key = [width,height,scale,focal,horizon].join("/");
  if (source.projection?.key !== key) {
    const frame = ctx.createImageData(width,height);
    const offsets = new Uint32Array(width*height);
    const longitude = new Float32Array(width);
    for (let x=0; x<width; x++) {
      const dx=x-width/2, depth=Math.hypot(dx,focal);
      longitude[x]=scale*Math.atan2(dx,focal)+source.width/2;
      for (let y=0; y<height; y++) {
        offsets[y*width+x]=source.width*Math.floor(scale*(Math.PI/2+Math.atan2(y-horizon,depth)));
      }
    }
    source.projection={key,frame,offsets,longitude,target:new Uint32Array(frame.data.buffer)};
  }
  const {frame,offsets,longitude,target}=source.projection;
  const cols=longitude.map(lon => (Math.floor(lon+scale*yaw)+source.width)%source.width);
  for (let i=0;i<target.length;i++) target[i]=source.pixels[offsets[i]+cols[i%width]];
  ctx.putImageData(frame, 0, 0);
}

// Each display is a transparent 384-pixel tile, including the three model traces.
function tile(item, portrait) {
  const art = document.createElement("canvas");
  art.width = art.height = 384;
  const pen = art.getContext("2d");
  const dot = (x,y,color,size=1) => {
    pen.fillStyle = color;
    pen.fillRect(Math.round(x*4), Math.round(y*4), Math.round(size*4), Math.round(size*4));
  };
  const gold = "#ffc572", ice = "#abfffa", white = "#fffad9", navy = "#0a102b";
  const plate=pen.createImageData(384,384);
  const pixels=new Uint32Array(plate.data.buffer);
  for (let v=0;v<384;v++) for (let u=0;u<384;u++) {
    const x=u-192, y=v-192, r=Math.hypot(x,y);
    if (r>188) continue;
    const az=Math.atan2(y,x), tick=Math.cos(120*az);
    const rim=r>183 || (r>162 && r<165) || (r>174 && tick>.69) ||
      (r>167 && Math.cos(24*az)>.987);
    const brass=Math.cos(az*3+.7)>.25 ? 0xffb2e4ff : 0xff4879bb;
    const grid=Math.abs(x)%36===0 || Math.abs(y)%36===0 || Math.floor(r)%36===0;
    pixels[v*384+u]=rim ? brass : r>162 ? 0xff281409 : grid ? 0xff513726 : 0xff351c0d;
    if (r<158 && (u*u+3*v*v+5*u)%1277===3) pixels[v*384+u]=0xffccbca2;
  }
  pen.putImageData(plate,0,0);
  if (item.study != null) {
    portrait(item.study).forEach((path, i) => {
      for (const [x,y,z] of path.slice(-4700)) {
        dot(48+59*x,48-59*y, i ? gold : z > 0 ? ice : "#398fda",.55);
      }
    });
  } else if (item.slug === "aeroglobe") {
    for (let y=-30; y<=30; y+=.25) for (let x=-30; x<=30; x+=.25) {
      const z = Math.sqrt(900-x*x-y*y);
      if (!Number.isFinite(z)) continue;
      const land = Math.sin(x*.26+y*.16)+Math.cos(y*.34)+Math.sin(z*.6+x*.21) > .64;
      dot(x+48,y+48,z<6 ? ice : land ? (x+y<8 ? "#7cdca9" : "#26978d") :
        (x+y<8 ? "#237cc6" : "#214590"),.25);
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
  const bronze = 0xff5187ac;
  const plate=ctx.getImageData(0,0,width,height);
  const pixels=new Uint32Array(plate.data.buffer);
  for (let y=-size/2; y<size/2; y++) for (let x=-size/2; x<size/2; x++) {
    const d = Math.hypot(x,y)/size;
    if (d>.5) continue;
    const angle = Math.atan2(x,-y);
    const facet = Math.abs(Math.sin(3*angle));
    let color = facet<.31 ? 0xff564524 : 0xff3c2d15;
    if (d<.22) color = facet<.8 ? 0xff685323 : 0xff4b391c;
    if (d<.11) color = 0xff332310;
    if (d>.49 || Math.abs(d-.47)<.004 || Math.abs(d-.22)<.005 ||
        Math.abs(d-.11)<.004 || (d>.42 && Math.sin(60*angle)>.83)) color = bronze;
    pixels[Math.round(cy+y)*width+Math.round(cx+x)]=color;
  }
  ctx.putImageData(plate,0,0);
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
  const vx = Math.round(cx+distance*dx), vy = Math.round(cy+distance*dy);
  // Label each stop and put the garden gate inside the plan, apart from
  // the central aquarium. Keep hit testing in drawing-buffer coordinates.
  const unit=Math.min(width/375,height/800);
  ctx.textAlign="center";
  ctx.font="bold "+Math.round(Math.min(18*unit,size*.039))+"px system-ui";
  ctx.lineWidth=Math.max(3,unit*4);
  ctx.strokeStyle="#081223";
  function tag(text,x,y,color) {
    ctx.fillStyle=color;
    ctx.strokeText(text,x,y);
    ctx.fillText(text,x,y);
  }
  const gate={x:cx+r*.65,y:cy,w:size*.29,h:size*.13};
  ctx.fillStyle="#134038";
  ctx.fillRect(gate.x-gate.w/2,gate.y-gate.h/2,gate.w,gate.h);
  ctx.strokeStyle="#64b89b";ctx.lineWidth=2*unit;
  ctx.strokeRect(gate.x-gate.w/2,gate.y-gate.h/2,gate.w,gate.h);
  // The visitor stands on the plan above the gate panel, under the text labels.
  visitor.forEach((row,j) => [...row].forEach((pixel,i) => {
    if (pixel === " ") return;
    ctx.fillStyle = palette[pixel];
    ctx.fillRect(vx+(i-5)*scale,vy+(j-7)*scale,scale,scale);
  }));
  ctx.strokeStyle="#081223";ctx.lineWidth=Math.max(3,unit*4);
  tiles.forEach((_,i)=>{
    const a=i*turn;
    const above=i===1 || i===5;
    const offset=(i===index?.161:.127)*(above?-1:1);
    tag(spaces[i][0],cx+r*Math.sin(a),cy-r*Math.cos(a)+size*offset,i===index?"#ffe2a0":"#e0eeff");
  });
  ctx.strokeStyle="#071d20";ctx.lineWidth=3*unit;
  tag("✿ Garden",gate.x,gate.y+size*.014,"#ffceda");
  const font=Math.round(Math.min(18*unit,size*.039)), pool={x:cx,y:cy+size*.136-font*.35,
    w:ctx.measureText("Aquarium").width+font,h:font*1.6};
  tag("Aquarium",cx,cy+size*.136,"#a8f6ff");
  const figure={x:vx+.5*scale,y:vy,w:11*scale,h:14*scale};
  return { cx,cy,r,gate,pool,figure };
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
      find(".caption").textContent = matchMedia("(pointer: coarse)").matches
        ? "Tap or hold the arrows to move · Drag to look"
        : "Arrows turn and walk · WASD moves and strafes · Drag to look";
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
  function unavailable(reason) {
    const was = walking;
    leaveWalk();
    if (reason === "lost" || reason === "draw") {
      walk = undefined;
      const quality = find(".quality");
      // A device that cannot hold a UHD target can still draw Auto, so offer that rather than turning 3D off.
      if (reason === "draw" && quality.value === "uhd") {
        quality.value = "auto";
        quality.dispatchEvent(new Event("change"));
        find(".caption").textContent = "UHD is too large for this device. Quality is back on Auto; choose a room to reopen it.";
      } else if (was) find(".caption").textContent = "The 3D view was interrupted. Choose a room to reopen it.";
      return;
    }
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
      const { createWalk } = await import("./walk.js?v=b8f450fc95");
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
  const quality=find(".quality");
  quality.onchange=()=>paint();
  function paint() {
    if (walking || !dialog.open || (!map && !rooms[view()]) || !canvas.clientWidth || !canvas.clientHeight) return;
    const width=canvas.clientWidth,height=canvas.clientHeight;
    const density=quality.value==="uhd" ? 3840/Math.max(width,height) : Math.min(2,devicePixelRatio);
    const scale=Math.max(1/density,Math.max(width,height)/3840,Math.sqrt(width*height/8294400));
    const w=Math.round(width/scale), h=Math.round(height/scale);
    if (canvas.width!==w || canvas.height!==h) {
      canvas.width=w;
      canvas.height=h;
    }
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
      if (!near) find(".caption").textContent = "Select a room, the aquarium or the garden";
      paint();
    } else if (!rooms[view()]) {
      const requested = view();
      // Clear the previous exhibit and its hit targets so nothing stale can be tapped.
      targets.length = 0;
      ctx.fillStyle = "#090e21";
      ctx.fillRect(0,0,canvas.width,canvas.height);
      find(".caption").textContent = "Lighting the gallery…";
      if (pending[view()]) return;
      pending[view()] = panorama(near ? "plinth"+(index || "") : "atrium").then(source => {
        // Release other close-ups, especially their UHD projection buffers.
        if (requested && requested!==view()) return;
        if (requested) rooms.length=1;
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
  const panoramaName = canvas.getAttribute("aria-label");
  plan.onclick = () => {
    map = !map;
    plan.textContent = map ? "View" : "Map";
    plan.setAttribute("aria-pressed", String(map));
    canvas.setAttribute("aria-label", map ? "Floor plan of the rotunda: six exhibit rooms around the aquarium pool, "+
      "with the garden gate to the east. Tap a room, the pool or the gate." : panoramaName);
    show();
  };
  step.onclick = () => move(0, !near);
  open.onclick = () => observe(exhibits[index].study);
  find(".gallery-nav button:first-child").onclick = () => move(-1, near);
  find(".gallery-nav button:last-child").onclick = () => move(1, near);
  dialog.onkeydown = event => {
    if (event.target===quality || walking || event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key;
    if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(key)) return;
    event.preventDefault();
    if (key === "ArrowUp" || key === "ArrowDown") move(0, key === "ArrowUp");
    else move(key === "ArrowLeft" ? -1 : 1, near);
    step.focus();
  };
  canvas.onpointerdown = event => {
    // A right or middle click is not a tap on the map or a drag of the view.
    if (!event.isPrimary || event.button !== 0) return;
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
      const within = box => Math.abs(px-box.x)<box.w/2 && Math.abs(py-box.y)<box.h/2;
      // Labels sit on top and open their space: the Aquarium label works like its pool.
      // The visitor stands above the gate panel and the inner ring, so a tap on it
      // selects the room it stands in rather than the garden, the pool or the centre.
      const room = () => move(Math.round(Math.atan2(x,-y)/turn)-index,true);
      if (within(layout.pool) && !walkButton.disabled) visit(6);
      else if (within(layout.figure)) room();
      else if (within(layout.gate) && !walkButton.disabled) visit(7);
      else if (d < .27 && !walkButton.disabled) visit(6);
      else if (d < .45) move(0);
      else if (d < 1.4) room();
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
  // Ambient sound is off until pressed. The audio context starts inside the
  // press itself, which every browser accepts as permission to play; the
  // generator loads on first use. Closing the museum silences it, and the
  // choice carries over when the museum opens again.
  const sound = find(".sound");
  let ambience, ambienceReady, context;
  const space = () => ({6:"aquarium",7:"garden"})[dialog.dataset.space] ?? "hall";
  const sounding = () => sound.getAttribute("aria-pressed") === "true";
  function listen() {
    if (!sounding()) return;
    if (ambience) return ambience.play(space());
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) {
      sound.setAttribute("aria-pressed","false");
      sound.disabled = true;
      return;
    }
    context ??= new Context();
    // Resuming can fail if the page is leaving; there is nothing to play then.
    if (!document.hidden) context.resume().catch(() => {});
    ambienceReady ??= import("./ambience.js?v=3b3c8b4156").then(({createAmbience}) => {
      ambience = createAmbience(context);
      if (sounding() && dialog.open) ambience.play(space());
    }).catch(() => {
      sound.setAttribute("aria-pressed","false");
      sound.disabled = true;
      context.close();
    });
  }
  // Before the generator has loaded there is nothing to fade, so the waiting context is suspended.
  function quiet() {
    if (ambience) ambience.stop();
    else if (context?.state === "running") context.suspend();
  }
  sound.onclick = () => {
    sound.setAttribute("aria-pressed",String(!sounding()));
    if (sounding()) listen();
    else quiet();
  };
  new MutationObserver(() => ambience?.scene(space())).observe(dialog,{attributes:true,attributeFilter:["data-space"]});
  dialog.addEventListener("close",quiet);
  return () => {
    show();
    listen();
  };
}
