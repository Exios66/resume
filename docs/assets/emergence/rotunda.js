// The guided hall: a panorama from its centre and one close-up per exhibit, all rendered from the
// walk's own scene (scripts/build/make-hall.cjs), so stepping into Free walk changes nothing but freedom.
import { spaces } from "./rooms.js?v=566418bcb8";
const turn = Math.PI / 3;
const radius = 5.4;

// Decoding and reading back a 4608×2304 bake held the main thread for 200–300 ms, which froze the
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
    if (!worker) {
      const source = URL.createObjectURL(new Blob(["(" + painter + ")();"], { type: "text/javascript" }));
      worker = new Worker(source);
      worker.source = source;
    }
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
      // The worker has read its source by its first answer.
      if (current.source) URL.revokeObjectURL(current.source);
      current.source = null;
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
      retireWorker();
      reject(new Error("worker failed"));
    };
    current.addEventListener("message", reply);
    current.addEventListener("error", fail);
    current.postMessage({ id, url });
  });
}

function retireWorker() {
  worker?.terminate();
  if (worker?.source) URL.revokeObjectURL(worker.source);
  worker = undefined;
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
    sheet.width=0;
    return { width: pixels.width, height: pixels.height, pixels: new Uint32Array(pixels.data.buffer) };
  }
}

// Project a rectilinear window into the equirectangular bake. Turning reads the nearest texel, which
// keeps up with a drag; once the view is still, fine blends the four around each point.
function room(ctx, source, yaw, focal, horizon, fine) {
  const { width, height } = ctx.canvas;
  const scale = source.width / (source.height===source.width ? Math.PI : 2*Math.PI);
  // A turn changes only longitude. Reuse the latitude rows and frame buffer.
  const key = [width,height,scale,focal,horizon].join("/");
  if (source.projection?.key !== key) {
    const frame = ctx.createImageData(width,height);
    const latitude = new Float32Array(width*height);
    const longitude = new Float32Array(width);
    for (let x=0; x<width; x++) {
      const dx=x+.5-width/2, depth=Math.hypot(dx,focal);
      longitude[x]=scale*Math.atan2(dx,focal)+source.width/2;
      for (let y=0; y<height; y++) {
        latitude[y*width+x]=scale*(Math.PI/2+Math.atan2(y+.5-horizon,depth));
      }
    }
    source.projection={key,frame,latitude,longitude,target:new Uint32Array(frame.data.buffer)};
  }
  const {frame,latitude,longitude,target}=source.projection, {pixels}=source, w=source.width, last=source.height-2;
  if (!fine) {
    const cols=Int32Array.from(longitude,lon => (Math.floor(lon+scale*yaw)%w+w)%w);
    for (let y=0,i=0;y<height;y++) for (let x=0;x<width;x++,i++) target[i]=pixels[(latitude[i]|0)*w+cols[x]];
  } else {
    // Blend two channels at a time in 8-bit fixed point.
    const left=new Int32Array(width), right=new Int32Array(width), part=new Int32Array(width);
    longitude.forEach((lon,x) => {
      const at=((lon+scale*yaw-.5)%w+w)%w, whole=Math.floor(at);
      left[x]=whole%w; right[x]=(whole+1)%w; part[x]=(at-whole)*256;
    });
    for (let y=0,i=0;y<height;y++) for (let x=0;x<width;x++,i++) {
      const at=Math.max(0,latitude[i]-.5), row=Math.min(last,at|0), v=Math.min(255,(at-row)*256|0), u=part[x], line=row*w;
      const a=pixels[line+left[x]], b=pixels[line+right[x]], c=pixels[line+w+left[x]], d=pixels[line+w+right[x]];
      const p=(256-u)*(256-v)>>8, q=u*(256-v)>>8, r=(256-u)*v>>8, s=256-p-q-r;
      const even=(a&0xff00ff)*p+(b&0xff00ff)*q+(c&0xff00ff)*r+(d&0xff00ff)*s;
      const odd=(a>>>8&0xff)*p+(b>>>8&0xff)*q+(c>>>8&0xff)*r+(d>>>8&0xff)*s;
      target[i]=(even>>>8&0xff00ff | odd&0xff00 | 0xff000000)>>>0;
    }
  }
  ctx.putImageData(frame, 0, 0);
}

// Each display is a round enamel dial on a transparent tile, engraved with its subject.
const tileSize = 768;
let dial;
function enamel() {
  if (dial) return dial;
  dial = document.createElement("canvas");
  dial.width = dial.height = tileSize;
  const pen = dial.getContext("2d"), c = tileSize/2;
  const ring = (r,width,style) => {
    pen.beginPath(); pen.arc(c,c,r,0,2*Math.PI);
    pen.lineWidth=width; pen.strokeStyle=style; pen.stroke();
  };
  const glass=pen.createRadialGradient(c,c*.8,c*.05,c,c,c*.86);
  glass.addColorStop(0,"#16305a"); glass.addColorStop(.6,"#0d1c3a"); glass.addColorStop(1,"#070f22");
  pen.beginPath(); pen.arc(c,c,c*.97,0,2*Math.PI); pen.fillStyle="#0a1224"; pen.fill();
  pen.beginPath(); pen.arc(c,c,c*.845,0,2*Math.PI); pen.fillStyle=glass; pen.fill();
  // A faint polar and square grid, clipped to the glass.
  pen.save(); pen.clip();
  pen.lineWidth=1.2; pen.strokeStyle="#8fb7e81c";
  for (let i=-4;i<=4;i++) {
    pen.beginPath(); pen.moveTo(c+i*72,0); pen.lineTo(c+i*72,tileSize); pen.moveTo(0,c+i*72); pen.lineTo(tileSize,c+i*72); pen.stroke();
  }
  for (let r=72;r<320;r+=72) ring(r,1.2,"#8fb7e826");
  pen.restore();
  // Brass catches the light from two sides, as a turned bezel does.
  const brass=pen.createConicGradient ? pen.createConicGradient(-.6,c,c) : pen.createLinearGradient(0,0,tileSize,tileSize);
  [[0,"#ffe9bd"],[.16,"#b9783a"],[.34,"#7d4a22"],[.5,"#ffdca0"],[.66,"#a5672f"],[.84,"#7d4a22"],[1,"#ffe9bd"]].forEach(([at,ink]) => brass.addColorStop(at,ink));
  ring(c*.965,c*.034,brass);
  ring(c*.852,c*.014,brass);
  pen.strokeStyle=brass;
  for (let i=0;i<120;i++) {
    const a=i*Math.PI/60, long=i%5===0;
    pen.lineWidth=long ? 5 : 2.4;
    pen.beginPath();
    pen.moveTo(c+c*(long ? .875 : .905)*Math.cos(a),c+c*(long ? .875 : .905)*Math.sin(a));
    pen.lineTo(c+c*.95*Math.cos(a),c+c*.95*Math.sin(a));
    pen.stroke();
  }
  return dial;
}
function tile(item, portrait) {
  const art = document.createElement("canvas");
  art.width = art.height = tileSize;
  const pen = art.getContext("2d");
  pen.drawImage(enamel(),0,0);
  const c = tileSize/2, gold = "#ffc572", ice = "#abfffa", white = "#fffad9";
  pen.lineCap = pen.lineJoin = "round";
  if (item.study != null) {
    // The run as one engraved line: the far side recedes, crossings brighten, each path has its colour.
    pen.globalCompositeOperation = "lighter";
    portrait(item.study).forEach((path, i) => {
      const run = path.slice(-4700), at = ([x,y]) => [c+472*x,c-472*y];
      for (let k=0;k<run.length-1;k+=6) {
        const near = run[k][2]+.5;
        pen.strokeStyle = i ? gold : near>.5 ? ice : "#4aa3f2";
        for (const [width,alpha] of [[9,.05],[2.3,.34+.42*near]]) {
          pen.lineWidth = width;
          pen.globalAlpha = alpha;
          pen.beginPath();
          for (let j=k;j<=Math.min(k+6,run.length-1);j++) pen.lineTo(...at(run[j]));
          pen.stroke();
        }
      }
    });
  } else if (item.slug === "aeroglobe") {
    const r=232, plate=pen.createImageData(2*r,2*r), light=[-.52,-.56,.64];
    for (let v=0;v<2*r;v++) for (let u=0;u<2*r;u++) {
      const x=(u+.5-r)/r, y=(v+.5-r)/r, rr=x*x+y*y;
      if (rr>1) continue;
      const z=Math.sqrt(1-rr), X=x*30, Y=y*30, Z=z*30;
      const height=Math.sin(X*.26+Y*.16)+Math.cos(Y*.34)+Math.sin(Z*.6+X*.21)+.22*Math.sin(X*.9+Z*.7)*Math.cos(Y*.8);
      const land=height>.64, day=Math.max(0,x*light[0]+y*light[1]+z*light[2]), rim=(1-z)**3;
      const [R,G,B]=land ? [86,186,134] : height>.44 ? [44,146,196] : [26,92,168];
      // Meridians and parallels every 30 degrees.
      const lon=Math.atan2(x,z)*6/Math.PI, lat=Math.asin(y)*6/Math.PI;
      const line=Math.min(Math.abs(lon-Math.round(lon))*Math.sqrt(1-y*y),Math.abs(lat-Math.round(lat)))<.022 ? 26 : 0;
      const shade=.16+1.02*day, i=4*(v*2*r+u);
      plate.data[i]=R*shade+line+90*rim; plate.data[i+1]=G*shade+line+170*rim; plate.data[i+2]=B*shade+line+200*rim;
      plate.data[i+3]=255*Math.min(1,(1-Math.sqrt(rr))*r);
    }
    const globe=document.createElement("canvas");
    globe.width=globe.height=2*r;
    globe.getContext("2d").putImageData(plate,0,0);
    const route=a => [c+304*Math.cos(a),c+104*Math.sin(a)-120*Math.cos(a)];
    const arc=(from,to,width,style) => {
      pen.beginPath();
      for (let a=from;a<=to;a+=.02) pen.lineTo(...route(a));
      pen.lineWidth=width; pen.strokeStyle=style; pen.stroke();
    };
    // The route passes behind the globe, then across its face to the aircraft.
    arc(3.3,5.6,5,"#ffc57270");
    pen.drawImage(globe,c-r,c-r);
    arc(-.62,3.3,9,gold);
    const [px,py]=route(-.62);
    pen.save();
    pen.translate(px,py);
    pen.rotate(-1.05);
    pen.fillStyle=white; pen.strokeStyle="#0b1730"; pen.lineWidth=5;
    pen.beginPath();
    for (const [x,y] of [[46,0],[38,-6],[14,-7],[-10,-44],[-22,-44],[-10,-7],[-30,-6],[-40,-20],[-48,-20],[-42,0],[-48,20],[-40,20],[-30,6],[-10,7],[-22,44],[-10,44],[14,7],[38,6]]) pen.lineTo(x,y);
    pen.closePath(); pen.stroke(); pen.fill();
    pen.restore();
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
    // Later cells are warmer: chaos first, then the highway.
    let order = 0;
    for (const key of cells) {
      const [a,b] = key.split(",").map(Number), late = ++order/cells.size;
      if (Math.hypot(a,b)>=39) continue;
      pen.fillStyle = late>.93 ? gold : late>.5 ? ice : "#6fd3e6";
      pen.fillRect(c+a*8+.5,c+b*8+.5,7,7);
    }
    pen.fillStyle = white;
    pen.beginPath(); pen.arc(c+x*8+4,c+y*8+4,10,0,2*Math.PI); pen.fill();
  } else {
    // Wave trains seen from above the pier, each crest hiding the one behind it.
    const span=y => Math.sqrt(Math.max(0,300*300-(y-c)**2));
    pen.save();
    pen.beginPath(); pen.arc(c,c,306,0,2*Math.PI); pen.clip();
    for (let row=0; row<15; row++) {
      const base=c+(row-7)*36+14, w=span(base)+60, swell=.5+row/14*.7;
      const height=x => swell*(38*Math.sin(x*.0205+row*.42)+19*Math.cos(row-x*.0125)+7*Math.sin(x*.05+row*2.1));
      pen.beginPath();
      for (let x=-w;x<=w;x+=5) pen.lineTo(c+x,base-height(x));
      pen.strokeStyle=row%4 ? "#abfffa" : gold;
      pen.globalAlpha=.4+.6*row/14;
      pen.lineWidth=2.4+row*.16;
      pen.save();
      pen.lineTo(c+w,base+90); pen.lineTo(c-w,base+90); pen.closePath();
      pen.globalAlpha=1; pen.fillStyle="hsl("+(214-row*1.6)+" 62% "+(11+row*1.1)+"%)"; pen.fill();
      pen.restore();
      pen.beginPath();
      for (let x=-w;x<=w;x+=5) pen.lineTo(c+x,base-height(x));
      pen.stroke();
    }
    pen.restore();
  }
  return art;
}

// The visitor on the plan: the night watch's owl, one square per pixel.
const owl = [
  " kk     kk ", " kbk   kbk ", " kbbkkkbbk ", " kbbbbbbbk ",
  "kbooobooobk", "kbokobokobk", "kbooogooobk", "kbbbbgbbbbk",
  "kblwlwlwlbk", "kblllwlllbk", "kbblwlwlbbk", " kbblllbbk ",
  "  kbbbbbk  ", "   kgkgk   "
];
const plumage = { k:"#0a1124", b:"#8a6547", l:"#e9d3a8", o:"#fff2c9", g:"#ffb347", w:"#b98d5f" };

// A walkable plan shares the first-person view's bay index and distance.
function floorPlan(ctx, tiles, index, near) {
  const { width, height } = ctx.canvas;
  const size = Math.min(width*.88, height*.57);
  const cx = width/2, cy = height*.43;
  const r = size*.38, brass = "#d7a968", unit = Math.min(width/375,height/800);
  const at = (radius,a) => [cx+radius*Math.sin(a),cy-radius*Math.cos(a)];
  const disc = (radius,style) => { ctx.beginPath(); ctx.arc(cx,cy,radius,0,2*Math.PI); ctx.fillStyle=style; ctx.fill(); };
  const ring = (radius,line,style) => { ctx.beginPath(); ctx.arc(cx,cy,radius,0,2*Math.PI); ctx.lineWidth=line; ctx.strokeStyle=style; ctx.stroke(); };
  // One sector of a ring, in turns from north.
  const sector = (inner,outer,from,to,style) => {
    ctx.beginPath();
    ctx.arc(cx,cy,outer,from-Math.PI/2,to-Math.PI/2);
    ctx.arc(cx,cy,inner,to-Math.PI/2,from-Math.PI/2,true);
    ctx.closePath(); ctx.fillStyle=style; ctx.fill();
  };
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const night = ctx.createRadialGradient(cx,cy,size*.1,cx,cy,Math.max(width,height)*.7);
  night.addColorStop(0,"#142544"); night.addColorStop(1,"#070b1a");
  ctx.fillStyle = night;
  ctx.fillRect(0,0,width,height);
  // Walls, then the paved ring, laid as the hall's own chequer.
  disc(size*.492,"#0a1326");
  for (let i=0; i<6; i++) sector(size*.23,size*.468,(i-.5)*turn+.05,(i+.5)*turn-.05,i===index ? "#1f4c5e" : "#173247");
  for (let ringIndex=0; ringIndex<3; ringIndex++) for (let k=0; k<24; k++) {
    if ((k+ringIndex)%2) continue;
    const step = size*.038, inner = size*.115+ringIndex*step;
    sector(inner,inner+step,k*Math.PI/12,(k+1)*Math.PI/12,"#1d3b55");
  }
  ring(size*.488,size*.007,brass);
  ring(size*.47,size*.0025,brass);
  ring(size*.23,size*.005,brass);
  ring(size*.113,size*.005,brass);
  // Twin columns stand between the bays.
  for (let i=0; i<6; i++) for (const side of [-.055,.055]) {
    const [x,y] = at(size*.432,(i+.5)*turn+side);
    ctx.beginPath(); ctx.arc(x,y,size*.0125,0,2*Math.PI); ctx.fillStyle="#c9bfb3"; ctx.fill();
    ctx.lineWidth=size*.004; ctx.strokeStyle="#0a1326"; ctx.stroke();
  }
  const dx = Math.sin(index*turn), dy = -Math.cos(index*turn);
  // The walk to the chosen exhibit, one stud a pace.
  for (let i=size*.13; i<r*.68; i+=size*.022) {
    ctx.beginPath(); ctx.arc(cx+dx*i,cy+dy*i,size*.0042,0,2*Math.PI); ctx.fillStyle="#ffe3a0"; ctx.fill();
  }
  tiles.forEach((tile,i) => {
    const [x,y] = at(r,i*turn), side = size*(i === index ? .25 : .19);
    if (i === index) {
      const glow = ctx.createRadialGradient(x,y,side*.4,x,y,side*.78);
      glow.addColorStop(0,"#ffd68a88"); glow.addColorStop(1,"#ffd68a00");
      ctx.fillStyle = glow;
      ctx.fillRect(x-side,y-side,2*side,2*side);
    }
    ctx.drawImage(tile,x-side/2,y-side/2,side,side);
  });
  // The central pool opens the ocean tank from the floor plan.
  const water = ctx.createRadialGradient(cx,cy-size*.03,size*.01,cx,cy,size*.1);
  water.addColorStop(0,"#2aa3c4"); water.addColorStop(1,"#0b3d5c");
  disc(size*.1,water);
  ctx.lineCap = ctx.lineJoin = "round";
  for (let j=-1; j<=1; j++) {
    ctx.beginPath();
    for (let x=-.055; x<=.055; x+=.0025) ctx.lineTo(cx+size*x,cy+size*(.034*j+.008*Math.sin(x*92+j)));
    ctx.strokeStyle = j ? "#9fe6f2a0" : "#d6fbff";
    ctx.lineWidth = size*.0065;
    ctx.stroke();
  }
  const scale = Math.max(1,Math.round(size/105));
  const distance = near ? r*.55 : -r*.48;
  const vx = Math.round(cx+distance*dx), vy = Math.round(cy+distance*dy);
  // Label each stop and put the garden gate inside the plan, apart from
  // the central aquarium. Keep hit testing in drawing-buffer coordinates.
  const font=Math.round(Math.min(18*unit,size*.039));
  ctx.textAlign="center";
  ctx.font="600 "+font+"px "+getComputedStyle(ctx.canvas).fontFamily;
  function tag(text,x,y,color) {
    ctx.lineWidth=Math.max(3,font*.26);
    ctx.strokeStyle="#0a1326";
    ctx.strokeText(text,x,y);
    ctx.fillStyle=color;
    ctx.fillText(text,x,y);
  }
  const gate={x:cx+r*.65,y:cy,w:size*.29,h:size*.13};
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(gate.x-gate.w/2,gate.y-gate.h/2,gate.w,gate.h,size*.022);
  else ctx.rect(gate.x-gate.w/2,gate.y-gate.h/2,gate.w,gate.h);
  const lawn=ctx.createLinearGradient(0,gate.y-gate.h/2,0,gate.y+gate.h/2);
  lawn.addColorStop(0,"#1f6350"); lawn.addColorStop(1,"#0f3a34");
  ctx.fillStyle=lawn; ctx.fill();
  ctx.lineWidth=size*.004; ctx.strokeStyle="#7fd0ac"; ctx.stroke();
  // The visitor stands on the plan above the gate panel, under the text labels.
  owl.forEach((row,j) => [...row].forEach((pixel,i) => {
    if (pixel === " ") return;
    ctx.fillStyle = plumage[pixel];
    ctx.fillRect(vx+(i-5)*scale,vy+(j-7)*scale,scale,scale);
  }));
  tiles.forEach((_,i)=>{
    const above=i===1 || i===5;
    const offset=(i===index?.161:.127)*(above?-1:1);
    const [x,y]=at(r,i*turn);
    tag(spaces[i][0],x,y+size*offset,i===index?"#ffe2a0":"#e0eeff");
  });
  tag("✿ Garden",gate.x,gate.y+size*.014,"#ffd5e2");
  const pool={x:cx,y:cy+size*.136-font*.35,w:ctx.measureText("Aquarium").width+font,h:font*1.6};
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
  let index = 0, near = false, yaw = 0, drag, turning = false;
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
      const { createWalk } = await import("./walk.js?v=bc346666f6");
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
    // Close-ups are quick to fetch again. The 3D rooms and the panorama are not, so they wait a
    // minute in case the visitor comes back, and then everything goes: GPU, worker and pixels.
    rooms.length = Math.min(rooms.length,1);
    canvas.width = canvas.height = 1;
    clearTimeout(resting);
    resting = setTimeout(() => {
      walk?.dispose();
      walk = undefined;
      // A stopped worker answers nobody, so forget what was asked of it too.
      rooms.length = pending.length = 0;
      rested = true;
      retireWorker();
    },60000);
  });
  // rested: that minute has passed and nothing is held.
  let resting, rested = false;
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
    const still = drag == null && !turning;
    room(ctx, rooms[view()], near ? 0 : index*turn+yaw, f, horizon, still);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = still ? "high" : "low";
    exhibits.forEach((_, i) => {
      const a = (i-index)*turn;
      const x = radius*Math.sin(a), y = radius*Math.cos(a)-(near ? 2.9 : 0);
      const depth = y*Math.cos(yaw)+x*Math.sin(yaw);
      if (depth < .5) return;
      const size = 1.87*f/depth;
      const center = w/2 + f*(x*Math.cos(yaw)-y*Math.sin(yaw))/depth;
      targets.push({ i, center, y: horizon-.485*f/depth, radius: size/2 });
      ctx.drawImage(tiles[i], center-size/2, horizon-1.42*f/depth, size, size);
    });
  }
  function show() {
    cancelAnimationFrame(animation);
    turning = false;
    yaw = 0;
    const item = exhibits[index];
    enter.hidden = false;
    find(".ordinal").textContent = (index+1)+" of "+exhibits.length;
    find(".collection").textContent = spaces[index][0];
    find("strong").textContent = item.title;
    find(".caption").textContent = near ? item.caption : "Drag to turn · Tap an artifact to approach";
    step.textContent = near ? "Back" : "Inspect";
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
      const job = pending[requested] = panorama(near ? "plinth"+(index || "") : "atrium").then(source => {
        // The museum may have closed meanwhile. Then only the hall is kept, and only until the minute is up.
        if (rested || requested && !dialog.open) return;
        // Release other close-ups, especially their UHD projection buffers.
        if (requested && requested!==view()) return;
        if (requested) rooms.length=1;
        rooms[requested] = source;
        if (!walking && !map && requested === view()) show();
      }).catch(() => {
        if (!walking && !map && requested === view()) find(".caption").textContent = "View unavailable. Use the buttons to explore.";
      }).finally(() => { if (pending[requested]===job) pending[requested] = null; });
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
        turning = t < 1;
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
    turning = false;
    canvas.setPointerCapture(event.pointerId);
    drag = event.clientX;
  };
  canvas.onpointermove = event => {
    if (drag == null) point(event);
    if (drag == null || !event.isPrimary || map || near) return;
    yaw = Math.max(-turn, Math.min(turn, (drag-event.clientX)/canvas.clientWidth*2));
    paint();
  };
  // A mouse shows what it can open: an exhibit in the hall, or a stop on the plan.
  function point(event) {
    if (event.pointerType !== "mouse") return;
    const px = event.offsetX*canvas.width/canvas.clientWidth, py = event.offsetY*canvas.height/canvas.clientHeight;
    const hit = map ? layout && Math.hypot(px-layout.cx,py-layout.cy) < layout.r*1.4
      : targets.some(t => Math.hypot(t.center-px,t.y-py) <= t.radius && (!near || t.i === index));
    canvas.classList.toggle("can-open",!!hit);
  }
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
    clearTimeout(resting);
    rested = false;
    show();
    listen();
  };
}
