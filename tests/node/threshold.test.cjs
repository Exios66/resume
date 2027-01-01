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
