// Owlcot's coffee break. Draw on a small logical grid, then light each cell as a dot.
const scene = document.querySelector(".projects-owlcot");
const canvas = scene.querySelector("canvas");
const brewDots = scene.querySelector(".brew-dots");
const button = scene.querySelector("button");
const ctx = canvas.getContext("2d");
const grid = document.createElement("canvas");
const pen = grid.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active), print");
const systemDark = matchMedia("(prefers-color-scheme: dark)");
const cycle = 12000;
const submitted = 1600, brewStart = 3000, ready = 4600, depart = 4900;
const hopTime = 1920, returnHome = 8500;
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
const cup = ["44444444..", "411111144.", "3333333034", "2333333034", "233333344.", ".233332...", "..2222...."];
// Pixel ovals with a stepped outline keep the face round even at phone size.
function oval(tone, x, y, rx, ry) {
  for (let row=-ry;row<=ry;row++) {
    const span = Math.floor(rx*Math.sqrt(1-(row/(ry+.35))**2));
    rect(tone,x-span,y+row,2*span+1,1);
  }
}

function face(x,y,turn,blink) {
  const cream = light ? 0 : 4, pupil = light ? 4 : 0;
  for (const side of [-1,1]) {
    const cheek = x+side*5;
    oval(cream,cheek,y,6,7);
    const eye = cheek+turn;
    if (blink) {
      rect(pupil,eye-1,y,3,1);
      rect(pupil,eye-2,y+1,1,1);
      rect(pupil,eye+2,y+1,1,1);
    } else {
      rect(pupil,eye-2,y-3,5,5);
      rect(pupil,eye-1,y-4,3,7);
      rect(cream,eye-1,y-3,2,2);
      rect(cream,eye+1,y,1,1);
    }
    rect(2,cheek+side*2-1,y+4,3,1);
  }
  rect(pupil,x-1,y+2,3,1);
  rect(pupil,x,y+3,1,1);
}

function owl(x, jump, direction, time, sip, carrying) {
  const y = 49-jump;
  const blink = sip || [640,3150,8640].some(at => time>=at && time<170+at);
  oval(0,x,y+1,15,14);
  rect(1,x-10,65,21,1);
  for (const side of [-1,1]) {
    const step = jump && side===direction ? 2 : 0;
    oval(3,x+side*5,y+14-step,2,1);
  }
  oval(3,x,y+6,11,8);
  oval(light ? 0 : 4,x,y+7,8,6);
  for (const side of [-1,1]) {
    const wing = carrying ? 6 : 10;
    oval(2,x+side*wing,y+8,3,4);
  }
  const centre = x+direction;
  oval(3,centre,y-1,13,10);
  for (const side of [-1,1]) {
    const tuft = centre+side*10;
    sprite(["3....","333..","33333","33333","33333"],tuft-(side>0 ? 4 : 0),y-11,side>0);
  }
  face(centre,y,direction,blink);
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
  // The prompt fills in as the owl taps the keys. Enter starts the job.
  const typed = Math.min(15,Math.floor(time/100));
  sprite(["3..",".3.","3.."],x+7,41);
  rect(4,x+11,42,typed,1);
  if (time<submitted) rect(3,x+12+typed,41,1,3);
  else {
    rect(2,x+8,46,13,1);
    rect(2,x+8,49,7,1);
    rect(3,x+8,52,Math.min(18,Math.floor((time-submitted)/500)),1);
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
    const age = Math.max(0,time-submitted-row*260);
    const speedUp = Math.min(1,age/1000);
    const angle = 2.6*speedUp*speedUp+Math.max(0,age-1000)*.0052;
    fan(x+8,y+6,angle);
    fan(x+20,y+6,angle);
    rect(age>0 ? 4 : 2,x+27,y+3,2,2);
    for (let k=0;k<3;k++) rect(age>0 && (Math.floor(age/300)+k)%3 ? 3 : 2,x+27,y+6+k,3,1);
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

function steam(x,y,time) {
  for (let i=0;i<2;i++) {
    for (let j=0;j<7;j++) {
      const height = (j+Math.floor(time/160)+i*4)%11;
      rect(height>6 ? 1 : 2,x+4*i+Math.round(Math.sin(height*.8+time/400)),y-height,1,1);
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
    const tone = Math.sin(time*Math.PI/1200+x)>.2 ? 3 : 1;
    rect(tone,mid+x,y,1,3);
    rect(tone,mid+x-1,y+1,3,1);
  }
  rack(mid,time);
  terminal(left,time);
  machine(right,time);
}

function coffeeBreak(left, right, time) {
  const home = left+53, counter = right-13;
  const going = time<returnHome;
  const leg = Math.min(1,Math.max(0,(time-(going ? depart : returnHome))/hopTime));
  const hop = (leg*4)%1;
  const jump = Math.round(24*hop*(1-hop));
  const x = Math.round(home+(counter-home)*(going ? leg : 1-leg));
  const sip = time>=sipStart && time<sipEnd;
  const carrying = time>=7190 && time<10700;
  const turn = time<submitted || time>=returnHome ? -1 : time<7200 ? 1 : 0;
  owl(x,jump,turn,time,sip,carrying);
  if (time<submitted) {
    const tap = Math.floor(time/100)%2;
    rect(3,x-13,55+tap,6,3);
    rect(4,x-14,57+tap,3,1);
  }
  moveCup(left, right, time, x, jump, sip);
  if (time>=sipStart && time<8550) {
    sprite(heart,counter-3,29-Math.floor((time-sipStart)/120));
    if (time>7930) sprite(["5.5","555",".5."],counter+6,32-Math.floor((time-7930)/95));
  }
}

function moveCup(left, right, time, x, jump, sip) {
  const ramp = (start, end) => Math.max(0,Math.min(1,(time-start)/(end-start)));
  const onTray = 1-ramp(depart+hopTime,7300);
  const atDesk = ramp(returnHome+hopTime,10800);
  const held = 1-atDesk-onTray;
  const lift = ramp(7330,sipStart)-ramp(sipEnd,returnHome);
  const cupX = Math.round(atDesk*(left+30)+onTray*(right+11)+held*(x-4));
  const cupY = Math.round(52+held*(4-jump-4*lift));
  sprite(cup,cupX,cupY);
  if (held===1) {
    oval(2,x-5,cupY+3,2,2);
    oval(2,x+5,cupY+3,2,2);
  }
  if (time>=ready && !sip) steam(cupX+2,cupY-2,time);
  // The next demitasse is waiting by the end of the job.
  if (time>10800) sprite(cup,right+11,52);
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

function refresh() {
  const dark = getComputedStyle(scene).colorScheme === "dark";
  light = !dark;
  palette = dark
    ? ["#06191f","#133740","#27616b","#52a4ad","#a5e8e5"]
    : ["#eef7f5","#c9e3e0","#84bbb9","#357d81","#08464f"];
  palette.push(getComputedStyle(scene).getPropertyValue("--pop").trim());
  width = scene.clientWidth<600 ? 184 : 260;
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
  timer = setTimeout(tick,1000/18);
}

if (ctx && pen) {
  scene.hidden = false;
  refresh();
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(scene);
  new ResizeObserver(refresh).observe(scene);
  new MutationObserver(refresh).observe(document.documentElement, {attributes:true,attributeFilter:["data-theme"]});
  systemDark.addEventListener("change",refresh);
  still.addEventListener("change",() => { refresh(); sync(); });
  document.addEventListener("visibilitychange",sync);
  button.addEventListener("click",() => {
    paused = !paused;
    button.classList.toggle("paused",paused);
    button.setAttribute("aria-label",(paused ? "Play" : "Pause")+" Owlcot animation");
    sync();
  });
}
