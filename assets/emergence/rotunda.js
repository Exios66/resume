// The guided hall: a panorama from its centre and one close-up per exhibit, all rendered from the
// walk's own scene (scripts/build/make-hall.cjs), so stepping into Free walk changes nothing but freedom.
import { spaces, routes } from "./rooms.js";
import { floorPlan } from "./floor-plan.js";
import { bays, tour, isGallery, swing, entrance } from "./bays.js";
import { kinds } from "./mailroom.js";
import { captions, welcome } from "./exhibits.js";
import { createReader } from "./reader.js";
import { lectern } from "./lectern.js";
import { lift as cage } from "./lift.js";
const turn = Math.PI / 3;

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
// The middle of a dial, and the inks its exhibit is engraved in.
const c = tileSize/2, gold = "#ffc572", ice = "#abfffa", white = "#fffad9", night = "#0b1730";

// The run as one engraved line: the far side recedes, crossings brighten, each path has its colour.
function engraveRun(pen, paths) {
  pen.globalCompositeOperation = "lighter";
  paths.forEach((path, i) => {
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
}

// A globe of radius r, with its land, its lit side and a line every 30 degrees.
function globeOf(pen, r) {
  const plate=pen.createImageData(2*r,2*r), light=[-.52,-.56,.64];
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
  return globe;
}

function engraveGlobe(pen) {
  const r=232, globe=globeOf(pen,r);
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
  pen.fillStyle=white; pen.strokeStyle=night; pen.lineWidth=5;
  pen.beginPath();
  for (const [x,y] of [[46,0],[38,-6],[14,-7],[-10,-44],[-22,-44],[-10,-7],[-30,-6],[-40,-20],[-48,-20],[-42,0],[-48,20],[-40,20],[-30,6],[-10,7],[-22,44],[-10,44],[14,7],[38,6]]) pen.lineTo(x,y);
  pen.closePath(); pen.stroke(); pen.fill();
  pen.restore();
}

function engraveAnt(pen) {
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
}

// Where the mailroom's pigeonholes stand, u of the way round their wall and v rows up from its foot.
const cols = 33, rows = 8, foot = (u,v) => { const a = (u-.5)*2.05; return [c+(306-v*21)*Math.sin(a),c+(306-v*21)*Math.cos(a)-8]; };

// Each kind takes its share of the holes, in its own colour. Returns where along the wall each kind's holes are.
function pigeonholes(pen) {
  const inks = ["#8fefff","#ffbd61","#ff6bad","#4fd3a0","#b79bff"], shares = kinds.map(([,n]) => n), all = shares.reduce((a,b) => a+b);
  let k = 0, sum = shares[0];
  const middles = shares.map(() => []);
  for (let i=0;i<cols;i++) {
    while ((i+.5)/cols*all > sum) sum += shares[++k];
    middles[k].push((i+.5)/cols);
    for (let j=0;j<rows;j++) {
      const [x,y] = foot((i+.5)/cols,j), seed = Math.sin(i*12.9+j*78.2)*43758.5, own = seed-Math.floor(seed);
      pen.save();
      pen.translate(x,y);
      pen.rotate(-((i+.5)/cols-.5)*2.05);
      pen.globalAlpha = .34+.6*own*own; pen.fillStyle = inks[k];
      pen.fillRect(-7.2,-7.2,14.4,14.4);
      pen.restore();
    }
  }
  pen.globalAlpha = 1;
  return middles;
}

const line = (pen,draw,width,style) => { pen.beginPath(); draw(); pen.lineWidth = width; pen.strokeStyle = style; pen.stroke(); };

function envelope(pen, x, y, tilt) {
  pen.save();
  pen.translate(x,y); pen.rotate(tilt);
  pen.fillStyle = white; pen.strokeStyle = night; pen.lineWidth = 5;
  pen.beginPath(); pen.rect(-34,-22,68,44); pen.stroke(); pen.fill();
  pen.lineWidth = 3.5; pen.beginPath(); pen.moveTo(-32,-20); pen.lineTo(0,4); pen.lineTo(32,-20); pen.stroke();
  pen.restore();
}

// The sorting tree over its pigeonholes: one letter's path in white, the gate in rose, each kind in its colour.
function engraveMailroom(pen) {
  const middles = pigeonholes(pen), gx = c, gy = c-128;
  line(pen,() => { pen.moveTo(c,c-318); pen.lineTo(gx,gy-46); },5,gold);
  const branch = m => { const u = m[(m.length-1)>>1] ?? .5, [x,y] = foot(u,rows+.6); pen.moveTo(gx,gy+30); pen.bezierCurveTo(gx+(x-gx)*.35,gy-(Math.abs(x-gx)>60 ? 34 : -40),x,y-150,x,y); };
  middles.forEach((m,i) => { line(pen,() => branch(m),13,night); line(pen,() => branch(m),5.5,i===3 ? white : gold); });
  line(pen,() => pen.ellipse(gx,gy,84,20,0,0,2*Math.PI),4,gold);
  const gem = (r,style) => { pen.beginPath(); pen.moveTo(gx,gy-r*1.35); pen.lineTo(gx+r,gy); pen.lineTo(gx,gy+r*1.35); pen.lineTo(gx-r,gy); pen.closePath(); pen.fillStyle = style; pen.fill(); };
  gem(43,night); gem(36,"#ff6bad"); gem(17,"#ffd0e4");
  for (const [x,y,tilt] of [[c,c-248,.12],[c+118,c-92,.5]]) envelope(pen,x,y,tilt);
}

// Wave trains seen from above the pier, each crest hiding the one behind it.
function engraveWaves(pen) {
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

const engravers = { aeroglobe:engraveGlobe, "langtons-ant":engraveAnt, "digital-mailroom":engraveMailroom, "wave-laboratory":engraveWaves };
function tile(item, portrait) {
  const art = document.createElement("canvas");
  art.width = art.height = tileSize;
  const pen = art.getContext("2d");
  pen.drawImage(enamel(),0,0);
  pen.lineCap = pen.lineJoin = "round";
  if (item.study != null) engraveRun(pen,portrait(item.study));
  else engravers[item.slug](pen);
  return art;
}

// Other names a visitor may know a place by, for the museum's computers.
const wordsFor = { "-1":["hall","atrium"], 0:["lorenz","eternal return"], 1:["aeroglobe","airport","planes"], 2:["neuron","hindmarsh rose"],
  3:["wave laboratory","ship","pier"], 4:["rossler"], 5:["ant"], 6:["reef","fish","jellies","whale"], 7:["koi pond","tea pavilion","lily pools"], 8:["post office","mail"], 9:["pool","baths"],
  10:["upstairs","balcony","lift","elevator","second floor","minds and machines"], 11:["neuron atlas","stars","dome","sky"], 12:["psychometric digital twin","mirror","glass","figure","survey"],
  13:["downstairs","basement","cellar","loss ledger","telematics","car","llm island","town","mandalay bay","casino","slot machine","vegas","under construction"],
  [entrance]:["outside","entrance","forecourt","facade","front door","steps"] };
const sorts = { 9:"Somewhere to rest", 10:"Upstairs", 11:"The Neuron Atlas", 12:"The Psychometric Digital Twin", 13:"Being built", [entrance]:"The entrance" };
// What the button that leaves says, by where the visitor is.
const wayOut = space => space===entrance ? "Hall →" : space===11 || space===12 ? "← Gallery" : space>=0 ? "← Hall" : "End walk";

export function createGallery(dialog, models, portrait, observe) {
  const find = selector => dialog.querySelector(selector);
  const canvas = find("canvas");
  const ctx = canvas.getContext("2d");
  const step = find(".approach"), link = find("a"), open = find(".observe");
  const study = i => ({ ...models.studies[i], study: i });
  const exhibits = [
    study(1), { slug: "aeroglobe", title: "AeroGlobe" }, study(0), { slug: "wave-laboratory", title: "Wave Laboratory" },
    study(2), { slug: "langtons-ant", title: "Langton’s Ant" }, { slug: "digital-mailroom", title: "Digital Mailroom" }
  ].map((item, i) => ({ ...item, caption: captions[i] }));
  // The map names the projects under their rooms. A study is already known by its room.
  const projects = exhibits.map(({ slug, title }) => slug && title);
  const tiles = exhibits.map(item => tile(item, portrait));
  const rooms = [], pending = [];
  // outside: the visitor has not gone in yet, and stands before the museum. Its front is a picture until the walk is ready.
  let outside = false;
  const front = exhibits.length+1, view = () => outside ? front : near ? index+1 : 0;
  const plan = find(".plan");
  let map = false, layout;
  const targets = [];
  const reduced = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
  let animation;
  // settled: the visitor has moved, so the hall speaks of its exhibits and no longer of itself.
  let settled = false;
  let index = 0, near = false, yaw = 0, drag, turning = false;
  const walkButton = find(".walk");
  const enter = find(".enter-room"), descend = find(".descend");
  let walk, walking = false, target, loading;
  // The view being left stays up as a picture and moves with the visitor: toward the exhibit on the way in,
  // away from it on the way back. Both are moved by the compositor, so a close-up still arriving never stalls them.
  // The picture is on the page only while it moves.
  let cover = null;
  const moves = [];
  const glide = (node, frames, duration, options) => {
    const move = node.animate(frames,{ duration, easing:"cubic-bezier(.45,0,.15,1)", ...options });
    moves.push(move);
    return move;
  };
  let parting = false;
  function lift() {
    if (cover) {
      cover.width = cover.height = 1;
      cover.remove();
    }
    cover = null;
    parting = false;
  }
  function drop() {
    for (const move of moves.splice(0)) move.cancel();
    lift();
  }
  // Where the chosen dial stands in its close-up, in the drawing buffer.
  const closeUp = (i = index) => {
    const w = canvas.width, h = canvas.height, f = Math.min(w*.78,h*.66), { r, stand, z, size } = bays[i];
    return { center:w/2, y:h*.43-(z-1.8)*f/(r-stand), radius:size*f/(r-stand)/2 };
  };
  // Maps one dial onto another, as a CSS transform about the top left corner.
  const onto = (from, to) => {
    const css = canvas.clientWidth/canvas.width, k = to.radius/from.radius;
    return "translate("+(to.center-k*from.center)*css+"px,"+(to.y-k*from.y)*css+"px) scale("+k+")";
  };
  // Take the picture before the view changes. toward: the dial being approached, if any.
  function carry(toward, to) {
    drop();
    if (reduced.matches || walking || !dialog.open || canvas.width < 2 || !map && !rooms[view()]) return;
    cover = document.createElement("canvas");
    cover.className = "carried";
    cover.setAttribute("aria-hidden","true");
    cover.width = canvas.width;
    cover.height = canvas.height;
    cover.getContext("2d").drawImage(canvas,0,0);
    canvas.after(cover);
    if (toward) glide(cover,[{ transform:"none" },{ transform:onto(toward,closeUp(to)) }],560,{ fill:"forwards" });
  }
  // The new view is painted: let it through, once an approach has all but arrived.
  function reveal(away) {
    if (!cover || parting) return;
    if (away) glide(canvas,[{ transform:onto(away,closeUp()) },{ transform:"none" }],560);
    const wait = away ? 0 : Math.max(0,360-(moves[0]?.currentTime ?? 360));
    parting = true;
    glide(cover,[{ opacity:1 },{ opacity:0 }],240,{ delay:wait, fill:"both", easing:"ease-out" }).finished.then(lift,() => {});
  }
  // On a device without 3D the rooms stay shut, so the map does not offer them.
  const guided = "3D unavailable. Explore with the map or arrows.";
  let flat = false;
  function setLoading(value) {
    enter.disabled = value && !outside;
    for (const button of [walkButton,find(".aquarium"),find(".garden"),find(".waves"),find(".upstairs"),find(".below")]) button.disabled = value;
  }
  // The placard at the lift, on either floor, and at the doors upstairs.
  function atLift(floor) {
    enter.hidden = false;
    descend.hidden = floor>=0;
    enter.textContent = floor===10 ? "Go down" : "Go up";
    descend.textContent = "Go down";
    if (floor<0) say("The lift","Up or down","Up to minds and machines: the gallery, the planetarium and the hall of mirrors. Down to the lower level, where four new halls are being built.");
    else say("The lift",floor===13 ? "Up to the hall" : "Down to the hall","Back to the rotunda and its rooms.");
  }
  // The lift is offered from wherever one stands on its three floors, unless something nearer has the buttons.
  function callLift(floor) {
    dialog.classList.add("calling");
    enter.hidden = false;
    descend.hidden = floor>=0;
    enter.textContent = floor===10 ? "Take the lift down" : "Take the lift up";
    descend.textContent = "Take the lift down";
  }
  // What stands behind one of the barriers on the lower level.
  let siteAt;
  async function atSite(k) {
    siteAt ??= import("./undercroft.js");
    const { sites } = await siteAt;
    if (target !== "site "+k) return;
    const { slug, sort, name, note } = sites[k];
    link.hidden = false;
    link.href = "projects/"+slug+".html";
    link.dataset.title = name;
    say(sort,name,note);
  }
  // The rooms that open off the gallery upstairs: the case study each belongs to, and what is said of it at its door.
  const studies = {
    11:{ href:"projects/neuron-atlas.html", title:"Neuron Atlas", note:"Neuron Atlas maps 8,192 neurons as stars. Step inside to steer a story and compare a random push." },
    12:{ href:"projects/psychometric-digital-twin.html", title:"The Psychometric Digital Twin", note:"Two machines guessed how nervous 241 people feel when they speak. See how good a likeness each one made." }
  };
  const beyond = target => typeof target==="string" && target.startsWith("door ") ? Number(target.slice(5)) : null;
  function atDoor(room) {
    enter.hidden = link.hidden = false;
    enter.textContent = "Enter room";
    link.href = studies[room].href;
    say(sorts[room],spaces[room][0],studies[room].note);
  }
  function say(collection, name, caption) {
    find(".ordinal").textContent = "";
    find(".collection").textContent = collection;
    find("strong").textContent = name;
    find(".caption").textContent = caption;
  }
  // again: the placard has said something else meanwhile.
  function updateWalk(i, again) {
    if (target === i && !again) return;
    target = i;
    const held = document.activeElement;
    beside(i);
    // A browser takes the focus from a button as soon as it is hidden, even if it is shown again at once. It gets it back, and where
    // the button for what one has turned away from is gone, the keys go on working from the one that is always there.
    if (dialog.contains(held) && (held.hidden || document.activeElement !== held)) (held.hidden ? walkButton : held).focus({ preventScroll:true });
  }
  // The placard and its buttons, for what the visitor stands before.
  function beside(i) {
    const floor = Number(dialog.dataset.space), upstairs = floor === 10;
    descend.hidden = true;
    dialog.classList.remove("calling");
    if (upstairs || floor === 13) enter.hidden = link.hidden = true;
    if (i === "lift") {
      open.hidden = link.hidden = true;
      atLift(floor);
    } else if (String(i).startsWith("site ")) atSite(Number(i.slice(5)));
    else if (beyond(i)) atDoor(beyond(i));
    else if (upstairs || floor === 13) {
      callLift(floor);
      say(sorts[floor],...spaces[floor]);
    }
    else if (i >= 0) {
      index = i;
      near = true;
      show();
    } else if (i === "book") {
      open.hidden = link.hidden = true;
      enter.hidden = false;
      enter.textContent = "Open the book";
      find(".ordinal").textContent = "";
      find(".collection").textContent = "The Rotunda";
      find("strong").textContent = "Guest book";
      find(".caption").textContent = "Read who has been here, and leave your own name.";
    } else {
      open.hidden = link.hidden = true;
      callLift(floor);
      find(".ordinal").textContent = "";
      find(".collection").textContent = "The Rotunda";
      find("strong").textContent = "Free walk";
      find(".caption").textContent = matchMedia("(pointer: coarse)").matches
        ? "Tap the floor or an exhibit to walk there. Drag to look around."
        : "Click the floor or an exhibit to walk there. Drag to look, or use the arrow keys and WASD.";
    }
  }
  function leaveWalk() {
    if (!walking) return;
    walking = false;
    if (+dialog.dataset.space === entrance) { outside = false; dialog.classList.remove("outside"); enter.disabled = flat; }
    walk.exit();
    // The computer's screen belongs to the room it stands in.
    document.querySelector(":is(.terminal,.lab,.review)[open]")?.close();
    canvas.hidden = false;
    dialog.classList.remove("walking","in-room","living","calling");
    delete dialog.dataset.space;
    descend.hidden = true;
    walkButton.setAttribute("aria-pressed","false");
    walkButton.textContent = "Free walk";
    show();
    // Step back out of the room into the hall.
    if (dialog.open && !reduced.matches) glide(canvas,[{ opacity:0, transform:"translate(-3.5%,-3.5%) scale(1.07)" },{ opacity:1, transform:"none" }],460);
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
      } else if (was || loading) find(".caption").textContent = "The 3D view was interrupted. Choose a room to reopen it.";
      return;
    }
    // A download that failed may work the next time. A device without 3D will not grow it.
    const again = reason === "download";
    setLoading(!again);
    walkButton.textContent = again ? "Free walk" : "Walk offline";
    flat = !again;
    find(".caption").textContent = again ? "The 3D rooms did not load. Check the connection, then choose a room to try again." : guided;
  }
  // What a visitor opens to read while a room is on its way comes first. The room waits until it is put away.
  async function read() {
    for (let panel; (panel = document.querySelector("dialog.reader[open], dialog.book[open]"));) {
      await new Promise(resolve => panel.addEventListener("close",resolve,{ once:true }));
    }
  }
  // Through the dial into its room, or into the dark for the galleries further off.
  function through(destination) {
    const dial = destination>=0 && !isGallery(destination) && !map && targets.find(t => t.i === index);
    const door = dial && { ...closeUp(), radius:closeUp().radius*1.7, y:canvas.height*.46 };
    return glide(canvas,[{ opacity:1, transform:"none" },{ opacity:0, transform:door ? onto(dial,door) : "translate(-6%,-6%) scale(1.12)" }],380,
      { fill:"forwards", easing:"cubic-bezier(.5,0,.9,.6)" }).finished.catch(() => {});
  }
  const been = new Set();
  // How many times a room or the hall has been entered on foot, which tells one visit from the next.
  let arrivals = 0;
  // The dialog as it is on foot: in a room (0 and up), or free in the hall (-1).
  function arrive(destination) {
    walking = true;
    settled ||= destination !== entrance;
    arrivals++;
    target = undefined;
    canvas.hidden = true;
    drop();
    dialog.classList.add("walking");
    dialog.classList.remove("calling");
    dialog.classList.toggle("in-room",destination>=0);
    dialog.classList.toggle("living",isGallery(destination));
    dialog.dataset.space = String(destination);
    walkButton.setAttribute("aria-pressed","true");
    walkButton.textContent = wayOut(destination);
    if (destination<0) return;
    // The gallery and the lower level count once the lift has got there.
    if (destination!==10 && destination!==13 && destination!==entrance) been.add(destination);
    const gallery = isGallery(destination);
    enter.hidden = destination!==entrance;
    dialog.classList.toggle("outside",!enter.hidden);
    if (!enter.hidden) enter.textContent = entering;
    descend.hidden = true;
    open.hidden = gallery || !!exhibits[index].slug;
    link.hidden = !studies[destination] && (gallery || !exhibits[index].slug);
    if (studies[destination]) link.href = studies[destination].href;
    say(sorts[destination] ?? (gallery ? "Living collections" : exhibits[index].title),...spaces[destination]);
  }
  // Out of the room the visitor is in: from a room upstairs to the gallery it opens off, and from anywhere else to the hall.
  function back() {
    if (!studies[dialog.dataset.space]) return leaveWalk();
    arrive(10);
    been.add(10);
    walk.backUpstairs();
  }
  // --- Before the museum ---
  const entering = "Enter the museum";
  // In from outside, when the walk is not there yet or cannot be: on to the hall.
  function goIn() {
    if (!outside || walking) return;
    const door = { center:canvas.width/2, y:canvas.height*.50, radius:canvas.height*.05 };
    carry();
    if (cover) glide(cover,[{ transform:"none", opacity:1 },{ transform:onto(door,{ ...door, radius:door.radius*3.2 }), opacity:0 }],620,{ fill:"forwards" });
    goneIn();
    show();
  }
  // Out before the museum again.
  function goOut() {
    leaveWalk();
    // A room on its way is called off. What has come of the 3D view is kept.
    if (loading && !loading.outside) {
      loading.abort();
      loading = null;
      setLoading(false);
      walkButton.textContent = "Free walk";
    }
    drop();
    outside = true;
    near = false;
    if (map) { map = false; plan.textContent = "Map"; plan.setAttribute("aria-pressed","false"); canvas.setAttribute("aria-label",panoramaName); }
    show();
  }
  // The visitor is no longer outside: the court no longer opens by itself.
  function goneIn() {
    if (!outside) return;
    outside = false;
    dialog.classList.remove("outside");
    if (loading?.outside) { loading.abort(); loading = null; }
    enter.disabled = flat || !!loading;
  }
  // The picture gives way to the court itself, which starts from the same view. The focus stays where it was.
  function becomeCourt() {
    const held = dialog.contains(document.activeElement) && document.activeElement;
    const copy = !reduced.matches && rooms[front] && Object.assign(document.createElement("canvas"),{ className:"carried", width:canvas.width, height:canvas.height });
    copy?.getContext?.("2d").drawImage(canvas,0,0);
    arrive(entrance);
    if (copy) {
      copy.setAttribute("aria-hidden","true");
      canvas.after(cover = copy);
      glide(copy,[{ opacity:1 },{ opacity:0 }],900,{ fill:"forwards" }).finished.then(() => { if (cover === copy) drop(); },() => {});
    }
    // What the court has no use for, the map for one, has gone by now and can hold no focus.
    if (held && held !== walkButton) (held.getClientRects().length ? held : enter).focus({ preventScroll:true });
  }
  // The picture stays, and the way in with it. A device without 3D has nothing to try again.
  function noCourt(error) {
    console.warn("Unable to open the 3D entrance",error);
    const said = find(".caption").textContent;
    if (!walk) unavailable(error.again && "download");
    if (!outside) return;
    find(".caption").textContent = flat ? said : "The entrance did not open in 3D. Check the connection and try again, or go in from here.";
    step.textContent = "Try again";
    step.hidden = flat;
  }
  // The 3D view on its way, of which there is one at a time. Whoever goes in, or to a room, before the court is there keeps
  // what has come so far. Only closing the museum stops it.
  let making;
  function build(createWalk) {
    if (making) return making.view;
    const stop = new AbortController(), own = making = { stop };
    own.view = createWalk(dialog,tiles,updateWalk,unavailable,portrait,stop.signal,models.studies)
      // Kept from here on, so closing the museum lets go of it like any other.
      .then(ready => walk = ready).finally(() => { if (making === own) making = null; });
    return own.view;
  }
  // The court comes by itself while its picture is up. Whoever saves data, or has no 3D, keeps the picture.
  async function goOutside() {
    if (loading || flat || walkButton.disabled || navigator.connection?.saveData) return;
    const request = loading = Object.assign(new AbortController(),{ outside:true }), gone = () => request.signal.aborted || !dialog.open || !outside || walking;
    try {
      const { createWalk } = await import("./walk.js").catch(error => { throw Object.assign(error,{ again:true }); });
      if (gone()) return;
      const ready = walk || await build(createWalk);
      if (gone()) return;
      await ready.prepare(entrance);
      await read();
      if (gone() || walk !== ready) return;
      loading = null;
      becomeCourt();
      walk.enter(index,false,entrance);
    } catch (error) {
      if (!request.signal.aborted) noCourt(error);
    } finally {
      if (loading === request) loading = null;
    }
  }
  // The museum's front, as the visitor finds it.
  function atFront() {
    dialog.classList.add("outside");
    say(sorts[entrance],...spaces[entrance]);
    step.hidden = open.hidden = link.hidden = true;
    enter.hidden = enter.disabled = false;
    enter.textContent = entering;
  }
  async function visit(destination) {
    if (loading?.outside) { loading.abort(); loading = null; }
    if (loading || walkButton.disabled) return;
    goneIn();
    const request = new AbortController(), pressed = document.activeElement;
    loading = request;
    setLoading(true);
    const selected = index;
    walkButton.textContent = "Loading…";
    // The pressed button was switched off meanwhile, which leaves the keyboard nowhere.
    const refocus = () => {
      if (dialog.open && document.activeElement === document.body) (pressed.disabled ? find(".plan") : pressed).focus();
    };
    // The museum closed, or the view was lost, while something was being read: the buttons work again.
    const stay = () => {
      drop();
      if (loading !== request) return;
      setLoading(false);
      walkButton.textContent = walking ? wayOut(Number(dialog.dataset.space)) : "Free walk";
      refocus();
    };
    try {
      const { createWalk } = await import("./walk.js").catch(error => { throw Object.assign(error,{ again:true }); });
      if (request.signal.aborted) return;
      const ready = walk || await build(createWalk);
      const gone = () => request.signal.aborted || !dialog.open || walk !== ready;
      const furnished = await ready.prepare(destination).then(() => true,error => { console.warn("Unable to take the lift",error); });
      if (!gone() && !furnished) {
        stay();
        find(".caption").textContent = (destination===13 ? "The lower level" : "Upstairs")+" did not load. Check the connection, then try again.";
        return;
      }
      await read();
      if (gone()) return stay();
      const choose = () => {
        if (destination < 0 || isGallery(destination)) return;
        index = selected;
        show();
      };
      choose();
      cancelAnimationFrame(animation);
      drop();
      if (!walking && !reduced.matches) {
        await through(destination);
        await read();
        if (gone()) return stay();
        choose();
      }
      arrive(destination);
      setLoading(false);
      walkButton.focus();
      walk.enter(index,near,destination);
    } catch (error) {
      if (!request.signal.aborted) {
        console.warn("Unable to open the 3D galleries",error);
        unavailable(error.again && "download");
        refocus();
      }
    } finally {
      if (loading === request) loading = null;
    }
  }
  walkButton.onclick = () => walking ? back() : visit(-1);
  enter.onclick = () => {
    if (outside && !walking) return goIn();
    if (+dialog.dataset.space === entrance) return walk.goInside();
    if (!walking) return visit(bays[index].room);
    if (target === "book") book.click();
    else if (target === "lift" || dialog.classList.contains("calling")) walk.takeLift();
    else visit(beyond(target) ?? bays[index].room);
  };
  find(".forecourt").onclick = () => { goOut(); enter.focus({ preventScroll:true }); };
  find(".aquarium").onclick = () => visit(6);
  find(".garden").onclick = () => visit(7);
  find(".waves").onclick = () => visit(9);
  find(".upstairs").onclick = () => visit(10);
  find(".below").onclick = () => visit(13);
  descend.onclick = () => walk.takeLift(true);
  // The close event arrives a task after close(), and the museum can be open again by then. So whichever
  // comes first, the event or the next visit, puts the last one away, and only once.
  let away = true;
  dialog.addEventListener("close",() => { if (!dialog.open) putAway(); });
  function putAway() {
    if (away) return;
    away = true;
    bare(false);
    quiet();
    if (loading) {
      loading.abort();
      loading = null;
      setLoading(false);
      walkButton.textContent = "Free walk";
    }
    making?.stop.abort();
    making = null;
    leaveWalk();
    drop();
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
  }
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
      const { top } = canvas.getBoundingClientRect(), edge = (part,side) => (find(part).getBoundingClientRect()[side]-top)/scale;
      layout = floorPlan(ctx, tiles, projects, index, near, w<h ? [edge(".tools","bottom"),edge(".placard","top")] : undefined);
      return;
    }
    if (outside) {
      // Through the walk's own lens (walk.js), so the court takes the picture's place without a jump.
      targets.length = 0;
      room(ctx,rooms[front],0,Math.min(w*.62,h*.58),h*.635,true);
      return;
    }
    const f = Math.min(w*.78, h*(near ? .66 : .52));
    const horizon = h * (near ? .43 : .5);
    targets.length = 0;
    const still = drag == null && !turning;
    room(ctx, rooms[view()], near ? 0 : bays[index].turn+yaw, f, horizon, still);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = still ? "high" : "low";
    exhibits.forEach((_, i) => {
      const { r, z, size:breadth } = bays[i], a = bays[i].turn-bays[index].turn;
      const x = r*Math.sin(a), y = r*Math.cos(a)-(near ? bays[index].stand : 0);
      const depth = y*Math.cos(yaw)+x*Math.sin(yaw);
      if (depth < .5) return;
      const size = breadth*f/depth, middle = horizon-(z-1.8)*f/depth;
      const center = w/2 + f*(x*Math.cos(yaw)-y*Math.sin(yaw))/depth;
      targets.push({ i, center, y: middle, radius: size/2 });
      ctx.drawImage(tiles[i], center-size/2, middle-size/2, size, size);
    });
    // The lectern and the lift are part of the picture. From the middle of the hall they can be tapped too.
    const part = (i, turned, r, z, reach) => {
      const a = turned-bays[index].turn-yaw, depth = r*Math.cos(a);
      if (!near && depth > .5) targets.push({ i, center:w/2+f*Math.tan(a), y:horizon-(z-1.8)*f/depth, radius:reach*f/depth });
    };
    if (!book.hidden) part("book",lectern.turn,lectern.r,lectern.z,lectern.reach);
    part("lift",cage.turn,cage.r,1.5,.95);
  }
  // What the placard says of the exhibit a visitor is at, and what it offers.
  function describe(item) {
    enter.hidden = false;
    enter.textContent = "Enter room";
    find(".ordinal").textContent = (tour.indexOf(index)+1)+" of "+exhibits.length;
    find(".collection").textContent = spaces[bays[index].room][0];
    find("strong").textContent = item.title;
    const caption = find(".caption");
    caption.textContent = near || settled ? item.caption : welcome;
    // In the hall it also says how to look round: to the eye until the visitor first moves, and always to whoever listens.
    if (!near) caption.append(" ",Object.assign(document.createElement("span"),{ className:settled ? "spoken" : "hint", textContent:"Drag to turn. Tap an exhibit to step closer." }));
    step.textContent = near ? "Step back" : "Step closer";
    // There is nothing to step toward on the plan.
    step.hidden = map && !walking;
    // On foot, only an exhibit within reach can be read about.
    const away = walking && !near;
    link.hidden = away || !item.slug;
    open.hidden = away || !!item.slug;
    if (item.slug) link.href = "projects/"+item.slug+".html";
    else link.removeAttribute("href");
  }
  // Fetches the picture for the view a visitor asked for, and shows it if they are still there when it comes.
  function light() {
    const requested = view(), waiting = () => !walking && !map && requested === view();
    const caption = find(".caption"), lighting = "Lighting the gallery…";
    // Clear the previous exhibit and its hit targets so nothing stale can be tapped.
    targets.length = 0;
    ctx.fillStyle = "#090e21";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    caption.textContent = lighting;
    if (pending[requested]) return;
    const job = pending[requested] = panorama(outside ? "front" : near ? "plinth"+(index || "") : "atrium").then(source => {
      // The museum may have closed meanwhile. Then only the hall is kept, and only until the minute is up.
      if (rested || requested && !dialog.open) return;
      // Release other close-ups, especially their UHD projection buffers.
      if (requested && requested!==view()) return;
      if (requested) rooms.length=1;
      rooms[requested] = source;
      if (!waiting()) return;
      // What was said meanwhile, that the 3D rooms did not load for one, still holds.
      const said = caption.textContent;
      show();
      if (said !== lighting) caption.textContent = said;
    }).catch(() => {
      if (waiting()) {
        caption.textContent = "This view did not load. Step back, or enter the room.";
        reveal();
      }
    }).finally(() => { if (pending[requested]===job) pending[requested] = null; });
  }
  function show() {
    cancelAnimationFrame(animation);
    turning = false;
    yaw = 0;
    if (outside && !walking) {
      atFront();
      if (rooms[front]) { paint(); reveal(); } else light();
      return goOutside();
    }
    describe(exhibits[index]);
    if (walking) return;
    if (map) {
      if (!near) find(".caption").textContent = flat ? guided : "Choose a room, the aquarium, the garden, the wave room or the lift.";
      paint();
      reveal();
    } else if (!rooms[view()]) light();
    else {
      paint();
      const away = leaving;
      leaving = null;
      reveal(away && targets.find(t => t.i === index));
    }
  }
  // Set while stepping back, so the hall opens out from the exhibit just left.
  let leaving = null;
  // The exhibit so many stops further round.
  const along = delta => tour[(tour.indexOf(index)+delta+tour.length)%tour.length];
  function move(delta, close = false) { visitBay(along(delta),close); }
  function visitBay(next, close = false) {
    if (outside && !walking) return goIn();
    const offset = yaw - swing(index,next);
    const rotate = !map && !close && !near && !reduced.matches && rooms[0] &&
      Math.abs(offset) > .02 && Math.abs(offset) <= turn+.01;
    if (near !== close || near && next !== index) carry(close && !near && !map ? targets.find(t => t.i === next) : null,next);
    leaving = near && !close && !map;
    index = next;
    near = close;
    settled = true;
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
    carry();
    if (!walking) goneIn();
    map = !map;
    plan.textContent = map ? "Close map" : "Map";
    plan.setAttribute("aria-pressed", String(map));
    canvas.setAttribute("aria-label", map ? "Floor plan of the rotunda: six exhibit rooms around the aquarium pool, "+
      "with the garden gate to the east, the mailroom to the west, the wave room to the southeast and the lift to the other floors to the northeast. Tap a room, the pool, the gate or the lift." : panoramaName);
    show();
  };
  // Before the museum it asks for the court again.
  step.onclick = () => {
    if (!outside) return move(0, !near);
    show();
    enter.focus({ preventScroll:true });
  };
  // The case study, or a study's notes, opens beside the exhibit. The link stays a link, so a visitor can
  // still open the page itself in a tab of its own.
  const reader = createReader(dialog,models,{ enterSky:observe, hold:on => walk?.hold(on),
    diagram:url => url.endsWith(studies[11].href) ? walk?.diagram() : null });
  open.onclick = () => reader.notes(exhibits[index].study);
  link.onclick = event => {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    reader.read(link.href,dialog.dataset.space === "13" ? link.dataset.title : (Object.values(studies).find(({ href }) => link.href.endsWith(href)) ?? exhibits[index]).title);
  };
  // The guest book lies on the lectern, and opens there only once it has somewhere to keep what is written in it.
  const book = find(".guest-book"), store = dialog.dataset.guestBook;
  book.hidden = !store;
  let openBook;
  // The rooms walked into on this visit, whose marks go beside a signature.
  const seen = () => [...been];
  book.onclick = async () => {
    try {
      // Kept from the first press, so a second one while the code is on its way does not make a second book.
      openBook ??= import("./guestbook.js").then(({createBook}) => createBook(dialog,store,on => walk?.hold(on),seen));
      (await openBook)();
    } catch {
      openBook = undefined;
      find(".caption").textContent = "The guest book did not open. Check the connection and try again.";
    }
  };
  // The museum's old computers know every place in the museum: what it is, and the way there.
  const around = () => {
    const here = Number(dialog.dataset.space ?? -1);
    const travel = (room, i) => () => { if (i !== undefined) { index = i; near = true; } visit(room); };
    const bay = i => {
      const { title, caption, slug, study } = exhibits[i], { room } = bays[i];
      return { name:spaces[room][0], title, about:[caption,spaces[room][1],...routes[room] ? [routes[room]] : []], words:[slug ?? "",...wordsFor[room] ?? []], seen:been.has(room), here:here === room, go:travel(room,i),
        reads:slug ? "Case study" : "Study notes", read:() => slug ? reader.read(new URL("projects/"+slug+".html",document.baseURI).href,title) : reader.notes(study) };
    };
    const rest = room => ({ name:spaces[room][0], about:[spaces[room][1],routes[room]], words:wordsFor[room], seen:been.has(room), here:here === room, go:travel(room) });
    return [{ name:"Rotunda", about:["The hall in the middle, with seven exhibits round it. Every other place on this floor opens off it, and the lift goes up to the gallery and down to the lower level."], words:wordsFor[-1], seen:true, here:here === -1, go:() => { leaveWalk(); walkButton.focus({ preventScroll:true }); } },
      ...tour.map(bay), ...[6,7,9,10,11,12,13,entrance].map(rest)];
  };
  // A simulator, from the terminal of the computer that runs it: the Wave Laboratory on the Tide hall's pier or Langton's ant
  // in the lattice. Gives what opens it, once its code is here. The room holds still meanwhile, so the device draws one of
  // them. Leaving it leaves the visitor where they stood.
  const openLab = {};
  let openTerminal;
  async function readyLab(kind, spot, wake) {
    openLab[kind] ??= import("./wavelab.js").then(({ createLab, ants }) => kind==="ants" ? createLab(dialog,dialog.dataset.ants,ants) : createLab(dialog,dialog.dataset.laboratory));
    try {
      const open = await openLab[kind];
      return () => {
        wake(true);
        walk?.hold(true);
        open(spot,() => { walk?.hold(false); wake(false); });
      };
    } catch (error) {
      openLab[kind] = undefined;
      throw error;
    }
  }
  // The mailroom's own skin for the terminal, for the computer on the sorting hall's desk.
  const mailroom = ({ papers }) => import("./mailshell.js").then(({ mailShell }) => mailShell({ papers, read:(slug, title) => reader.read(new URL("projects/"+slug+".html",document.baseURI).href,title) }));
  dialog.addEventListener("computer",async ({ detail:{ spot, computer, wake } }) => {
    const visit = arrivals;
    wake(true);
    try {
      openTerminal ??= import("./terminal.js").then(({ createTerminal }) => {
        let rest;
        const open = createTerminal(dialog,{ places:around, sound:() => { sound.click(); return sounding(); }, asleep:() => rest(false) });
        return (at, own, rouse) => { rest = rouse; open(at,own); };
      });
      const [open,shell] = await Promise.all([openTerminal,computer.shell && mailroom(computer)]);
      // Someone who has left meanwhile is not called back to it, even if they have come in again.
      const still = dialog.open && walking && arrivals === visit;
      wake(still);
      if (still) open(spot,{ ...computer, shell, lab:computer.lab && { kind:computer.lab, run:() => readyLab(computer.lab,spot,wake) } },wake);
    } catch {
      openTerminal = undefined;
      wake(false);
      find(".caption").textContent = "The computer did not start. Check the connection and try again.";
    }
  });
  // The papers on the sorting hall's review desk, once a visitor sits there.
  let openPapers;
  dialog.addEventListener("papers",async ({ detail }) => {
    const visit = arrivals, here = () => dialog.open && walking && arrivals === visit && dialog.dataset.space === "8";
    try {
      openPapers ??= import("./review.js").then(({ createReview }) => {
        let desk;
        const open = createReview(dialog,{ show:(...paper) => desk.show(...paper), sound:name => { if (sounding()) ambience?.cue(name); }, asleep:() => desk.away() });
        return at => { desk = at; open(); };
      });
      const open = await openPapers;
      if (here()) open(detail);
    } catch {
      openPapers = undefined;
      // Somebody who has left meanwhile is not told in the next room.
      if (here()) find(".caption").textContent = "The papers did not come. Check the connection and try again.";
    }
  });
  link.onpointerenter = link.onfocus = () => { if (link.href) reader.expect(link.href); };
  find(".gallery-nav button:first-child").onclick = () => move(-1, near);
  find(".gallery-nav > :last-child").onclick = () => move(1, near);
  // Everything that lies over the view can be put away, so a small screen shows only the museum. The one button
  // that brings it back never moves. Leaving brings it back too, so nobody comes in to an unmarked screen.
  const hud = find(".hud");
  const labelsButton = Object.assign(document.createElement("button"),{ className:"labels", textContent:"Labels" });
  hud.before(labelsButton);
  async function inspect(first) {
    const visit = arrivals, current = walk, space = dialog.dataset.space;
    if (!current || !walking || loading || !current.labels().length) return;
    try {
      const { readLabels } = await import("./label-reader.js");
      if (dialog.open && current===walk && walking && arrivals===visit && dialog.dataset.space===space &&
          !document.querySelector("dialog[open]:not(.rotunda)")) readLabels(dialog,current,current.labels(),first);
    } catch {
      if (dialog.open && arrivals===visit) find(".caption").textContent = "The enlarged label did not load. Choose Labels to try again.";
    }
  }
  labelsButton.onclick = () => inspect(0);
  dialog.addEventListener("inspect-print",event => inspect(event.detail));
  function bare(on) {
    if (on && dialog.contains(document.activeElement)) hud.focus({ preventScroll:true });
    dialog.classList.toggle("bare",on);
    const does = on ? "Show the controls" : "Hide the controls";
    hud.setAttribute("aria-label",does);
    hud.title = does+" (H)";
  }
  hud.onclick = () => bare(!dialog.classList.contains("bare"));
  dialog.addEventListener("keydown",event => {
    if (event.code!=="KeyH" || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest("input,textarea,select,dialog:not(.rotunda)")) return;
    event.preventDefault();
    hud.click();
  });
  dialog.onkeydown = event => {
    if (event.target===quality || walking || event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key;
    if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(key)) return;
    event.preventDefault();
    if (key === "ArrowUp" || key === "ArrowDown") move(0, key === "ArrowUp");
    else move(key === "ArrowLeft" ? -1 : 1, near);
    (step.hidden ? plan : step).focus();
  };
  canvas.onpointerdown = event => {
    // A right or middle click is not a tap on the map or a drag of the view.
    if (!event.isPrimary || event.button !== 0) return;
    cancelAnimationFrame(animation);
    turning = false;
    canvas.setPointerCapture(event.pointerId);
    drag = { id:event.pointerId, x:event.clientX, y:event.clientY, moved:false };
  };
  canvas.onpointermove = event => {
    if (drag == null) point(event);
    if (drag?.id !== event.pointerId) return;
    const dx = drag.x-event.clientX, dy = drag.y-event.clientY;
    if (Math.hypot(dx,dy)>16) drag.moved = true;
    if (map || near || event.pointerType==="touch" && Math.abs(dy)>Math.abs(dx)) return;
    yaw = Math.max(-turn, Math.min(turn, dx/canvas.clientWidth*2));
    // A high-rate pointer can send several moves before the next display refresh.
    if (!drag.frame) drag.frame = requestAnimationFrame(() => {
      if (!drag) return;
      drag.frame = 0;
      paint();
    });
  };
  function point(event) {
    if (event.pointerType !== "mouse") return;
    const px = event.offsetX*canvas.width/canvas.clientWidth, py = event.offsetY*canvas.height/canvas.clientHeight;
    const hit = outside || (map ? layout && Math.hypot(px-layout.cx,py-layout.cy) < layout.r*1.4
      : targets.some(t => Math.hypot(t.center-px,t.y-py) <= t.radius && (!near || t.i === index)));
    canvas.classList.toggle("can-open",!!hit);
  }
  // Labels sit on top and open their space: the Aquarium label works like its pool.
  // The visitor stands above the gate panel and the inner ring, so a tap on it
  // selects the room it stands in rather than the garden, the pool or the centre.
  // Six wings share the ring; the sorting hall has the narrow way between the last two of them.
  function tapPlan(px, py) {
    const x = px-layout.cx, y = py-layout.cy, d = Math.hypot(x,y)/layout.r;
    // The wave room lies at an angle on the plan, and so does the part of it that answers a tap.
    const within = ({ x:u,y:v,w,h,turn:a=0 }) => {
      const dx = px-u, dy = py-v, c = Math.cos(a), s = Math.sin(a);
      return Math.abs(dx*c+dy*s)<w/2 && Math.abs(dy*c-dx*s)<h/2;
    };
    const room = () => {
      const west = Math.abs(Math.atan2(-y,-x)) < .13;
      visitBay(west ? 6 : (Math.round(Math.atan2(x,-y)/turn)+6)%6,true);
    };
    // While the 3D view cannot be opened, the galleries that need it are not on offer.
    const offered = !walkButton.disabled;
    const stops = [
      [offered && within(layout.pool), () => visit(6)],
      [within(layout.figure), () => near ? visitBay(index,true) : room()],
      [within(layout.post), () => visitBay(6,true)],
      [offered && within(layout.lift), () => visit(10)],
      [offered && within(layout.baths), () => visit(9)],
      [offered && within(layout.gate), () => visit(7)],
      [offered && d < .27, () => visit(6)],
      [d < .45, () => move(0)],
      [d < 1.4, room]
    ];
    stops.find(([hit]) => hit)?.[1]();
  }
  function tapHall(px, py) {
    if (outside) return goIn();
    const hit = targets.find(t => Math.hypot(t.center-px,t.y-py) <= t.radius);
    if (hit?.i === "book") book.click();
    else if (hit?.i === "lift") visit(walkButton.disabled ? -1 : 10);
    else if (!near) visitBay(hit ? hit.i : index, true);
    else if (hit && hit.i === index) (link.hidden ? open : link).click();
  }
  function resetDrag() {
    cancelAnimationFrame(drag.frame);
    drag = null;
    yaw = 0;
    paint();
  }
  canvas.onpointerup = event => {
    if (drag?.id !== event.pointerId) return;
    const dx = drag.x-event.clientX, dy = drag.y-event.clientY;
    const swipe = !map && Math.abs(dx)>25 && (event.pointerType!=="touch" || Math.abs(dx)>Math.abs(dy));
    // A vertical touch swipe or a touch drag back to the start should never open a room.
    if (event.pointerType==="touch" && !swipe && (drag.moved || Math.hypot(dx,dy)>16)) return resetDrag();
    // A return move and release can arrive before the queued frame updates hit targets.
    const refresh = drag.frame && !swipe && !map;
    cancelAnimationFrame(drag.frame);
    drag = null;
    if (refresh) paint();
    const px = event.offsetX*canvas.width/canvas.clientWidth;
    const py = event.offsetY*canvas.height/canvas.clientHeight;
    if (map) tapPlan(px,py);
    else if (swipe) move(Math.sign(dx), near);
    else tapHall(px,py);
  };
  canvas.onpointercancel = canvas.onlostpointercapture = event => {
    if (drag?.id === event.pointerId) resetDrag();
  };
  new ResizeObserver(paint).observe(canvas);
  // Sound starts on request or on the first deliberate touch of the wave pool. The audio context starts inside the
  // press itself, which every browser accepts as permission to play; the
  // generator loads on first use. Closing the museum silences it, and the
  // choice carries over when the museum opens again.
  const sound = find(".sound");
  let muted = false, pendingTouch;
  let ambience, ambienceReady, context, standing;
  const space = () => ambience.spaceOf(dialog.dataset.space);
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
    // A longer buffer than a game would want: nothing here is urgent, and a busy phone must not make it stutter.
    context ??= new Context({ latencyHint:"playback" });
    // Resuming can fail if the page is leaving; there is nothing to play then.
    if (!document.hidden) context.resume().catch(() => {});
    ambienceReady ??= import("./ambience.js").then(({createAmbience, spaceOf}) => {
      ambience = { ...createAmbience(context), spaceOf };
      if (standing) ambience.stand(...standing);
      if (sounding() && dialog.open) {
        ambience.play(space());
        if (pendingTouch && space() === "waves") ambience.cue(pendingTouch);
      }
      pendingTouch = undefined;
    }).catch(() => {
      sound.setAttribute("aria-pressed","false");
      sound.disabled = true;
      context.close();
    });
  }
  // Before the generator has loaded there is nothing to fade, so the waiting context is suspended.
  function quiet() {
    pendingTouch = undefined;
    if (ambience) ambience.stop();
    else if (context?.state === "running") context.suspend();
  }
  sound.onclick = () => {
    sound.setAttribute("aria-pressed",String(!sounding()));
    muted = !sounding();
    if (sounding()) listen();
    else quiet();
  };
  new MutationObserver(() => ambience?.scene(space())).observe(dialog,{attributes:true,attributeFilter:["data-space"]});
  dialog.addEventListener("exhibit",event => { if (sounding()) ambience?.mark(event.detail); });
  // The walk says where the visitor is, a few times a second, and when something in view knocks.
  dialog.addEventListener("stand",event => ambience?.stand(...(standing = event.detail)));
  // The door at the back of a room leads out to the hall.
  dialog.addEventListener("leave",back);
  // The lift has changed the floor the visitor is on, and a door upstairs has been walked through.
  dialog.addEventListener("floor",({ detail }) => {
    arrive(detail);
    if (detail < 0) updateWalk(-1);
  });
  dialog.addEventListener("landed",({ detail }) => been.add(detail));
  dialog.addEventListener("through",({ detail }) => visit(detail));
  dialog.addEventListener("cue",event => {
    if (/^bell[0-7]$/.test(event.detail) && dialog.dataset.space === "9" && !muted && !sound.disabled && dialog.open) {
      if (!ambience) pendingTouch = event.detail;
      if (!sounding()) sound.click();
      else if (context?.state === "suspended" && !document.hidden) context.resume().catch(() => {});
    }
    if (sounding()) ambience?.cue(event.detail);
  });
  return () => {
    putAway();
    away = false;
    clearTimeout(resting);
    rested = false;
    // Every visit begins before the museum.
    goOut();
    listen();
  };
}
