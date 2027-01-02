// The museum's architecture: the register of its materials, and the stonework of the hall (hallwork.js).
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const ROOT = path.resolve(__dirname,"../..");
const load = name => import("../../assets/emergence/"+name+".js");
const { hypot, cos, sin, PI, min, max, abs } = Math;

// Collects what is built: triangles as [a, b, c, material].
function kit() {
  const tris = [], tri = (a, b, c, m) => tris.push([a,b,c,m]), rods = [];
  return { tris, rods, tri, quad:(a, b, c, d, m) => { tri(a,b,c,m); tri(a,c,d,m); }, rod:(...a) => rods.push(a) };
}
const area = corners => abs(corners.reduce((sum,[x,y],i) => { const [u,v] = corners[(i+1)%corners.length]; return sum+x*v-y*u; },0))/2;
const inside = ([x,y], corners) => {
  const sides = corners.map(([a,b],i) => { const [c,d] = corners[(i+1)%corners.length]; return (c-a)*(y-b)-(d-b)*(x-a); });
  return sides.every(s => s>1e-9) || sides.every(s => s<-1e-9);
};

test("a material keeps its number, and the library's numbers are clear of the lift's moving parts", async () => {
  const { palette, library, made, isMade, librarySource, paletteSource } = await load("materials");
  assert.equal(palette.length,37);
  // The numbers the hall's mesh and the rooms have always used.
  for (const [i,name] of [[0,"brass"],[1,"pale stone"],[2,"lapis"],[3,"malachite"],[4,"cool light"],[5,"warm light"],[11,"water"],[24,"glass"],[36,"walnut"]]) assert.equal(palette[i].name,name);
  assert.equal(paletteSource.match(/vec3\(/g).length,37);
  assert.deepEqual(Object.keys(library),["verde","ivory","bronze","grille","gilt","copper","slate","glaze"]);
  const numbers = Object.keys(library).flatMap(name => Array.from({ length:10 },(_,cut) => made(name,cut)));
  assert.equal(new Set(numbers).size,80);
  // A vertex holds its material in 16 signed bits, and the lift marks its parts with the numbers from 32 to 255.
  for (const n of numbers) assert(n>=256 && n<32768 && isMade(n) && (n&15)<8,n);
  assert.equal(made("ivory",12),made("ivory",2));
  assert.equal(made("ivory",-1),made("ivory",9));
  assert.throws(() => made("marble"),/No such material: marble/);
  assert.match(librarySource,/const bool metals\[8\]=bool\[8\]\(false,false,true,true,true,false,false,false\)/);
  const walk = readFileSync(path.join(ROOT,"assets/emergence/walk.js"),"utf8");
  assert.match(walk,/if \(material>31 && material<256\) \{ world = hoisted/);
});

test("the floor's tiling is a true Penrose tiling: two rhombs, no gap and no overlap", async () => {
  const { rhombs, golden, lie } = await load("penrose");
  const tiles = rhombs(1,.21), edge = tiles.map(({ corners }) => corners.map(([x,y],i) => { const [u,v] = corners[(i+1)%4]; return hypot(x-u,y-v); })).flat();
  assert(max(...edge)-min(...edge)<1e-9,"every edge is as long as the next");
  assert(max(...edge)<=.21+1e-9);
  const side = edge[0];
  for (const { thin, corners } of tiles) assert(abs(area(corners)-side*side*sin(thin ? PI/5 : 2*PI/5))<1e-9);
  // Every place on the disc lies in one tile and only one.
  for (let i=0;i<2000;i++) {
    const r = .999*Math.sqrt((i+.5)/2000), a = i*2.399963, held = tiles.filter(({ corners }) => inside([r*cos(a),r*sin(a)],corners)).length;
    assert.equal(held,1,`${held} tiles at ${r*cos(a)}, ${r*sin(a)}`);
  }
  // Edge to edge: an edge belongs to two tiles, or to one at the rim.
  const shared = new Map(), key = (p, q) => [p,q].map(v => v.map(n => Math.round(n*1e5)+0).join()).sort().join("|");
  for (const { corners } of tiles) corners.forEach((p,i) => { const k = key(p,corners[(i+1)%4]); shared.set(k,[...shared.get(k) ?? [],p]); });
  for (const at of shared.values()) assert(at.length===2 || at.length===1 && hypot(...at[0])>1-side,at.length);
  // Broad tiles come to thin ones as the golden ratio, the closer the larger the patch.
  const many = rhombs(1,.03), thin = many.filter(t => t.thin).length;
  assert(abs((many.length-thin)/thin-golden)<.02,(many.length-thin)/thin);
  // And the whole looks the same after a fifth of a turn.
  const middle = ({ corners:c }, turn) => { const x=(c[0][0]+c[2][0])/2, y=(c[0][1]+c[2][1])/2; return [x*cos(turn)-y*sin(turn),x*sin(turn)+y*cos(turn)].map(n => Math.round(n*1e5)+0).join(); };
  const seen = new Set(tiles.map(t => middle(t,0)));
  for (const t of tiles) if (hypot((t.corners[0][0]+t.corners[2][0])/2,(t.corners[0][1]+t.corners[2][1])/2)<.9) assert(seen.has(middle(t,2*PI/5)));
  assert.deepEqual([...new Set(tiles.map(lie))].sort(),[0,1,2,3,4,5,6,7,8,9]);
});

test("the words in the floor are made of letters that exist, and every stroke stays a clean ribbon", async () => {
  const { around, ribbon, length } = await load("inscription"), { medallion, plaque } = await load("hallwork");
  const { welcome } = await load("exhibits");
  // What is cut in the floor is also what the museum says in text, for whoever cannot see the floor.
  assert(welcome.toUpperCase().startsWith(medallion.words.replace(/ · $/,"")+"."));
  const every = kit(), letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ·";
  around(letters,{ ring:2, tall:.1, bold:.01, z:0, material:1 },every);
  // Every letter is drawn.
  for (const letter of letters) {
    const one = kit();
    around(letter,{ ring:2, tall:.1, bold:.01, z:0, material:1 },one);
    assert(one.tris.length>0,"nothing drawn for "+letter);
  }
  assert(every.tris.length>letters.length);
  for (const [a,b,c] of every.tris) for (const [x,y] of [a,b,c]) {
    assert(Number.isFinite(x+y));
    assert(hypot(x,y)>1.88 && hypot(x,y)<2.02,"no stroke strays from the line");
  }
  assert(length(plaque)>length("A PENROSE TILING"));
  assert.throws(() => around("3",{ ring:2, tall:.1, bold:.01, z:0, material:1 },kit()),/No letter for 3/);
  assert.throws(() => around(plaque,{ ring:.3, tall:.1, bold:.01, z:0, material:1 },kit()),/do not fit/);
  // A curve that starts where a stroke ends repeats a point; that piece has no direction and is left out.
  for (const corners of ribbon([[0,0],[0,1],[0,1],[1,1]],.05)) for (const p of corners) assert(p.every(Number.isFinite));
  assert.equal(ribbon([[0,0],[0,1],[0,1],[1,1]],.05).length,2);
  // A square corner is a mitre: its point lies on the diagonal.
  const [[,outer]] = ribbon([[0,0],[0,1],[1,1]],.05);
  assert(abs(outer[0]+.05)<1e-9 && abs(outer[1]-1.05)<1e-9,String(outer));
});

test("the plinths cover the blocks in the hall's mesh, and a visitor cannot walk into them", async () => {
  const { outline, sides, hallwork } = await load("hallwork"), { bays, hallPath } = await load("bays");
  // How far out the stone reaches at a height, at the middle of a flat, where it reaches least.
  const reach = z => max(0,...outline.slice(1).map(([s,b],i) => { const [r,a] = outline[i]; return abs(b-a)<1e-9 || z<min(a,b) || z>max(a,b) ? 0 : r+(s-r)*(z-a)/(b-a); }))*cos(PI/sides);
  const bytes = readFileSync(path.join(ROOT,"assets/emergence/rotunda.bin")), corners = bytes.readUInt32LE(0);
  let held = 0;
  for (let i=0;i<corners;i++) {
    const [x,y,z,m] = [0,2,4,6].map(at => bytes.readInt16LE(4+8*i+at));
    // The blocks are stone, lapis and brass. What is on their fronts, the strips and the lamp, is to stay in sight.
    if (m>2 || z<0 || z>1200) continue;
    for (const bay of bays.slice(0,6)) {
      const away = hypot(x-1000*bay.x,y-1000*bay.y)/1000, front = (x*sin(bay.turn)+y*cos(bay.turn))/1000, across = abs(x*cos(bay.turn)-y*sin(bay.turn))/1000;
      if (away>1.56 || z<7 || front>4.3 && front<4.6 && across<.6 && z>340 && z<1000) continue;
      held++;
      assert(away<reach(z/1000)+.0015,`a corner of the old block shows at ${away} m out, ${z} mm up`);
    }
  }
  assert(held>6*50,"found the blocks: "+held);
  const reaches = max(...outline.map(([r]) => r));
  for (const bay of bays.slice(0,6)) assert(reaches<bay.clear-.2,"the foot of a plinth is "+reaches+" m out");
  // The shader counts the bays from 0 to 5. An angle ends at half a turn, in the middle of the south plinth, and so would its stone.
  const walk = readFileSync(path.join(ROOT,"assets/emergence/walk.js"),"utf8"), [,counted] = walk.match(/float bay=(.+?), turn=bay/);
  assert.equal(counted,"mod(round(atan(world.x,world.y)/1.0471976),6.)");
  // The exhibits stand where they stood.
  assert(outline.at(-1)[0]===0 && abs(outline.at(-1)[1]-1.2)<=.006);
  // Everything a visitor can walk over is flush: let in below the floor's brass, and mirrored with the floor.
  const built = kit();
  hallwork(built);
  let over = 0;
  for (const [a,b,c] of built.tris) {
    const x = (a[0]+b[0]+c[0])/3, y = (a[1]+b[1]+c[1])/3;
    if (!hallPath(x,y)) continue;
    over++;
    for (const p of [a,b,c]) assert(p[2]>=0 && p[2]<=.004,"nothing to trip on at "+p);
  }
  assert(over>500);
  assert.equal(built.rods.length,6*3*4,"four frame rods for each of three grilles in all six bays");
  for (const [from,to] of built.rods) assert(!hallPath(from[0],from[1]) && !hallPath(to[0],to[1]));
});

test("the hall's mesh has room left: its corners are counted in 16 bits", async () => {
  const { hallAdditions } = await load("rooms"), added = Int16Array.from(hallAdditions());
  const held = new Set();
  for (let i=0;i<added.length;i+=4) held.add(added.slice(i,i+4).join());
  const own = readFileSync(path.join(ROOT,"assets/emergence/rotunda.bin")).readUInt32LE(0);
  assert(own>20000 && held.size>20000,`${own} of its own, ${held.size} added`);
  assert(own+held.size<56000,own+held.size+" of 65536 corners");
});

test("the museum's camera knows its views, and refuses one it cannot place", () => {
  const { places, readViews } = require("../../scripts/hillclimb/museum-views.cjs");
  const names = readViews([]).map(view => view.name);
  assert(names.length>=5 && names.every(name => name.startsWith("hall")),names.join());
  assert.deepEqual(readViews(["garden"]),[{ name:"garden", at:places.garden }]);
  // In the Tide hall's doorway, over the floor before it, and looking back at it from the pier.
  assert.deepEqual(readViews(["tide-arrival","tide-apron","tide-door"]).map(({ at }) => at),[[0,-8.5,0,3,0],[0,-7.4,0,3,.45],[0,-4.4,180,3,0]]);
  // Before the doors (14) from the court to the head of the steps, and below (13) from the middle, to each side, down and back.
  const outside = ["entrance","entrance-path","entrance-steps","entrance-doors"], below = ["lower","lower-left","lower-right","lower-floor","lower-lift"];
  assert.deepEqual(readViews(outside).map(({ at }) => at),[[0,-36,0,14,0],[0,-21,0,14,.45],[0,-6,0,14,0],[0,6.2,0,14,0]]);
  assert.deepEqual(readViews(below).map(({ at }) => at),[[0,2.05,0,13,0],[0,2.05,-45,13,0],[0,2.05,45,13,0],[0,2.05,0,13,.6],[0,5.2,180,13,0]]);
  assert.deepEqual(readViews(["desk:1,-2.5,90,8,.3"]),[{ name:"desk", at:[1,-2.5,90,8,.3] }]);
  assert.deepEqual(readViews(["garden"],true).map(view => view.name),["swatches"]);
  // A name becomes a file's name, so it holds nothing but letters, digits, _ and -.
  for (const wrong of ["nowhere","toString","desk:1,2","desk:1,2,x,4,5","../desk:0,0,0,-1,0",":0,0,0,-1,0"]) assert.throws(() => readViews([wrong]),/No such view/,wrong);
});

test("the museum's camera ends, and says why, when the browser does not start", () => {
  const { spawnSync } = require("node:child_process"), fs = require("node:fs"), path = require("node:path");
  const there = fs.mkdtempSync(path.join(require("node:os").tmpdir(),"camera-")), stub = path.join(there,"stub.cjs");
  fs.writeFileSync(stub,`const M = require("node:module"), load = M._load;
    M._load = (name,...rest) => name === "playwright" ? { chromium:{ launch:async () => { throw new Error("no browser today"); } } } : load(name,...rest);`);
  try {
    const run = spawnSync(process.execPath,["-r",stub,path.resolve(__dirname,"../../scripts/hillclimb/museum-views.cjs"),"--out",there,"hall"],{ timeout:15000, encoding:"utf8" });
    assert.equal(run.error,undefined,"it goes on running");
    assert.equal(run.status,1);
    assert.match(run.stderr,/no browser today/);
  } finally { fs.rmSync(there,{ recursive:true }); }
});
test("the museum's camera counts every copy of an instanced mesh", () => {
  const { tally } = require("../../scripts/hillclimb/museum-views.cjs");
  const calls = [], card = Object.fromEntries(["bufferData","drawArrays","drawElements","drawArraysInstanced","drawElementsInstanced"].map(name => [name,(...a) => calls.push([name,...a])]));
  const cost = { draws:0, corners:0, bytes:0 };
  tally(card,cost);
  const asked = (name, ...a) => { cost.corners = 0; card[name](...a); return cost.corners; };
  assert.equal(asked("drawArrays",4,0,300),300);
  assert.equal(asked("drawElements",4,300,5123,0),300);
  for (const copies of [1,12]) {
    assert.equal(asked("drawArraysInstanced",4,0,300,copies),300*copies);
    assert.equal(asked("drawElementsInstanced",4,300,5123,0,copies),300*copies);
  }
  card.bufferData(1,new Uint8Array(64),2);
  assert.deepEqual([cost.draws,cost.bytes,calls.length],[6,64,7]);
});
