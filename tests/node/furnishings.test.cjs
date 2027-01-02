// The rooms' furnishings modelled in Blender (furnishings.js, from scripts/build/make-furnishings.py), and where they stand.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const load = name => import("../../assets/emergence/"+name+".js");
const { max, min, abs, hypot } = Math;
const names = ["yukimi","post","light","desk","chair"];

test("every modelled piece is whole: its triangles have a size, and no corner is left over", async () => {
  const pieces = await load("furnishings");
  for (const name of names) {
    const { at, material, index } = pieces[name], used = new Set(index);
    assert.equal(at.length,3*material.length,name);
    assert.equal(used.size,material.length,name);
    for (let k=0;k<index.length;k+=3) {
      const [a,b,c] = [0,1,2].map(j => [0,1,2].map(q => at[3*index[k+j]+q]/4)), u = b.map((v,q) => v-a[q]), v = c.map((w,q) => w-a[q]);
      assert.ok(hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]) > .01, name+" has an empty triangle");
    }
  }
});

test("a flame burns behind paper in each of the garden's lanterns and lamps, and a lamp's light stands on its post", async () => {
  const { yukimi, post, light } = await load("furnishings"), { lights, garden } = await load("garden"), { interior } = await load("rooms");
  const span = ({ at, material }, k, m) => { let low = 1e9, high = -1e9; material.forEach((own,i) => { if (m===undefined || own===m) { low = min(low,at[3*i+k]/4000); high = max(high,at[3*i+k]/4000); } }); return [low,high]; };
  const [low,high] = span(yukimi,2,26);
  assert.ok(low < .36 && high > .42);
  assert.ok(span(light,2,26)[0] < -.1 && span(light,2,26)[1] > .1);
  assert.ok(abs(span(post,2)[1]-(.865+span(light,2)[0])) < .012, "the light floats or sinks: "+span(post,2)+" "+span(light,2));
  // Round every flame of the garden there is lit paper on all sides, and nothing solid where it burns.
  const mesh = interior(7);
  for (const [x,y,z] of lights) {
    const seen = new Set();
    for (let i=0;i<mesh.length;i+=4) if (mesh[i+3]===26) { const d = [mesh[i]/1000-x,mesh[i+1]/1000-y,mesh[i+2]/1000-z]; if (hypot(...d) < .34) { seen.add(d[0] > 0 ? "east" : "west"); seen.add(d[1] > 0 ? "north" : "south"); } }
    assert.equal(seen.size,4,"no lit paper round the flame at "+[x,y,z]);
  }
});

test("the desk's leather is where its papers lie, a visitor's knees fit under it, and nothing of the chair stands in it", async () => {
  const pieces = await load("furnishings"), { desk, seat } = await load("mailroom");
  const places = (name) => Array.from({ length:pieces[name].material.length },(_,i) => [...[0,1,2].map(k => pieces[name].at[3*i+k]/4000),pieces[name].material[i]]);
  const leather = places("desk").filter(p => p[3] === 3);
  for (const [,,z] of leather) assert.ok(abs(z+.011-.796) < .002, "the leather lies at "+(z+.011));
  assert.ok(max(...leather.map(p => p[0])) > .54 && min(...leather.map(p => p[0])) < -.54);
  assert.ok(!places("desk").some(([x,y,z]) => abs(x) < .25 && y < .3 && z < .6), "no room for knees");
  // The chair reaches as far north as the desk's edge at most.
  assert.ok(seat.y+max(...places("chair").map(p => hypot(p[0],p[1]))) < desk[1]-.40);
});

test("the garden is lighter than it was with its crowns in lumps", async () => {
  const { interior } = await load("rooms"), { sprays } = await load("orchard");
  const corners = interior(7).length/4+6*sprays().length;
  assert.ok(corners < 545000, corners+" corners; it had 558,768");
});
