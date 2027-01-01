// The doorway between the museum's hall and a world (threshold.js): its stone, its words, the pattern in its floor and its passage.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const load = name => import("../../assets/emergence/"+name+".js");
const { min, max, abs, sin, cos, hypot } = Math;

// A stand-in for the studies' runs, which the Tide hall does not use.
const line = () => [Array.from({ length:400 },(_,k) => [.4*sin(k*.1),.4*cos(k*.13),.3*sin(k*.07)])];
// A room's triangles in metres: [a, b, c, material].
async function built(room) {
  const { interior } = await load("rooms"), mesh = interior(room,line,[]), tris = [];
  for (let i=0;i<mesh.length;i+=12) tris.push([...[0,4,8].map(k => [mesh[i+k]/1000,mesh[i+k+1]/1000,mesh[i+k+2]/1000]),Math.floor(mesh[i+3])]);
  return tris;
}
const across = (tri, k) => { const v = tri.slice(0,3).map(p => p[k]); return [min(...v),max(...v)]; };
const atTheDoor = tris => tris.filter(t => across(t,1)[1] < -4.8 && across(t,0)[0] > -2.6 && across(t,0)[1] < 2.6);

test("the Tide hall's doorway is jointed ivory and bronze, and no other room has it yet", async () => {
  const { library } = await load("materials"), names = Object.keys(library);
  const used = async room => [...new Set(atTheDoor(await built(room)).map(t => t[3]).filter(m => m >= 256).map(m => names[(m-256)&15]))].sort();
  assert.deepEqual(await used(3),["bronze","ivory","verde"]);
  for (const room of [0,1,2,4,5,6,7,8]) assert.deepEqual(await used(room),[],"room "+room);
});
test("the doorway's opening stays 2.16 m wide and 3.23 m high at its face, and clear behind it", async () => {
  const { door } = await load("landmarks"), tris = atTheDoor(await built(3)), y = door.at(3);
  const reaching = (north, south, wide) => tris.filter(t => across(t,1)[0] < north && across(t,1)[1] > south && across(t,2)[1] > .02 &&
    t.slice(0,3).some(([u,,w]) => w > .02 && (w < door.spring ? abs(u) : hypot(u,w-door.spring)) < wide));
  assert.equal(reaching(y+.04,y-.85,1.08-.004).length,0);
  assert.equal(reaching(y-.95,-8.9,.94-.004).length,0);
});
test("nothing on the doorway's floor stands 4 mm over the pier's seams", async () => {
  const flat = atTheDoor(await built(3)).filter(t => across(t,2)[1]-across(t,2)[0] < 1e-4 && across(t,2)[1] < .1 && across(t,0)[0] > -1.45 && across(t,0)[1] < 1.45);
  assert.ok(flat.length > 20);
  for (const t of flat) assert.ok(across(t,2)[1] <= .017,across(t,2)[1]+" m");
});
test("the doorway costs at most 4,000 corners more than the room had", async () => {
  const corners = 3*(await built(3)).length;
  assert.ok(corners <= 179589+4000,corners+" corners");
});

test("words in a line are centred on it and as tall as asked", async () => {
  const { along } = await load("inscription"), points = [];
  along("TIDE HALL",{ at:(u,v) => [u,v,0], tall:.16, bold:.022, material:1 },{ quad:(...four) => points.push(...four.slice(0,4)) });
  const us = points.map(p => p[0]), vs = points.map(p => p[1]), high = max(...vs)-min(...vs);
  assert.ok(abs(min(...us)+max(...us)) < .002,"off the middle by "+(min(...us)+max(...us))/2);
  assert.ok(high > .155 && high < .19,high+" m tall");
  // The first letter is at the left: a T, whose bar lies at the top of the line.
  const first = points.filter(p => p[0] < min(...us)+.08);
  assert.ok(first.some(p => p[1] > .15) && !first.some(p => p[0] < min(...us)+.03 && p[1] < .1));
});
test("every room's name can be cut in its sill", async () => {
  const { along } = await load("inscription"), { spaces } = await load("rooms"), { named, sill } = await load("threshold");
  for (const [name] of spaces) {
    const us = [];
    along(named(name),{ at:(u,v) => [u,v,0], tall:sill.tall, bold:.022, material:1 },{ quad:(...four) => us.push(...four.slice(0,4).map(p => p[0])) });
    assert.ok(max(...us)-min(...us) < 1.9,named(name)+" is "+(max(...us)-min(...us)).toFixed(2)+" m wide");
  }
});
test("the door says the museum's name over it and the room's in its sill, each the right way round for its reader", async () => {
  const { door } = await load("landmarks"), { made } = await load("materials"), tris = atTheDoor(await built(3)), y = door.at(3);
  const over = tris.filter(t => t[3]===made("verde") && abs(across(t,1)[1]-(y+.092)) < .002 && across(t,2)[0] > 4.1);
  const under = tris.filter(t => (t[3]-256)%16===1 && across(t,2)[0] > .0160 && across(t,2)[1] < .0170 && across(t,1)[1] < -6.95);
  assert.ok(over.length > 100 && under.length > 20,over.length+" and "+under.length);
  // Seen from the north the M of MUSEUM stands at the left, which is east; its E, the last letter, has its open side west.
  const east = max(...over.map(t => across(t,0)[1])), first = over.filter(t => across(t,0)[0] > east-.10);
  assert.ok(first.some(t => across(t,2)[1]-across(t,2)[0] > .08),"the M's leg is its first stroke");
  const west = min(...over.map(t => across(t,0)[0])), last = over.filter(t => across(t,0)[1] < west+.02);
  assert.ok(!last.some(t => across(t,2)[1]-across(t,2)[0] > .08),"the last E is open at its end");
  // Walking in from the south one reads the sill with its feet near: the T's bar lies to the north.
  const left = min(...under.map(t => across(t,0)[0])), bar = under.filter(t => across(t,0)[0] < left+.02);
  assert.ok(bar.every(t => across(t,1)[0] > -7.08),"the T's bar is at the far side");
});
