// Owlcot's coffee break. Draw on a small logical grid, then light each cell as a dot.
const scene = document.querySelector(".projects-owlcot");
const canvas = scene.querySelector("canvas");
const brewDots = scene.querySelector(".brew-dots");
const button = scene.querySelector("button");
const ctx = canvas.getContext("2d");
const grid = document.createElement("canvas");
const pen = grid.getContext("2d");
const forced = matchMedia("(forced-colors: active)");
const still = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active), print");
const systemDark = matchMedia("(prefers-color-scheme: dark)");
const cycle = 12000;
const submitted = 1600, brewStart = 3000, ready = 4600, depart = 4900;
const hopTime = 1920, returnHome = 8500;
// He takes the empty cup along and swaps it for the full one, so the loop has no spare cup.
const jobDone = 10500, cleared = 11500;
const pickUp = 4450, swap = 6880, swapped = 7280, setDown = 10800;
const sipStart = 7580, sipEnd = 8280;
let light, palette, dots, width, elapsed = 0, last, timer;
let paused = false, visible = false;

function rect(tone, x, y, w, h) {
  pen.fillStyle = palette[tone];
  pen.fillRect(Math.round(x), Math.round(y), w, h);
}

function sprite(rows, x, y, mirror = false) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (row[i] !== ".") rect(Number(row[i]), x + (mirror ? row.length-1-i : i), y+j, 1, 1);
    }
  });
}

const heart = [".55.55.", "5555555", "5555555", ".55555.", "..555..", "...5..."];
const heartlet = ["5.5","555",".5."];
const cup = ["44444444..", "411111144.", "3333333034", "2333333034", "233333344.", ".233332...", "..2222...."];
// Pixel ovals with a stepped outline keep the face round even at phone size.
function oval(tone, x, y, rx, ry) {
  for (let row=-ry;row<=ry;row++) {
    const span = Math.floor(rx*Math.sqrt(1-(row/(ry+.35))**2));
    rect(tone,x-span,y+row,2*span+1,1);
  }
}

// Hermes has a single, squat silhouette. Each row describes half the plumage
// from the outer edge to the centre, mirrored around the beak.
const plumage = [
  "..33.........",
  "..3333.......",
  "..33333333333",
  ".333333333333",
  ".333344443333",
  ".334444444433",
  ".344444444443",
  ".344444444444",
  ".344444444444",
  ".344444444444",
  ".344444444444",
  ".334444444444",
  ".333444444444",
  ".333334444444",
  "..33334444444",
  "..23334444444",
  "...2233444344",
  "...2333444434",
  "....233344444",
  ".....22233333",
  ".......222222"
].map(row => row + row.slice(0,-1).split("").reverse().join(""));
const daylightPlumage = plumage.map(row => row.replaceAll("4","0"));

function face(x,y,blink) {
  const ink = light ? 4 : 0;
  for (const side of [-1,1]) {
    const eye = x+side*5;
    if (blink) {
      rect(ink,eye-1,y,3,1);
      rect(ink,eye-2,y+1,1,1);
      rect(ink,eye+2,y+1,1,1);
    } else {
      rect(ink,eye-1,y-2,3,5);
      rect(light ? 0 : 4,eye-1,y-2,1,1);
    }
    rect(2,eye+side*2-1,y+3,3,1);
  }
  rect(ink,x-1,y+1,3,1);
  rect(ink,x,y+2,1,1);
}

function owl(x, jump, bob, direction, time, sip, carrying) {
  const blink = sip || [640,3150,8640,11200].some(at => time>=at && time<150+at);
  const y = 50-jump+bob;
  // His shadow lies under the floor line and narrows as he rises.
  const reach = 11-Math.floor(jump/2);
  rect(1,x-reach,66,2*reach+1,1);
  rect(1,x-reach+3,67,2*reach-5,1);
  oval(0,x,y+1,14,12);
  for (const side of [-1,1]) {
    const step = jump && side===direction ? 2 : 0;
    rect(3,x+side*5-2,62-jump-step,4,3);
    rect(3,x+side*5-2+direction,64-jump-step,4,1);
  }
  sprite(light ? daylightPlumage : plumage,x-12,y-9);
  wings(x,y,jump,carrying);
  face(x+direction,y,blink);
}

function wings(x,y,jump,carrying) {
  for (const side of [-1,1]) {
    // Both wings hold the full cup. On the way over, the leading wing holds the empty one.
    const flap = carrying===2 || (carrying && side>0) ? 0 : Math.floor(jump/2);
    const wing = x+side*(carrying===2 ? 10 : 10+flap);
    oval(2,wing,y+5-flap,3,3);
    rect(3,wing-2,y+3-flap,5,3);
  }
}

function terminal(x, time) {
  rect(2,x,61,40,2);
  rect(1,x+2,63,36,2);
  rect(3,x+3,37,30,21);
  rect(2,x+4,38,28,19);
  rect(0,x+5,39,26,16);
  rect(3,x+15,58,6,2);
  rect(3,x+11,60,14,1);
  rect(4,x+28,56,2,1);
  // The prompt fills in as the owl taps the keys. Enter starts the job, and its end clears the screen.
  if (time>=cleared) time = 0;
  const typed = Math.min(15,Math.floor(time/100));
  sprite(["3..",".3.","3.."],x+7,41);
  rect(4,x+11,42,typed,1);
  if (time<submitted) rect(3,x+12+typed,41,1,3);
  else {
    rect(2,x+8,46,13,1);
    rect(2,x+8,49,7,1);
    rect(3,x+8,52,Math.floor(18*Math.min(1,(time-submitted)/(jobDone-submitted))),1);
  }
  rect(3,x+28,59,15,2);
}

function fan(x,y,angle) {
  oval(2,x,y,5,5);
  oval(0,x,y,4,4);
  for (let blade=0;blade<3;blade++) {
    const a = angle+blade*2*Math.PI/3;
    oval(3,x+Math.round(2.8*Math.cos(a)),y+Math.round(2.8*Math.sin(a)),1,1);
    rect(3,x+1.4*Math.cos(a),y+1.4*Math.sin(a),1,1);
  }
  rect(4,x,y,1,1);
}

function rack(mid,time) {
  const x = mid-17;
  rect(2,x,23,34,42);
  rect(3,x+1,23,32,1);
  for (let row=0;row<3;row++) {
    const y = 25+row*13;
    rect(0,x+2,y,30,12);
    rect(1,x+3,y+1,28,10);
    // Speed up for a second, then coast down for 900 ms. The whole run is a whole number of
    // blade steps, so the fans stop exactly where the next loop starts them.
    const start = submitted+row*260, stop = jobDone+row*160;
    const age = Math.max(0,time-start), coast = Math.min(900,Math.max(0,time-stop));
    const speedUp = Math.min(1,age/1000), step = 2*Math.PI/3;
    const span = stop-start-50, speed = Math.round(.0052*span/step)*step/span;
    const angle = speed*(500*speedUp*speedUp+Math.max(0,Math.min(time,stop)-start-1000)+coast-coast*coast/1800);
    const on = age>0 && time<stop;
    fan(x+8,y+6,angle);
    fan(x+20,y+6,angle);
    rect(on ? 4 : 2,x+27,y+3,2,2);
    for (let k=0;k<3;k++) rect(on && (Math.floor(age/300)+k)%3 ? 3 : 2,x+27,y+6+k,3,1);
  }
}

function machine(x,time) {
  rect(2,x,61,38,2);
  rect(1,x+2,63,34,2);
  rect(2,x+6,34,27,26);
  rect(0,x+7,45,21,14);
  rect(3,x+4,33,30,11);
  rect(4,x+5,33,28,1);
  rect(1,x+6,35,26,8);
  sprite([".333.", "30003", "30103", "30003", ".333."],x+9,36);
  rect(4,x+11+(time>=brewStart && time<ready ? 1 : -1),37,1,2);
  rect(3,x+22,38,3,2);
  rect(time>=brewStart && time<ready ? 4 : 2,x+27,38,3,2);
  rect(3,x+10,44,9,3);
  rect(4,x+3,45,9,1);
  rect(3,x+13,47,3,2);
  rect(3,x+6,59,28,2);
  rect(4,x+8,59,16,1);
  rect(3,x+25,45,1,8);
  rect(3,x+24,52,2,2);
  for (let i=0;i<2;i++) {
    rect(3,x+9+i*11,29,7,4);
    rect(2,x+8+i*11,28,9,1);
  }
  if (time>=brewStart && time<ready) {
    for (const dx of [13,15]) rect(3,x+dx,49,1,Math.min(5,1+Math.floor((time-brewStart)/65)));
  }
}

function steam(x,y,time,strength) {
  for (let i=0;i<2;i++) {
    for (let j=0;j<7;j++) {
      const height = (j+Math.floor(time/160)+i*4)%11;
      if (height>11*strength) continue;
      rect(height>7 ? 1 : height>3 ? 2 : 3,x+4*i+Math.round(Math.sin(height*.8+time/400)),y-height,1,1);
    }
  }
}

function workshop(left, right, time) {
  const mid = width/2;
  rect(0,0,0,width,76);
  rect(2,0,65,width,1);
  for (let x=3;x<width;x+=7) rect(1,x,69,3,1);
  // Tiny reflections and the two hanging work lights.
  for (const x of [left+17,right+18]) {
    rect(1,x,0,1,15);
    rect(2,x-3,14,7,2);
    rect(3,x-5,16,11,2);
    rect(4,x-2,18,5,1);
    for (let i=0;i<3;i++) rect(1,x-5+i*5,21+(i%2)*2,1,2);
  }
  for (const [x,y] of [[-34,26],[35,23],[-48,18],[46,31]]) {
    // Leave clear air above the counter for the hearts.
    if (mid+x>right-28) continue;
    const tone = Math.sin(time*Math.PI/1200+x)>.2 ? 3 : 1;
    rect(tone,mid+x,y,1,3);
    rect(tone,mid+x-1,y+1,3,1);
  }
  rack(mid,time);
  terminal(left,time);
  machine(right,time);
}

// Where he is on his way across: four hops, each with a crouch on the spot, so his feet never slide.
function travel(time, home, counter) {
  const start = time<returnHome ? depart : returnHome, since = time-start;
  const leg = Math.min(1,Math.max(0,since/hopTime));
  const hops = leg*4, hop = Math.max(0,hops%1-.24)/.76;
  const jump = Math.round(30*hop*(1-hop));
  const along = leg<1 ? (Math.floor(hops)+hop)/4 : 1;
  const x = Math.round(home+(counter-home)*(start===depart ? along : 1-along));
  return {x, jump, crouch: since>=0 && since<hopTime+110 && jump<2};
}

function typing(x, time) {
  const tap = Math.floor(time/100)%2;
  rect(3,x-13,55+tap,6,3);
  rect(4,x-14,57+tap,3,1);
}

// Each heart starts and ends small, so neither pops in or out at full size.
function float(time, start, end, x, y, pace, big) {
  if (time<start || time>=end) return;
  const edge = time<start+130 || time>=end-160;
  const shape = edge || !big ? heartlet : heart;
  sprite(shape,x-(shape[0].length>>1),y-Math.floor((time-start)/pace));
}

function coffeeBreak(left, right, time) {
  const counter = right-13, atKeys = time<submitted;
  const {x, jump, crouch} = travel(time,left+53,counter);
  const sip = time>=sipStart && time<sipEnd;
  const carrying = [4700,7190].filter(from => time>=from && time<10700).length;
  const turn = atKeys || time>=returnHome ? -1 : Number(time<7200);
  const bob = crouch ? 2 : Number(atKeys && time%400>=270);
  owl(x,jump,bob,turn,time,sip,carrying);
  if (atKeys) typing(x,time);
  moveCups(left, right, time, x, jump-bob);
  float(time,sipStart,8800,counter,29,120,true);
  float(time,7930,8980,counter+7,32,95,false);
}

// A one-cell gap keeps the cup readable against the plumage.
const heldCup = cup.map(row => row.replace(/\d/g, tone => ["0","2","3","4","4"][tone]));
function demitasse(x,y,held) {
  cup.forEach((row, j) => {
    const start = row.search(/[^.]/), end = row.trimEnd().replace(/\.+$/,"").length;
    rect(0,x+start-1,y+j,end-start+2,1);
    rect(0,x+start,y+j-1,end-start,1);
    if (held) rect(0,x+start,y+j+1,end-start,1);
  });
  sprite(held && !light ? heldCup : cup,x,y);
}

function ramp(time, start, end) {
  const t = Math.max(0,Math.min(1,(time-start)/(end-start)));
  return t*t*(3-2*t);
}

function slide(from, to, t, arc, held) {
  demitasse(Math.round(from[0]+(to[0]-from[0])*t),
            Math.round(from[1]+(to[1]-from[1])*t-arc*4*t*(1-t)), held);
}

function emptyCup(time, desk, wing, tray) {
  if (time<swap) slide(desk,wing,ramp(time,pickUp,depart),3);
  else slide(wing,tray,ramp(time,swap,swapped),0);
}

function fullCup(time, tray, chest, desk) {
  const home = returnHome+hopTime;
  if (time<swapped) slide(tray,chest,ramp(time,swap,swapped),7);
  else slide(chest,desk,ramp(time,home,setDown),3,time<setDown);
  if (time>=swapped && time<home) {
    for (const side of [-1,1]) oval(2,chest[0]+4+side*7,chest[1]+4,2,2);
  }
  if (time>=ready && time<swap) steam(tray[0]+2,50,time,ramp(time,ready,depart));
  if (time>=setDown) steam(desk[0]+2,50,time,1-ramp(time,11100,11800));
}

function moveCups(left, right, time, x, rise) {
  const desk = [left+30,52], tray = [right+11,52], wing = [x+8,53-rise];
  const sipping = ramp(time,7330,sipStart)-ramp(time,sipEnd,returnHome);
  emptyCup(time,desk,wing,tray);
  fullCup(time,tray,[x-4,56-rise-3*sipping],desk);
}

function draw(time) {
  const count = still.matches ? 3 : 1 + Math.floor(time / 500) % 3;
  if (brewDots.textContent.length !== count) brewDots.textContent = ".".repeat(count);
  const left = 9, right = width-47;
  workshop(left, right, time);
  coffeeBreak(left, right, time);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(grid,0,0,canvas.width,canvas.height);
  ctx.fillStyle = dots;
  ctx.fillRect(0,0,canvas.width,canvas.height);
}

// Resolve system colours in the document before drawing on the detached grid.
function systemPalette() {
  const probe = document.createElement("span");
  probe.style.cssText = "display:none;forced-color-adjust:none;background:Canvas;color:CanvasText;border-color:GrayText;outline-color:LinkText";
  scene.append(probe);
  const style = getComputedStyle(probe);
  const colors = [style.backgroundColor, style.backgroundColor, style.borderTopColor,
                  style.color, style.color, style.outlineColor];
  probe.remove();
  return colors;
}

function refresh() {
  const dark = getComputedStyle(scene).colorScheme === "dark";
  light = forced.matches || !dark;
  palette = dark
    ? ["#06191f","#133740","#27616b","#52a4ad","#a5e8e5"]
    : ["#eef7f5","#c9e3e0","#84bbb9","#357d81","#08464f"];
  if (forced.matches) palette = systemPalette();
  else palette.push(getComputedStyle(scene).getPropertyValue("--pop").trim());
  // Where the scene is wide enough, choose the grid so that one canvas pixel covers a whole
  // number of screen pixels: scaling by a fraction makes the dots uneven.
  const screen = scene.clientWidth*devicePixelRatio;
  const zoom = scene.clientWidth<600 ? 0 : [1,2,3].find(n => screen/n>=960 && screen/n<=1400) || 0;
  width = zoom ? Math.ceil(screen/zoom/5) : scene.clientWidth<600 ? 184 : 260;
  // The last cell can run past the frame, which clips it.
  canvas.style.width = zoom ? width*5*zoom/devicePixelRatio+"px" : "";
  grid.width = width;
  grid.height = 76;
  canvas.width = width*5;
  canvas.height = 380;
  // Leave one unlit pixel between cells, with less grid contrast on narrow screens.
  const tile = document.createElement("canvas");
  tile.width = tile.height = 5;
  const mask = tile.getContext("2d");
  mask.fillStyle = palette[0];
  mask.globalAlpha = width===184 ? .4 : .8;
  mask.fillRect(0,0,5,1);
  mask.fillRect(0,1,1,4);
  dots = ctx.createPattern(tile,"repeat");
  draw(still.matches ? 8110 : elapsed);
}

function sync() {
  clearTimeout(timer);
  last = undefined;
  if (visible && !document.hidden && !paused && !still.matches) tick();
}
function tick() {
  const now = performance.now();
  if (last!==undefined) elapsed = (elapsed+Math.min(now-last,150))%cycle;
  last = now;
  draw(elapsed);
  timer = setTimeout(tick,1000/30);
}

if (ctx && pen) {
  scene.hidden = false;
  refresh();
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
