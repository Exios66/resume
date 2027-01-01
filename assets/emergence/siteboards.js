// What is printed on the lower level: the notice on the middle pier, a name over each arch and a board at each barrier, the
// prices over the car, the scale along the ledger's table, and the faces of the slot machine. Set as the museum's other
// prints are (lettering.js) and hung by prints.js.
import { origin } from "./origins.js";
import { cellar, arch, sites, inSite, tiers, paid } from "./undercroft.js";
import { ledger, gantry, slot, crates } from "./worksites.js";
import { joiner } from "./casework.js";
import { made } from "./materials.js";
import { serif, inks, line, lines, slab, rule, enamel } from "./lettering.js";
const { PI, sin, cos } = Math;

const brass = "#e4b266", soft = "#c9c3d6";
// The physical barriers mark the closed halls. Each label points to a detail visible beyond it.
const told = [
  ["Insurance reserves","76%","of outcomes fell within the predicted 95% ranges.",
    "The study followed 332 US insurance books from 2007 to 2016. On the table, solid columns show payments and wire outlines show forecasts in a worked example."],
  ["Driving and premiums","60%","of simulated drivers qualified for a discount.",
    "Read the five price factors above the car. At ×0.70 a driver pays 30% less than the base rate. At ×1.25 the same rate rises by 25%. All driver records are synthetic."],
  ["Experimental design","7","kinds of shock can disrupt this simulated town.",
    "Five shocks affect groups and two affect individuals. Researchers can use 10 questionnaires to track responses. The model town illustrates the design. There are no findings yet."],
  ["Games of chance","1 of 37","slot machines is on display.",
    "Look for the three reels beneath the half-lit sign. This satirical casino uses fictional chips. Not affiliated with MGM Resorts International or the real Mandalay Bay."]
];
const board = ({ name }, [section,big,what,rest], index) => (ctx, w, h) => {
  enamel(ctx,w,h);
  line(ctx,section.toUpperCase(),65,94,25,{ weight:600, color:brass, apart:3, wide:730 });
  line(ctx,"0"+(index+1),933,94,30,{ weight:500, color:brass, align:"right" });
  line(ctx,name,62,182,74,{ font:serif, weight:500, color:inks.cream, apart:-1, wide:876 });
  rule(ctx,64,212,w-128,"#e4b26688",2);
  const wide = line(ctx,big,60,352,118,{ font:serif, weight:500, color:"#ffda91", apart:-2 });
  lines(ctx,what,94+wide,292,36,{ weight:600, color:inks.cream, wide:w-166-wide, lead:1.24 });
  lines(ctx,rest,64,427,34,{ color:soft, wide:w-128, lead:1.32 });
  rule(ctx,64,h-109,w-128,"#e4b26688",2);
  line(ctx,"LOWER LEVEL",64,h-62,23,{ color:brass, weight:600, apart:3 });
  line(ctx,"Not open yet",w-64,h-61,29,{ weight:500, color:inks.cream, align:"right" });
};
function notice(ctx, w, h) {
  enamel(ctx,w,h);
  line(ctx,"THE LOWER LEVEL",w/2,104,30,{ weight:600, color:brass, align:"center", apart:5 });
  line(ctx,"Four halls in progress",w/2,190,80,{ font:serif, weight:500, color:inks.cream, align:"center", apart:-1 });
  lines(ctx,"Look over each barrier for a preview. The labels explain what to look for.",w/2,254,35,{ color:soft, align:"center", wide:760, lead:1.36 });
  rule(ctx,70,376,w-140,"#e4b26688",2);
  sites.forEach(({ name },k) => {
    const y = 446+(k%2)*66, left = k<2;
    line(ctx,left ? "←" : "→",left ? 72 : w-72,y,40,{ weight:600, color:brass, align:left ? "left" : "right" });
    line(ctx,name,left ? 128 : w-128,y,36,{ weight:600, color:inks.cream, align:left ? "left" : "right", wide:350 });
  });
  rule(ctx,70,556,w-140,"#e4b26688",2);
  line(ctx,"The lift behind you goes back up to the hall.",w/2,616,32,{ color:soft, align:"center" });
}
// A price: green for less than the usual, red for more.
const price = k => (ctx, w, h) => {
  const less = tiers[k]<"×1";
  slab(ctx,0,0,w,h,38,"#efe6d2"); slab(ctx,18,18,w-36,h-36,26,less ? "#0c5a4c" : "#8f2320");
  line(ctx,["SAFEST FIFTH","SECOND","MIDDLE","FOURTH","RISKIEST FIFTH"][k],w/2,138,82,{ weight:600, color:"#f6ead2", align:"center", apart:4, wide:860 });
  line(ctx,tiers[k],w/2,h-108,318,{ weight:600, color:"#fffaf0", align:"center", apart:-6, wide:880 });
};
function scale(ctx, w, h) {
  ctx.fillStyle = "#0d1430"; ctx.fillRect(0,0,w,h); ctx.fillStyle = brass; ctx.fillRect(0,0,w,2); ctx.fillRect(0,h-2,w,2);
  for (let k=0;k<10;k++) line(ctx,String(k+1),(k+.5)*w/10,37,27,{ weight:600, color:inks.cream, align:"center" });
  line(ctx,"Accidents by year, the oldest on the left. Each row back is one more year. Height: all paid by then.",w/2,68,18.5,{ color:soft, align:"center", wide:960 });
}
function reels(ctx, w, h) {
  ctx.fillStyle = "#17120f"; ctx.fillRect(0,0,w,h);
  const wide = 296, bell = (x,y,s) => { ctx.fillStyle = "#c98a1e"; ctx.beginPath(); ctx.moveTo(x-s,y+s*.62); ctx.quadraticCurveTo(x-s*.62,y+s*.3,x-s*.6,y-s*.2); ctx.quadraticCurveTo(x-s*.5,y-s*.95,x,y-s*.95); ctx.quadraticCurveTo(x+s*.5,y-s*.95,x+s*.6,y-s*.2); ctx.quadraticCurveTo(x+s*.62,y+s*.3,x+s,y+s*.62); ctx.fill(); ctx.beginPath(); ctx.arc(x,y+s*.72,s*.22,0,7); ctx.fill(); };
  const seven = (x,y,s) => line(ctx,"7",x,y+s*.95,s*2.7,{ font:serif, weight:500, color:"#b3201f", align:"center" });
  const wave = (x,y,s) => { ctx.strokeStyle = "#11717c"; ctx.lineWidth = s*.24; ctx.lineCap = "round"; for (const d of [-.5,0,.5]) { ctx.beginPath(); for (let i=0;i<=24;i++) { const t = i/24; ctx.lineTo(x-s+2*s*t,y+d*s*1.1+s*.2*sin(t*PI*4)); } ctx.stroke(); } };
  const rows = [[bell,seven,wave],[seven,wave,bell],[wave,bell,seven]];
  for (let r=0;r<3;r++) {
    const x = 28+r*324;
    ctx.save(); ctx.beginPath(); ctx.rect(x,24,wide,h-48); ctx.clip();
    ctx.fillStyle = "#f8f0de"; ctx.fillRect(x,24,wide,h-48);
    rows.forEach((row,k) => row[r](x+wide/2,h/2+(k-1)*262,78));
    // A reel is a drum: it turns away above and below.
    const round = ctx.createLinearGradient(0,24,0,h-24);
    for (const [t,c] of [[0,"#1c1206e8"],[.24,"#1c120640"],[.5,"#1c120600"],[.76,"#1c120640"],[1,"#1c1206e8"]]) round.addColorStop(t,c);
    ctx.fillStyle = round; ctx.fillRect(x,24,wide,h-48); ctx.restore();
  }
  ctx.fillStyle = "#c22b2a"; ctx.fillRect(14,h/2-2.5,w-28,5);
}
function belly(ctx, w, h) {
  const deep = ctx.createLinearGradient(0,0,0,h); deep.addColorStop(0,"#2a1150"); deep.addColorStop(.62,"#8a1f5c"); deep.addColorStop(1,"#e0653a");
  ctx.fillStyle = deep; ctx.fillRect(0,0,w,h);
  // A low sun over the water, and two palms.
  ctx.fillStyle = "#ffd27a"; ctx.beginPath(); ctx.arc(w/2,h*.70,150,PI,0); ctx.fill();
  ctx.fillStyle = "#1a0f3c"; ctx.fillRect(0,h*.70,w,h*.30);
  for (let k=0;k<6;k++) { ctx.fillStyle = "#ffb35c"+["cc","aa","88","66","44","22"][k]; const s = 150-k*16; ctx.fillRect(w/2-s,h*.725+k*34,2*s,9); }
  ctx.strokeStyle = ctx.fillStyle = "#12092b"; ctx.lineCap = "round";
  for (const s of [-1,1]) {
    const x = w/2+s*330, y = h*.72; ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x-s*8,y-150,x-s*38,y-270); ctx.stroke();
    for (let k=0;k<7;k++) { const a = PI*(1.02+k*.16), u = x-s*38, v = y-270; ctx.beginPath(); ctx.moveTo(u,v); ctx.quadraticCurveTo(u+90*cos(a),v+90*sin(a)-34,u+150*cos(a),v+120*sin(a)+36); ctx.quadraticCurveTo(u+80*cos(a),v+70*sin(a)-6,u,v+8); ctx.fill(); }
  }
  line(ctx,"The Mandalay Bay",w/2,150,104,{ font:serif, weight:500, color:"#ffe9c4", align:"center" });
  line(ctx,"Fictional chips only",w/2,h-62,58,{ weight:600, color:"#ffe9c4", align:"center" });
}
function crown(ctx, w, h) {
  const deep = ctx.createLinearGradient(0,0,0,h); deep.addColorStop(0,"#ffcf73"); deep.addColorStop(1,"#f08a3c");
  ctx.fillStyle = deep; ctx.fillRect(0,0,w,h);
  line(ctx,"PLAY FOR NOTHING",w/2,h*.44,96,{ weight:600, color:"#5a1034", align:"center", apart:3, wide:900 });
  line(ctx,"and win the same",w/2,h*.44+128,100,{ font:serif, weight:500, color:"#5a1034", align:"center" });
}
const stencil = (...rows) => (ctx, w) => rows.forEach(([text,y,size]) => line(ctx,text,w/2,y,size,{ weight:600, color:"#3a2413", align:"center", apart:6, wide:w-40 }));

const back = arch.thick, hung = (site, x, y, z, w, h, draw, more = {}) => ({ at:[...inSite(site,x,y),z], face:site.turn+PI+(more.turned ?? 0), w, h, draw, light:1, ...more });
const inSlot = (a, b, z, w, h, draw, more) => { const { x, y, turn } = slot; return hung(sites[3],x+a*cos(turn)+b*sin(turn),back+y-a*sin(turn)+b*cos(turn),z,w,h,draw,{ turned:turn, ...more }); };
const onCrate = ({ x, y, z, d, h, turn }, w, high, draw) => { const b = -d/2-.004; return hung(sites[3],x+b*sin(turn),back+y+b*cos(turn),z+h/2,w,high,draw,{ turned:turn, light:.85 }); };
const board0 = { x:1.10, y:-.50, z:1.02, w:.88, h:.66, lean:.62 };
export const stands = sites.map((site,k) => hung(site,board0.x,board0.y,board0.z,board0.w,board0.h,board(site,told[k],k),{ lean:board0.lean, name:site.slug }));
// A second tablet sits across each stand’s posts, under its sloping reading surface.
const histories = sites.map(site => origin(site.slug,{
  at:[...inSite(site,board0.x,board0.y+.035),.43], face:site.turn+PI, w:.8
}));
// The notice hangs clear of the rough stone of its pier, on a plate of bronze.
const hangs = .085;
export const noticeBack = kit => joiner(kit).block(0,cellar.pier-hangs/2+.004,1.52,.90,hangs,.634,made("bronze"),.012);
export const boards = { tint:[1,.93,.83], prints:[
  { at:[0,cellar.pier-hangs,1.52], face:PI, w:.84, h:.574, draw:notice, light:1.05 },
  ...histories.map(label => label.print),
  ...stands,
  ...tiers.map((_,k) => hung(sites[1],(k-2)*gantry.apart,back+gantry.y-.020,gantry.z,...gantry.plate,price(k),{ light:1.05, glow:.10 })),
  hung(sites[0],ledger.x,back+ledger.y-(paid.length*ledger.pitch)/2-.004,.235,paid.length*ledger.pitch,.17,scale,{ light:.95 }),
  inSlot(0,slot.front+.034,1.11,.50,.33,reels,{ lean:.087, light:1.05, glow:.10 }),
  inSlot(0,slot.front-.004,.40,.50,.42,belly,{ light:1.1, glow:.16 }),
  inSlot(0,slot.front-.026,1.57,.56,.25,crown,{ light:1.1, glow:.34 }),
  onCrate(crates[0],.70,.36,stencil(["SLOT MACHINES",170,96],["2 TO 37",420,112])),
  onCrate(crates[1],.56,.20,stencil(["FICTIONAL CHIPS",216,108]))
] };

export const siteLabels = stands.flatMap((print,i) => {
  const [,big,what,rest] = told[i];
  return [histories[i],{ print, title:sites[i].name, notes:[big+" "+what,rest,"This hall is still under construction."] }];
});
