// One panel in each of three project rooms, at the edge of its walk, for the thing its exhibit cannot show by itself: how far
// a projected flight can be trusted, how plain waves make a freak one, and the ant's two rules with what comes of them.
// Every number is from the project's case study, and what is drawn is worked out here from it.
import { arrow, enamel, heading, inks, line, rule, serif } from "./lettering.js";
import { panelStand } from "./casework.js";
const { cos, PI, abs, max } = Math;
const tau = PI*2, gold = "#ffd894", pale = "#d9dcee", dim = "#a9b0cf", sea = "#7fe0ec", warm = "#ff9d6b";

const opened = (ctx, w, h, over, said, note) => {
  enamel(ctx,w,h,"#0b1735");
  heading(ctx,over,said,58,66,37,{ color:inks.cream, accent:gold });
  if (note) line(ctx,note,58,134,16,{ color:pale, wide:884 });
};

// --- Flight deck: AeroGlobe's motion model against the day's own reports (projects/aeroglobe.qmd, "How accurate is it?") ---
// Minutes ahead, how far on the aircraft were by then, and how far off the model put them: medians, in kilometres.
export const ahead = [["1 minute",11.8,.143,"143 m"],["5 minutes",62,1.5,"1.5 km"],["30 minutes",378,41,"41 km"],["1 hour",769,105,"105 km"]];
function trusted(ctx, w, h) {
  opened(ctx,w,h,"Past the end of the recording","How far ahead can you trust it?","The day was stopped at 16:00 and every aircraft flown on by the model. Half of them were inside each circle.");
  const from = 84, y = 292, k = .94, x = far => from+far*k;
  // The room for error grows with the way flown; both are to the same scale.
  ctx.beginPath(); ctx.moveTo(from,y);
  for (const s of [1,-1]) for (const [,far,miss] of s>0 ? ahead : [...ahead].reverse()) ctx.lineTo(x(far),y+s*miss*k);
  ctx.closePath();
  const haze = ctx.createLinearGradient(from,0,x(769),0); haze.addColorStop(0,"#ff9d6b00"); haze.addColorStop(1,"#ff9d6b40");
  // It ends where the last circle takes over, which holds the same haze.
  ctx.save(); ctx.clip();
  ctx.beginPath(); ctx.rect(0,0,w,h); ctx.arc(x(769),y,105*k,0,tau,true); ctx.fillStyle = haze; ctx.fill("evenodd");
  ctx.restore();
  ctx.beginPath(); ctx.arc(x(769),y,105*k,0,tau); ctx.fillStyle = "#ff9d6b38"; ctx.fill();
  ctx.strokeStyle = sea; ctx.lineWidth = 2; ctx.setLineDash([7,6]); ctx.beginPath(); ctx.moveTo(from+20,y); ctx.lineTo(x(769),y); ctx.stroke(); ctx.setLineDash([]);
  // The aircraft, from above.
  ctx.save(); ctx.translate(from-4,y); ctx.fillStyle = inks.cream; ctx.beginPath();
  for (const [a,b] of [[20,0],[13,3],[5,3],[-5,17],[-9,17],[-4,3],[-13,2.5],[-17,8],[-20,8],[-18,0],[-20,-8],[-17,-8],[-13,-2.5],[-4,-3],[-9,-17],[-5,-17],[5,-3],[13,-3]]) ctx.lineTo(a,b);
  ctx.closePath(); ctx.fill(); ctx.restore();
  const named = (at, v, when, miss, align = "center") => { line(ctx,when,at,v,16,{ color:pale, align }); line(ctx,miss,at,v+28,27,{ font:serif, weight:500, color:warm, align }); };
  const ringed = ([,far,miss]) => { ctx.beginPath(); ctx.arc(x(far),y,max(2.6,miss*k),0,tau); ctx.lineWidth = 2; ctx.strokeStyle = warm; if (miss<2) { ctx.fillStyle = warm; ctx.fill(); } else ctx.stroke(); ctx.beginPath(); ctx.arc(x(far),y,2.6,0,tau); ctx.fillStyle = sea; if (miss>2) ctx.fill(); };
  ahead.forEach(ringed);
  const lead = (at, v, u) => { ctx.strokeStyle = dim; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(at,v); ctx.lineTo(at,u); ctx.stroke(); };
  lead(x(11.8),y-22,y-52); named(x(11.8)-12,y-92,"1 minute","143 m","left");
  lead(x(62),y+7,y+42); named(x(62)-8,y+62,"5 minutes","1.5 km","left");
  named(x(378),y-88,"30 minutes","41 km"); lead(x(378),y-52,y-44);
  named(x(769),y-52,"1 hour","105 km");
  rule(ctx,58,h-84,884,"#46548a");
  line(ctx,"Flying straight on does as well. The model’s turns make the picture more believable, not more accurate.",58,h-50,16,{ color:pale, wide:884 });
}

// --- Tide hall: a focused wave, as the Wave Laboratory makes one on purpose (projects/wave-laboratory.qmd) ---
// Six plain waves, each a length and a height, whose crests all pass one place at one moment.
export const plain = [[424,15],[303,19],[229,17],[178,13],[141,9],[113,7]];
export const surface = x => plain.reduce((sum,[long,high]) => sum+high*cos(x*tau/long),0);
function lined(ctx, w, h) {
  opened(ctx,w,h,"A freak wave, on purpose","When the crests line up","Six plain waves. Each is small, and in one place all of their crests meet.");
  const mid = 560, from = 58, to = 942, trace = (y, fn, color, thick) => {
    ctx.strokeStyle = color; ctx.lineWidth = thick; ctx.lineJoin = "round"; ctx.beginPath();
    for (let x=from;x<=to;x+=2) ctx.lineTo(x,y-fn(x-mid));
    ctx.stroke();
  };
  const low = 386;
  ctx.setLineDash([3,6]); ctx.strokeStyle = gold; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(mid,150); ctx.lineTo(mid,low-84); ctx.stroke(); ctx.setLineDash([]);
  plain.forEach(([long,high],i) => {
    const y = 166+i*24;
    trace(y,x => high*.62*cos(x*tau/long),"hsl("+(196-i*5)+" 62% "+(52+i*4)+"%)",1.8);
    ctx.beginPath(); ctx.arc(mid,y-high*.62,3,0,tau); ctx.fillStyle = gold; ctx.fill();
  });
  // The six added together, at the same scale across.
  ctx.beginPath(); ctx.moveTo(from,h-72);
  for (let x=from;x<=to;x+=2) ctx.lineTo(x,low-surface(x-mid));
  ctx.lineTo(to,h-72); ctx.closePath();
  const water = ctx.createLinearGradient(0,low-80,0,h-72); water.addColorStop(0,"#2fa6b8cc"); water.addColorStop(1,"#0d3f6322");
  ctx.fillStyle = water; ctx.fill();
  trace(low,surface,inks.cream,3);
  line(ctx,"Together",58,low-46,16,{ color:pale });
  line(ctx,"18.5 m",mid+62,low-62,30,{ font:serif, weight:500, color:gold }); line(ctx,"the crest of the Draupner wave",mid+62,low-40,15,{ color:pale, wide:310 });
  line(ctx,"The Draupner wave was real, in a sea whose large waves were 11.9 m high. The lab builds one like it this way.",58,h-42,16,{ color:pale, wide:884 });
}

// --- The lattice: Langton's ant (projects/langtons-ant.qmd) ---
// The painted squares after so many steps, each with the step that last painted it.
export function painted(steps) {
  const on = new Map();
  let x = 0, y = 0, way = 0;
  for (let k=1;k<=steps;k++) {
    const at = x+","+y;
    if (on.has(at)) { on.delete(at); way = (way+3)%4; } else { on.set(at,k); way = (way+1)%4; }
    x += [0,1,0,-1][way]; y += [-1,0,1,0][way];
  }
  return on;
}
export const onset = 9977;
function ruled(ctx, w, h) {
  opened(ctx,w,h,"Langton’s ant","Two rules, and then a road");
  const tile = 44, ant = (x, y, way) => {
    ctx.save(); ctx.translate(x,y); ctx.rotate(way*PI/2); ctx.fillStyle = gold; ctx.beginPath();
    for (const [a,b] of [[0,-14],[10,11],[0,5],[-10,11]]) ctx.lineTo(a,b);
    ctx.closePath(); ctx.fill(); ctx.restore();
  };
  const square = (x, y, filled) => { ctx.fillStyle = filled ? "#2f8d9d" : "#14234a"; ctx.fillRect(x-tile/2,y-tile/2,tile,tile); ctx.strokeStyle = filled ? sea : "#5f6da3"; ctx.lineWidth = 1.6; ctx.strokeRect(x-tile/2,y-tile/2,tile,tile); };
  [["On a blank square","it turns right, paints it","and steps forward.",false],["On a painted square","it turns left, wipes it","and steps forward.",true]].forEach(([name,a,b,full],i) => {
    const y = 160+i*146, s = full ? -1 : 1;
    // Before and after.
    square(84,y,full); ant(84,y,0);
    arrow(ctx,[[118,y],[146,y]],{ color:dim, thick:2, head:7 });
    const here = full ? 226 : 180;
    square(here,y,!full); square(here+s*tile,y,false); ant(here+s*tile,y,s);
    line(ctx,name,60,y+50,18,{ weight:600, color:inks.cream, wide:240 }); line(ctx,a,60,y+72,16,{ color:pale, wide:240 }); line(ctx,b,60,y+93,16,{ color:pale, wide:240 });
  });
  // What it has painted, all to one scale. The road is what it adds after the onset.
  const shots = [[1000,"1,000 steps","a blot",372,22],[onset,"9,977 steps","a scribble",520,32],[12000,"12,000 steps","a road",800,-23]], cell = 2.9;
  shots.forEach(([steps,name,said,x,middle],i) => {
    const y = 226, squares = painted(steps);
    for (const [at,k] of squares) {
      const [a,b] = at.split(",").map(Number);
      ctx.fillStyle = k>onset ? gold : "#6fd0de";
      ctx.fillRect(x+(a+6)*cell,y+(b+4)*cell,cell*.9,cell*.9);
    }
    line(ctx,name,x+middle,h-116,17,{ weight:600, color:inks.cream, align:"center" }); line(ctx,said,x+middle,h-94,16,{ color:i===2 ? gold : pale, align:"center" });
  });
  line(ctx,"The road repeats every 104 steps. Whether one always comes is still an open question.",330,h-50,15.5,{ color:pale, wide:612 });
}

const size = { w:1.36, h:.68, lean:.92, light:1.04, fall:.12 };
// Where each stands, and how far in from it nobody can walk (rooms.js).
export const panels = {
  1:{ ...size, at:[-4.02,-2.55,1.0], face:PI/2, draw:trusted, inner:3.42 },
  3:{ ...size, at:[1.52,-1.30,.98], face:-PI/2, draw:lined, inner:.98 },
  5:{ ...size, at:[-2.18,-2.40,1.0], face:PI/2, draw:ruled, inner:1.60 }
};
export const beside = (room, x, y) => { const p = panels[room]; return !p || x*p.at[0]<0 || abs(x)<p.inner || abs(y-p.at[1])>p.w/2+.22; };
const tint = { 1:[.95,.99,1.06], 3:[.95,1.,1.03], 5:[.95,1.,1.02] };
export const panelPrints = Object.fromEntries(Object.entries(panels).map(([room,print]) => [room,{ prints:[print], tint:tint[room] }]));
export const panel = (room, kit) => panels[room] && panelStand(kit,panels[room]);
