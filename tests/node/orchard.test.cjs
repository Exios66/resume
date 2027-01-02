// The Glass Garden's cherries and maples: how they grow (boughs.js), and their blossom and leaves (orchard.js).
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const load = name => import("../../assets/emergence/"+name+".js");
const { hypot, abs, min, max, floor, atan2, PI } = Math;
const near = (p, a, b) => { const d = b.map((c,k) => c-a[k]), l = d.reduce((s,c) => s+c*c,0), t = l ? max(0,min(1,p.reduce((s,c,k) => s+(c-a[k])*d[k],0)/l)) : 0; return hypot(...p.map((c,k) => c-a[k]-t*d[k])); };

test("no two trees of the garden are alike, however one is turned", async () => {
  const { trees, grow } = await load("boughs");
  // How far a tree's crown reaches in each of 16 directions.
  const reach = tree => { const out = new Float64Array(16); for (const { at, r } of grow(tree).clouds) { const x = at[0]-tree.x, y = at[1]-tree.y, a = floor((atan2(y,x)/PI+1)*8)%16; out[a] = max(out[a],hypot(x,y)+r[0]); } return out; };
  for (const kind of ["cherry","maple"]) {
    const row = trees.filter(tree => tree.kind === kind).map(reach);
    assert.ok(row.length >= 2);
    for (let i=0;i<row.length;i++) for (let j=0;j<i;j++) for (const way of [1,-1]) for (let turn=0;turn<16;turn++) {
      const apart = row[i].reduce((sum,v,a) => sum+abs(v-row[j][(way*a+turn+32)%16]),0), whole = row[i].reduce((sum,v) => sum+v,0);
      assert.ok(apart > .1*whole, kind+" "+i+" looks like "+j);
    }
  }
});

test("every spray grows from its tree's own wood and is clear of a visitor's head", async () => {
  const { trees, grow } = await load("boughs"), { sprays, pictures } = await load("orchard"), { gardenPath } = await load("garden");
  const all = sprays();
  assert.deepEqual(all,sprays());
  assert.ok(all.length > 3000 && all.length < 9000, all.length+" sprays");
  for (const tree of trees) {
    const own = all.filter(({ of }) => of === tree), lines = grow(tree).limbs.flatMap(({ points }) => points.slice(1).map((p,i) => [points[i],p]));
    assert.ok(own.length > 250, own.length+" sprays on the tree at "+[tree.x,tree.y]);
    for (const { at, up, out, tall, wide, piece } of own) {
      assert.ok([...at,...up,...out,tall,wide].every(Number.isFinite));
      assert.ok(abs(hypot(...up)-1) < 1e-6 && abs(hypot(...out)-1) < 1e-6 && abs(up[0]*out[0]+up[1]*out[1]+up[2]*out[2]) < 1e-6);
      assert.ok(pictures[tree.kind].includes(piece));
      assert.ok(min(...lines.map(([a,b]) => near(at,a,b))) < .62, "a spray in the air at "+at.map(v => v.toFixed(2)));
      for (const t of [0,1]) { const [x,y,z] = at.map((c,k) => c+up[k]*tall*t); assert.ok(z > 1.95 || !gardenPath(x,y), "blossom in the face at "+[x,y,z].map(v => v.toFixed(2))); }
    }
  }
});

test("the moon reaches the top of a crown and little of it the underside", async () => {
  const { trees } = await load("boughs"), { sprays } = await load("orchard");
  const all = sprays(), mean = list => list.reduce((a,b) => a+b,0)/list.length;
  for (const tree of trees) {
    const own = all.filter(({ of }) => of === tree).sort((a,b) => a.at[2]-b.at[2]), fifth = floor(own.length/5);
    assert.ok(own.every(({ moon, sky }) => moon >= 0 && moon <= 1 && sky > 0 && sky <= 1));
    const [low,high] = [own.slice(0,fifth),own.slice(-fifth)];
    for (const [k,more] of [["moon",1.4],["sky",1.25]]) assert.ok(mean(high.map(s => s[k])) > more*mean(low.map(s => s[k])), k+" on the tree at "+[tree.x,tree.y]);
  }
});

test("the lamps of the walk light the blossom over them, and less of what is farther off", async () => {
  const { sprays } = await load("orchard"), { lights } = await load("garden");
  const all = sprays(), nearest = ({ at }) => min(...lights.map(l => hypot(...at.map((c,k) => c-l[k]))));
  const mean = list => list.reduce((a,b) => a+b,0)/list.length;
  assert.ok(lights.length >= 12);
  const [close,far] = [all.filter(s => nearest(s) < 2.6),all.filter(s => nearest(s) > 5)];
  assert.ok(close.length > 50 && far.length > 50);
  assert.ok(mean(close.map(s => s.lamp)) > 2.5*mean(far.map(s => s.lamp)));
  for (const { toward, lamp } of all) assert.ok(abs(hypot(...toward)-1) < 1e-6 && lamp >= 0);
});

test("the trees' wood stands in the ground, off the paths, and thins from the trunk outwards", async () => {
  const { trees, grow } = await load("boughs"), { gardenPath } = await load("garden");
  for (const tree of trees) {
    assert.ok(!gardenPath(tree.x,tree.y));
    const { limbs } = grow(tree), ends = limbs.map(({ points }) => points[0]);
    assert.ok(limbs[0].points[0][2] < 0);
    for (const { points, radii } of limbs) {
      assert.equal(points.length,radii.length);
      assert.ok(radii[0] > radii.at(-1));
      for (const [x,y,z] of points) assert.ok(z < .05 || z > 1.95 || !gardenPath(x,y), "a limb in the way at "+[x,y,z]);
    }
    // Every bough begins on another.
    for (const [i,foot] of ends.entries()) if (i) assert.ok(limbs.some(({ points },j) => j !== i && points.slice(1).some((p,k) => near(foot,points[k],p) < .02)), "a bough from nowhere");
  }
});

test("the garden's map of shadows leaves out the floor and what is smaller than a point of it, and nothing else", async () => {
  const { shadeMakers } = await load("walk"), { frames } = await load("render-passes");
  const corner = ([x,y,z]) => [1000*x,1000*y,1000*z,0], point = 2*frames.garden[3]/1536;
  const shapes = {
    floor:[[0,0,0],[1,0,.01],[0,1,0]], leaf:[[0,0,2],[.1,0,2],[0,.1,2.1]], crumb:[[0,0,2],[point/3,0,2],[0,point/3,2]],
    sliver:[[0,0,2],[1,0,2],[1,point/6,2]], blade:[[0,0,2],[1,0,2],[1,point/2,2]], shut:[[0,0,2],[1,0,2],[1,0,2]],
    // Two metres long, and straight towards the light: it shades a single point.
    along:[[0,0,0],[2*frames.garden[0],2*frames.garden[1],2],[.001,0,0]]
  };
  const names = Object.keys(shapes), mesh = Float32Array.from(names.flatMap(name => shapes[name].flatMap(corner)));
  const kept = shadeMakers(mesh,Uint32Array.from({ length:3*names.length },(_,i) => i),frames.garden);
  assert.deepEqual([...kept].filter((_,i) => i%3 === 0).map(i => names[i/3]),["leaf","blade"]);
});

test("whoever passes the trees has the nearest spray of each drawn first, on the way north and on the way south", async () => {
  const { orchardMesh } = await load("orchard"), { data, count, rows } = orchardMesh(), size = data.length/2/count;
  assert.equal(size,20);
  rows.forEach((list,half) => {
    const way = half ? -1 : 1;
    assert.equal(list[0].from,half*count); assert.equal(list.at(-1).to,(half+1)*count);
    list.forEach((row,i) => {
      if (i) { assert.equal(row.from,list[i-1].to); assert.ok(way*(row.y-list[i-1].y) >= 0); }
      for (let k=row.from+1;k<row.to;k++) assert.ok(way*(data[size*k+1]-data[size*(k-1)+1]) >= 0);
    });
  });
});

test("the garden's first pass takes every face that hides much, also one the moonlight only grazes, and the rest is painted after it", async () => {
  const { hides, inParts } = await load("walk"), { frames } = await load("render-passes"), { interior } = await load("rooms");
  const corner = ([x,y,z]) => [1000*x,1000*y,1000*z,0];
  const shapes = { floor:[[0,0,0],[1,0,.01],[0,1,0]], board:[[0,0,0],[2*frames.garden[0],2*frames.garden[1],2],[1,0,0]], crumb:[[0,0,2],[.03,0,2],[0,.03,2]] };
  const names = Object.keys(shapes), drawn = Float32Array.from(names.flatMap(name => shapes[name].flatMap(corner)));
  assert.deepEqual(names.filter((_,k) => hides(drawn,12*k)),["board"]);
  // In the garden itself: nearly all of the surface that stands over the floor, in little more than half of the corners.
  const made = Float32Array.from(interior(7)), { mesh, ends, middles } = inParts(made,7), up = i => max(mesh[i+2],mesh[i+6],mesh[i+10]) >= 20;
  const size = i => { const u = [4,5,6].map(k => mesh[i+k]-mesh[i+k-4]), v = [8,9,10].map(k => mesh[i+k]-mesh[i+k-8]); return hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]); };
  let first = 0, all = 0, corners = 0;
  ends.forEach((end,k) => {
    const start = k ? ends[k-1] : 0;
    assert.ok(middles[k] >= start && middles[k] <= end);
    for (let i=4*start;i<4*end;i+=12) {
      assert.equal(hides(mesh,i),i < 4*middles[k]);
      if (up(i)) all += size(i);
      if (i < 4*middles[k]) { first += size(i); corners += 3; }
    }
  });
  assert.equal(mesh.length,made.length);
  assert.ok(first > .995*all,first/all+" of the surface");
  assert.ok(corners < .6*mesh.length/4,corners+" corners");
});
