// The museum's plan: six rooms as wings round the rotunda, the aquarium under its pool, the glasshouse
// garden to the east, the round sorting hall to the west, the wave room to the southeast and the lift upstairs. Shares the first-person view's bays.
import { spaces } from "./rooms.js?v=6719f626af";
import { bays } from "./bays.js?v=4ecbfd920e";
import { kinds } from "./mailroom.js?v=85c1ba6bd2";
import { lift } from "./lift.js?v=923460db74";

// The visitor on the plan: the night watch's owl, one square per pixel.
const owl = [
  " kk     kk ", " kbk   kbk ", " kbbkkkbbk ", " kbbbbbbbk ",
  "kbooobooobk", "kbokobokobk", "kbooogooobk", "kbbbbgbbbbk",
  "kblwlwlwlbk", "kblllwlllbk", "kbblwlwlbbk", " kbblllbbk ",
  "  kbbbbbk  ", "   kgkgk   "
];
const plumage = { k:"#0a1124", b:"#8a6547", l:"#e9d3a8", o:"#fff2c9", g:"#ffb347", w:"#b98d5f" };

// Each wing's floor takes the colour its room is lit in.
const floors = ["#34398c","#216b95","#86285f","#17757a","#9a4a34","#1a6b57"];

const turn = Math.PI/3, brass = "#d7a968", ink = "#0a1326", gilt = "#ffd891";
// The sorting hall: a round floor, u west of the rotunda's middle and r across it, at the end of a short passage.
const post = bays[6], drum = { u:.438, r:.094 }, neck = .3;
// The wave room lies between two wings, past a passage of its own: its turn, how far out it begins and ends, and half its width.
const baths = { turn:turn*2.5, from:.40, to:.585, half:.070 };

// The glasshouse: its porch fits between two wings, and where the screen is wide enough the garden runs its
// full length beyond them.
function glasshouse(width, size) {
  const reach = Math.min(1.02,width/2/size-.02), long = reach>.8;
  return { long, end:long ? reach : Math.min(.545,reach-.012), half:long ? .132 : .150 };
}

// Where the plan lies on the canvas, and what it is drawn with.
function drafting(ctx, free) {
  const { width, height } = ctx.canvas;
  // How far the plan and its names reach from the middle. Below, a project is named under its room.
  const above = .563, below = .607, size = Math.min(width*.88, height*.57, (free[1]-free[0])/(above+below));
  const cx = width/2, cy = Math.max(free[0]+size*above,Math.min(free[1]-size*below,height*.43));
  const r = size*.38, unit = Math.min(width/375,height/800);
  const at = (radius,a) => [cx+radius*Math.sin(a),cy-radius*Math.cos(a)];
  const spot = (x,y,radius,style) => { ctx.beginPath(); ctx.arc(x,y,radius,0,2*Math.PI); ctx.fillStyle=style; ctx.fill(); };
  const disc = (radius,style) => spot(cx,cy,radius,style);
  const ring = (radius,line,style) => { ctx.beginPath(); ctx.arc(cx,cy,radius,0,2*Math.PI); ctx.lineWidth=line; ctx.strokeStyle=style; ctx.stroke(); };
  // One sector of a ring, in turns from north.
  const sector = (inner,outer,from,to,style) => {
    ctx.beginPath();
    ctx.arc(cx,cy,outer,from-Math.PI/2,to-Math.PI/2);
    ctx.arc(cx,cy,inner,to-Math.PI/2,from-Math.PI/2,true);
    ctx.closePath(); ctx.fillStyle=style; ctx.fill();
  };
  const outline = points => { ctx.beginPath(); points.forEach(([x,y]) => ctx.lineTo(x,y)); ctx.closePath(); };
  // From the middle, in parts of the plan's size: g toward the garden and m toward the sorting hall.
  const g = (u,v) => [cx+size*u,cy+size*v], m = (u,v) => [cx-size*u,cy+size*v];
  return { ctx,width,height,size,cx,cy,r,unit,at,spot,disc,ring,sector,outline,g,m,...glasshouse(width,size) };
}

function backdrop({ ctx, size, cx, cy, width, height }) {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.lineCap = ctx.lineJoin = "round";
  const night = ctx.createRadialGradient(cx,cy,size*.1,cx,cy,Math.max(width,height)*.7);
  night.addColorStop(0,"#1a2c50"); night.addColorStop(1,"#070b1a");
  ctx.fillStyle = night;
  ctx.fillRect(0,0,width,height);
}

// A gravel path about (u,v).
function path({ ctx, size, cx, cy }, u, v, w, h) {
  ctx.fillStyle="#a9bdb4";
  ctx.fillRect(cx+size*(u-w/2),cy+size*(v-h/2),size*w,size*h);
}

function blossom({ size, spot, g }, u, v, s) {
  for (let k=0; k<5; k++) spot(...g(u+s*.62*Math.sin(k*1.257),v+s*.62*Math.cos(k*1.257)),size*s*.66,"#f08fb4");
  spot(...g(u,v),size*s*.5,"#ffc1d6");
}

function longGarden(plan) {
  const { ctx, size, cx, cy, spot, outline, g, end } = plan;
  const mid = .5+(end-.5)*.56, tea = end-.062;
  path(plan,(.5+mid)/2,-.078,mid-.5,.011); path(plan,(.5+mid)/2,.078,mid-.5,.011);
  path(plan,.515,0,.011,.156);
  // The koi pond, its bridge and its fish.
  ctx.beginPath(); ctx.ellipse(...g(mid,0),size*.082,size*.106,0,0,2*Math.PI);
  ctx.fillStyle="#1c7f95"; ctx.fill(); ctx.lineWidth=size*.005; ctx.strokeStyle="#8fb9a8"; ctx.stroke();
  path(plan,mid,0,.17,.018);
  [[-.04,-.055,.5],[.02,-.07,1.9],[.045,.05,.9],[-.02,.066,2.6],[-.05,.032,1.4]].forEach(([u,v,a],k) => {
    ctx.beginPath(); ctx.ellipse(...g(mid+u,v),size*.0125,size*.0052,a,0,2*Math.PI);
    ctx.fillStyle=k%2 ? "#fff1df" : "#ff9a55"; ctx.fill();
  });
  for (const [u,v] of [[.565,-.04],[.62,.04],[.565,.04],[.62,-.04]]) spot(...g(u,v),size*.0165,"#1a6d80");
  // The tea pavilion under its tiled roof.
  ctx.fillStyle="#b9492f"; ctx.fillRect(cx+size*(tea-.036),cy-size*.05,size*.072,size*.10);
  ctx.strokeStyle="#7c2a1c"; ctx.lineWidth=size*.004;
  outline([g(tea-.036,-.05),g(tea+.036,.05)]); ctx.stroke(); outline([g(tea-.036,.05),g(tea+.036,-.05)]); ctx.stroke();
  for (const [u,v] of [[.54,-.108],[.65,-.108],[.54,.108],[.65,.108],[end-.03,-.106],[end-.03,.106]]) blossom(plan,u,v,.02);
}

function shortGarden(plan) {
  const { ctx, size, g } = plan;
  for (const v of [-.062,.062]) {
    ctx.beginPath(); ctx.ellipse(...g(.468,v),size*.036,size*.024,v>0 ? .4 : -.4,0,2*Math.PI);
    ctx.fillStyle="#1c7f95"; ctx.fill();
  }
  for (const v of [-.104,.104]) blossom(plan,.52,v,.019);
}

// The glasshouse, drawn from the rotunda outward.
function garden(plan) {
  const { ctx, size, cx, outline, g, long, end, half } = plan;
  const glass = [[.262,.016],[.40,.078],long ? [.50,half] : [end,half],[end,half]];
  const house = [...glass.map(([u,v]) => g(u,-v)),...glass.map(([u,v]) => g(u,v)).reverse()];
  outline(house);
  ctx.lineWidth=size*.018; ctx.strokeStyle=ink; ctx.stroke();
  const lawn = ctx.createLinearGradient(cx+size*.26,0,cx+size*end,0);
  lawn.addColorStop(0,"#1d5a48"); lawn.addColorStop(1,"#17483c");
  ctx.fillStyle=lawn; ctx.fill();
  ctx.save();
  ctx.clip();
  path(plan,(.262+end)/2,0,end-.262,long ? .022 : .017);
  (long ? longGarden : shortGarden)(plan);
  // Ribs of the glass roof.
  ctx.lineWidth=Math.max(1,size*.0022); ctx.strokeStyle="#d9fff02e";
  for (let u=.30; u<end; u+=.028) { ctx.beginPath(); ctx.moveTo(...g(u,-.2)); ctx.lineTo(...g(u,.2)); ctx.stroke(); }
  ctx.restore();
  outline(house);
  ctx.lineWidth=size*.0055; ctx.strokeStyle="#8fdcb8"; ctx.stroke();
}

// The sorting hall: a short passage, then a round floor of walnut with its wall of pigeonholes behind.
function sortingHall({ ctx, size, m }, here) {
  const round = grow => {
    ctx.beginPath();
    ctx.lineTo(...m(.24,-.024-grow)); ctx.lineTo(...m(neck,-.036-grow));
    ctx.arc(...m(drum.u,0),size*(drum.r+grow),-.42,.42,true);
    ctx.lineTo(...m(neck,.036+grow)); ctx.lineTo(...m(.24,.024+grow));
    ctx.closePath();
  };
  round(.009); ctx.fillStyle=ink; ctx.fill();
  round(0); ctx.fillStyle="#5b331d"; ctx.fill();
  const [mx,my] = m(drum.u,0), all = kinds.reduce((n,kind) => n+kind[1],0), arc = 1.36;
  kinds.reduce((from,[,n],k) => {
    // Each kind of document takes its share of the wall.
    const to = from+2*arc*n/all;
    ctx.beginPath(); ctx.arc(mx,my,size*.080,Math.PI-arc+from+.02,Math.PI-arc+to-.02);
    ctx.lineCap="butt"; ctx.lineWidth=size*.017; ctx.strokeStyle=["#8fefff","#ffbd61","#ff6bad","#4fd3a0","#b79bff"][k]; ctx.stroke();
    return to;
  },0);
  ctx.lineCap="round";
  round(0); ctx.lineWidth=size*(here ? .008 : .0045); ctx.strokeStyle=here ? gilt : brass; ctx.stroke();
}

// The wave room: a passage between two wings, then its pool with the sun at the far end.
function waveRoom({ ctx, size, cx, cy, outline }) {
  const { from, to, half } = baths, block = (l,r,b,t,style) => { ctx.fillStyle=style; ctx.fillRect(size*l,-size*t,size*(r-l),size*(t-b)); };
  ctx.save();
  ctx.translate(cx,cy);
  ctx.rotate(baths.turn);
  const walls = [[-.016,.23],[-.016,from],[-half,from],[-half,to],[half,to],[half,from],[.016,from],[.016,.23]].map(([u,v]) => [u*size,-v*size]);
  outline(walls); ctx.lineWidth=size*.018; ctx.strokeStyle=ink; ctx.stroke();
  ctx.fillStyle="#a9a3cf"; ctx.fill();
  const water = ctx.createLinearGradient(0,-size*to,0,-size*from);
  water.addColorStop(0,"#ff8fb0"); water.addColorStop(.45,"#6a5fd0"); water.addColorStop(1,"#1fa3bd");
  block(-half*.62,half*.62,from+.026,to-.036,water);
  // Three crests on their way down the pool.
  ctx.lineWidth=Math.max(1,size*.0028); ctx.strokeStyle="#e8f4ffb0";
  for (const v of [.32,.54,.74]) {
    const y = -size*(from+(to-from)*v), w = half*.62*size;
    ctx.beginPath(); ctx.moveTo(-w,y); ctx.bezierCurveTo(-w*.4,y-size*.008,w*.4,y+size*.008,w,y); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0,-size*(to-.004),size*.026,0,Math.PI); ctx.fillStyle="#ffb05c"; ctx.fill();
  outline(walls); ctx.lineWidth=size*.0045; ctx.strokeStyle=brass; ctx.stroke();
  ctx.restore();
}

// A hall that runs out from the rotunda to a lit end wall.
function wing({ ctx, size, cx, cy, outline }, i, here) {
  const wide = size*.114, near_ = size*.20, far = size*.512;
  ctx.save();
  ctx.translate(cx,cy);
  ctx.rotate(i*turn);
  const walls = [[-wide,-near_],[-wide,-far],[wide,-far],[wide,-near_]];
  outline(walls);
  ctx.lineWidth=size*.018; ctx.strokeStyle=ink; ctx.stroke();
  ctx.fillStyle=floors[i]; ctx.fill();
  ctx.save();
  ctx.clip();
  // Paving, then the light that falls from the end wall.
  ctx.lineWidth=Math.max(1,size*.002); ctx.strokeStyle="#0a13263d";
  for (let k=0; k<9; k++) {
    const v = -near_-k*size*.039;
    ctx.beginPath(); ctx.moveTo(-wide,v); ctx.lineTo(wide,v); ctx.stroke();
    for (let j=-2; j<=2; j++) {
      const u = (j+(k%2 ? .5 : 0))*wide*.5;
      ctx.beginPath(); ctx.moveTo(u,v); ctx.lineTo(u,v-size*.039); ctx.stroke();
    }
  }
  const light = ctx.createLinearGradient(0,-far,0,-near_);
  light.addColorStop(0,here ? "#ffe0a0b8" : "#ffe0a038"); light.addColorStop(.5,here ? "#ffe0a02e" : "#ffe0a000"); light.addColorStop(1,"#0a13268c");
  ctx.fillStyle=light; ctx.fillRect(-wide,-far,2*wide,far-near_);
  ctx.restore();
  ctx.lineWidth=size*(here ? .008 : .0045); ctx.strokeStyle=here ? gilt : brass;
  outline(walls); ctx.stroke();
  ctx.restore();
}

// The rotunda over the wings' thresholds: wall, twin columns, then the hall's own chequer.
function rotunda({ ctx, size, spot, disc, ring, sector, at }, index) {
  disc(size*.236,ink);
  disc(size*.229,"#173247");
  for (let row=0; row<3; row++) for (let k=0; k<24; k++) {
    if ((k+row)%2) continue;
    const step = size*.036, inner = size*.115+row*step;
    sector(inner,inner+step,k*Math.PI/12,(k+1)*Math.PI/12,"#24506a");
  }
  ring(size*.232,size*.006,brass);
  ring(size*.113,size*.005,brass);
  // A doorway for every wing, one for the garden, one for the sorting hall and one for the wave room.
  for (let i=0; i<6; i++) sector(size*.224,size*.240,i*turn-.24,i*turn+.24,i===index ? gilt : floors[i]);
  sector(size*.224,size*.240,Math.PI/2-.075,Math.PI/2+.075,"#a9bdb4");
  sector(size*.224,size*.240,baths.turn-.07,baths.turn+.07,"#a9a3cf");
  sector(size*.224,size*.240,post.turn-.10,post.turn+.10,index===6 ? gilt : "#5b331d");
  for (let i=0; i<6; i++) for (const side of [-.125,.125]) {
    const [x,y] = at(size*.232,(i+.5)*turn+side);
    spot(x,y,size*.0125,"#c9bfb3");
    ctx.lineWidth=size*.004; ctx.strokeStyle=ink; ctx.stroke();
  }
}

// The miniature of each exhibit, at the end of its wing, with a glow behind the chosen one.
function miniature({ ctx, size, r, at, m }, tile, i, index) {
  const own = i<6, [x,y] = own ? at(r,i*turn) : m(drum.u-.012,0), side = size*(own ? i===index ? .225 : .178 : index===6 ? .134 : .118);
  if (i === index) {
    const glow = ctx.createRadialGradient(x,y,side*.4,x,y,side*.72);
    glow.addColorStop(0,"#ffd68a99"); glow.addColorStop(1,"#ffd68a00");
    ctx.fillStyle = glow;
    ctx.fillRect(x-side,y-side,2*side,2*side);
  }
  ctx.drawImage(tile,x-side/2,y-side/2,side,side);
}

function oceanPool({ ctx, size, cx, cy, spot, disc }) {
  // The central pool opens the ocean tank from the floor plan.
  const water = ctx.createRadialGradient(cx,cy-size*.03,size*.01,cx,cy,size*.1);
  water.addColorStop(0,"#2fb6d8"); water.addColorStop(1,"#0b4668");
  disc(size*.1,water);
  // A whale shark crosses it, with a shoal for company.
  ctx.save();
  ctx.translate(cx,cy-size*.004);
  ctx.rotate(-.42);
  ctx.beginPath();
  for (const [u,v] of [[.066,0],[.050,-.015],[.010,-.019],[-.036,-.008],[-.060,-.004],[-.080,-.022],[-.073,0],[-.080,.022],[-.060,.004],[-.036,.008],[.010,.019],[.050,.015]]) ctx.lineTo(u*size,v*size);
  ctx.closePath(); ctx.fillStyle="#0a3550"; ctx.fill();
  for (const v of [-1,1]) { ctx.beginPath(); ctx.moveTo(.030*size,v*.014*size); ctx.lineTo(.004*size,v*.040*size); ctx.lineTo(.008*size,v*.014*size); ctx.fill(); }
  for (let k=0; k<14; k++) spot((.052-.0075*k)*size,(k%3-1)*.0072*size,size*.0021,"#c9f4ff");
  ctx.restore();
  for (const [u,v] of [[.046,.050],[.058,.040],[.036,.060],[.052,.056],[-.050,-.054],[-.040,-.064],[-.060,-.044]]) spot(cx+u*size,cy+v*size,size*.0036,"#ffd98f");
}

// The lift: a brass cage in the northeast of the hall, with an arrow up. Returns where it can be tapped.
function cage({ ctx, size, spot, at }) {
  const [x,y] = at(size*.182,lift.turn), s = size*.036;
  spot(x,y,s*1.16,ink); spot(x,y,s,"#2b6f86");
  ctx.beginPath(); ctx.arc(x,y,s,0,2*Math.PI); ctx.lineWidth=size*.007; ctx.strokeStyle=gilt; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x-s*.42,y+s*.02); ctx.lineTo(x,y-s*.46); ctx.lineTo(x+s*.42,y+s*.02); ctx.moveTo(x,y-s*.40); ctx.lineTo(x,y+s*.50);
  ctx.lineWidth=size*.0075; ctx.strokeStyle="#fff1cf"; ctx.stroke();
  return { x, y, w:s*2.6, h:s*2.6 };
}

// The visitor stands on the plan, under the text labels.
function visitor(ctx, vx, vy, scale) {
  owl.forEach((row,j) => [...row].forEach((pixel,i) => {
    if (pixel === " ") return;
    ctx.fillStyle = plumage[pixel];
    ctx.fillRect(vx+(i-5)*scale,vy+(j-7)*scale,scale,scale);
  }));
}

// A name with a dark edge, so it reads over anything.
function tag(ctx, font, text, x, y, color) {
  ctx.lineWidth=Math.max(3,font*.34);
  ctx.strokeStyle=ink;
  ctx.strokeText(text,x,y);
  ctx.fillStyle=color;
  ctx.fillText(text,x,y);
}

// Sets the lettering for the names and returns its size.
function lettering({ ctx, size, unit }) {
  const font=Math.round(Math.min(18*unit,size*.039));
  ctx.textAlign="center";
  ctx.font="600 "+font+"px "+getComputedStyle(ctx.canvas).fontFamily;
  return font;
}

// Names each stop. Returns where the pool's name can be tapped.
function names({ ctx, size, cx, cy, r, at, long, end, half }, font, index, projects) {
  // The project a room shows stands in smaller letters beside the room's own name, further out.
  const small=font*.84, project=(i,x,y) => {
    if (!projects[i]) return;
    const own=ctx.font;
    ctx.font=own.replace(/[\d.]+px/,small+"px");
    if (ctx.textAlign==="center") x=Math.max(ctx.measureText(projects[i]).width/2+font*.4,x);
    tag(ctx,small,projects[i],x,y,"#ffd891");
    ctx.font=own;
  };
  // Rooms are named past the end of their wing, clear of its walls.
  floors.forEach((_,i)=>{
    const above=i<2 || i===5, [x,y]=at(r,i*turn);
    const clear=size*(i%3 ? .180 : .146);
    // The grove's name makes way for the wave room.
    const foot=y+(above ? -clear : clear+font*.72);
    tag(ctx,font,spaces[i][0],x+(i===2 ? size*.075 : 0),foot,i===index ? "#ffe2a0" : "#f1f6ff");
    project(i,x,foot+(above ? -font*1.12 : font*1.02));
  });
  // On a phone the garden runs to the edge of the plan, and its name must not run past it.
  const rim=ctx.canvas.width-ctx.measureText("Garden").width/2-font*.5;
  tag(ctx,font,"Garden",long ? cx+size*(.5+(end-.5)*.56) : Math.min(rim,cx+size*.4525),long ? cy+size*half+font*1.25 : cy+font*.35,"#ffd5e2");
  // The sorting hall's name goes beside it, or where the screen ends too soon, over its foot.
  const name = spaces[post.room][0], beside = cx-size*(drum.u+drum.r+.02);
  const fits = beside-ctx.measureText(name).width > font*.5;
  if (fits) ctx.textAlign="right";
  const [mx,my]=fits ? [beside,cy+font*.35] : [cx-size*drum.u,cy+size*.088];
  tag(ctx,font,name,mx,my,index===6 ? "#ffe2a0" : "#f1f6ff");
  project(6,mx,my+font*1.02);
  ctx.textAlign="center";
  // Under the far end of its hall, clear of the names on either side.
  const [wx,wy]=at(size*baths.to,baths.turn);
  tag(ctx,font,"Wave room",wx,wy+size*.022+font,"#ffd3e6");
  const pool={x:cx,y:cy+size*.136-font*.35,w:ctx.measureText("Aquarium").width+font,h:font*1.6};
  tag(ctx,font,"Aquarium",cx,cy+size*.136,"#a8f6ff");
  return pool;
}

// free is the height between the toolbar and the placard on a screen that stacks them, which the plan and its names
// then keep to. projects holds the project each room shows, or nothing where the room is named after its study. Returns where everything is, in the drawing buffer's pixels, for taps.
export function floorPlan(ctx, tiles, projects, index, near, free = [0,ctx.canvas.height]) {
  const plan = drafting(ctx,free), { size,cx,cy,r,spot,end,half } = plan;
  backdrop(plan);
  garden(plan);
  sortingHall(plan,index===6);
  waveRoom(plan);
  floors.forEach((_,i) => wing(plan,i,i===index));
  rotunda(plan,index);
  const dx = Math.sin(bays[index].turn), dy = -Math.cos(bays[index].turn);
  // The walk to the chosen exhibit, one stud a pace.
  for (let i=size*.13; i<r*.68; i+=size*.022) spot(cx+dx*i,cy+dy*i,size*.0042,"#ffe3a0");
  tiles.forEach((tile,i) => miniature(plan,tile,i,index));
  oceanPool(plan);
  const shaft = cage(plan);
  const scale = Math.max(1,Math.round(size/105));
  const distance = near ? r*.55 : -r*.48;
  const vx = Math.round(cx+distance*dx), vy = Math.round(cy+distance*dy);
  const font = lettering(plan);
  visitor(ctx,vx,vy,scale);
  const pool = names(plan,font,index,projects);
  tag(ctx,font,"Upstairs",shaft.x,shaft.y+shaft.h/2+font*.75,gilt);
  // Hit testing stays in the drawing buffer's coordinates. The porch counts as the garden too, from the rotunda's wall.
  const gate={x:cx+size*(.24+end)/2,y:cy,w:size*(end-.24),h:size*2*half};
  const mail={x:cx-size*(.24+drum.u+drum.r)/2,y:cy,w:size*(drum.u+drum.r-.24),h:size*2*drum.r};
  const [bx,by]=plan.at(size*(baths.from+baths.to)/2,baths.turn);
  const figure={x:vx+.5*scale,y:vy,w:11*scale,h:14*scale};
  return { cx,cy,r,gate,pool,figure,lift:shaft,post:mail,baths:{x:bx,y:by,w:size*(2*baths.half+.018),h:size*(baths.to-baths.from+.018),turn:baths.turn} };
}
