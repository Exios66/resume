// Procedural gallery interiors. Z is up, with one unit per metre.
// Each surface is a non-indexed triangle list in the Blender mesh's input format.
import { towerClock, hourHand, minuteHand } from "./clock.js";
import { airfield, airliner, tags } from "./airport.js";
import { garden, pondSurface } from "./garden.js";
import { aquarium } from "./aquarium.js";
import { mailroom, letterChute, chute } from "./mailroom.js";
import { beside, panel } from "./panels.js";
import { pieces } from "./mailpieces.js";
import { monitorModel } from "./mailscreen.js";
import { anthill, anthillModel, roundAnthill } from "./anthill.js";
import { lectern, lecternModel } from "./lectern.js";
import { helm, helmModel } from "./helm.js";
import { lift, liftModel } from "./lift.js";
import { entrance } from "./bays.js";
import { landmark } from "./landmarks.js";
import { threshold, inPassage } from "./threshold.js";
import { patterns } from "./patterns.js";
import { made } from "./materials.js";
import { parting, runsOf, tracePoint } from "./exhibits.js";
import { hallwork } from "./hallwork.js";
import { riding } from "./furnishings.js";
import { stood } from "./mesh.js";
const { cos, sin, PI } = Math;
const tau = PI*2;

export const spaces = [
  ["Twin orbits", "Follow the two lobes of the Lorenz attractor."],
  ["Flight deck", "Watch airliners come and go at night around the route globe."],
  ["Axon grove", "Walk beneath branching fibers and a burst trace."],
  ["Tide hall", "Cross the pier between two model wave fields, or take the helm of the Wave Laboratory."],
  ["Spiral pavilion", "Look through the rising helix at the Rössler attractor."],
  ["The lattice", "Trace the ant’s highway through a tiled canyon."],
  ["Grand aquarium", "Walk through the reef in a glass tunnel, then on to the jellies."],
  ["Glass garden", "Follow the lily pools to the koi pond and the tea pavilion."],
  ["Sorting hall", "A pigeonhole for each of the 3,302 documents in the Mailroom Dataset."],
  ["Wave room", "A warm pool at rest. Sit down, touch the water, or see what the old computer knows."],
  ["The gallery", "Minds and machines. Can one neuron change a story? Try the planetarium. Can a machine guess how you feel? Try the hall of mirrors."],
  ["Planetarium", "Each star is a neuron. Choose one, then open Case study to see how steering changes a story."],
  ["Hall of mirrors", "Two machines guessed how nervous 241 people feel when they speak. The further apart the two images in a mirror, the further out its guesses were."],
  ["The lower level", "Four halls are being built down here, one for each of four projects. None is open yet, but you can look over the barriers."]
];
spaces[entrance] = ["Museum of Emergence", "Tonight’s sky stands over the forecourt. Go up the steps and in through the bronze doors."];
// The way through each space that is more than one room deep, for its chart and for the museum's computers.
export const routes = {
  0:"A walk of blue stone leads between two rows of piers to the twin orbits. The floor at the door shows two paths of the same weather: they start almost together, and then part.",
  1:"The flight deck runs out to the globe, with aircraft on both sides. The floor at the door is a flat map with its airports in bronze: the shortest ways between them are curves on it.",
  2:"A stream of a path runs between the trees to the nerve cell. The floor at the door shows a tree whose branches thin out by the rule that nerve cells keep.",
  3:"A pier runs out to the boat. The computer at its end, on the left, is the museum's guide and runs the Wave Laboratory. The floor at the door shows a group of waves: each crest runs through it at twice its speed.",
  4:"The way leads through a ring of columns to the spiral. The floor at the door shows the same spiral from above: it winds outward, and in brass it is thrown up and folded back.",
  5:"A floor of ivory and night-blue marble leads to the ant's highway between two walls of blocks. Its squares are the kind of grid the ant walks on. The computer beside the door, on the right as you come in, is the museum's guide and runs Langton’s ant.",
  6:"A glass tunnel leads north through the tank, under a dome half way, to the gallery of jellies. A second gallery returns along the east side. Identify names what is in view.",
  7:"Three paths lead north past the lily pools. A bridge crosses the koi pond to the terrace and the tea pavilion, and wisteria tunnels run along both sides. The floor at the door is laid like a sunflower: each seed is turned on from the last by the same angle.",
  8:"The sorting tree stands in the middle, before a round wall of pigeonholes. The desk is on its right. Sit there to decide the papers the mailroom was not sure of. The mailroom's own terminal, with the museum's guide in it, runs on the desk. The floor at the door shows three questions, and the way one letter takes through them to its box.",
  9:"A long pool lies ahead, with a walk all round it. Sit on its near edge over the steps, or on a bench in an alcove. The old computer stands to the left. It keeps the hour, and a guide to the museum. The floor at the door shows rings from two touches on still water, which cross and leave each other as they were.",
  10:"The gallery runs all the way round above the hall. The lift is at the northeast, the door to the planetarium at the east, and the door to the hall of mirrors at the west.",
  11:"The console stands before the star projector in the middle. Benches along the wall look up at the dome. The floor at the door is a chart: each piece of it is the ground that has one star nearest. The door behind leads back to the gallery.",
  12:"A long hall leads north, with mirrors and benches on both sides. A wooden figure stands at its end before two tall mirrors. The floor at the door shows one scroll between two mirrors, and the images that they give back. The door behind leads back to the gallery.",
  13:"The lift stands in the middle of a round brick vault. From the left, the halls being built are Loss Ledger, the Telematics Risk Model, LLM Island and The Mandalay Bay.",
  [entrance]:"The court lies south of the museum, between two long pools. Sixteen round stones in the path each show a pattern from one of the rooms inside. Fourteen steps lead north to the portico, and bronze doors open into the hall."
};

// How far a visitor may walk in each of the first six: either side of the middle, and north of it.
export const limits = [[3.34,1],[4,1],[2.76,.99],[1.46,4.12],[3,.95],[2.13,4]];
// The helix stands in a ring of columns, x and y. The bay in front of the door is open.
export const columns = Array.from({length:20},(_,i) => [5*Math.cos(i*Math.PI/10),5*Math.sin(i*Math.PI/10)]).filter((_,i) => i !== 15);
// Whether a visitor can stand here in one of the six project rooms.
export const roomPath = (room,x,y) => inPassage(room,x,y) || Math.abs(x)<limits[room][0] && y>-5.86 && y<limits[room][1] &&
  (room !== 4 || columns.every(([a,b]) => Math.hypot(a-x,b-y)>.62)) &&
  // The computer in the corner at the end of the pier.
  (room !== 3 || Math.hypot(x-helm.x,y-helm.y)>helm.clear) &&
  // The brass ant's step juts into the lattice, and its computer stands by the way in.
  (room !== 5 || (x<1.65 || y<1.55 || y>3.15) && roundAnthill(x,y)) &&
  // The panel at the edge of the walk.
  beside(room,x,y);

// Kelp in the aquarium is animated with the animals, so the room lists each
// plant in kelp (holdfast x, y, height, index) instead of meshing it.
export { gardenCrossings, gardenBounds, gardenPath, gardenChart } from "./garden.js";

// --- Voxels ---
// The cells of a volume, each holding its material plus one, or 0 where it is empty.
function filled([w,d,h], sample) {
  const cells=new Uint8Array(w*d*h);
  for(let z=0;z<h;z++) for(let y=0;y<d;y++) for(let x=0;x<w;x++) {
    const m=sample(x-(w-1)/2,y-(d-1)/2,z-(h-1)/2);
    if(m!=null) cells[x+w*(y+d*z)]=m+1;
  }
  return cells;
}
// The faces across one axis at its kth plane: the material of whichever side is filled, where only one is.
function faces(cells, dims, axis, k) {
  const u=(axis+1)%3,v=(axis+2)%3, cols=dims[u], rows=dims[v], stride=[1,dims[0],dims[0]*dims[1]];
  const mask=new Uint8Array(cols*rows);
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
    const q=i*stride[u]+j*stride[v]+k*stride[axis];
    const a=k?cells[q-stride[axis]]:0,b=k<dims[axis]?cells[q]:0;
    mask[j*cols+i]=a&&b?0:a||b;
  }
  return mask;
}
// Covers a mask with the largest rectangles of one material it can grow, left to right and then down.
function merged(mask, cols, rows, draw) {
  const same=(row,from,to,m)=>{ for(let col=from;col<to;col++) if(mask[row*cols+col]!==m) return false; return true; };
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
    const m=mask[j*cols+i];
    if(!m) continue;
    let end=i+1, bottom=j+1;
    while(end<cols && mask[j*cols+end]===m) end++;
    while(bottom<rows && same(bottom,i,end,m)) bottom++;
    for(let row=j;row<bottom;row++) mask.fill(0,row*cols+i,row*cols+end);
    draw(i,j,end,bottom,m);
  }
}

// Everything rooms are made from. Each piece adds its triangles to data.
export function workshop() {
  let seed = 59;
  const random = () => (seed = (seed*16807)%2147483647)/2147483647;
  const data = [];
  const point = ([x,y,z],m) => data.push(x*1000,y*1000,z*1000,m);
  function tri(a,b,c,m) { point(a,m); point(b,m); point(c,m); }
  function quad(a,b,c,d,m) { tri(a,b,c,m); tri(a,c,d,m); }
  function box(x,y,z,w,d,h,m) {
    const corners = [-1,1].flatMap(c => [-1,1].flatMap(b =>
      [-1,1].map(a => [x+a*w/2,y+b*d/2,z+c*h/2])));
    for (const [a,b,c,f] of [[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,4,5,1],[2,6,7,3]]) {
      quad(corners[a],corners[b],corners[c],corners[f],m);
    }
  }
  // m can be one material or a pair, whose fractions run along the rod as a phase (render-passes.js).
  function rod(a,b,r,m) {
    const [from,to] = Array.isArray(m) ? m : [m,m];
    const [x,y,z] = b.map((v,i) => v-a[i]);
    const t = Math.atan2(y,x), h = Math.atan2(z,Math.hypot(x,y));
    const ring = (p,i) => {
      const u = r*cos(i*PI/2), v = r*sin(i*PI/2);
      return [p[0]-sin(t)*u-cos(t)*sin(h)*v,p[1]+cos(t)*u-sin(t)*sin(h)*v,p[2]+cos(h)*v];
    };
    for (let j=0;j<4;j++) {
      const p=ring(a,j), q=ring(b,j), u=ring(b,j+1), v=ring(a,j+1);
      point(p,from); point(q,to); point(u,to);
      point(p,from); point(u,to); point(v,from);
    }
  }
  // A tapering limb through several points. The frame is carried along it, so it never twists or pinches.
  function limb(points, radii, m, around=6) {
    const unit=v => { const d=Math.hypot(...v); return v.map(c=>c/d); };
    const cross=(a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const last=points.length-1;
    // Any direction will do to start from but the limb's own.
    let side=Math.abs(unit(points[1].map((c,k)=>c-points[0][k]))[0])>.95 ? [0,1,0] : [1,0,0], before;
    points.forEach((p,i) => {
      const along=unit(points[Math.min(last,i+1)].map((c,k)=>c-points[Math.max(0,i-1)][k]));
      const up=unit(cross(along,side));
      side=cross(up,along);
      const ring=Array.from({length:around},(_,j) => p.map((c,k)=>c+radii[i]*(cos(j*tau/around)*side[k]+sin(j*tau/around)*up[k])));
      if (before) for (let j=0;j<around;j++) quad(before[j],before[(j+1)%around],ring[(j+1)%around],ring[j],m);
      before=ring;
    });
    for (let j=1;j<around-1;j++) tri(before[0],before[j],before[j+1],m);
  }
  // A rounded bud: three rings of six between two poles.
  function bud(x,y,z,r,m,tall=1) {
    const at=(i,j)=>[x+r*sin(i*PI/4)*cos(j*PI/3+i*.52),y+r*sin(i*PI/4)*sin(j*PI/3+i*.52),z+r*tall*cos(i*PI/4)];
    for (let i=0;i<4;i++) for (let j=0;j<6;j++) {
      if (i<3) tri(at(i,j),at(i+1,j),at(i+1,j+1),m);
      if (i>0) tri(at(i,j),at(i+1,j+1),at(i,j+1),m);
    }
  }
  // Eight faces are enough for a bead too small to show more.
  function bead(x,y,z,r,m) {
    for (let j=0;j<4;j++) for (const end of [-r,r])
      tri([x+r*cos(j*PI/2),y+r*sin(j*PI/2),z],[x+r*cos((j+1)*PI/2),y+r*sin((j+1)*PI/2),z],[x,y,z+end],m);
  }
  // lo and hi give the curve a phase: the fraction of its material rises from one to the other.
  function curve(n,fn,r,m,lo=0,hi=0) {
    let a=fn(0);
    for (let i=1;i<=n;i++) {
      const b=fn(i/n);
      rod(a,b,r,hi ? [m+lo+(hi-lo)*(i-1)/n,m+lo+(hi-lo)*i/n] : m);
      a=b;
    }
  }
  // Mesh only the exposed faces of each voxel volume. Merge adjacent cells
  // with the same material into rectangles before sending them to WebGL.
  function voxels(center, step, dims, sample, phase=0) {
    const cells=filled(dims,sample);
    for(let axis=0;axis<3;axis++) {
      const u=(axis+1)%3,v=(axis+2)%3;
      for(let k=0;k<=dims[axis];k++) {
        const corner=(i,j)=>{
          const xyz=[];
          xyz[axis]=k; xyz[u]=i; xyz[v]=j;
          return xyz.map((c,a)=>center[a]+step*(c-dims[a]/2));
        };
        merged(faces(cells,dims,axis,k),dims[u],dims[v],(i,j,end,bottom,m) =>
          quad(corner(i,j),corner(end,j),corner(end,bottom),corner(i,bottom),m-1+phase));
      }
    }
  }
  // A boulder: a sphere pushed in and out by a few waves, wider than it is tall, its foot buried.
  function rock(x,y,z,rx,ry,rz,m) {
    const large=Math.max(rx,ry)>.34, rows=large ? 8 : 6, around=large ? 15 : 10, turn=x*5.1+y*3.7;
    const at=(i,j)=>{
      const a=PI*i/rows, b=tau*(j%around)/around, u=sin(a)*cos(b), v=sin(a)*sin(b), w=cos(a);
      const r=1+.16*sin(3.1*u+2.3*v+turn)+.13*sin(4.7*w-3.9*u+turn*1.7)+.07*sin(9*v+7*w+turn);
      return [x+rx*r*u,y+ry*r*v,z+rz*r*w];
    };
    for (let i=0;i<rows;i++) for (let j=0;j<around;j++) {
      const a=at(i,j), b=at(i+1,j), c=at(i+1,j+1), d=at(i,j+1);
      if (i<rows-1) tri(a,b,c,m);
      if (i>0) tri(a,c,d,m);
    }
  }
  return { data, random, box, rod, limb, curve, quad, tri, bud, bead, rock, voxels };
}
// What has been added to the hall since its mesh was made, as triangles in the same millimetres, each turned to
// its place: its plinths, floor and grilles, the mailroom's letter chute on the west pier, the lectern with the guest
// book, and the lift. The lift comes last and casts no shadow: solid says how many corners there are before it.
export function hallAdditions() {
  let solid = 0;
  const parts = [[hallwork,0],[letterChute,chute.turn],[lecternModel,lectern.turn],[liftModel,lift.turn]].map(([build,turn]) => {
    const { data, ...kit }=workshop(), s=sin(turn), c=cos(turn);
    build(kit);
    for (let i=0;i<data.length;i+=4) {
      const [x,y]=[data[i],data[i+1]];
      data[i]=x*c+y*s; data[i+1]=y*c-x*s;
    }
    if (build!==liftModel) solid+=data.length/4;
    return data;
  });
  return Object.assign(new Float32Array(parts.flat()),{ solid });
}
// Triangles for a part of the hall that is only meshed when it is needed, in the same millimetres.
export function meshed(build) {
  const { data, ...kit }=workshop();
  build(kit);
  return new Float32Array(data);
}

// --- The nine rooms ---
// Each part takes the workshop as its first argument and adds to its data.
const sides = [-1,1];

function traces({ curve, bud }, id, portrait) {
  // Trace a section of each actual trajectory in three dimensions.
  // The observatory's two Lorenz runs share one line until they part, so the second stands
  // for both until just before then, and is a hair thicker so the first comes out of it.
  const runs = runsOf(id,portrait), apart = runs.length>1 ? Math.max(0,parting(runs,.004)-.01) : 0;
  runs.forEach((run,k) => {
    const lo = k ? 0 : apart, n = Math.min(id===0 ? 1900 : 1700,run.length-1), phase = share => .001+.997*share;
    curve(Math.max(1,Math.round(n*(1-lo))),t => tracePoint(id,run,lo+t*(1-lo)),k ? .021 : .019,id===2 || k ? 5 : 4,phase(lo),.998);
    // The bead that leads the drawing once the trace is set going (exhibits.js).
    if (id!==2) bud(0,0,0,k ? .088 : .08,k ? 8.75 : 8.25);
  });
}

// One of the paired stepped observatories, with its illuminated clock and the columns along the deck.
function clockTower({ box, rod, curve, voxels }, s) {
  voxels([s*3.12,3.32,.46],.15,[19,12,8],(x,y,z)=>{
    if(Math.abs(x)+z*.8>7 || Math.abs(y)+z*.34>4) return;
    return z===1.5 ? 0 : 2;
  });
  // A strip of bronze on the edge of each step: how far the blocks of a layer reach along and across, and those of the next.
  const reach = z => [Math.min(9,Math.floor(7-z*.8)),Math.floor(4-z*.34-.5)+.5].map(n => .15*(n+.5)), strip = .024, proud = .005;
  for (let z=-3.5;z<=3.5;z++) {
    const [u,v] = reach(z), [p,q] = z<3.5 ? reach(z+1) : [0,0], top = .46+.15*(z+.5)+proud-strip/2;
    if (u===p && v===q) continue;
    for (const k of sides) {
      box(s*3.12,3.32+k*(v+proud-strip/2),top,2*(u+proud),strip,strip,made("bronze"));
      box(s*3.12+k*(u+proud-strip/2),3.32,top,strip,2*(v+proud-strip),strip,made("bronze"));
    }
  }
  const face = [s*towerClock.x,5.12,towerClock.z];
  rod(face,[face[0],face[1],face[2]+1.45],.11,5+hourHand);
  rod(face,[face[0],face[1],face[2]+2.22],.07,5+minuteHand);
  box(...face,.23,.19,.23,5);
  for(let i=0;i<48;i++) {
    const a=i*tau/48;
    const y=5.23+s*sin(a)*.58;
    box(s*(4.94+cos(a)*2.81),y,2.96+sin(a)*2.81,.09,.14,.09,i%4?0:5);
  }
  for (let i=0;i<4;i++) curve(80,t => {
    const a=t*tau, r=2.52+i*.14;
    return [s*(4.94+cos(a)*r),5.94+s*sin(a)*.58-i*.2,2.96+sin(a)*r];
  },i===1?.105:.032,[0,2,5,0][i]);
  for (let j=0;j<10;j++) {
    const y=-6+j*1.15;
    box(s*3.94,y,1.05,.38,.36,2.1,2);
    box(s*3.94,y,2.15,.43,.43,.085,5);
    rod([s*3.94,y,2.2],[s*5.5,y,5.6],.08,0);
  }
}

function observatory(kit) {
  const { rod,curve } = kit;
  // A paired brass inlay under the clocks, joined along a single meridian.
  for (const s of sides) {
    const dial = (a,r) => [s*.79+r*cos(a),-.23+r*sin(a),.018];
    curve(64,t => dial(t*tau,.79),.012,0);
    for (let j=0;j<48;j++) rod(dial(j*tau/48,.76),dial(j*tau/48,j%4 ? .72 : .63),.009,0);
  }
  for (const s of sides) clockTower(kit,s);
  // Twelve slim meridians and two rings are all that stands between the floor and the Milky Way.
  const round = (r,z,w) => curve(72,t=>[r*cos(t*tau),r*sin(t*tau),z],w,0), top = 1.02;
  for(let i=0;i<12;i++) {
    const a=(i+.5)*tau/12;
    curve(12,t=>{ const h=t*top, r=5.5*cos(h); return [r*cos(a),r*sin(a),5.5+3.2*sin(h)]; },.028,0);
  }
  round(5.5,5.5,.045); round(5.5*cos(top),5.5+3.2*sin(top),.04);
}

// The terrace's canopy, its posts and its rail.
function terraceEdge({ box, rod }) {
  for(const s of sides) {
    // A few slender posts hold the terrace's canopy; between them runs a rail on wires.
    for(let i=-2;i<=2;i++) {
      box(s*4.5,i*3,2.35,.09,.14,4.7,2);
      rod([s*4.5,i*3,3.5],[s*5.6,i*3,4.95],.055,1);
      rod([s*4.5,i*3,4.6],[s*3.3,i*3,5.05],.045,1);
    }
    rod([s*5.6,-6.6,4.95],[s*5.6,6.6,4.95],.05,1); rod([s*3.3,-6.6,5.05],[s*3.3,6.6,5.05],.05,1);
    rod([s*4.36,-6.9,1.02],[s*4.36,6.9,1.02],.028,0);
    for(let i=0;i<4;i++) rod([s*4.36,-6.9,.22+i*.2],[s*4.36,6.9,.22+i*.2],.007,29);
    for(let i=0;i<=8;i++) rod([s*4.36,-6.9+i*1.725,0],[s*4.36,-6.9+i*1.725,1.02],.018,29);
  }
}

// The route globe.
function globe({ curve }) {
  for (let j=-5;j<=5;j++) {
    const h=j*PI/12;
    curve(64,t=>[1.68*cos(h)*cos(t*tau),3+1.68*cos(h)*sin(t*tau),2.42+1.68*sin(h)],.018,4);
    curve(48,t=>[1.68*cos(h)*sin(t*tau),3+1.68*sin(h)*sin(t*tau),2.42+1.68*cos(t*tau)],.014,.25);
  }
  for(let i=0;i<3;i++) curve(64,t=>[2.43*cos(t*tau),3+2.3*sin(t*tau),2.42+sin(t*tau+i)*1.18],.026,5,.501,.998);
}

function exhibitAircraft({ box, limb, quad, bead }) {
  // The aircraft, built about its own middle with its nose along y; the shader flies it (phase .75).
  const hull=1.75, mark=.75;
  limb([[0,-.52,.05],[0,-.40,.02],[0,-.12,0],[0,.24,0],[0,.40,-.005],[0,.50,-.015]],[.014,.045,.074,.074,.056,.012],hull,10);
  for(const s of sides) {
    const wing=[[s*.05,.13,-.025],[s*.62,-.13,.03],[s*.62,-.21,.03],[s*.05,-.10,-.025]];
    quad(...wing,hull);
    quad(...wing.map(([x,y,z])=>[x,y,z-.014]),2+mark);
    quad([s*.62,-.13,.03],[s*.655,-.20,.10],[s*.655,-.235,.10],[s*.62,-.21,.03],mark);
    quad([s*.02,-.38,.035],[s*.21,-.48,.05],[s*.21,-.53,.05],[s*.02,-.48,.035],hull);
    limb([[s*.25,.13,-.065],[s*.25,.09,-.065],[s*.25,-.04,-.065]],[.028,.036,.022],mark,8);
    bead(s*.64,-.17,.05,.016,(s<0?5:4)+mark);
    box(s*.08,-.04,-.115,.02,.05,.07,2+mark);
  }
  quad([0,-.33,.06],[0,-.50,.25],[0,-.56,.25],[0,-.50,.05],mark);
  box(0,.32,-.115,.018,.045,.07,2+mark);
  // The cockpit glass and a brass line of windows.
  box(0,.41,.036,.06,.05,.018,2+mark);
  for(const s of sides) for(let i=0;i<9;i++) box(s*.073,.24-i*.055,.018,.004,.022,.016,5+mark);
  for(let i=0;i<9;i++) {
    box(i*.35-1.4,5.9,.52,.22,1,.98,2);
    box(i*.35-1.4,5.9,1.05,.21,.9,.07,4);
  }
}

function flightDeck(kit) {
  const { box } = kit;
  // An airport at night all round (airport.js). The terrace keeps a runway of its own for the exhibit's aircraft.
  airfield(kit);
  for(let i=-6;i<7;i++) {
    if(i>-4) box(0,i,.015,.09,.59,.016,1);
    for(const s of sides) box(s*3.8,i,.05,.12,.12,.1,(i%2?4:5)+(i+7)/14);
  }
  terraceEdge(kit);
  globe(kit);
  exhibitAircraft(kit);
  // The airliners that come and go, built once each where the shader takes them up.
  tags.forEach((tag,k) => airliner(kit,[19,0,20][k],tag,k<2));
}

function grove({ random, box, limb, bud, bead, curve }) {
  // A branching border. Each fork halves the reach of its parent.
  for (const s of sides) for (let k=-2;k<=1;k++) {
    const fork = (x,y,r) => {
      for (const side of sides) {
        curve(6,t => [s*(x-r*t),y+side*r*t*t,.017],.018*r,0);
        if (r>.18) fork(x-r,y+side*r,r*.5);
      }
    };
    fork(3.10,2*k,.56);
  }
  function branch(p,a,n) {
    const q=[p[0]+sin(a)*n*.30,p[1]+random()-.5,p[2]+cos(a)*n*.42];
    // Grow away from the aisle until the branches clear the trace.
    q[0]=Math.sign(p[0])*Math.max(3.16,Math.abs(q[0]));
    // Fibres bow as they climb and thin toward the tip.
    const bow=[.10*n*cos(a*3+n),.07*n*sin(a*5+n),.05*n];
    const at=t=>p.map((c,k)=>c+(q[k]-c)*t+bow[k]*sin(t*PI)*Math.min(1,p[2]+.2));
    const r=t=>.0085*(n+1-t)**1.95+(n===5 ? .10*(1-t)**5 : 0);
    limb([0,.2,.4,.6,.8,1].map(at),[0,.2,.4,.6,.8,1].map(r),n===1?8:3,n>2?7:5);
    if(n>1) for(const sign of sides) branch(q,a+sign*(.25+random()*.7),n-1);
    else {
      bud(...q,.072,5,1.15);
      for (let k=0;k<3;k++) bead(q[0]+.085*cos(a+k*2.1),q[1]+.085*sin(a+k*2.1),q[2]+.075,.028,8);
    }
  }
  for(const s of sides) for(let i=0;i<6;i++) {
    branch([s*3.6,-5+i*2,0],-s*.23,5);
    for(let j=0;j<12;j++) box(s*3.17,i*2-5+j/6,.25,.09,.04,.25+random()*.72,8);
  }
}

// The pier ends short of the boat, and the sea closes in behind it, sheltered there (render-passes.js).
const ease=(a,b,v)=>{ const t=Math.min(1,Math.max(0,(v-a)/(b-a))); return t*t*(3-2*t); };
const wave=(x,y)=>{
  const s=Math.exp(-x*x/4.8)*ease(3.6,5.4,y)*(1-ease(7,11.5,y));
  return [x,y,.1-.36*s+(1-.8*s)*(.54*sin(2*x+.7*y)+.24*cos(3*y+x)+.38*sin(x-y))];
};

// The open sea to one side of the pier.
function swell({ quad }, s) {
  for(let j=0;j<98;j++) {
    const x=s*(1.84+j*.13);

    for(let i=-32;i<58;i++) {
      const y=i*.25;
      quad(wave(x,y),wave(x+s*.13,y),wave(x+s*.13,y+.25),wave(x,y+.25),11);
    }
  }
}

// The pier's posts, and the arcs that leap beside it.
function pierSide({ box, curve }, s) {
  for(let j=-6;j<=5;j++) {
    box(s*1.74,j,.23,.12,.12,1.16,12);
    if (j%3 && j!==5) box(s*1.74,j,.85,.15,.15,.1,0);
  }
  for(let i=0;i<4;i++) curve(40,t=>[s*(2.1+4.6*t),4+i*.75,1.4+4*sin(t*PI)-t],.12,1);
}

// Eight points of a compass rose let into the boards, with a split brass and ivory face.
function compassRose({ rod, curve, tri }) {
  const compass = (a,r,z=.026) => [r*sin(a),-.48+r*cos(a),z];
  for (const r of [.76,.81]) curve(72,t => compass(t*tau,r),.011,0);
  for (let k=0;k<32;k++) {
    const a=k*tau/32;
    rod(compass(a,.76),compass(a,k%4 ? .70 : .64),.009,0);
    if (k%4) continue;
    const tip=compass(a,k%8 ? .45 : .70), centre=compass(a,0);
    for (const s of sides) tri(centre,tip,compass(a+s*PI/8,.19),s<0 ? 0 : 18);
  }
}
// Twin mooring lines, each length dropping under its own weight between the piles.
function mooringLines({ curve, box }, s) {
  const x=s*1.74;
  for (let j=-6;j<5;j++) {
    curve(10,t => [x,j+t,.76-.54*t*(1-t)],.024,18);
    for (const z of [.69,.74,.79]) box(x,j,z,.143,.143,.027,0);
  }
}
// Caged dock lights with turned caps and four stays.
function dockLights({ rod, limb }, s) {
  const x=s*1.74;
  for (const y of [-3,0,3,5]) {
    const turned = (zs,rs,m) => limb(zs.map(z => [x,y,z]),rs,m,12);
    turned([.79,.84,.89],[.095,.118,.084],made("bronze"));
    turned([.89,1.02,1.1],[.068,.078,.068],5);
    turned([1.10,1.13,1.20,1.25],[.117,.118,.035,.015],made("bronze"));
    for (let i=0;i<4;i++) {
      const a=i*PI/2, u=x+.084*cos(a), v=y+.084*sin(a);
      rod([u,v,.875],[u,v,1.12],.011,2);
    }
  }
}
// Horned cleats along the edge of the pier, each on a plate with two feet, for a boat to tie up to.
function cleats({ box, limb }, s) {
  const x=s*1.55, bronze=made("bronze");
  for (const y of [-3.5,-1.5,.5,2.5]) {
    box(x,y,.016,.085,.20,.016,bronze);
    for (const k of sides) limb([[x,y+k*.05,.02],[x,y+k*.045,.085]],[.024,.017],bronze,6);
    limb([-.17,-.11,0,.11,.17].map(d => [x,y+d,.092+.5*d*d]),[.008,.016,.021,.016,.008],bronze,6);
  }
}
// Banded cork rings with an outer grab line and four lashings.
function lifeRing({ rod, limb, curve }, s) {
  const ring = (a,r,b=0) => [s*(1.635+b),.52+r*cos(a),.55+r*sin(a)];
  for (let i=0;i<32;i++) {
    const arc = t => ring(tau*(i+t)/32,.32);
    limb([arc(0),arc(.5),arc(1)],[.077,.077,.077],(i+1)%8<2 ? 18 : 19,10);
    if (!(i%8)) rod(ring(i*PI/16,.26,-.08),ring(i*PI/16,.43,-.018),.018,0);
  }
  curve(48,t => ring(tau*t,.425+.026*sin(4*PI*t)**2),.015,18);
}
// Signal bunting rises away from the boat, leaving its silhouette clear.
function bunting({ rod, curve, quad }, s) {
  const x=s*1.74;
  const high = t => [s*2.06,1.18+4.38*t,3.96-.70*t-2.8*t*(1-t)];
  for (const t of [0,1]) {
    const [u,v,z]=high(t);
    rod([u,v,-1],[u,v,z+.14],.052,12);
    rod([x,t ? 5 : 1,.58],[u,v,1.12],.038,0);
    rod([u,v,z],[u,v,z+.17],.064,0);
  }
  curve(32,high,.016,18);
  for(let i=0;i<7;i++) {
    const a=(i+.18)/7, b=(i+.82)/7;
    const flag = (t,f) => {
      const [u,v,z]=high(a+(b-a)*t);
      return [u+s*f*(.15+.07*sin(t*5+i)),v+.09*f,z-.5*f];
    };
    const colors = [[19,18],[18,20],[20,0],[18,19]][i%4];
    for(let j=0;j<6;j++) {
      const t=j/6, q=(j+1)/6;
      quad(flag(t,0),flag(q,0),flag(q,.5),flag(t,.5),colors[0]);
      quad(flag(t,.5),flag(q,.5),flag(q,1),flag(t,1),colors[1]);
    }
  }
}
// The pier's hardware stays on the fixed deck. Only the skiff takes the boat's motion.
function outfitting(kit) {
  compassRose(kit);
  for (const s of sides) for (const fit of [mooringLines,dockLights,lifeRing,bunting]) fit(kit,s);
}

function pier(kit) {
  outfitting(kit);
  const { box, limb, quad } = kit;
  for(let j=0;j<28;j++) for(let i=21;i<58;i++) {
    const x=-1.84+j*3.68/28, u=-1.84+(j+1)*3.68/28, y=i*.25;
    quad(wave(x,y),wave(u,y),wave(u,y+.25),wave(x,y+.25),11);
  }
  for (const s of sides) { swell(kit,s); pierSide(kit,s); cleats(kit,s); }
  // The seams between its lengths of board.
  for(let i=-26;i<=20;i++) {
    box(0,i*.25,.008,3.55,.018,.01,2);
  }
  // A beam closes the end, on two piles.
  box(0,5.15,-.04,3.58,.12,.14,12);
  for(const s of sides) limb([[s*1.55,5.12,-2],[s*1.55,5.12,-.02]],[.12,.12],12,8);
  for(const s of sides) {
    for(let j=-6;j<5;j++) {
      box(s*1.74,j+.5,.58,.055,1,.055,12);
      box(s*1.74,j+.5,.31,.028,1,.028,0);
    }
  }
}

// The boat rides the swell as one piece (phase .5): a double-ended skiff, five lapped planks to a side.
const half=u=>.52*(1-Math.abs(u)**2.5)**.8, rail=u=>1.28+.26*u*u+.10*Math.max(0,u)**3, keel=u=>.74+.36*Math.abs(u)**6;
const skin=(u,g,s,out=0)=>[u*(1.16+.20*g),5+s*(half(u)*sin(g*PI/2)**.72+out),keel(u)+(rail(u)-keel(u))*g**1.4];
const stations=22, along=i=>-1+2*i/stations;

// One side of the hull: its planks, ribs, oar and post.
function hull({ box, rod, limb, quad, bead }, s) {
  for(let i=0;i<stations;i++) {
    const u=along(i), v=along(i+1);
    for(let k=0;k<5;k++) {
      const lap=k ? .022 : 0, m=[18,18,12,12,19][k]+.5;
      quad(skin(u,k/5,s,lap),skin(v,k/5,s,lap),skin(v,(k+1)/5,s),skin(u,(k+1)/5,s),m);
      if(k) quad(skin(u,k/5,s),skin(v,k/5,s),skin(v,k/5,s,lap),skin(u,k/5,s,lap),m);
      quad(skin(u,k/5,s,-.03),skin(v,k/5,s,-.03),skin(v,(k+1)/5,s,-.03),skin(u,(k+1)/5,s,-.03),12.5);
    }
    rod(skin(u,1,s,.004),skin(v,1,s,.004),.026,12.5);
  }
  // Ribs, and an oar laid along each side.
  for(let i=2;i<=stations-2;i+=3) for(let k=1;k<5;k++) rod(skin(along(i),k/5,s,-.04),skin(along(i),(k+1)/5,s,-.04),.013,12.5);
  rod([-.72,5+s*.27,1.20],[.66,5+s*.22,1.22],.017,12.5); box(.80,5+s*.215,1.222,.28,.085,.014,19.5);
  // Stem and stern posts carry the sheer up into a curl.
  limb([[s*1.02,5,.80],[s*1.20,5,.96],[s*1.37,5,1.34],[s*1.42,5,1.62],[s*1.36,5,1.74]],[.030,.036,.036,.030,.020],12.5,6);
  bead(s*1.345,5,1.765,.038,.5);
}

function boards({ box, quad }) {
  // Boards over the bilge, cut to the hull at their height.
  const sole=u=>{ const g=Math.max(0,(1-keel(u))/(rail(u)-keel(u)))**(1/1.4), p=skin(u,g,1,-.02); return [p[0],Math.max(0,p[1]-5)]; };
  for(let i=1;i<stations-1;i++) { const [a,b]=sole(along(i)), [c,d]=sole(along(i+1)); quad([a,5-b,1],[c,5-d,1],[c,5+d,1],[a,5+b,1],12.5); }
  for(const u of [-.52,.04,.56]) box(u*1.3,5,1.175,.15,2*half(u)-.06,.028,12.5);
}

// Mast, boom and shrouds in rope; the sails belly to leeward and are sewn from cloths.
function rig({ rod, limb, quad, tri, bead }) {
  limb([[.10,5,.86],[.10,5,2.2],[.10,5,3.42]],[.044,.038,.020],12.5,8);
  bead(.10,5,3.46,.040,.5);
  const spread=(foot,head,tack,belly,m,seam)=>{
    const n=9, at=(i,j)=>{ const a=i/n, b=j/n*(1-a); return tack.map((c,k)=>c+(head[k]-c)*a+(foot[k]-c)*b+(k===1 ? belly*4*sin(a*PI*.86+.2)*b*(1.12-a-b) : 0)); };
    for(let i=0;i<n;i++) for(let j=0;j<n;j++) quad(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),m);
    for(const i of [2,4,6]) for(let j=0;j<n;j++) rod(at(i,j),at(i,j+1),.0065,seam);
    return at;
  };
  const boom=[-1.12,5.10,1.56];
  spread(boom,[.055,5,3.30],[.055,5,1.54],.20,19.5,.5);
  spread([1.30,5.03,1.66],[.15,5,3.02],[.24,5,1.60],-.17,18.5,.5);
  rod([.08,5,1.52],[boom[0]-.06,boom[1],1.535],.022,12.5);
  for(const s of sides) rod([.10,5,3.05],skin(.02,1,s),.008,2.5);
  rod([.10,5,3.40],[1.38,5,1.70],.008,2.5); rod([.10,5,3.40],[-1.38,5,1.70],.007,2.5);
  // A pennant at the masthead and a lantern on the stern post.
  tri([.10,5,3.42],[.10,5,3.29],[-.42,5.07,3.34],18.5);
  limb([[-1.36,5,1.72],[-1.39,5,1.86],[-1.375,5,1.97],[-1.33,5,2.00],[-1.30,5,1.985]],[.013,.011,.009,.007,.006],.5,6); stood({ tri },riding,-1.30,5,1.985,1,0,m => (m===5 ? 5 : 0)+.5);
}

function tideHall(kit) {
  const { data } = kit;
  pier(kit);
  kit.placed(helmModel,helm.x,helm.y,0,helm.turn);
  const first=data.length;
  for(const s of sides) hull(kit,s);
  boards(kit);
  rig(kit);
  // Drawn at a dinghy's size and floated at a visitor's: a third longer, about its waterline.
  for(let i=first;i<data.length;i+=4) { data[i]*=1.32; data[i+1]=5000+(data[i+1]-5000)*1.32; data[i+2]=950+(data[i+2]-950)*1.32; }
}

// The rising helix, inside a ring of columns.
function pavilion({ box, rod, curve }) {
  // The spiral rail casts its motif in brass across the marble.
  for (const s of sides) curve(112,t => [s*(.13+1.43*t)*cos(8*t),-.46+s*(.13+1.43*t)*sin(8*t),.016],.018,0);
  for (let i=0;i<154;i++) {
    const a=i*.088, z=i*.049;
    const x=4.44*cos(a),y=4.44*sin(a);
    box(x,y,z,.81,.81,.16,i%7?1:0);
    if(i%3===0) rod([x,y,z],[x,y,z+.65],.024,0);
  }
  curve(220,t=>[4.44*cos(13.46*t),4.44*sin(13.46*t),.65+7.5*t],.048,5,.001,.998);
  for (const [n,[x,y]] of columns.entries()) {
    rod([x,y,0],[x,y,7.8],.14,12);
    for(let k=0;k<4;k++) {
      const size=.78-k*.12;
      // The feet are the museum's ivory, each cut from a block of its own.
      box(x,y,.12+k*.24,size,size,.24,made("ivory",n+k));
      box(x,y,7.7-k*.24,size,size,.24,k===2?5:2);
    }
  }
}

function mosaic({ box }) {
  // The automaton writes its own illuminated mosaic.
  const cells = new Set();
  let x=0,y=0,d=0;
  for(let i=0;i<11000;i++) {
    const key=x+","+y, wasBlack=cells.delete(key);
    if(!wasBlack) cells.add(key);
    d=(d+(wasBlack?3:1))%4;
    x+=[1,0,-1,0][d]; y+=[0,1,0,-1][d];
  }
  // A set keeps the order the ant last turned each cell; the phase carries it to the shader.
  let order=0;
  for(const cell of cells) {
    const [a,b]=cell.split(",").map(Number);
    // As on the hall's dial, the highway climbs. The lowest tile stands just clear of the floor.
    box(a*.1,4.8,3.02-b*.1,.089,.14,.089,4+(++order)/(cells.size+1));
  }
}

function lattice(kit) {
  const { random, box } = kit;
  mosaic(kit);
  for(const s of sides) for(let i=0;i<24;i++) for(let j=0;j<5;j++) {
    const height=.3+.31*Math.round((j*.94+random()*1.25)/.31);
    box(s*(2.85+j*.62),i*.6-7,height/2,.59,.59,height,(j+i)%2?3:2);
    box(s*(2.85+j*.62),i*.6-7,height,.54,.54,.024,random()<.25?5:0);
    if((j+i)%3===0) box(s*(2.55+j*.62),i*.6-7,height-.16,.025,.28,.096,4);
  }
  kit.placed(anthillModel,anthill.x,anthill.y,0,anthill.turn);
}

// Each room's deck: its middle along the room, its length, its width and its material.
const decks = [[0,14,7.5,2],[0,14,9,2],[0,14,6.8,3],[-.9,12.2,3.6,12],[0,14,7,1],[0,14,5,2],[-3.5,7,13,2],[0,14,4.2,1],[.8,15.8,14.5,2]];
const builders = [observatory,flightDeck,grove,tideHall,pavilion,lattice,aquarium,garden,kit => { mailroom(kit); pieces(kit); monitorModel(kit); }];

// The box a room's sky is painted on: its middle, and half its size.
export const skyBox = id => id===1 || id===7 ? [[0,9,8],[29,29,22]] : [[0,0,4],[19,19,12]];
export function interior(id, portrait, kelp = []) {
  const kit = workshop(), { data, box } = kit;
  // Something built about its own middle, turned to face its way and set down at x, y, z.
  kit.placed = (build,x,y,z,turn) => {
    const { data:own, ...tools }=workshop(), s=sin(turn), c=cos(turn);
    build(tools);
    for (let i=0;i<own.length;i+=4) data.push(own[i]*c+own[i+1]*s+x*1000,own[i+1]*c-own[i]*s+y*1000,own[i+2]+z*1000,own[i+3]);
  };
  // The horizon is outside the walkable deck. Each wing has its own envelope.
  // Draw the surrounding sky last so opaque geometry rejects hidden pixels.
  const [middle,length,width,m] = decks[id];
  box(0,middle,-.18,width,length,.35,m);
  for (const s of sides) box(s*(width/2-.1),middle,.006,.044,length,.012,id===1?4:0);
  if ([0,2,4].includes(id)) traces(kit,id,portrait);
  builders[id](kit,kelp);
  panel(id,kit);
  threshold({ room:id, name:spaces[id][0], pattern:patterns[id] },kit);
  landmark(id,kit);
  // The sky encloses everything a visitor can see; the garden and the airfield are longer than the other wings, and the
  // aquarium's halls have walls and ceilings of their own.
  if (id!==6) {
    const [[u,v,w],[a,b,c]] = skyBox(id);
    box(u,v,w,2*a,2*b,2*c,6);
  }
  const mesh = new Float32Array(id===7 ? data.concat(pondSurface()) : data);
  // The last triangles are the pond's surface, drawn after the koi below it (walk.js).
  mesh.solid = data.length/4;
  return mesh;
}
