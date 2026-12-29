// Owlcot's coffee break. Draw on a small logical grid, then light each cell as a dot.
const scene = document.querySelector(".projects-owlcot");
const canvas = scene.querySelector("canvas");
const button = scene.querySelector("button");
const ctx = canvas.getContext("2d");
const grid = document.createElement("canvas");
const pen = grid.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active), print");
const systemDark = matchMedia("(prefers-color-scheme: dark)");
const cycle = 9600;
let palette, dots, width, elapsed = 0, last, timer;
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

const heart = [".44.44.", "4444444", "4444444", ".44444.", "..444..", "...4..."];
const cup = ["44444444..", "411111144.", "3333333034", "2333333034", "233333344.", ".233332...", "..2222...."];
const head = [
  ".44...............44.", ".4344...........4434.", ".4333444444444443334.",
  ".4333333333333333334.", ".4332222333332222334.", "443444444333444444344",
  "434444444434444444434", "434444444444444444434", "434444444444444444434",
  "434444444444444444434", "434444444444444444434", ".4344444411144444434.",
  ".4322244441444422234.", "..43344444444443334..", "...433333333333334...",
  ".....44444444444....."
];
const body = [
  "...33333333333...", "..3344444444433..", ".334444444444433.",
  "33344424442444333", "33344444444444333", "23344244244244332",
  ".234444444444432.", "..2344444444432..", "...22333333322..."
];

function owl(x, jump, direction, time, sip, carrying) {
  const y = 39-jump;
  const blink = sip || [640, 3150, 8640].some(at => time>=at && time<at+170);
  rect(1,x-9,65,19,1);
  for (const side of [-1,1]) {
    const step = jump && side===direction ? 2 : 0;
    rect(3,x+side*5-2,y+24-step,5,2);
    rect(4,x+side*5-1,y+23-step,3,1);
  }
  sprite(body,x-8,y+15);
  const turn = direction;
  sprite(head,x-10+turn,y);
  // Keep the eyes dark and the cheeks luminous in both polarities of the display.
  const light = palette[0] === "#eef7f5";
  const eyeMask = light ? [".00000.", "0000000", "0000000", "0000000", "0000000", "0000000", ".00000."] : [];
  const pupil = light ? [".444.", "40444", "44444", "44444", ".444."] : [".000.", "04000", "00000", "00000", ".000."];
  for (const side of [-1,1]) {
    const eye = x+side*5+turn;
    sprite(eyeMask,eye-3,y+5);
    if (blink) sprite(light ? [".444.", "4...4"] : [".111.", "1...1"],eye-2,y+9);
    else sprite(pupil,eye-2+turn,y+6);
    if (jump && !carrying) {
      sprite(["2223", ".233", "..33"], x+(side<0 ? -11 : 8),y+16,side>0);
    }
  }
  if (carrying) {
    rect(2,x-7,y+17,4,3);
    rect(2,x+3,y+17,4,3);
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
  const lines = [10,16,7,12];
  lines.forEach((length,i) => {
    const progress = time>=8600 ? Math.floor((time-8600)/36) : 28;
    rect(i===0 ? 4 : 2,x+8+(i%2)*2,42+i*3,Math.min(length,Math.max(0,progress-i*5)),1);
  });
  if (time%900<500) rect(4,x+24,51,2,2);
  rect(3,x+28,59,10,2);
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
  rect(4,x+11+(time>=3100 && time<4700 ? 1 : -1),37,1,2);
  rect(3,x+22,38,3,2);
  rect(time>=3100 && time<4700 ? 4 : 2,x+27,38,3,2);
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
  if (time>=3350 && time<4550) {
    for (const dx of [13,15]) rect(3,x+dx,49,1,Math.min(5,1+Math.floor((time-3350)/65)));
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
  for (const [x,y] of [[-34,26],[35,21],[13,33],[-9,20]]) {
    const tone = Math.sin(time*Math.PI/1200+x)>.2 ? 3 : 1;
    rect(tone,mid+x,y,1,3);
    rect(tone,mid+x-1,y+1,3,1);
  }
  terminal(left,time);
  machine(right,time);
}

function coffeeBreak(left, right, time) {
  const home = left+52, counter = right-10;
  // Four little hops each way. The owl pauses to watch the pour and carries the cup home.
  const going = time<6200;
  const leg = Math.min(1,Math.max(0,(time-(going ? 1100 : 6200))/1920));
  const hop = (leg*4)%1;
  const jump = Math.round(6*4*hop*(1-hop));
  const x = Math.round(home+(counter-home)*(going ? leg : 1-leg));
  const sip = time>=5300 && time<5980;
  const carrying = (time>=850 && time<3130) || (time>=4900 && time<8380);
  const turn = time<850 || time>=8120 ? -1 : time<5000 ? 1 : time<6150 ? 0 : -1;
  owl(x,jump,turn,time,sip,carrying);
  moveCup(left, right, time, x, jump, sip);
  if (time>=5500 && time<6300) sprite(heart,counter-2,29-Math.floor((time-5500)/95));
}

function moveCup(left, right, time, x, jump, sip) {
  // Ease the cup into the wings, onto the drip tray and back to the desk.
  const ramp = (start, end) => Math.max(0,Math.min(1,(time-start)/(end-start)));
  const atDesk = 1-ramp(700,1050)+ramp(8120,8500);
  const onTray = ramp(3020,3330)-ramp(4600,5050);
  const held = 1-atDesk-onTray;
  const lift = ramp(5070,5350)-ramp(5840,6120);
  const cupX = Math.round(atDesk*(left+35)+onTray*(right+11)+held*(x-4));
  const cupY = Math.round(52+held*(3-jump-5*lift));
  sprite(cup,cupX,cupY);
  if (time>=4300 && time<8500 && !sip) steam(cupX+2,cupY-2,time);
}

function draw(time) {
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
  palette = dark
    ? ["#06191f","#133740","#27616b","#52a4ad","#a5e8e5"]
    : ["#eef7f5","#c9e3e0","#84bbb9","#357d81","#08464f"];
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
  draw(still.matches ? 5750 : elapsed);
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
