// The water of the two long pools outside the museum (basin.js): the laws it keeps, and the picture it mirrors.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const load = name => import("../../assets/emergence/"+name+".js");
const { abs, hypot, sqrt, PI, max } = Math;

test("still water mirrors as much light as Fresnel's law says", async () => {
  const { mirrors } = await load("basin"), at = degrees => mirrors(Math.cos(degrees*PI/180));
  // Hecht, Optics, 4.6: for water of 1.333. Straight down two parts in a hundred, and at a low angle most of it.
  for (const [degrees,part] of [[0,.0204],[30,.0210],[45,.0278],[60,.0596],[75,.2117],[85,.5836]]) assert.ok(abs(at(degrees)-part) < .0012, degrees+"°: "+at(degrees));
  for (let d=1;d<90;d++) assert.ok(at(d) >= at(d-1)-1e-4, "less light at "+d+"° than at "+(d-1)+"°");
});

test("long waves outrun short ones, and none ever reaches the rim", async () => {
  const { waves, rings, pace, height, basin } = await load("basin"), { pools, jets } = await load("portico");
  for (const [u,v,long,high] of waves) {
    assert.ok(abs(hypot(u,v)-1) < .02, "a wave's way is not one long: "+[u,v]);
    // In deep water a wave runs at the square root of g times its length over 2π. The pool is deep for all but the longest two.
    assert.ok(abs(pace(long)*long/(2*PI)/sqrt(9.81*long/(2*PI))-1) < .03, "the wave of "+long+" m keeps another pace");
    // One that is steeper than a seventh would break.
    assert.ok(2*high/long < 1/50, "too steep: "+long);
  }
  assert.ok(pace(rings.long) > 0);
  let most = 0;
  for (let x=pools.inner;x<=pools.outer;x+=.21) for (let y=pools.south;y<=pools.north;y+=.37) for (const t of [0,1.3,7.7]) most = max(most,abs(height(x,y,t)));
  assert.ok(most > .004 && most < .03, "waves of "+most+" m");
  // If every wave and the rings of every fountain ever met at one place, the water would still stay in the pool.
  const ever = waves.reduce((sum,[,,,high]) => sum+high,0)+jets.length*rings.high;
  assert.ok(ever >= most && basin.level+ever < 0, "the water runs over: "+ever+" m");
  // Where a fountain's water falls back the pool rises and sinks further than two metres away, out of reach of the rings.
  const rings_ = basin.ring, swing = (x, y) => { let low = 9, high = -9; for (let t=0;t<60;t+=.02) { const h = height(x,y,t); low = Math.min(low,h); high = max(high,h); } return high-low; };
  const [[x,y]] = jets;
  assert.ok(swing(x+rings_,y) > 1.15*swing(x+2,y), "no rings round the fountain");
});

test("a ray from the pools meets the far trees before the near ones", async () => {
  const { framed, inTurn } = await load("basin"), { pools } = await load("portico"), n = framed.length;
  let wrong = 0, all = 0;
  for (const s of [-1,1]) for (let x=pools.inner+.3;x<pools.outer;x+=.6) for (let y=pools.south+.5;y<pools.north;y+=1.5) for (let a=0;a<360;a+=3) {
    const [u,v] = [Math.cos(a*PI/180),Math.sin(a*PI/180)];
    const met = Array.from({ length:n },(_,i) => framed[inTurn(i,v>0)]).map(([p,q,half]) => [(p-s*x)*u+(q-y)*v,abs((p-s*x)*v-(q-y)*u),half]).filter(([along,aside,half]) => along > .5 && aside < half);
    all++; wrong += met.some(([along],i) => i && along > met[i-1][0]+.01);
  }
  for (const north of [true,false]) assert.equal(new Set(framed.map((_,i) => inTurn(i,north))).size,n,"each tree once");
  // Two orders cannot be right for every ray. A few graze two trees that stand side by side.
  assert.ok(wrong/all < .01,wrong+" of "+all+" rays meet a near tree first");
});

test("the picture the pools mirror holds every tree whole and the front of the building", async () => {
  const { framed, sheet, lowered } = await load("basin"), { trees, grown } = await load("grove"), { entranceModel, drum, columns } = await load("portico");
  assert.equal(framed.length,trees.length);
  assert.ok(trees.length <= sheet.across*2 && sheet.across*sheet.tile[0] <= sheet.wide && 2*sheet.tile[1] <= sheet.high/2, "the tiles do not fit");
  const cut = new Map();
  let held = 0;
  for (const { of:tree, at, up, tall } of grown()) if (tree) {
    const of = trees.indexOf(tree), [x,y,half,high] = framed[of], tip = at.map((v,k) => v+up[k]*tall), out = max(hypot(at[0]-x,at[1]-y),hypot(tip[0]-x,tip[1]-y)), top = max(at[2],tip[2]);
    if (out > half || top > high) cut.set(of,max(cut.get(of) ?? 0,out-half,top-high));
    held++;
  }
  assert.ok(held > 9000, held+" leaves looked at");
  assert.deepEqual([...cut].filter(([,by]) => by > .12),[], "trees that are cut off");
  const seen = (x, y, z) => { const q = [x-sheet.eye[0],y-sheet.eye[1],z-sheet.eye[2]]; return [q[0]*sheet.scale[0]/q[1],q[2]*sheet.scale[1]/q[1]+lowered]; };
  for (const [x,y] of columns) for (const z of [2.1,10.7,12.7]) { const [u,v] = seen(x,y,z); assert.ok(abs(u) < 1 && abs(v) < 1, "a column is out of the picture: "+[u,v]); }
  const [u,v] = seen(drum.x,drum.y,drum.crown+2.4);
  assert.ok(abs(u) < 1 && abs(v) < 1, "the lantern on the dome is out of the picture: "+[u,v]);
  assert.ok(entranceModel().count > 0);
});
