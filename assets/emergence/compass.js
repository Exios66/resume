// The compass: a small plan of the space a visitor is in, which opens in place without leaving the walk.
import { spaces, limits, routes } from "./rooms.js";
import { bays, tour, entrance } from "./bays.js";
import { lectern } from "./lectern.js";
import { gardenChart, pond } from "./garden.js";
import { visitors } from "./pond.js";
import { firsts, swimmers } from "./reef.js";
import { tank, dome, decks, alcoves, columns, columnRadius, bathysphere } from "./aquarium.js";
import { wall, desk } from "./mailroom.js";
import { helm } from "./helm.js";
import { anthill } from "./anthill.js";
import { lift, ring } from "./lift.js";
import { passageOf, inPassage } from "./threshold.js";
import { room as sky, projector, desk as controls, seats } from "./planetarium.js";
import { hall as mirrored, bays as glasses, side, ends, figure, plinths, seats as settles } from "./mirrors.js";
import { door, pools, steps, stairHead, columns as shafts, drum } from "./portico.js";
import { cellar, bay as den, arch, sites } from "./undercroft.js";
import { hall as baths, pool, alcoves as nooks, piers, pierRadius, desk as station, outOf } from "./poolroom.js";

const gold="#ffdb94", jade="#207067", path="#bbd0ce";
const bearings=["north","northeast","east","southeast","south","southwest","west","northwest"];

// How each space sits on the chart: pixels to the metre, what is at its middle, how it is drawn, and what is said
// of the way through it.
const views={
  hall:{ zoom:18, middle:0, shift:0, draw:hallPlan,
    route:"Clockwise from north: "+tour.map(i=>spaces[bays[i].room][0]).join(", ")+"." },
  // The first six lie high on the paper, so that the passage behind the visitor is on it too.
  ...Object.fromEntries([0,1,2,3,4,5].map(room => [room,{ zoom:18, middle:-1.5, shift:0, draw:roomPlan, route:routes[room] }])),
  6:{ zoom:9.4, middle:7.8, shift:2.1, draw:tankPlan,
    route:routes[6] },
  7:{ zoom:8.4, middle:6.5, shift:0, draw:gardenPlan,
    route:routes[7] },
  8:{ zoom:16, middle:-.3, shift:0, draw:mailroomPlan,
    route:routes[8] },
  9:{ zoom:11, middle:5.3, shift:0, draw:wavePlan,
    route:routes[9] },
  10:{ zoom:13, middle:0, shift:0, draw:upperPlan,
    route:routes[10] },
  11:{ zoom:18, middle:0, shift:0, draw:skyPlan,
    route:routes[11] },
  12:{ zoom:18, middle:0, shift:0, draw:mirrorPlan,
    route:routes[12] },
  13:{ zoom:13, middle:3.4, shift:0, draw:cellarPlan,
    route:routes[13] },
  [entrance]:{ zoom:4.6, middle:-6, shift:0, draw:frontPlan,
    route:routes[entrance] }
};
const viewOf=room=>room<0 ? views.hall : views[room];

// Where a visitor stands and what lies round them, in words.
function situation(room,x,y,angle) {
  const hall=room<0 || room===10 || room===13, bearing=bearings[(Math.round(angle*4/Math.PI)%8+8)%8], offset=Math.round(Math.abs(x));
  const position=offset ? offset+" m "+(x<0?"west":"east")+" of centre" : "centred";
  if(room===entrance) return position+", "+Math.max(0,Math.round(door.y-y))+" m south of the doors, facing "+bearing+". "+viewOf(room).route;
  const along=inPassage(room,x,y) ? "in the doorway" : Math.round(hall?Math.abs(y):y+5.86)+" m "+(hall && y<0?"south":"north")+" of "+(hall?"the centre":"the entrance");
  return position+", "+along+", facing "+bearing+". "+viewOf(room).route;
}

// What a plan is drawn with, in metres of the space it shows.
function drafting(g,{ zoom,middle,shift }) {
  const X=v=>160+zoom*(v-shift), Y=v=>160-zoom*(v-middle);
  function disc(u,v,r,c) {
    g.fillStyle=c;g.beginPath();g.arc(X(u),Y(v),r,0,Math.PI*2);g.fill();
  }
  // Small, the chart is drawn at about a third of its size, so only its north mark is lettered.
  function label(text,u,v,size=15) {
    g.font="600 "+size+"px Inter, system-ui, sans-serif";g.textAlign="center";g.textBaseline="middle";g.lineJoin="round";
    g.strokeStyle="#061928";g.lineWidth=size/3;g.strokeText(text,X(u),Y(v));
    g.fillStyle=gold;g.fillText(text,X(u),Y(v));
  }
  function rect(u,v,w,h,c) {
    g.fillStyle=c;
    g.fillRect(X(u-w/2),Y(v+h/2),w*zoom,h*zoom);
  }
  return { g,zoom,X,Y,disc,rect,label };
}

function gardenPlan({ g, X, Y, disc, rect, label, large, poses }) {
  rect(0,8.9,18,30,jade);
  // The pond first; the bridge crosses over it with the other paths.
  g.beginPath();
  for(let i=0;i<=60;i++) {
    const c=Math.cos(i*Math.PI/30), s=Math.sin(i*Math.PI/30), r=(Math.abs(c)/pond.a)**2.6+(Math.abs(s)/pond.b)**2.6;
    g.lineTo(X(c*r**(-1/2.6)),Y(pond.y+s*r**(-1/2.6)));
  }
  g.fillStyle="#17607a";g.fill();
  for(const u of [-3.4,3.4]) for(const v of [-1.5,4.5]) disc(u,v,17,"#154458");
  // Paths drawn from the same bounds the walk collides with.
  for(const [u,v,w,h] of gardenChart()) rect(u,v,w,h,path);
  for(const u of [-3.4,3.4]) for(const v of [-1.5,4.5]) {
    const palm=u>0 && v>0;
    for(let i=0;i<5;i++) disc(u+.58*Math.sin(i*1.257),v+.58*Math.cos(i*1.257),6,palm?"#80ce89":"#ff9fbc");
    disc(u,v,4,gold);
  }
  const fish=poses();
  for(let i=0;i<visitors[0][2];i++) if(Math.abs(fish[i*8])>1 || !large) disc(fish[i*8],fish[i*8+1],large?2:3,i%3?"#ffb27a":"#fff3e0");
  rect(0,22.9,4.6,3,"#c4543a"); rect(0,22.9,2.6,1.5,gold);
  if(large) { label("Koi pond",0,10.1,14); label("Lily pools",0,1.5,14); label("Tea pavilion",0,20.7,14); }
}

function tankPlan(plan) {
  const { zoom, disc, rect, label, large } = plan;
  // The tank, the way through it and the galleries round it, from the plan the walk collides with.
  rect(0,tank.north/2,2*tank.x,tank.north,"#10496a");
  const floor=(l,r,b,t,grow,ink)=>rect((l+r)/2,(b+t)/2,r-l+2*grow,t-b+2*grow,ink);
  for(const [l,r,b,t] of decks) floor(l,r,b,t,.42,path);
  disc(0,dome.y,dome.r*zoom,"#80f2ee"); disc(0,dome.y,(dome.r-.4)*zoom,path);
  for(const { x:[l,r], y } of alcoves) floor(l,r,Math.min(...y),Math.max(...y),0,"#17607a");
  for(const [u,v] of columns) disc(u,v,columnRadius*zoom,"#6fb4ff");
  disc(bathysphere[0],bathysphere[1],bathysphere[2]*zoom,gold);
  animals(plan);
  if(large) { label("South hall",0,-4.1,14); label("Jellies",0,21.4,14); }
}

function animals({ g, X, Y, disc, poses }) {
  // The animals as they are now, from above, eight times a second. No extra simulation.
  const positions=poses(), dots=firsts[4], small=i=>i>=dots && (i<firsts[6] || i>=firsts[8]);
  for(let i=swimmers-1;i>=0;i--) {
    const k=i*8, u=positions[k],v=positions[k+1];
    if(small(i)) { disc(u,v,1.3,i<firsts[5]?"#98d4e6":"#ffd675"); continue; }
    if(i>=firsts[1] && i<firsts[2]) continue;
    const kind=i<firsts[1]?0:i>=firsts[2]&&i<firsts[3] || i>=firsts[7]?1:i<dots?2:3;
    g.save(); g.translate(X(u),Y(v)); g.rotate(-positions[k+4]);
    g.fillStyle=["#c4f2ff","#071a32",gold,"#c4f2ff"][kind];
    g.beginPath();g.ellipse(0,0,[22,7,7,9][kind],[6,13,5,2.6][kind],0,0,Math.PI*2);g.fill();
    g.fillRect(kind?-10:-26,-2,10,4);g.restore();
  }
}

// The rotunda, with its exhibits round the wall and the pool in the middle.
function hallPlan({ disc, label, large, book, room }) {
  disc(0,0,122,"#174359"); disc(0,0,99,path); disc(0,0,29,"#158ba1");
  if(book) disc(lectern.x,lectern.y,large?7:5,"#ff6cae");
  bays.forEach(({x:u,y:v,room:to},i)=>{
    const own=i<6;
    disc(u,v,own?(large?23:25):14,"#0b2334"); disc(u,v,large?5:own?9:7,gold);
    if(large) label(spaces[to][0],u,v-(own?1.75:1.05));
  });
}

// The lower level: a fan of brick round the lift, with a hall being built behind each of its four barriers.
function cellarPlan({ g, zoom, X, Y, disc, label, large }) {
  const corner=cellar.wall/Math.cos(cellar.eighth);
  for(const { turn } of sites) {
    g.save(); g.translate(X(0),Y(0)); g.rotate(turn);
    const from=cellar.wall+arch.thick, slab=(w,a,b,c) => { g.fillStyle=c; g.fillRect(-w*zoom,-b*zoom,2*w*zoom,(b-a)*zoom); };
    slab(den.half,from,from+den.deep,"#4a3038"); slab(arch.half,cellar.wall-.2,from+.1,"#4a3038");
    g.restore();
  }
  g.beginPath(); g.moveTo(X(-cellar.wall),Y(cellar.south));
  for(let k=-2;k<3;k++) g.lineTo(X(corner*Math.sin(k*Math.PI/4)),Y(corner*Math.cos(k*Math.PI/4)));
  g.lineTo(X(cellar.wall),Y(cellar.south)); g.fillStyle=path; g.fill();
  // A barrier across each, red as it stands there.
  for(const { turn } of sites) { g.save(); g.translate(X(0),Y(0)); g.rotate(turn); g.fillStyle="#c23b34"; g.fillRect(-arch.half*zoom,-(cellar.wall-.05)*zoom,2*arch.half*zoom,.3*zoom); g.restore(); }
  disc(0,0,.95*zoom,"#6b3b1e"); disc(0,0,.7*zoom,gold);
  if(large) sites.forEach(({ turn },k) => label(["Ledger","Car","Town","Casino"][k],8.8*Math.sin(turn),8.8*Math.cos(turn),13));
}

function mailroomPlan({ zoom, disc, rect, label, large }) {
  // The round wall in its five blocks, the tree, the desk and the floor between.
  disc(0,wall.y,wall.r*zoom,"#6b3b1e"); rect(0,(wall.y-7.05)/2,2*wall.r,wall.y+7.05,"#6b3b1e");
  disc(0,wall.y,6.6*zoom,path); rect(0,(wall.y-7.05)/2,13.2,wall.y+7.05,path);
  disc(0,wall.y,1.2*zoom,gold); disc(0,wall.y,.4*zoom,"#ff6cae"); rect(desk[0],desk[1],1.4,.8,"#6b3b1e"); disc(desk[0]+.42,desk[1]+.16,3,"#7fe0a4");
  if(large) { label("Pigeonholes",0,wall.y+5.4,14); label("Desk",desk[0],desk[1]-1.1,14); }
}

function wavePlan({ zoom, disc, rect, label, large }) {
  const [l,r]=baths.x, [b,t]=baths.y;
  rect((l+r)/2,(b+t)/2,r-l,t-b,path);
  for(const nook of nooks) {
    const [u,v]=outOf(nook,0,nook.deep/2), flat=nook.wall==="n";
    rect(u,v,flat?2*nook.half:nook.deep,flat?nook.deep:2*nook.half,nook.bench?"#8fa9ac":"#ff9a6b");
  }
  rect((pool.x[0]+pool.x[1])/2,(pool.y[0]+pool.y[1])/2,pool.x[1]-pool.x[0],pool.y[1]-pool.y[0],"#17899c");
  for(const [u,v] of piers) disc(u,v,pierRadius*zoom,"#5f7d86");
  rect(station.x,station.y,1.3,.9,"#6a5aa8"); disc(station.x,station.y,3,gold);
  if(large) { label("Pool",1.8,6,14); label("Computer",-4.1,-3.6,14); }
}

// The gallery round the well of the hall, with the lift standing in it and the way into the planetarium.
function upperPlan({ zoom, disc, rect, label, large }) {
  rect(ring.outer+.9,0,2.6,2.2,path);
  disc(0,0,ring.outer*zoom,path); disc(0,0,ring.inner*zoom,"#103049"); disc(0,0,2.1*zoom,"#158ba1");
  for(let r=lift.r;r<ring.inner+.2;r+=.4) disc(r*Math.sin(lift.turn),r*Math.cos(lift.turn),.7*zoom,path);
  disc(lift.x,lift.y,lift.shaft*zoom,gold); disc(lift.x,lift.y,.5*zoom,"#17607a");
  if(large) { label("Lift",lift.x-1.9,lift.y,14); label("Planetarium",ring.outer-2.6,-1.7,14); label("Mirrors",2-ring.outer,-1.7,14); label("The hall below",0,-3.6,14); }
}

// The planetarium: benches round the wall, the projector in the middle and the console before it.
function skyPlan({ zoom, disc, rect, label, large }) {
  disc(0,0,sky.r*zoom,"#6b3b1e"); rect(0,-6.6,2.2,1.6,path); disc(0,0,sky.walk*zoom,path);
  for(const turn of seats.turns) for(let k=-3;k<=3;k++) disc(seats.r*Math.sin(turn+k*.07),seats.r*Math.cos(turn+k*.07),6,"#8a2f4a");
  disc(0,0,projector.r*zoom,"#0b2334"); disc(0,0,.4*zoom,gold);
  rect(controls.x,controls.y,2*controls.half,2*controls.deep,"#6b3b1e"); disc(controls.x,controls.y,3,"#7fe3f5");
  if(large) { label("Projector",0,1.7,14); label("Console",2.1,controls.y,14); }
}

// The hall of mirrors: glass along both sides and at the end, where the figure stands.
function mirrorPlan({ zoom, disc, rect, label, large }) {
  const glass="#a9c4e8", oak="#6b3b1e", { half, south, north }=mirrored;
  rect(0,(south+north)/2,2*half+.3,north-south,oak); rect(0,(south+north)/2,2*half,north-south,path);
  for(const s of [-1,1]) {
    for(const y of glasses) rect(s*(half+.05),y,.22,2*side.half,glass);
    rect(s*ends.at,north+.02,2*ends.half,.24,glass);
    for(const { s:own, y } of settles.places) if(own===s) rect(s*settles.x,y,settles.deep,2*settles.half,"#2c4a86");
  }
  for(const { x, y } of plinths) rect(x,y,.7,.7,oak);
  disc(figure.x,figure.y,.5*zoom,oak); disc(figure.x,figure.y,.22*zoom,gold);
  if(large) { label("The figure",0,figure.y-1.3,14); label("Mirrors",0,north-.9,14); }
}

// The court before the museum: the pools, the steps, the portico and the dome behind it.
function frontPlan({ zoom, disc, rect, label, large }) {
  rect(0,-20,64,38,jade); rect(0,-23,24.4,42,path);
  for(const s of [-1,1]) rect(s*(pools.inner+pools.outer)/2,(pools.south+pools.north)/2,pools.outer-pools.inner,pools.north-pools.south,"#158ba1");
  rect(0,24,25,28,"#6b3b1e"); for(const s of [-1,1]) { rect(s*19.4,18,14,9,"#6b3b1e"); rect(s*30.4,14.7,8,10.6,"#6b3b1e"); }
  for(let k=0;k<5;k++) rect(0,steps.foot+.5+k,2*steps.half,.55,k%2 ? "#dfeae6" : "#9fb5b2");
  rect(0,(stairHead+door.y)/2,19,door.y-stairHead,path);
  for(const [x,y] of shafts) disc(x,y,.6*zoom,"#6b3b1e");
  disc(drum.x,drum.y,drum.r*zoom,"#207067"); disc(drum.x,drum.y,1.3*zoom,gold); rect(0,door.y,3.2,1,gold);
  if(large) { label("The hall",0,16,14); label("Pools",15,-14,14); }
}

function roomPlan({ rect, disc, label, large, room }) {
  const w=limits[room][0]*2, end=limits[room][1];
  rect(0,(end-5.86)/2,w,end+5.86,path);
  rect(0,end+1.35,w,2.6,jade);
  if(room===3) { rect(helm.x,helm.y,.8,.7,"#1f5f78"); disc(helm.x,helm.y,3,"#7fe3f5"); if(large) label("Wave Lab",helm.x+2.3,helm.y,14); }
  if(room===5) rect(anthill.x,anthill.y,.8,.7,"#7c5cd6");
  if(large) label(spaces[room][0],0,end+1);
}

// The visitor, and the spread of what they can see.
function visitorMark({ g,X,Y,large },x,y,angle) {
  g.save();g.translate(X(x),Y(y));g.rotate(angle);
  g.fillStyle="#abfff838";g.beginPath();g.moveTo(0,0);g.arc(0,0,69,-2.33,-.81);g.fill();
  if(!large) g.scale(1.6,1.6);
  g.beginPath();g.moveTo(0,-19);g.lineTo(13,14);g.lineTo(0,8);g.lineTo(-13,14);g.closePath();
  g.lineWidth=4;g.strokeStyle="#071624";g.stroke();g.fillStyle="#fff1bd";g.fill();g.restore();
}

export function compass(dialog,poses) {
  const button=document.createElement("button"), chart=document.createElement("canvas");
  button.className="compass";
  button.setAttribute("aria-expanded","false");
  chart.width=chart.height=320;
  chart.setAttribute("aria-hidden","true");
  button.append(chart);
  dialog.append(button);
  let large=false,last,description;
  const g=chart.getContext("2d");
  button.onclick=()=>{
    large=!large;
    button.setAttribute("aria-expanded",String(large));
    if(last) draw(...last);
  };
  function draw(room,x,y,angle,stamp) {
    const now=[room,x,y,angle,stamp,large];
    if(last && now.every((v,i)=>v===last[i])) return;
    if(!last || room!==last[0] || large!==last[5]) button.setAttribute("aria-label",(large?"Shrink":"Expand")+" map of "+(spaces[room]?.[0]||"the rotunda"));
    last=now;
    // Update at metre and compass-sector boundaries without a live region.
    const text=situation(room,x,y,angle);
    if(description!==text) {
      button.setAttribute("aria-description",text);
      description=text;
    }
    const view=viewOf(room), { zoom,middle,shift }=view;
    const plan={ ...drafting(g,view),room,large,poses,book:!dialog.querySelector(".guest-book").hidden };
    g.fillStyle="#081526";g.fillRect(0,0,320,320);
    view.draw(plan);
    // Over the plan, whose ground can reach under it.
    const passage=passageOf(room);
    if(passage) plan.rect(0,(passage.end+passage.mouth)/2,2*passage.half,passage.mouth-passage.end+.1,path);
    visitorMark(plan,x,y,angle);
    plan.label("N",shift,middle+(large?142:128)/zoom,large?18:44);
  }
  return { draw, shown:()=>button.getClientRects().length>0, remove() { button.remove(); }, reset() { large=false;last=null;button.setAttribute("aria-expanded","false"); } };
}
