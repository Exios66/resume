// The chandelier before the museum's doors: how it hangs, and the two rules it is made by.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const load = name => import("../../assets/emergence/"+name+".js");
const { hypot, abs, min, max, cosh, sin, PI, sqrt, atan2 } = Math, tau = 2*PI;
const corners = mesh => Array.from({ length:mesh.length/7 },(_,i) => mesh.subarray(7*i,7*i+7));

test("the chandelier hangs from the portico's middle beam, in line with the lanterns and clear of everybody under it", async () => {
  const { lustre, podium, lamps, columns } = await load("portico"), { lustreMesh } = await load("lustre"), all = corners(lustreMesh());
  const low = all.reduce((a,p) => min(a,p[2]),99), high = all.reduce((a,p) => max(a,p[2]),0), wide = all.reduce((a,p) => max(a,hypot(p[0]-lustre.x,p[1]-lustre.y)),0);
  assert.ok(abs(high-lustre.top) < .001 && abs(low-lustre.tip) < .001,low+" to "+high);
  assert.ok(low > podium+4.3,"nobody under it can reach it: "+(low-podium).toFixed(2)+" m");
  assert.ok(wide < 1.4,wide+" m");
  for (const [x,y] of columns) assert.ok(hypot(x-lustre.x,y-lustre.y) > wide+.7,"a column at "+x+", "+y);
  // The lanterns' own lamps hang in the same row, and there is light in the middle of it.
  const row = lamps().filter(({ at }) => at[1]===7 && at[2]>7);
  assert.deepEqual(row.map(({ at }) => at[0]),[-6.35,-2.72,2.72,6.35]);
  assert.ok(lamps().some(({ at:[x,y,z] }) => hypot(x-lustre.x,y-lustre.y) < 1.2 && z>lustre.tip && z<lustre.top));
});
test("every corner of the chandelier is a place, a known material and a direction", async () => {
  const { lustreMesh } = await load("lustre"), mesh = lustreMesh(), kinds = new Set();
  assert.equal(mesh.length%21,0);
  for (const [x,y,z,kind,a,b,c] of corners(mesh)) { assert.ok([x,y,z].every(Number.isFinite)); assert.ok(abs(hypot(a,b,c)-1) < .01); kinds.add(kind); }
  assert.deepEqual([...kinds].sort(),[0,1,2,3,4]);
  assert.ok(mesh.length/7 < 150000,mesh.length/7+" corners");
});
test("five arms of candles stand over ten, and each has its flame", async () => {
  const { tiers, candles } = await load("lustre");
  assert.deepEqual(tiers.map(({ count }) => count),[5,10]);
  const all = candles();
  assert.equal(all.length,15);
  for (const { count, r, z } of tiers) {
    const own = all.filter(p => abs(p[2]-z) < .5 && abs(hypot(p[0],p[1])-r) < 1e-6).map(p => atan2(p[1],p[0])).sort((a,b) => a-b);
    assert.equal(own.length,count);
    own.forEach((a,i) => assert.ok(abs((own[(i+1)%count]-a+tau)%tau-tau/count) < 1e-6));
  }
});
test("the crystals of its bowl turn by the golden angle from one to the next, and cover it evenly", async () => {
  const { seeds, bowl } = await load("lustre"), all = seeds(), golden = PI*(3-sqrt(5));
  assert.equal(all.length,233);
  for (let i=1;i<all.length;i++) {
    const turn = (atan2(all[i][1],all[i][0])-atan2(all[i-1][1],all[i-1][0])+2*tau)%tau;
    assert.ok(abs(turn-golden) < 1e-6,"crystal "+i+" turns by "+turn);
  }
  // Seen from below, each has the same room about it.
  const near = all.map(([x,y],i) => min(...all.map(([u,v],j) => i===j ? 9 : hypot(x-u,y-v)))), even = bowl.r*sqrt(PI/all.length);
  assert.ok(min(...near) > .75*even && max(...near) < 1.15*even,min(...near)+" to "+max(...near)+" of "+even);
});
test("its garlands hang as chains do", async () => {
  const { hanging } = await load("lustre");
  for (const [wide,sag] of [[.6,.16],[.5,.05],[1,.5]]) {
    const at = hanging(wide,sag);
    assert.ok(abs(at(0)) < 1e-6 && abs(at(1)) < 1e-6 && abs(at(.5)+sag) < 1e-6);
    // A chain's height is its own curvature, to a constant: z'' = (z+c)/a² with one a all along it.
    const h = 1e-3, bend = t => (at(t+h)-2*at(t)+at(t-h))/h**2, k = (bend(.9)-bend(.5))/(at(.9)-at(.5)), c = bend(.5)-k*at(.5);
    for (const t of [.1,.3,.7]) assert.ok(abs(bend(t)-k*at(t)-c) < .002*abs(bend(t)),t+" of "+wide);
  }
});

test("what a facet mirrors of the candles lies where the candles stand", async () => {
  const { lustreSources, tiers } = await load("lustre");
  const body = lustreSources("","").join("").match(/float candles\(vec3 d\) \{\s*(float a=.*;)\n/)[1].replace("float ","const ").replace(/atan/g,"Math.atan2").replace(/abs/g,"Math.abs").replace(/fract\(([^()]*)\)/g,"(($1)%1+1)%1");
  const seen = new Function("d",body+"return [low,high];");
  // tiers: first the upper ring, then the lower one.
  tiers.forEach(({ count, turn },i) => {
    for (let k=0;k<count;k++) {
      const a = turn+k*2*Math.PI/count, between = a+Math.PI/count, off = w => seen({ x:Math.cos(w), y:Math.sin(w), z:0 })[i ? 0 : 1];
      assert.ok(off(a) < 1e-4,"candle "+k+" of "+count+" glints "+off(a)+" beside itself");
      assert.ok(off(between) > .49,"and nothing between two");
    }
  });
});
