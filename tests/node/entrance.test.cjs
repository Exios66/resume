// The museum's entrance: what it is made of, its floor, its rails and the words on it.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const file = name => path.resolve(__dirname,"../../assets/emergence",name);
const load = name => import("../../assets/emergence/"+name+".js");
const { hypot, abs, min, max } = Math;

test("every surface of the entrance is a material of the register, or something that grows, burns or flows", async () => {
  const { entranceModel, made, living } = await load("portico"), { library } = await load("materials");
  const { material, sunk, along, count } = entranceModel(), used = new Set(material), names = new Set();
  assert.ok(sunk.length === count && along.length === count);
  for (const kind of used) {
    if (living.includes(kind)) continue;
    assert.ok(made(kind) in library, "kind "+kind+" is made of "+made(kind));
    names.add(made(kind));
  }
  assert.deepEqual([...names].sort(),Object.keys(library).sort(), "the register holds a material that nothing outside uses");
});

test("the portico's floor is tiled without a gap or an overlap, and its edges lie in the joint", async () => {
  const { entranceModel, pavement_:floor, tiles } = await load("portico"), { at, index, material, sunk } = entranceModel();
  const flat = [];
  for (let i=0;i<index.length;i+=3) if (material[index[i]] >= tiles) flat.push([0,1,2].map(k => [at[3*index[i+k]],at[3*index[i+k]+1],sunk[index[i+k]]]));
  assert.ok(flat.length > 2000);
  for (const [middle,a,b] of flat) assert.ok(middle[2] === 127 && a[2] === 0 && b[2] === 0);
  const side = ([a,b], [c,d], [x,y]) => (c-a)*(y-b)-(d-b)*(x-a);
  for (let k=0;k<1500;k++) {
    const p = [floor.west+(floor.east-floor.west)*((k*.618034)%1),floor.south+(floor.north-floor.south)*((k*.754878)%1)];
    const held = flat.filter(([a,b,c]) => { const s = [side(a,b,p),side(b,c,p),side(c,a,p)]; return min(...s) >= 0 || max(...s) <= 0; }).length;
    assert.equal(held,1,held+" tiles at "+p);
  }
});

test("nobody can walk through the rails, and the plaque hangs where a visitor can stand before it", async () => {
  const { entranceModel, entrancePath, groundAt, bronze, sign, door } = await load("portico"), { at, material, count } = entranceModel();
  for (let i=0;i<count;i++) {
    const [x,y,z] = at.subarray(3*i,3*i+3);
    // Bronze between a visitor's knees and head, on the steps and under the portico.
    if (material[i] !== bronze || y < -2.3 || y > door.y-.06 || z < groundAt(x,y)+.3 || z > groundAt(x,y)+1.9) continue;
    assert.ok(!entrancePath(x,y), "a rail stands in the way at "+[x,y,z]);
  }
  assert.ok(entrancePath(sign.x,door.y-1.2));
  assert.ok(abs(sign.z-groundAt(sign.x,9)-1.6) < .2);
});

test("the plaque gives the equations that the gable was drawn with", async () => {
  const { butterfly } = await load("portico"), source = readFileSync(file("carving.js"),"utf8");
  for (const line of ["dx/dt = 10 (y − x)","dy/dt = x (28 − z) − y","dz/dt = xy − 8z/3"]) assert.ok(source.includes(line),line);
  // Undo the relief's scale, and the steps follow the same three equations.
  const path_ = butterfly(600).map(([x,z,y]) => [20*x,27*y,25*z+25]), h = .0064;
  for (let i=1;i<path_.length-1;i++) {
    const [x,y,z] = path_[i], way = [10*(y-x),x*(28-z)-y,x*y-8*z/3], step = path_[i+1].map((v,k) => (v-path_[i-1][k])/(2*h));
    assert.ok(hypot(...way.map((v,k) => v-step[k])) < .02*hypot(...way)+.5, "the gable leaves the equations at step "+i);
  }
});
