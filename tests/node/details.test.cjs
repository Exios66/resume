// The museum's bronze and ivory on what stands in five rooms (rooms.js, aquarium.js, mailroom.js): small pieces that tie each to its door.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const load = name => import("../../assets/emergence/"+name+".js");
const { min, max, abs, hypot } = Math;
const line = () => [Array.from({ length:400 },(_,k) => [.4*Math.sin(k*.1),.4*Math.cos(k*.13),.3*Math.sin(k*.07)])];
// The triangles of one of the library's materials in a room, north of its doorway, each as its corners' middle in metres, with how far it reaches.
async function pieces(room, name) {
  const { interior } = await load("rooms"), { library } = await load("materials"), id = Object.keys(library).indexOf(name), mesh = interior(room,line,[]), out = [];
  for (let i=0;i<mesh.length;i+=12) {
    const m = Math.floor(mesh[i+3]), p = [0,4,8].map(k => [mesh[i+k]/1000,mesh[i+k+1]/1000,mesh[i+k+2]/1000]);
    if (m >= 256 && ((m-256)&15) === id && p.every(([,y]) => y > -5.2)) out.push({ at:[0,1,2].map(k => (p[0][k]+p[1][k]+p[2][k])/3), low:[0,1,2].map(k => min(...p.map(q => q[k]))), high:[0,1,2].map(k => max(...p.map(q => q[k]))) });
  }
  return out;
}
test("every step of the two observatories has a bronze edge, on top of the step and no wider than it", async () => {
  const edges = await pieces(0,"bronze");
  for (const s of [-1,1]) {
    const own = edges.filter(({ at }) => at[0]*s > 1.5 && at[2] < 1.2), heights = [...new Set(own.map(({ high }) => high[2].toFixed(3)))];
    assert.ok(own.length,"no edges on one side");
    assert.ok(heights.length >= 6,heights.join());
    assert.ok(own.every(({ low, high }) => high[2]-low[2] < .05 && max(abs(high[0]-s*3.12),abs(low[0]-s*3.12)) < 1.425+.006 && low[1] > 2.57-.006 && high[1] < 4.07+.006));
  }
});
test("bronze cleats lie along the pier clear of the walk, and the dock lights have bronze caps", async () => {
  const bronze = await pieces(3,"bronze"), cleats = bronze.filter(({ high }) => high[2] < .2), caps = bronze.filter(({ low }) => low[2] > 1.05);
  for (const s of [-1,1]) {
    const own = cleats.filter(({ at }) => at[0]*s > 0);
    assert.ok(own.length > 40 && new Set(own.map(({ at }) => Math.round(at[1]/1.5))).size >= 3);
    assert.ok(own.every(({ low, high }) => min(abs(low[0]),abs(high[0])) > 1.40 && max(abs(low[0]),abs(high[0])) < 1.68),"a cleat is in the way, or hangs over the edge");
    for (const y of [-3,0,3,5]) assert.ok(caps.some(({ at }) => abs(at[1]-y) < .12 && abs(at[0]-s*1.74) < .12),"the light at "+y);
  }
});
test("each of those edges lies on a step that is there, and every open step has one", async () => {
  const { interior } = await load("rooms"), mesh = interior(0,line,[]), edges = await pieces(0,"bronze");
  for (const s of [-1,1]) {
    // The flat tops of the tower's own stone, by height, and how far each reaches to the north and the south.
    const tops = new Map();
    for (let i=0;i<mesh.length;i+=12) {
      const p = [0,4,8].map(k => [mesh[i+k]/1000,mesh[i+k+1]/1000,mesh[i+k+2]/1000]), z = p[0][2];
      if (Math.floor(mesh[i+3]) < 256 && z > .1 && z < 1.1 && p.every(q => abs(q[2]-z) < 1e-4 && abs(q[0]-s*3.12) < 1.6 && abs(q[1]-3.32) < .8)) { const o = tops.get(z.toFixed(2)) ?? [9,-9]; tops.set(z.toFixed(2),[min(o[0],...p.map(q => q[1])),max(o[1],...p.map(q => q[1]))]); }
    }
    const own = edges.filter(({ at }) => at[0]*s > 1.5 && at[2] < 1.2), all = [...new Set(own.map(({ high }) => high[2].toFixed(3)))];
    // A strip is 24 mm high, and its underside is no edge.
    const heights = all.filter(z => !all.some(w => abs(w-z-.024) < .002));
    assert.ok(heights.length >= 5,heights.join());
    // Only an open step has a flat top of its own in the mesh, for the blocks are merged: none may lack its edge.
    for (const t of tops.keys()) assert.ok(heights.some(z => abs(z-.005-t) < .003),"no edge on the step "+t+" m high: "+heights);
    for (const z of heights) {
      const top = [...tops].find(([t]) => abs(z-.005-t) < .003);
      assert.ok(top,"no step is "+z+" m high: "+[...tops.keys()]);
      const at = own.filter(({ high }) => high[2].toFixed(3) === z), [south,north] = [min(...at.map(({ low }) => low[1])),max(...at.map(({ high }) => high[1]))];
      assert.ok(abs(south-top[1][0]) < .01 && abs(north-top[1][1]) < .01,"the edge at "+z+" m runs "+[south,north]+", its step "+top[1]);
    }
  }
});
test("the pavilion's columns stand on feet of ivory", async () => {
  const ivory = await pieces(4,"ivory"), { columns } = await load("rooms");
  const standing = columns.filter(([,y]) => y > -4.6);
  assert.ok(standing.length >= 6,standing.length+" columns");
  for (const [x,y] of standing) {
    const own = ivory.filter(({ at }) => hypot(at[0]-x,at[1]-y) < .6);
    assert.ok(own.length >= 20 && max(...own.map(({ high }) => high[2])) < 1,`${x}, ${y}: ${own.length}`);
  }
});
test("the great window of the south hall has a rim of bronze on all sides, and none across the tunnel's mouth", async () => {
  const rim = (await pieces(6,"bronze")).filter(({ at }) => at[1] > -.6 && at[1] < .1), { windows } = await load("aquarium"), [l,r,low,high] = windows.south;
  // Along each side the rim is there at every hand's breadth, from corner to corner.
  const bare = (k, v, from, to) => Array.from({ length:41 },(_,i) => from+(to-from)*i/40).filter(p => !rim.some(({ at, low:a, high:b }) => abs(at[k]-v) < .14 && a[2-k] <= p+.05 && b[2-k] >= p-.05));
  for (const [side,...at] of [["left",0,l,low,high],["right",0,r,low,high],["top",2,high,l,r]]) assert.deepEqual(bare(...at),[],"the "+side+" side has gaps");
  // Below, the tunnel's mouth is open.
  assert.deepEqual(bare(2,low,l,r).filter(x => abs(x) > 1.6),[],"the foot has gaps beside the way in");
  assert.ok(rim.every(({ at }) => at[2] > 1 || abs(at[0]) > 1.45),"the rim crosses the way in");
});
test("each pigeonhole has a number of its own, from 1 to 3,302", async () => {
  const { wall, numbered, pigeonholes } = await load("mailroom"), seen = new Set();
  for (let c=0;c<wall.columns;c++) for (let r=0;r<wall.rows;r++) seen.add(numbered(c,r));
  assert.equal(seen.size,3302); assert.equal(min(...seen),1); assert.equal(max(...seen),3302);
  assert.equal(numbered(0,0),1); assert.equal(numbered(1,0),wall.rows+1,"counted up each column in turn, as the kinds are");
  assert.match(pigeonholes,/float numbered\(vec2 cell\)/);
});
