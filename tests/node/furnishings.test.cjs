// The rooms' furnishings modelled in Blender (furnishings.js, from scripts/build/make-furnishings.py), and where they stand.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const load = name => import("../../assets/emergence/"+name+".js");
const { max, min, abs, hypot } = Math;
const names = ["pendant","bulb","riding","yukimi","post","light","desk","chair"];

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

test("the hall's lanterns hang on the rods of its mesh, clear of every head, and light what is beside them at their own height", async () => {
  const { readFileSync } = require("node:fs"), path = require("node:path"), root = path.resolve(__dirname,"../../assets/emergence");
  const { pendant, bulb } = await load("furnishings"), { lanterns } = await load("hallwork");
  const high = [...pendant.at].filter((_,i) => i%3 === 2).map(v => v/4000), mesh = readFileSync(path.join(root,"rotunda.bin")), corners = mesh.readUInt32LE(0), rods = [];
  for (let i=0;i<corners;i++) {
    const [x,y,z,m] = [0,2,4,6].map(at => mesh.readInt16LE(4+8*i+at)/1000);
    // The lamps of the old mesh are gone: nothing else in the air gives off light.
    assert.ok(!(m === .005 && z > 2 && z < 8 && hypot(x,y) < 7.3),"a lamp of the old mesh at "+[x,y,z]);
    lanterns.heights.forEach((h,k) => { const a = k*Math.PI/3, across = x*Math.cos(a)-y*Math.sin(a), out = x*Math.sin(a)+y*Math.cos(a); if (abs(abs(across)-lanterns.aside) < .02 && abs(out-lanterns.out) < .02 && z > h && z < 6) rods.push([k,z-h]); });
  }
  assert.equal(new Set(rods.map(([k]) => k)).size,6);
  for (const [k,z] of rods) assert.ok(z < max(...high) && z > .6,"the rod of bay "+k+" starts "+z+" m over the lantern's middle");
  assert.ok(min(...lanterns.heights)+min(...high) > 2.5);
  // Everything glows in its glass alone, and the glass stays inside what the shader takes for the lantern itself.
  for (const piece of [pendant,bulb]) assert.ok(piece.material.includes(5));
  for (let i=0;i<pendant.at.length;i+=3) assert.ok(hypot(pendant.at[i],pendant.at[i+1])/4000 < Math.sqrt(.065) && abs(pendant.at[i+2]/4000) < .76);
});

test("nothing of the Tide hall's boat glows but the glass of its lantern: both sails are cloth", async () => {
  const { interior } = await load("rooms"), mesh = interior(3,[Array.from({ length:400 },(_,k) => [.4*Math.sin(k*.1),.4*Math.cos(k*.13),.3*Math.sin(k*.07)])],[]), glowing = [];
  // The boat floats five metres from the middle of the room, 1.32 times the size of its plan, above two lamps on the floor.
  for (let i=0;i<mesh.length;i+=12) {
    const p = [0,4,8].map(k => [mesh[i+k]/1000,mesh[i+k+1]/1000,mesh[i+k+2]/1000]);
    if (Math.floor(mesh[i+3]) === 5 && p.every(([x,y,z]) => abs(x) < 2.2 && abs(y-5) < 1.1 && z > 1.3 && z < 4.5)) glowing.push(...p);
  }
  assert.ok(glowing.length > 0,"the lantern is lit");
  for (const [x,y,z] of glowing) assert.ok(hypot(x+1.716,y-5) < .12 && z > 1.9 && z < 2.32,"something glows at "+[x,y,z]);
});
