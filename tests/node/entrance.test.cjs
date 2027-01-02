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
  const { plaqueLabel } = await load("carving");
  for (const line of ["dx/dt = 10 (y − x)","dy/dt = x (28 − z) − y","dz/dt = xy − 8z/3"]) assert.ok(source.includes(line) && plaqueLabel.notes[0].includes(line),line);
  // Undo the relief's scale, and the steps follow the same three equations.
  const path_ = butterfly(600).map(([x,z,y]) => [20*x,27*y,25*z+25]), h = .0064;
  for (let i=1;i<path_.length-1;i++) {
    const [x,y,z] = path_[i], way = [10*(y-x),x*(28-z)-y,x*y-8*z/3], step = path_[i+1].map((v,k) => (v-path_[i-1][k])/(2*h));
    assert.ok(hypot(...way.map((v,k) => v-step[k])) < .02*hypot(...way)+.5, "the gable leaves the equations at step "+i);
  }
});

test("every face outside is lit as it is turned: its shading looks the way the face does", async () => {
  const { entranceModel } = await load("portico"), { at, normal, index:body, pieces, material, count } = entranceModel(), index = [...body,...pieces.flatMap(({ fine }) => fine)], wide = normal.length/count, seen = new Map();
  for (let i=0;i<index.length;i+=3) {
    const three = [0,1,2].map(k => index[i+k]), [a,b,c] = three.map(k => at.subarray(3*k,3*k+3)), u = [0,1,2].map(k => b[k]-a[k]), v = [0,1,2].map(k => c[k]-a[k]);
    const face = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], area = hypot(...face)/2;
    if (area < 1e-7) continue;
    // Soft edges share a direction between faces, so the three corners are taken together. Which way round a triangle goes says nothing here.
    const way = [0,1,2].map(k => three.reduce((sum,j) => sum+normal[wide*j+k],0)), along = abs(way[0]*face[0]+way[1]*face[1]+way[2]*face[2])/(2*area*hypot(...way));
    const sum = seen.get(material[three[0]]) ?? seen.set(material[three[0]],[0,0]).get(material[three[0]]);
    sum[0] += area; if (along < .6) sum[1] += area;
  }
  // What is left is the tips of carved leaves and scrolls.
  for (const [kind,[whole,wrong]] of seen) assert.ok(wrong <= .01*whole, "kind "+kind+": "+(100*wrong/whole).toFixed(2)+"% of it is shaded as if it faced another way");
});

// The materials met by a line of sight from a to b, nearest first.
function met({ at, index, material }, a, b) {
  const d = b.map((v,k) => v-a[k]), hits = [], cross = (p, q) => [p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]], dot = (p, q) => p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
  for (let i=0;i<index.length;i+=3) {
    const [p,q,r] = [0,1,2].map(k => at.subarray(3*index[i+k],3*index[i+k]+3)), e = [0,1,2].map(k => q[k]-p[k]), f = [0,1,2].map(k => r[k]-p[k]), h = cross(d,f), det = dot(e,h);
    if (abs(det) < 1e-12) continue;
    const s = [0,1,2].map(k => a[k]-p[k]), u = dot(s,h)/det, g = cross(s,e), v = dot(d,g)/det, t = dot(f,g)/det;
    if (u >= 0 && v >= 0 && u+v <= 1 && t > 0 && t < 1) hits.push([t,material[index[i]]]);
  }
  return hits.sort((p,q) => p[0]-q[0]).map(hit => hit[1]);
}

test("green marble stands under every column, along the wall, round the doors and at the threshold", async () => {
  const P = await load("portico"), model = P.entranceModel(), first = (a, b) => met(model,a,b)[0], { door, podium, verde, columns } = P;
  assert.equal(columns.length,12);
  for (const [x,y] of columns) assert.equal(first([x+.02,y-1.6,podium+.10],[x+.02,y,podium+.10]),verde,"under the column at "+[x,y]);
  for (const s of [-1,1]) {
    assert.equal(first([s*2.8,door.y-1,podium+.3],[s*2.8,door.y+.5,podium+.3]),verde,"along the wall");
    assert.equal(first([s*(door.half+.19),door.y-1,podium+3],[s*(door.half+.19),door.y+.5,podium+3]),verde,"beside the doors");
  }
  assert.equal(first([0,door.y-1,podium+door.high+.19],[0,door.y+.5,podium+door.high+.19]),verde,"over the doors");
  assert.equal(first([.3,door.y+.15,podium+1],[.3,door.y+.15,podium-.5]),verde,"at the threshold");
});

test("columns are fluted, walls are dressed stone, the doors are pierced and every coffer is glazed", async () => {
  const P = await load("portico"), model = P.entranceModel(), { material, sunk, at, count } = model, first = (a, b) => met(model,a,b)[0], { door, podium, coffered } = P;
  const [x,y] = P.columns[0], round = new Set();
  for (let i=0;i<count;i++) if (material[i] === P.shaft && hypot(at[3*i]-x,at[3*i+1]-y) < 1 && abs(at[3*i+2]-podium-3) < 1.5 && sunk[i] === 0) round.add(Math.round(Math.atan2(at[3*i+1]-y,at[3*i]-x)*1800/Math.PI/10));
  // Twenty flutes, each with an edge on either side.
  assert.equal(round.size,40,"edges of flutes");
  for (const s of [-1,1]) assert.equal(first([s*2.8,door.y-1,podium+3],[s*2.8,door.y+.5,podium+3]),P.ashlar,"dressed stone beside the doors");
  for (const [s,kind] of [[-1,P.leftGrille],[1,P.rightGrille]]) for (const z of [2.4,4.7]) assert.equal(first([s*door.half/2,door.y-1,podium+z],[s*door.half/2,door.y+1,podium+z]),kind,"a pierced panel");
  assert.equal(coffered.length,24);
  for (const [u,v,a] of coffered) assert.equal(first([u+a*.5,v,podium+4],[u+a*.5,v,podium+14]),P.lapis,"the coffer at "+[u,v]);
});

test("the light in entrance.png was worked out for the building and the leaves as they stand now", async () => {
  // A piece that gains or loses a corner moves the light of every corner after it: then make-entrance.mjs has to run again.
  const { litFor } = await load("portico"), { grown } = await load("grove"), { entranceModel } = await load("portico"), png = readFileSync(file("firmament/entrance.png"));
  const at = png.indexOf("tEXt"), said = png.toString("latin1",at+4,at+4+png.readUInt32BE(at-4));
  assert.ok(at > 0, "the picture does not say what it was made for");
  const made = entranceModel(), leaves = grown(), name = litFor(made,leaves);
  assert.equal(said,"made for\0"+name,"run node scripts/build/make-entrance.mjs");
  // Whatever the light is worked out from counts: where a corner or a leaf is, and which way it faces.
  for (const part of ["at","normal"]) { const other = made[part].slice(); other[7] += 3; assert.notEqual(litFor({ ...made, [part]:other },leaves),name,part+" of a corner"); }
  for (const part of ["at","up","out"]) assert.notEqual(litFor(made,leaves.with(9,{ ...leaves[9], [part]:leaves[9][part].map(v => v-.3) })),name,part+" of a leaf");
  assert.notEqual(litFor(made,leaves.with(9,{ ...leaves[9], tall:leaves[9].tall*1.1 })),name,"height of a leaf");
});

test("from afar a fitting is drawn with far fewer triangles, on its own corners and of the same shape", async () => {
  const fittings = await load("fittings");
  for (const name of ["lampstand","brazier","armillary","lantern","fountain"]) {
    const { at, material, index, few } = fittings[name], places = Float32Array.from(at,v => v/4000);
    assert.ok(few.length%3 === 0 && few.length < .5*index.length, name+": "+few.length+" of "+index.length);
    for (let i=0;i<few.length;i+=3) {
      const [a,b,c] = few.subarray(i,i+3);
      assert.ok(a !== b && b !== c && a !== c && material[a] === material[b] && material[b] === material[c], name);
    }
    for (const axis of [0,1,2]) for (const pick of [max,min]) {
      const span = list => list.reduce((far,k) => pick(far,places[3*k+axis]),pick(-9,9) === 9 ? -9 : 9);
      assert.ok(abs(span(few)-span(index)) < .04, name+" has shrunk along "+axis);
    }
  }
});

test("a visitor at the gate has fewer than a million corners drawn for them, and so has one on the steps", async () => {
  const { runs } = await load("afar"), { entranceModel } = await load("portico"), { lustreMesh, plainFrom } = await load("lustre"), { grown } = await load("grove"), model = entranceModel(), drawn = runs(model), crystal = (x, y) => lustreMesh(plainFrom(x,y)).length/7;
  for (const [x,y] of [[0,-36],[0,-21],[-4,-22],[0,-6],[0,4]]) {
    const sum = drawn.near(x,y).reduce((all,[count]) => all+count,crystal(x,y))+6*grown().length;
    assert.ok(sum < 1e6, sum+" corners seen from "+[x,y]);
  }
});

test("what is left out of the drawing faces away from every place a visitor can stand, and from the pools' mirror", async () => {
  const { runs } = await load("afar"), { entranceModel, entrancePath, groundAt } = await load("portico"), model = entranceModel(), { at, normal, index } = model, wide = normal.length/model.count;
  const all = runs(model).index, kept = new Map(), name = (a,b,c) => a+","+b+","+c;
  for (let i=0;i<all.length;i+=3) kept.set(name(all[i],all[i+1],all[i+2]),true);
  const eyes = [];
  for (let x=-11;x<=11;x+=2) for (let y=-36;y<=8.8;y+=2.8) if (entrancePath(x,y)) eyes.push([x,y,groundAt(x,y)+1.6],[x,y,groundAt(x,y)+1.1],[x,y,-2.2]);
  assert.ok(eyes.length > 300,eyes.length+" places to look from");
  let gone = 0;
  for (let i=0;i<index.length;i+=3) {
    const t = [index[i],index[i+1],index[i+2]];
    if (kept.has(name(...t))) continue;
    gone++;
    const [a,b,c] = t.map(k => [at[3*k],at[3*k+1],at[3*k+2]]), u = b.map((v,k) => v-a[k]), v = c.map((w,k) => w-a[k]);
    let n = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    if ([0,1,2].reduce((sum,k) => sum+n[k]*t.reduce((all_,j) => all_+normal[wide*j+k],0),0) < 0) n = n.map(w => -w);
    for (const e of eyes) assert.ok(n[0]*(e[0]-a[0])+n[1]*(e[1]-a[1])+n[2]*(e[2]-a[2]) <= 1e-9,"a face at "+a+" is missing from "+e);
  }
  assert.ok(gone > 15000, gone+" faces left out");
});

test("the gable is closed: its mosaic reaches up behind the cornice that climbs both its sides", async () => {
  const { entranceModel } = await load("portico"), model = entranceModel();
  for (let x=-9.9;x<=9.9;x+=.55) for (const under of [.02,.08,.16]) {
    const high = 12.7+3.55*(1-abs(x)/10.31)-under;
    if (high < 12.75) continue;
    // From the court to just behind the mosaic: something has to stand in between.
    const t = 17.9/17.84;
    assert.ok(met(model,[x,-14,1.6],[x,3.9,1.6+(high-1.6)*t]).length > 0,"one looks through the gable at "+x+", "+high);
  }
});

test("the stone is drawn from the middle of the court outwards, and all of it is drawn", async () => {
  const { outwards } = await load("afar"), { entranceModel } = await load("portico"), { at, index } = entranceModel();
  const list = Array.from(index), drawn = outwards(at,list), threes = all => all.map((_,i) => i%3 ? "" : all.slice(i,i+3).join()).filter(Boolean).sort();
  assert.deepEqual(threes(drawn),threes(list));
  const far = all => { let x = 0, y = 0; for (const k of all) { x += at[3*k]/all.length; y += at[3*k+1]/all.length; } return Math.hypot(x,y+20); };
  assert.ok(far(drawn.slice(0,30000)) < 16 && far(drawn.slice(-30000)) > 28,[far(drawn.slice(0,30000)),far(drawn.slice(-30000))]+" metres out");
});
