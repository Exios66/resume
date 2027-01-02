// The trees, the hedges and what grows at their feet outside the museum (grove.js).
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const load = name => import("../../assets/emergence/"+name+".js");
const { hypot, abs, atan2, PI, floor, max, min } = Math;

// How far a tree's leaves reach in every direction at every height, as a visitor sees its outline.
function outline(tree, leaves) {
  const out = new Float64Array(14*12);
  for (const { at, up, tall, of } of leaves) if (of === tree) {
    const tip = at.map((c,k) => c+up[k]*tall), x = tip[0]-tree.x, y = tip[1]-tree.y, k = min(13,floor(tip[2]/.7)), a = floor((atan2(y,x)/PI+1)*6)%12;
    out[12*k+a] = max(out[12*k+a],hypot(x,y));
  }
  return out;
}

test("no two trees of the court are alike, however one is turned or mirrored", async () => {
  const { trees, grown } = await load("grove"), leaves = grown();
  for (const kind of new Set(trees.map(tree => tree.kind))) {
    const row = trees.filter(tree => tree.kind === kind).map(tree => outline(tree,leaves));
    assert.ok(row.length >= 8);
    // Their heights are spread out, and do not climb in steps.
    const tall = trees.filter(tree => tree.kind === kind).map(tree => tree.tall).sort((a,b) => a-b), gaps = tall.slice(1).map((v,i) => v-tall[i]);
    assert.ok(tall.at(-1)-tall[0] > 1.2 && min(...gaps) > .002, kind+" heights "+tall.map(v => v.toFixed(2)));
    for (let i=0;i<row.length;i++) for (let j=0;j<i;j++) for (const way of [1,-1]) for (let turn=0;turn<12;turn++) {
      let apart = 0, whole = 0;
      for (let k=0;k<14;k++) for (let a=0;a<12;a++) { const p = row[i][12*k+a], q = row[j][12*k+(((way*a+turn)%12)+12)%12]; apart += abs(p-q); whole += max(p,q); }
      assert.ok(apart > .12*whole, kind+" "+i+" looks like "+j+": "+(apart/whole).toFixed(3));
    }
  }
});

test("the trees grow the same every time, so the light worked out for them fits", async () => {
  const { grown } = await load("grove"), a = grown(), b = grown();
  assert.deepEqual(a,b);
  assert.ok(a.length < 16384, a.length+" sprays and twigs");
});

test("every spray is whole: it points somewhere, faces across its own length and has a picture", async () => {
  const { grown, pieces } = await load("grove");
  for (const { at, up, out, tall, wide, piece, hue } of grown()) {
    assert.ok([...at,...up,...out,tall,wide,hue].every(Number.isFinite));
    assert.ok(abs(hypot(...up)-1) < 1e-6 && abs(hypot(...out)-1) < 1e-6 && abs(up[0]*out[0]+up[1]*out[1]+up[2]*out[2]) < 1e-6);
    assert.ok(tall > .05 && wide > .05 && piece >= 0 && piece < pieces && abs(hue) <= 1);
  }
});

test("nothing that grows reaches into a visitor's way or stands in a lamp or the building", async () => {
  const { grown } = await load("grove"), { entrancePath, posts } = await load("portico");
  for (const { at, up, tall } of grown()) for (const t of [0,.5,1]) {
    const [x,y,z] = at.map((c,k) => c+up[k]*tall*t);
    if (z < 2) assert.ok(!entrancePath(x,y), "leaves in the way at "+[x,y,z]);
    for (const [u,v] of posts) assert.ok(hypot(x-u,y-v) > .62 || z > 4.6, "leaves round the lamp at "+[u,v]);
    assert.ok(y < 7 || abs(x) > 36, "leaves against the building at "+[x,y,z]);
  }
});

test("light thins on its way through a crown and passes beside it untouched", async () => {
  const { trees, passed } = await load("grove"), tree = trees.find(t => t.kind === "cypress"), z = tree.tall*.4;
  const through = passed([tree.x-4,tree.y,z],[1,0,0],8), edge = passed([tree.x-4,tree.y+tree.broad*.8,z],[1,0,0],8), past = passed([tree.x-4,tree.y+2.2,z],[1,0,0],8);
  assert.ok(through < .1 && edge > through && past === 1, [through,edge,past].join(" "));
});

test("a tree is left out of the drawing only where the whole of it is behind the visitor", async () => {
  const { trees, grown } = await load("grove"), { rowsOf, before } = await load("afar"), leaves = grown(), rows = rowsOf(leaves);
  assert.equal(rows.length,trees.length);
  assert.ok(rows.every((row,i) => !i || row.from===rows[i-1].to && row.y >= rows[i-1].y),"the trees do not follow one another");
  let fewest = 1/0;
  for (const [x,y] of [[0,-36],[9,-30],[0,-20],[-3,-8],[0,4],[4,8]]) for (let turn=0;turn<16;turn++) {
    const a = turn*PI/8, [from,to] = before(rows,x,y,Math.sin(a),Math.cos(a));
    fewest = min(fewest,to-from);
    leaves.forEach(({ of, at, up, tall, wide },i) => {
      if (!of || i >= from && i < to) return;
      for (const t of [0,1]) assert.ok((at[0]+up[0]*tall*t-x)*Math.sin(a)+(at[1]+up[1]*tall*t-y)*Math.cos(a) < 0,"a leaf of the tree at "+[of.x,of.y]+" is missing from "+[x,y,a]);
    });
  }
  assert.equal(fewest,0);
});

test("the strip of pictures is let go of once it is cut, and its pieces too where one cannot be cut", async () => {
  const { layered } = await load("leafage"), own = globalThis.createImageBitmap, closed = [], strip = { width:4, height:16, close() { closed.push("strip"); } };
  const cutting = bad => { closed.length = 0; globalThis.createImageBitmap = async (_, x, y) => { if (y/4 === bad) throw new Error("no memory"); return { close() { closed.push(y/4); } }; }; };
  try {
    cutting(9);
    await layered(3,strip);
    assert.deepEqual(closed,["strip"]);
    cutting(2);
    await assert.rejects(layered(3,strip),/no memory/);
    assert.deepEqual(closed.map(String).sort(),["0","1","3","strip"]);
  } finally { globalThis.createImageBitmap = own; }
});
