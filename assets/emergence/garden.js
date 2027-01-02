// The glass garden: its plan, its planting and the koi pond at the north end. The plan below is the
// single source for where a visitor can stand (walk.js), what the chart draws and where the koi swim.
import { flora } from "./flora.js";
import { wood } from "./boughs.js";
import { inPassage } from "./threshold.js";
const { cos, sin, PI, abs, min, max, hypot, sqrt } = Math;
const tau = PI*2, sides = [-1,1];

export const gardenCrossings = [-4.5,1.5,7.5];
export const gardenBounds = { half: 7, centre: 1.75, outer: 5.03, south: -5.86, north: 22.6, crossing: .94 };
// Walkable rectangles: centre x, centre y, width, depth. The third crossing stops at the pond's shore
// walk, a bridge with a viewing deck crosses the water, and a terrace closes the loop to the north.
const areas = (() => {
  const { half, centre, outer, south, north, crossing } = gardenBounds;
  const from = (x,low,high,width) => [x,(low+high)/2,width,high-low];
  const [first,second,third] = gardenCrossings;
  return [
    from(0,south,9.25,centre*2),
    ...[-1,1].map(side => from(side*(outer+half)/2,south,north,half-outer)),
    ...[first,second].map(y => from(0,y-crossing,y+crossing,half*2)),
    from(0,third-crossing,8.18,half*2),
    from(0,9.2,20.3,1.8),
    from(0,12.75,16.05,4.1),
    from(0,20.25,north,half*2)
  ];
})();
export function gardenChart() { return areas; }
// The tea pavilion's two front posts stand on the terrace, and one stone of the cascade juts over the path.
const posts = [[-1.95,20.7],[1.95,20.7],[4.9,19.1]];
export function gardenPath(x,y) {
  return inPassage(7,x,y) || areas.some(([u,v,w,d]) => abs(x-u)<w/2 && abs(y-v)<d/2) && posts.every(([u,v]) => hypot(x-u,y-v)>.4);
}

// The pond is a soft rectangle; field is 0 at its middle and 1 at the shore. pond.js
// writes both into the shaders, so light and shadow land on the same floor.
export const pond = { y: 14.4, a: 4.62, b: 5.05, level: -.1, depth: .95 };
export const pondField = (x,y) => abs(x/pond.a)**2.6+abs((y-pond.y)/pond.b)**2.6;
export function pondBed(x,y) {
  const t = max(0,min(1,(1.02-pondField(x,y))/.8));
  return pond.level+.03-pond.depth*t*t*(3-2*t);
}
// The shore at angle a, pushed out by k.
function shore(a, k = 1) {
  const c = cos(a), s = sin(a);
  const r = (abs(c)/pond.a)**2.6+(abs(s)/pond.b)**2.6;
  return [k*c*r**(-1/2.6), pond.y+k*s*r**(-1/2.6)];
}

// Out on the bridge the view tips down toward the water, by k from 0 to 1.
export function overWater(x,y) {
  const ease = t => { t = max(0,min(1,t)); return t*t*(3-2*t); };
  return ease((y-9.4)/2)*ease((20-y)/2)*ease((2.9-abs(x))/.6);
}

// Things that hold still and still deserve a name: x, y, z, reach in metres, name, Latin name, note.
export const residents = [
  [-3.35,-1.5,3.6,1.5,"Yoshino cherry","Prunus × yedoensis","It flowers before its leaves open, all at once, for about a week."],
  [3.35,4.5,3.3,1.3,"Palm court","Arecaceae","A palm grows from a single bud at its crown."],
  [-3.05,12.2,.1,.8,"Giant water lily","Victoria amazonica","Ribs under the pad spread the load, so a grown one can hold a child."],
  [2.9,17.2,.3,.6,"Sacred lotus","Nelumbo nucifera","Water beads and rolls off its leaves, taking the dust with it."],
  [4.42,10.2,1.1,.8,"Bird of paradise","Strelitzia reginae","A visiting bird’s weight opens the blue petals onto its feet, dusting them with pollen."],
  [-8.2,13.2,2.4,1.5,"Traveller’s palm","Ravenala madagascariensis","Not a palm at all: its fan of leaves is kin to the bird of paradise."],
  [8.15,12.1,1,1,"Swiss cheese plant","Monstera deliciosa","Its holes and splits let wind and light through to the leaves below."],
  [-8.25,17.6,2.1,1.2,"Tree fern","Cyathea","Ferns stood this tall long before the first flowers."],
  [8.2,16.4,1.3,1,"Lobster claw","Heliconia rostrata","The bright parts are bracts; the true flowers hide inside them for hummingbirds."],
  [-4.3,18.9,3.4,1.3,"Japanese maple","Acer palmatum","Its leaves make most of their red in autumn, as the green fades."],
  [6,15,2.7,2,"Wisteria tunnel","Wisteria floribunda","The vines climb clockwise; those of its Chinese cousin climb the other way."],
  [-3.75,16.9,.9,.7,"Red-crowned crane","Grus japonensis","Pairs dance together for years. The Tancho koi wears its red cap."],
  [3.55,18.5,.8,1,"Rock cascade","","It stirs air into the water, which the koi need."],
  [-5.55,23.3,.7,1,"Dahlias","Dahlia pinnata","Each new petal turns 137.5° from the last, so no petal ever hides another."],
  [-4.35,10.35,.5,.7,"Bamboo spout","Shishi-odoshi","Water fills the cane until it tips. Its knock was first meant to startle deer."],
  [-1.9,20.1,2.3,.5,"Glass wind bells","Fūrin","The paper strip catches air too light to feel. People hang them to hear a breeze on a hot day."],
  [8.4,3.9,2.2,1.4,"Bamboo grove","Phyllostachys","A culm comes up as wide as it will ever be, and reaches its full height in one season."]
];

// The islands in the old pools, the lamps at both ends of each, and the stone lanterns: where each stands and its size.
const islands = [-1.5,4.5], walk = { x:2.11, off:1.34, flame:.865 };
const stone = [[-4.45,17.55,-.04,1.15],[4.35,12.9,-.04,1],[-2.35,9.45,-.04,1],[2.35,9.45,-.04,1],[-3.35,23.1,-.02,1.35],[3.35,23.1,-.02,1.35]];
// Every flame in the garden, for what it lights (orchard.js).
export const lights = [
  ...sides.flatMap(s => islands.flatMap(y => sides.map(t => [s*walk.x,y+t*walk.off,walk.flame]))), ...stone.map(([x,y,z,size]) => [x,y,z+.39*size]),
  ...sides.flatMap(s => [12.7,16.1].map(y => [s*2.2,y,.8])), [0,22.4,2.34],[-1.25,20.8,2.34],[1.25,20.8,2.34] ];

// Where the bridge meets the paving at its south and north ends. Neither lies over the other: two floors at one
// height flicker through each other.
const landings = [9.1,20.1];

// The three old walks, their pools and the glass over them.
function walks({ box, curve }) {
  box(0,0,-.24,19,18,.32,11);
  for (const x of [-6,6]) box(x,8.4,-.12,2.6,29.8,.23,12);
  for (const crossing of gardenCrossings) {
    // The last one runs on to the bridge's foot, over the end of the pools and the first of the moss.
    const south=crossing-1.25, north=crossing===gardenCrossings[2] ? landings[0] : crossing+1.25, y=(south+north)/2, d=north-south;
    for (const s of sides) box(s*4.7,y,-.11,5.2,d,.22,12);
    for(let i=9;i<=28;i++) for(const s of sides) box(s*i*.25,y,.008,.015,d-.02,.008,0);
  }
  box(0,(6.98+landings[0])/2,-.11,4.2,landings[0]-6.98,.22,1);
  for(let i=-6;i<=24;i+=2) {
    curve(42,t=>[9.6*cos(t*PI),i,1.4+7.4*sin(t*PI)],.08,3);
    for(const s of sides) box(s*9.6,i,.65,.22,.22,1.5,3);
  }
  for(let i=1;i<20;i++) box(9.6*cos(i*PI/20),9,1.4+7.4*sin(i*PI/20),.05,30,.05,0);
}

// A lamp for the walk: a stone foot, a paper light in a timber frame and a hipped bronze roof.
function lamp({ box, quad, bud }, x, y) {
  box(x,y,.05,.32,.32,.16,29); box(x,y,.38,.115,.115,.56,12); box(x,y,.68,.31,.31,.045,12);
  box(x,y,.865,.215,.215,.32,26);
  for (const u of sides) for (const v of sides) box(x+u*.125,y+v*.125,.865,.032,.032,.34,12);
  for (const z of [.80,.94]) for (const u of sides) { box(x+u*.112,y,z,.012,.23,.014,12); box(x,y+u*.112,z,.23,.012,.014,12); }
  const e=.25, rim=[[x-e,y-e,1.045],[x+e,y-e,1.045],[x+e,y+e,1.045],[x-e,y+e,1.045]], up=rim.map(([u,v])=>[u,v,1.085]), top=rim.map(([u,v])=>[x+(u-x)*.22,y+(v-y)*.22,1.22]);
  quad(...rim,12);
  for (let j=0;j<4;j++) { const k=(j+1)%4; quad(rim[j],rim[k],up[k],up[j],3); quad(up[j],up[k],top[k],top[j],3); }
  quad(...top,3); bud(x,y,1.245,.035,0,1.3);
}

// An island of stones and moss for each tree, with lilies on the water round it.
function island({ quad, tri, rock, random, lotus, pad, palm }, s, y) {
  const x=3.35*s;
  for (let j=0;j<13;j++) { const a=j*tau/13+y; rock(x+.72*cos(a),y+.74*sin(a),-.02,.21+.05*sin(j*2.3),.19,.17+.06*sin(j*5),29); }
  const rim=j=>{ const a=j*tau/18; return [x+.80*cos(a),y+.82*sin(a),-.02]; }, mid=j=>{ const a=j*tau/18; return [x+.5*cos(a),y+.52*sin(a),.13]; };
  for (let j=0;j<18;j++) { quad(rim(j),rim(j+1),mid(j+1),mid(j),23); tri(mid(j),mid(j+1),[x,y,.18],23); }
  // A cherry stands on three of them (boughs.js).
  if (y>0 && s>0) palm(x,y,3.05);
  for (let j=0;j<30;j++) {
    const a=j*2.4, u=x+cos(a)*(1.02+.12*sin(j)),v=y+sin(a)*(1.3+.2*sin(j*1.7));
    pad(u,v,.12+random()*.11,j%2?14:15);
    if(j%5===0) lotus(u,v,-.07,.15,j%10?18:13);
  }
  if (y>0) pad(x-s*1.12,y-1.2,.42,14,.05);
}

// Flowers along the path at the north (t 1) or south (t -1) end of a pool, with a lamp.
function border(kit, s, y, t) {
  const { rod, random, blade, flower, dahlia } = kit;
  const v=y+t*walk.off;
  lamp(kit,s*walk.x,v);
  for(let j=0;j<10;j++) {
    const u=s*(2.51+j*.18),z=.28+random()*.68;
    if (j%5===1) { dahlia(u,v,z*.7+.24,.155,j>4 ? [8,13,18] : [27,5,18]); continue; }
    rod([u,v,0],[u,v,z],.012,14);
    if (j%2) blade([u,v,.02],j*2.4,.24,.03,1.5,1,14,0,3);
    flower(u,v,z,.115,[8,17,18,13,5][(j+(t>0 ? 2 : 0))%5]);
  }
}

// One side of the old garden.
function oldWalk(kit, s) {
  const { tri, random, bamboo, palm, strelitzia, monstera, heliconia, orchid } = kit;
  // Bamboo stands in groves, taller toward the glass.
  for (let i=0;i<28;i++) {
    const a=random()*tau, k=random()**.6, x=s*(8.55+.85*k*cos(a)), y=[-4.1,-.2,3.9,7.6][i%4]+1.35*k*sin(a);
    bamboo(x,y,2.7+random()*1.6+1.5*max(0,abs(x)-8.2));
  }
  for (const y of islands) {
    island(kit,s,y);
    for (const t of sides) border(kit,s,y,t);
  }
  palm(s*8.15,-1,3.1);
  strelitzia(s*7.6,-4.9,1.25);
  heliconia(s*7.55,2.6,1.05);
  monstera(s*7.62,-2.9,.95);
  for (const y of [-3,0,3,6]) orchid(s*4.5,y,2.7,y%2 ? 18 : 17);
  for(let i=0;i<200;i++) {
    const x=s*(.22+random()*1.45),y=random()*14-5;
    tri([x,y,.004],[x+.06,y,.006],[x,y+.087,.004],i%3?13:8);
  }
}

// The koi pond's bed, its mossy shore, its stones and its pebbles.
function basin({ quad, bud, rock, random }) {
  const n=60, rings=[1.045,.98,.9,.78,.62,.42,.2,0];
  const floorAt=(i,j)=>{ const [x,y]=shore(j*tau/n,rings[i]); return [x,y,pondBed(x,y)]; };
  for (let i=0;i<rings.length-1;i++) for (let j=0;j<n;j++) quad(floorAt(i,j),floorAt(i,j+1),floorAt(i+1,j+1),floorAt(i+1,j),22);
  // Moss runs from the shore to the paths and a little way under them, so no gap is left between the two.
  const edge=a=>{ const [x,y]=shore(a), k=min(5.1/abs(x||1e-6),(y>pond.y ? 5.85 : 5.4)/abs(y-pond.y||1e-6)); return [x*k,pond.y+(y-pond.y)*k,-.02]; };
  for (let j=0;j<n;j++) {
    const a=j*tau/n, b=(j+1)*tau/n, p=shore(a,1.03), q=shore(b,1.03);
    quad([...p,-.055],[...q,-.055],edge(b),edge(a),23);
  }
  // Stones along the water, broken where the bridge lands.
  for (let j=0;j<74;j++) {
    const a=j*tau/74+.03*sin(j*3), [x,y]=shore(a,1.02+.02*sin(j*5));
    if (abs(x)<1.35) continue;
    const r=.17+.17*random();
    rock(x,y,-.1,r*1.25,r,r*(.55+.5*random()),29);
  }
  // Pebbles on the bed.
  for (let j=0;j<150;j++) { const a=random()*tau, k=.94*random()**.5, [x,y]=shore(a,k), r=.03+.06*random(); bud(x,y,pondBed(x,y)+r*.2,r,j%3 ? 22 : j%2 ? 1 : 2,.55); }
}

// The bridge: planks on two beams, a deck at its middle, low rails with lit posts.
function bridge(kit) {
  const { box, rod } = kit;
  const rail=(x0,y0,x1,y1)=>handrail(kit,x0,y0,x1,y1);
  const deck=(south,north,w)=>{
    const count=Math.round((north-south)/.2), step=(north-south)/count;
    for (let i=0;i<count;i++) box(0,south+(i+.5)*step,-.035,w,step-.014,.07,12);
  };
  deck(landings[0],12.65,2.1); deck(12.65,16.15,4.5); deck(16.15,landings[1],2.1);
  for (const s of sides) {
    for (const [y,d] of [[10.95,3.7],[18.15,4.1]]) { box(s*.86,y,-.13,.12,d,.13,12); rail(s*1.02,y-d/2+.1,s*1.02,y+d/2-.05); }
    box(s*2.05,14.4,-.13,.12,3.4,.13,12);
    rail(s*2.2,12.7,s*2.2,16.1); rail(s*1.02,12.7,s*2.2,12.7); rail(s*1.02,16.1,s*2.2,16.1);
    for (const y of [12.7,16.1]) { rod([s*2.05,y,-1],[s*2.05,y,-.1],.07,12); box(s*2.2,y,.33,.13,.13,.72,12); box(s*2.2,y,.8,.17,.17,.2,26); box(s*2.2,y,.93,.26,.26,.05,3); }
    for (const y of [10.4,18.6]) rod([s*.86,y,-1],[s*.86,y,-.1],.07,12);
  }
}

function handrail({ box }, x0, y0, x1, y1) {
  const length=hypot(x1-x0,y1-y0), count=max(1,Math.round(length/.85));
  for (const z of [.26,.5]) box((x0+x1)/2,(y0+y1)/2,z,abs(x1-x0)+.05,abs(y1-y0)+.05,z>.4 ? .055 : .03,19);
  for (let i=0;i<=count;i++) box(x0+(x1-x0)*i/count,y0+(y1-y0)*i/count,.24,.055,.055,.55,19);
}

// Floating leaves and lotus, clear of the bridge so the koi stay in view beside it.
function floating({ random, lotus, pad }) {
  for (const [x,y,r] of pads) { pad(x,y,r,14,.065); }
  lotus(-3.0,11.5,-.05,.2,18); lotus(-2.95,13.0,-.05,.17,13);
  for (let j=0;j<52;j++) {
    const side=j%2 ? 1 : -1, y=pond.y+(random()*2-1)*4.3, x=side*(2.7+random()*1.6);
    if (pondField(x,y)>.86 || abs(y-14.4)<1 || pads.some(([u,v,r])=>hypot(x-u,y-v)<r+.24)) continue;
    pad(x,y,.11+random()*.12,j%3 ? 14 : 15);
  }
}

function reeds({ rod, tri, random, lotus }) {
  // A stand of lotus lifts its leaves and flowers above the water.
  for (let j=0;j<17;j++) {
    const a=j*2.4, r=.16*j**.5, x=3.0+r*cos(a), y=17.25+r*sin(a)*.9, h=.16+random()*.42;
    rod([x,y,-.6],[x,y,h],.012,14);
    if (j%3===1) lotus(x,y,h,.17,j%2 ? 13 : 18);
    else { const k=9, w=.19+random()*.08; for (let i=0;i<k;i++) { const e=t=>[x+w*cos(t),y+w*sin(t),h+.06+.02*sin(t*3)]; tri([x,y,h],e(i*tau/k),e((i+1)*tau/k),i%2 ? 14 : 15); } }
  }
  // Reeds and iris in the shallows.
  for (let j=0;j<46;j++) {
    const a=[.42,2.62,3.75,5.6][j%4]+(random()-.5)*.42, [x,y]=shore(a,.96+random()*.05), h=.4+random()*.6, b=random()*tau;
    tri([x-.012,y,-.15],[x+.012,y,-.15],[x+.13*cos(b),y+.13*sin(b),h],j%3 ? 14 : 21);
    if (j%6===0) { rod([x,y,-.1],[x,y,h*.9],.008,14); lotus(x,y,h*.9,.075,j%12 ? 17 : 20,[[3,1,.2],[3,.7,1.3]]); }
  }
}

// The cascade: ledges of stone with water falling from one to the next.
function cascade({ quad, rock }) {
  for (const [x,y,z,rx,ry,rz] of [[3.95,19.15,.2,.85,.6,.62],[4.45,18.4,.1,.5,.62,.5],[3.1,19.45,0,.62,.42,.42],[4.35,19.3,.72,.62,.5,.5],[3.75,19.45,1.0,.42,.36,.42],[4.75,19.1,1.05,.42,.45,.5],[3.35,18.75,-.22,.4,.3,.22],[4.02,18.3,-.24,.34,.3,.2]]) rock(x,y,z,rx,ry,rz,29);
  function fall(x,y,top,foot,w,lean) {
    const c=.74, s=.67, steps=7;
    const at=(t,e)=>[x-s*lean*t**.6+c*e*w*(1+.12*t),y-c*lean*t**.6-s*e*w*(1+.12*t),top-(top-foot)*t*t];
    for (let i=0;i<steps;i++) quad(at(i/steps,-1),at(i/steps,1),at((i+1)/steps,1),at((i+1)/steps,-1),24);
  }
  fall(4.12,19.0,1.22,.62,.17,.28); fall(3.93,18.72,.66,-.09,.25,.36);
}

// Shore planting, stone lanterns and the crane pair.
function shorePlants({ strelitzia, monstera, heliconia, lantern, crane }) {
  strelitzia(4.42,10.2); strelitzia(-4.75,11.7,.85); monstera(-4.75,12.6,.55); heliconia(4.62,11.5,.72);
  for (const [x,y,z,size] of stone.slice(0,4)) lantern(x,y,z,size);
  crane(-3.75,16.9,-.7,false); crane(-3.3,17.75,.35,true);
}

// The bamboo spout: water fills the cane, tips it, and its heel falls back on the stone (places.js).
function spout({ rod, limb, tri, rock, blade }) {
  const [x,y]=[-4.35,10.35], z=.46;
  limb([[x-.42,y,z],[x-.2,y,z],[x+.06,y,z],[x+.30,y,z]],[.047,.045,.045,.043],33,8);
  for (const u of [-.17,.09]) limb([[x+u-.012,y,z],[x+u+.012,y,z]],[.053,.053],33,8);
  rod([x-.02,y-.13,z],[x-.02,y+.13,z],.011,12);
  for (const s of sides) limb([[x-.02,y+s*.13,-.05],[x-.02,y+s*.13,z+.07]],[.026,.024],15,6);
  limb([[x+.30,y+.46,-.05],[x+.30,y+.46,.98]],[.034,.031],15,7);
  limb([[x+.30,y+.52,.86],[x+.30,y+.2,.84],[x+.30,y-.01,.79]],[.024,.022,.020],14,6);
  rod([x+.30,y-.015,.80],[x+.295,y-.02,.52],.011,24);
  rock(x-.41,y,.08,.17,.16,.20,29);
  for (let j=0;j<11;j++) { const a=j*tau/11; rock(x+.50+.36*cos(a),y-.05+.33*sin(a),.03,.12,.11,.11+.03*sin(j*3),29); }
  const c=[x+.50,y-.05,.045]; for (let j=0;j<12;j++) tri(c,[c[0]+.32*cos(j*tau/12),c[1]+.29*sin(j*tau/12),.045],[c[0]+.32*cos((j+1)*tau/12),c[1]+.29*sin((j+1)*tau/12),.045],11);
  for (let j=0;j<6;j++) blade([x+.95*cos(j*1.1+.6)-.05,y+.62*sin(j*1.1+.6),-.02],j*1.7,.42,.03,1.3,1.1,j%2 ? 21 : 14,0,4);
}

// A wisteria tunnel over a side walk.
function wisteria({ rod, limb, curve, random, blade, raceme }, s) {
  const x=s*6.02;
  for (let i=0;i<7;i++) {
    const y=10+i*1.65;
    curve(14,t=>[x+1.12*cos(t*PI),y,2.15+.75*sin(t*PI)],.035,12);
    for (const e of sides) limb([[x+e*1.12,y,-.05],[x+e*1.16,y+.05,1.1],[x+e*1.12,y,2.2]],[.05,.036,.04],12,5);
  }
  for (let i=1;i<10;i++) { const a=i*PI/10; rod([x+1.12*cos(a),9.8,2.17+.75*sin(a)],[x+1.12*cos(a),20.1,2.17+.75*sin(a)],.013,12); }
  for (let i=0;i<120;i++) {
    const a=.12+random()*(PI-.24), y=9.9+random()*10.1, v=2.15+.75*sin(a);
    const u=x+1.1*cos(a), drop=.32+random()*.5*(.45+.55*abs(cos(a)));
    // Long racemes curtain the sides. Over the walk they stop above a visitor's head.
    raceme(u,y,v,min(drop,v-(gardenPath(u,y) ? 1.98 : 1.76)));
    if (i%2) blade([x+1.12*cos(a),y,v+.02],random()*tau,.3,.09,.2,.5,i%4===1 ? 14 : 15,0,3);
  }
}

// Exotics outside the tunnel, in a mossy bed.
function exotics({ box, rod, random, flower, treeFern, traveller, strelitzia, monstera, heliconia }, s) {
  const side=(west,east)=>s<0 ? west : east;
  box(s*8.45,16,-.16,2.6,14.2,.26,23);
  traveller(s*8.35,side(13.2,19.6),1.5,side(1.4,-1.35));
  treeFern(s*8.25,side(17.6,14.2),2.1); treeFern(s*8.7,side(10.6,21.6),1.55);
  monstera(s*8.15,side(15.4,12.1),1.1); monstera(s*8,side(20.2,17.8),.9);
  heliconia(s*8.2,side(11.8,16.4),1.15); heliconia(s*8.1,side(19,10.4),.95);
  strelitzia(s*7.75,side(16.5,18.7),1.15); strelitzia(s*7.7,side(21.6,13.2),1);
  for (let i=0;i<26;i++) { const u=s*(7.5+random()*1.9), v=9.6+random()*12.8, m=[17,18,27,8][i%4]; rod([u,v,-.02],[u,v,.14+random()*.2],.007,14); flower(u,v,.2+random()*.14,.075,m); }
}

// The tea pavilion: half its width, its front and back, and its middle.
const pavilion = { px:1.95, y0:20.7, y1:24.1, cy:(20.7+24.1)/2 };

// The terrace, and the pavilion's posts and beams.
function teaHouse({ box, limb }) {
  const { px, y0, y1, cy } = pavilion;
  box(0,(landings[1]+22.85)/2,-.11,14.4,22.85-landings[1],.22,1);
  box(0,26.2,-.2,19,6.8,.32,23);
  box(0,23.6,-.05,4.8,1.6,.12,12);
  for (const u of sides) for (const v of [y0,y1]) { limb([[u*px,v,-.02],[u*px,v,1.4],[u*px,v,2.72]],[.1,.085,.085],19,8); box(u*px,v,.05,.34,.34,.14,1); box(u*px,v,2.66,.3,.3,.1,0); }
  for (const v of [y0,y1]) { box(0,v,2.6,px*2+.7,.12,.16,12); box(0,v,2.36,px*2,.07,.07,0); }
  for (const u of sides) { box(u*px,cy,2.6,.12,y1-y0+.7,.16,12); }
}

// A hipped roof whose eaves lift toward the corners.
function teaRoof({ curve, quad, bud }) {
  const { px, cy } = pavilion;
  const eave=(u,v)=>.34*max(abs(u),abs(v))**3*min(abs(u),abs(v))**4;
  const roof=(u,v,drop=0)=>{ const k=max(abs(u),abs(v)); return [u*(px+1.0),cy+v*(1.7+1.0),2.72+1.55*(1-k)**1.45+eave(u,v)-drop]; };
  const cells=14;
  for (let i=0;i<cells;i++) for (let j=0;j<cells;j++) {
    const f=k=>-1+2*k/cells;
    quad(roof(f(i),f(j)),roof(f(i+1),f(j)),roof(f(i+1),f(j+1)),roof(f(i),f(j+1)),3);
    if (max(abs(f(i+.5)),abs(f(j+.5)))>.55) quad(roof(f(i),f(j),.07),roof(f(i+1),f(j),.07),roof(f(i+1),f(j+1),.07),roof(f(i),f(j+1),.07),12);
  }
  for (const [u,v] of [[1,1],[1,-1],[-1,1],[-1,-1]]) { curve(12,t=>{ const p=roof(u*(1-t),v*(1-t)); return [p[0],p[1],p[2]+.03]; },.045,0); }
  for (let k=0;k<4;k++) curve(14,t=>{ const e=-1+2*t, p=k<2 ? roof(e,k ? 1 : -1) : roof(k===2 ? 1 : -1,e); return [p[0],p[1],p[2]-.02]; },.035,0);
  bud(0,cy,4.38,.13,0,1.5);
}

function hangings({ box, rod, limb, quad, bud }) {
  const { y0, cy } = pavilion;
  // Paper lanterns, hung clear of the heads that pass under them.
  for (const [u,v] of [[0,cy],[-1.25,y0+.1],[1.25,y0+.1]]) { rod([u,v,2.46],[u,v,2.6],.008,2); bud(u,v,2.34,.15,26,1.05); box(u,v,2.5,.12,.12,.025,2); box(u,v,2.17,.12,.12,.025,2); }
  // Glass bells under the eave, each with a paper strip to catch the wind.
  for (let j=0;j<3;j++) {
    const u=-2.15+j*.25, v=20.1, z=2.36+.05*(j%2);
    rod([u,v,z+.05],[u,v,2.86],.004,2);
    limb([[u,v,z+.066],[u,v,z+.045],[u,v,z],[u,v,z-.045]],[.02,.054,.068,.060],4,10);
    rod([u,v,z-.16],[u,v,z],.003,2);
    quad([u-.028,v,z-.16],[u+.028,v,z-.16],[u+.028,v+.012,z-.40],[u-.028,v+.012,z-.40],j===1 ? 13 : 18);
  }
}

// A low table set for tea.
function teaTable({ box, limb, curve, bud }) {
  box(0,23.55,.34,1.25,.7,.05,12); for (const u of sides) for (const v of sides) box(u*.52,23.55+v*.26,.17,.05,.05,.32,12);
  bud(-.2,23.55,.45,.1,19,.8); limb([[-.12,23.55,.45],[-.03,23.55,.47],[.0,23.55,.53]],[.02,.014,.01],19,5); curve(8,t=>[-.2+.08*cos(t*PI),23.55,.5+.1*sin(t*PI)],.008,2);
  for (const [u,v] of [[.2,23.4],[.34,23.66],[.12,23.74]]) { limb([[u,v,.365],[u,v,.4],[u,v,.425]],[.018,.034,.038],18,8); }
  for (const u of sides) { box(u*.95,23.5,.04,.5,.5,.07,19); }
}

function terracePlants({ dahlia, palm, treeFern, traveller, strelitzia, monstera, lantern }) {
  for (const [x,y,z,size] of stone.slice(4)) lantern(x,y,z,size);
  traveller(-3,27.6,1.7,.2); traveller(3.2,27.8,1.9,-.25); treeFern(-7.6,24.6,2.3); treeFern(8.4,24.9,1.9);
  for (const s of sides) { monstera(s<0 ? -4.6 : 3.9,s<0 ? 24 : 25.1,.9); strelitzia(s*2.95,24.9,1); palm(s*8.3,26,3.4); }
  // Dahlias along the terrace, in drifts of one colour.
  for (const s of sides) for (let i=0;i<9;i++) {
    const a=i*2.4, r=.30*sqrt(i), c=[[8,13,18],[27,5,18],[17,13,18]][(i/3|0)%3];
    dahlia((s<0 ? -5.55 : 4.75)+r*1.1*cos(a),23.3+r*.55*sin(a),.42+.09*(i%4)+.04*i,.135+.02*(i%3),c);
  }
}

// Petals in the air. Each carries its own phase and falls 4.5 m from here, then starts again.
function petals({ tri, random }) {
  for (let i=0;i<460;i++) {
    const x=random()*15-7.5, y=random()*29-6, z=4.5+random()*.15, a=random()*tau, r=.019+random()*.015;
    const at=(b,k)=>[x+r*k*cos(a+b),y+r*k*sin(a+b),z+r*.5*sin(b*2+a)];
    const m=(i%4?13:8)+(i+1)/462;
    tri(at(0,1.3),at(1.9,1),at(3.6,1.1),m);
    tri(at(0,1.3),at(3.6,1.1),at(4.9,.8),m);
  }
}

export function garden(tools) {
  const kit = { ...tools, ...flora(tools) };
  // The order matters: the planting shares one run of random numbers, so moving a line moves the plants after it.
  walks(kit);
  for (const s of sides) oldWalk(kit,s);
  for (const part of [basin,bridge,floating,reeds,cascade,shorePlants,spout]) part(kit);
  for (const s of sides) { wisteria(kit,s); exotics(kit,s); }
  wood(kit.limb,12);
  for (const part of [teaHouse,teaRoof,hangings,teaTable,terracePlants,petals]) part(kit);
}
// The giant pads: x, y and radius. Fish pass beneath them, so food is never thrown there.
export const pads = [[-3.05,12.2,.62],[-3.75,13.15,.5],[-2.35,11.15,.44],[3.45,16.35,.56],[2.75,18.05,.42]];

// The pond's surface is drawn last, over the koi, so it is listed on its own: triangles of x, y.
export function pondSurface() {
  const n=60, rings=[1.03,.85,.6,.3,0], out=[];
  const at=(i,j)=>shore(j*tau/n,rings[i]);
  for (let i=0;i<rings.length-1;i++) for (let j=0;j<n;j++) {
    const a=at(i,j), b=at(i,j+1), c=at(i+1,j+1), d=at(i+1,j);
    for (const p of rings[i+1] ? [a,b,c,a,c,d] : [a,b,c]) out.push(p[0]*1000,p[1]*1000,pond.level*1000,25);
  }
  return out;
}
