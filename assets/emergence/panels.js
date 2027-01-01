// One panel in each of three project rooms, at the edge of its walk, for the thing its exhibit cannot show by itself: how far
// a projected flight can be trusted, how plain waves make a freak one, and the ant's two rules with what comes of them.
// Every number is from the project's case study, and what is drawn is worked out here from it.
import { origin, tablet } from "./origins.js";
import { arrow, enamel, heading, inks, line, rule, serif } from "./lettering.js";
import { panelStand } from "./casework.js";
const { cos, PI, abs } = Math;
const tau = PI*2, gold = "#ffd894", pale = "#d9dcee", dim = "#a9b0cf", sea = "#7fe0ec", warm = "#ff9d6b";

const opened = (ctx, w, h, over, said, note) => {
  enamel(ctx,w,h,"#0b1735");
  heading(ctx,over,said,58,66,37,{ color:inks.cream, accent:gold });
  if (note) line(ctx,note,58,134,16,{ color:pale, wide:884 });
};

// --- Flight deck: AeroGlobe's motion model against the day's own reports (projects/aeroglobe.qmd, "How accurate is it?") ---
// The four cohorts differ. These are median errors from the AeroGlobe comparison table, not a flight path.
export const ahead = [
  ["1 minute","3,414","143 m","136 m","11.8 km"],
  ["5 minutes","2,933","1.5 km","1.4 km","62 km"],
  ["30 minutes","1,985","41 km","41 km","378 km"],
  ["60 minutes","1,328","105 km","104 km","769 km"]
];
function trusted(ctx, w, h) {
  opened(ctx,w,h,"AeroGlobe    /    Flight deck","How far off course?",
    "Median distance from each aircraft’s reported position after the 16:00 UTC cutoff.");
  const columns = [58,342,540,755,942];
  const field = (name,i,y,size,color,weight) => line(ctx,name,columns[i],y,size,{ align:i ? "right" : "left", color, weight });
  ["Time ahead","Aircraft","Motion model","Straight flight","Stationary"].forEach((name,i) =>
    field(name,i,192,19,i===2 ? sea : i===3 ? gold : pale,600));
  rule(ctx,58,208,884,"#8899b7",1.5);
  ahead.forEach((row,k) => {
    const y = 244+k*47;
    row.forEach((text,i) => field(text,i,y,i===1 ? 20 : 23,[inks.cream,dim,sea,gold,pale][i],i===2 || i===3 ? 600 : 400));
    rule(ctx,58,y+14,884,"#495b76");
  });
  line(ctx,"Flying straight matched or beat the model at every interval.",58,447,22,{ color:inks.cream, weight:500 });
}

// --- Tide hall: a focused wave, as the Wave Laboratory makes one on purpose (projects/wave-laboratory.qmd) ---
// Six plain waves, each a length and a height, whose crests all pass one place at one moment.
export const plain = [[424,15],[303,19],[229,17],[178,13],[141,9],[113,7]];
export const surface = x => plain.reduce((sum,[long,high]) => sum+high*cos(x*tau/long),0);
function lined(ctx, w, h) {
  opened(ctx,w,h,"Wave Laboratory    /    Illustration","When the crests line up","Six waves meet at one point. The gold dots mark their crests.");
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
  line(ctx,"Sum",58,low-46,16,{ color:pale });
  line(ctx,"Combined crest",mid+48,315,19,{ color:gold, weight:600 });
  line(ctx,"At the end of the pier, use the computer on the left to build your own sea.",58,h-44,17,{ color:pale, wide:884 });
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
  const shots = [[1000,"1,000 steps","Cluster",372,22],[onset,"9,977 steps","Onset",520,32],[12000,"12,000 steps","Highway",800,-23]], cell = 2.9;
  shots.forEach(([steps,name,said,x,middle],i) => {
    const y = 226, squares = painted(steps);
    for (const [at,k] of squares) {
      const [a,b] = at.split(",").map(Number);
      ctx.fillStyle = k>onset ? gold : "#6fd0de";
      ctx.fillRect(x+(a+6)*cell,y+(b+4)*cell,cell*.9,cell*.9);
    }
    line(ctx,name,x+middle,h-116,17,{ weight:600, color:inks.cream, align:"center" }); line(ctx,said,x+middle,h-94,16,{ color:i===2 ? gold : pale, align:"center" });
  });
  line(ctx,"Gold marks new tiles. The highway repeats every 104 steps.",330,h-50,15.5,{ color:pale, wide:612 });
}

const size = { w:1.36, h:.68, lean:.92, light:1.04, fall:.12 };
// Where each stands, and how far in from it nobody can walk (rooms.js).
export const panels = {
  1:{ ...size, at:[-4.02,-2.55,1.0], face:PI/2, draw:trusted, inner:3.42 },
  3:{ ...size, at:[1.52,-1.30,.98], face:-PI/2, draw:lined, inner:.98 },
  5:{ ...size, at:[-2.18,-2.40,1.0], face:PI/2, draw:ruled, inner:1.60 }
};

// Three original studies. The labels borrow their equations and integration steps from the running models.
export const studies = {
  0:[1,3.36,"Nietzsche imagined living every moment again, exactly as before. Release the two paths. A difference of one millionth takes them to different places, yet both return to the same two lobes. What, then, has returned?"],
  2:[0,2.86,"Watch the quiet after a burst. Each quick loop marks a spike. A much slower change in the model cell lets it fall silent and fire again. The rhythm comes from their interaction. This is a simulation of a neuron."],
  4:[2,3.14,"Walk to one side of the spiral. At the rim the line rises, folds and returns close to the centre. The staircase repeats a familiar turn. The curve inside keeps finding a slightly different way home."]
};
const studyNames = { 0:"The Eternal Return", 2:"Between bursts", 4:"A fold in time" };
export const studyPanels = Object.fromEntries(Object.entries(studies).map(([room,[index,x,story]]) => {
  const { print } = tablet(studyNames[room],story,{ ...size, at:[-x,-1.86,1.02],face:PI/2,inner:x-.52 },"Studies in Emergence   /   0"+(index+1));
  return [room,print];
}));
export function studyLabels(models) {
  return Object.fromEntries(Object.entries(studies).map(([room,[index,,story]]) => {
    const { title, series, equations, dt } = models[index];
    return [room,[{ print:studyPanels[room],title,series,notes:[story],
      rates:equations.map((rhs,i) => "d"+"xyz"[i]+"/dt = "+rhs), dt }]];
  }));
}

export const beside = (room, x, y) => { const p = panels[room] ?? studyPanels[room]; return !p || x*p.at[0]<0 || abs(x)<p.inner || abs(y-p.at[1])>p.w/2+.22; };
const tint = { 1:[.95,.99,1.06], 3:[.95,1.,1.03], 5:[.95,1.,1.02] };
// An upright enamel tablet fixed across the two posts, clear of the sloping tray.
export const introductions = {};
for (const [room,slug] of [[1,"aeroglobe"],[3,"wave-laboratory"],[5,"langtons-ant"]]) {
  const { at:[x,y], face } = panels[room];
  introductions[room] = origin(slug,{ at:[x-.035*Math.sin(face),y,.46], w:1.02, face });
}
export const panelPrints = Object.fromEntries(Object.entries(panels).map(([room,print]) => [room,{ prints:[print,introductions[room].print], tint:tint[room] }]));
for (const [id,print] of Object.entries(studyPanels)) panelPrints[id] = { prints:[print], tint:[1,.98,.96] };
export function panel(room,kit) {
  const print = panels[room] ?? studyPanels[room];
  if (print) panelStand(kit,print);
}

export const panelLabels = {
  1:{ print:panels[1], title:"Flight prediction", notes:["AeroGlobe cut the recording at 16:00 UTC and compared predicted positions with later reports. The figures are median errors for aircraft still in range and airborne.",
    ...ahead.map(([time,n,model,straight,still]) => time+" · "+n+" aircraft · model "+model+" · straight flight "+straight+" · stationary "+still+".")] },
  3:{ print:panels[3], title:"Constructive interference", notes:["The six illustrative waves reach their crests together. Adding their elevations produces the larger wave below.","Try it at the helm. Open Wave Laboratory on the computer to the left of the boat. Change the wind and watch how the hull responds."] },
  5:{ print:panels[5], title:"Langton’s ant", notes:["Turn right on a blank square or left on a painted one. Flip the square and move forward one step.","These snapshots follow the same walk from a blank grid. After 9,977 steps the ant begins a highway whose pattern repeats every 104 steps."] }
};
