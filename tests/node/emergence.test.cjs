// Studies in Emergence: the math behind the homepage figure, and the committed still that stands in for it.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { readFileSync } = require("node:fs");
const emergence = require("../../assets/js/emergence.js");

const ROOT = path.resolve(__dirname, "..", "..");

test("the museum clock handles Chicago midnight and the spring daylight saving jump", async () => {
  const { clockText, clockHands } = await import("../../assets/emergence/clock.js");
  const midnight = Date.parse("2026-01-02T06:00:00Z");
  assert.equal(clockText(midnight), "00:00:00");
  assert.deepEqual(clockHands(midnight), [0, 0]);
  assert.equal(clockText(Date.parse("2026-03-08T07:59:59Z")), "01:59:59");
  const spring = Date.parse("2026-03-08T08:00:00Z");
  assert.equal(clockText(spring), "03:00:00");
  assert.deepEqual(clockHands(spring), [Math.PI/2, 0]);
});

test("each study integrates to finite samples of the documented length", () => {
  const counts = { neuron: [28001], lorenz: [9601, 9601], rossler: [13001] };
  for (const study of emergence.studies) {
    const runs = study.seeds.map((seed) => emergence.integrate(study, seed));
    assert.deepEqual(runs.map((r) => r.length), counts[study.key], study.key);
    assert.ok(runs.every((r) => r.every((s) => s.length === 5 && s.every(Number.isFinite))), study.key);
  }
});

test("the two Lorenz paths start a millionth apart, stay close early and separate later", () => {
  const study = emergence.studies.find((s) => s.key === "lorenz");
  const [a, b] = study.seeds.map((seed) => emergence.integrate(study, seed));
  const gap = (i) => Math.abs(a[i][2] - b[i][2]);
  assert.ok(gap(1000) < 1e-3, "close at t = 5");
  assert.ok(gap(a.length - 1) > 1, "apart by the end");
});

test("tilting the Rössler view moves the portrait but not the strip's trace", () => {
  const study = emergence.studies.find((s) => s.key === "rossler");
  const runs = study.seeds.map((seed) => emergence.integrate(study, seed));
  const x = runs[0].map((s) => s[2]);
  emergence.tiltPaths(runs, 0);
  const flat = runs[0][500][1];
  emergence.tiltPaths(runs, 90);
  assert.notEqual(runs[0][500][1], flat);
  assert.equal(runs[0][500][1].toFixed(9), runs[0][500][4].toFixed(9));
  assert.deepEqual(runs[0].map((s) => s[2]), x);
  assert.deepEqual(emergence.boundsOf(study, runs)[1], [-12, 26]);
});

test("every sample lands inside the 640 × 405 drawing", () => {
  for (const study of emergence.studies) {
    const runs = study.seeds.map((seed) => emergence.integrate(study, seed));
    const bounds = emergence.boundsOf(study, runs);
    for (const strip of [false, true]) {
      for (const run of runs) {
        run.forEach((s, j) => {
          const [x, y] = emergence.place(s, j, run.length, bounds, strip);
          assert.ok(x >= 11.99 && x <= 628.01 && y >= 11.99 && y <= 398.01, `${study.key} ${x},${y}`);
        });
      }
    }
  }
});

test("the committed still matches the generator", () => {
  execFileSync("node", [path.join(ROOT, "scripts/build/make-emergence-still.cjs"), "--check"], { stdio: "pipe" });
});

test("the terminal's title card matches its generator, and both banners are set in one alphabet", async () => {
  execFileSync("node", [path.join(ROOT, "scripts/build/make-morningstar.cjs"), "--check"], { stdio: "pipe" });
  const { drawn, lettered } = await import("../../assets/emergence/blockletters.js");
  // As Mailroom Reloaded prints it: src/mailroom_reloaded/api/tui/banner.txt at d3e832d.
  assert.deepEqual(lettered("MAILROOM"),[
    "███╗   ███╗ █████╗ ██╗██╗     ██████╗  ██████╗  ██████╗ ███╗   ███╗",
    "████╗ ████║██╔══██╗██║██║     ██╔══██╗██╔═══██╗██╔═══██╗████╗ ████║",
    "██╔████╔██║███████║██║██║     ██████╔╝██║   ██║██║   ██║██╔████╔██║",
    "██║╚██╔╝██║██╔══██║██║██║     ██╔══██╗██║   ██║██║   ██║██║╚██╔╝██║",
    "██║ ╚═╝ ██║██║  ██║██║███████╗██║  ██║╚██████╔╝╚██████╔╝██║ ╚═╝ ██║",
    "╚═╝     ╚═╝╚═╝  ╚═╝╚═╝╚══════╝╚═╝  ╚═╝ ╚═════╝  ╚═════╝ ╚═╝     ╚═╝"]);
  for (const word of ["MAILROOM","MORNINGSTAR"]) {
    const rows = lettered(word), { across, down, blocks, lines } = drawn(rows), solid = rows.join("").split("█").length-1;
    assert.ok(rows.every(row => row.length === across), "the rows line up");
    // Joining pieces loses none of them and lets none overlap.
    assert.equal(Math.round(blocks.reduce((sum,[,,w,h]) => sum+w*h,0)),2*solid);
    for (const [x,y,w,h] of [...blocks,...lines]) assert.ok(x >= 0 && y >= 0 && x+w <= across+1e-6 && y+h <= down+1e-6);
  }
});

test("the terminal's sky and the figure share one integration per study", () => {
  emergence.studies.forEach((study, i) => {
    const shared = emergence.runs(i);
    assert.equal(emergence.runs(i), shared, study.key + " is integrated once");
    assert.deepEqual(shared, study.seeds.map((seed) => emergence.integrate(study, seed)));
  });
});

test("nothing of the building stands inside the tunnel, the dome or the walkways", async () => {
  const { interior } = await import("../../assets/emergence/rooms.js");
  const { aquariumPath } = await import("../../assets/emergence/aquarium.js");
  const mesh = interior(6, null, []);
  const blocked = new Map();
  for (let i = 0; i < mesh.length; i += 12) {
    const middle = [0,1,2].map(k => (mesh[i+k]+mesh[i+4+k]+mesh[i+8+k])/3000);
    // Between knee and brow, a triangle where a visitor can stand would be walked through.
    if (middle[2] > .5 && middle[2] < 1.75 && aquariumPath(middle[0], middle[1])) blocked.set(middle.map(v => v.toFixed(1)).join(), mesh[i+3]);
  }
  assert.deepEqual([...blocked], []);
});
test("what hangs in the aquarium's halls is complete, and clear of heads, walls, ceilings and glass", async () => {
  const { skeletons, hung } = await import("../../assets/emergence/bones.js");
  const { aquariumPath, clearSight, windows } = await import("../../assets/emergence/aquarium.js");
  const halls = [{ x:[-6.4,6.4], y:[-6.3,-.47], top:7.4 }, { x:[-6.4,6.4], y:[16.5,21.9], top:5.2 }, { x:[14.35,17.6], y:[-6,21.9], top:5 }];
  const bones = [], wires = [], tubes = [], note = m => (...points) => (m===29 ? wires : bones).push(...points);
  skeletons({
    limb: (points, radii, m) => { tubes.push({ points, radii }); note(m)(...points.map((p, i) => [...p, radii[i]])); },
    rod: (a, b, r, m) => note(m)([...a,r],[...b,r]), quad: (a, b, c, d, m) => note(m)(a,b,c,d), tri: (a, b, c, m) => note(m)(a,b,c),
    curve: (n, at, r, m) => note(m)(...Array.from({ length:n+1 }, (_, i) => at(i/n)))
  });
  for (const [x, y, z, r=0] of bones) {
    const hall = halls.find(({ x:[l,right], y:[b,t] }) => x-r>l && x+r<right && y-r>b && y+r<t);
    assert.ok(hall, `a bone at ${[x,y,z].map(v => v.toFixed(2))} is inside a hall`);
    // Nobody tall touches one, and none is buried in a ceiling.
    assert.ok(z-r > 2.5 && z+r < hall.top-.15, `a bone hangs at ${z.toFixed(2)}`);
  }
  // Every wire ends at a bone or near the ceiling over it.
  for (const [x, y, z] of wires) assert.ok(z > 4.9 || bones.some(b => Math.hypot(b[0]-x,b[1]-y,b[2]-z) < .16), "a wire holds something");
  // The whale has the bones a whale has: each vertebra is a spool of five rings on the line of its spine.
  const spools = tubes.filter(({ points, radii }) => points.length===5 && radii[0]===radii[4] && radii[1]===radii[3] && radii[2]<radii[0] && points[0][1]>-3 && points[0][1]<0 && Math.abs(radii[1]/radii[2]-1.3)<1e-6);
  assert.equal(spools.length, 54);
  assert.equal(tubes.filter(({ points }) => points.length===13 && points[0][1]<0).length, 26, "thirteen pairs of ribs");
  // The guide finds each where it is, from a place a visitor can stand.
  for (const [name, latin, points, size, about] of hung) {
    assert.ok(latin && about.length < 160, name);
    for (const [x, y, z] of points) assert.ok(bones.some(b => Math.hypot(b[0]-x,b[1]-y,b[2]-z) < size), `${name} hangs at ${[x,y,z].map(v => v.toFixed(1))}`);
    const [x, y, z] = points[points.length>>1];
    assert.ok([-3,-2,-1,1,2,3].some(d => aquariumPath(x,y+d) && clearSight(x,y+d,x,y,z)), name+" can be seen from the floor under it");
  }
  assert.ok(windows.south[3] < 6.4);
});
test("the aquarium's signs face a visitor who can stand and read them, and the seats, screens and curtains keep clear", async () => {
  const { signs, signSize, seats, screens, curtains, curtainHigh, arrival, aquariumPath, decks } = await import("../../assets/emergence/aquarium.js");
  const size = require("node:fs").readFileSync("assets/emergence/signs.webp");
  // Two columns of four, in the shape of the plates.
  const kind = size.toString("latin1",12,16), [width,height] = kind==="VP8X" ? [size.readUIntLE(24,3)+1,size.readUIntLE(27,3)+1] : [size.readUInt16LE(26)&16383,size.readUInt16LE(28)&16383];
  assert.ok(["VP8 ","VP8X"].includes(kind), kind);
  assert.ok(Math.abs(width/2/(height/4)-signSize[0]/signSize[1]) < .01, `${width} by ${height}`);
  assert.ok(signs.length <= 8);
  for (const [[x,y,z],u,v] of signs) {
    const n = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], flat = Math.hypot(n[0],n[1]);
    assert.ok(Math.abs(Math.hypot(...n)-1) < 1e-6 && n[2] >= 0, "a sign never faces the floor");
    assert.ok([.7,.9,1.1].some(d => aquariumPath(x+n[0]/flat*d,y+n[1]/flat*d)), `someone can stand before the sign at ${[x,y]}`);
    assert.ok(z > .9 && z < 1.8);
  }
  for (const [l,r,b,t] of seats) for (const [x,y] of [[l,b],[r,t],[(l+r)/2,(b+t)/2]]) assert.equal(aquariumPath(x,y), false, "nobody walks through the seats");
  assert.ok(aquariumPath(0,arrival));
  // Room to pass on both sides of the seats, all the way across the hall.
  for (const y of [-1.4,-3.6]) for (let x=-3.6;x<5.8;x+=.2) assert.ok(aquariumPath(x,y), `${x.toFixed(1)}, ${y}`);
  assert.ok(curtainHigh[0] > 2.3, "a curtain ends above a visitor's head");
  for (const [x,a,b] of curtains) assert.ok(decks.some(([l,r,s,n]) => x>l && x<r && s<b && n>a));
  for (const [l,r] of screens) assert.ok(r>l);
});
test("the way through the aquarium is one loop, from the south hall back to itself", async () => {
  const { aquariumPath, columns, dome } = await import("../../assets/emergence/aquarium.js");
  const step = .2, key = (i, j) => i+","+j, open = new Set(), seen = new Set([key(0, -22)]), queue = [[0, -22]];
  for (let i = -40; i < 100; i++) for (let j = -40; j < 120; j++) if (aquariumPath(i*step, j*step)) open.add(key(i, j));
  assert.ok(open.has(key(0, -22)), "the visitor starts on the floor");
  for (const [i, j] of queue) for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const next = key(i+a, j+b);
    if (open.has(next) && !seen.has(next)) { seen.add(next); queue.push([i+a, j+b]); }
  }
  assert.equal(seen.size, open.size, "no floor is cut off");
  for (const [x, y, place] of [[0,8,"dome"],[0,3,"tunnel"],[0,19,"far gallery"],[16.2,8,"east gallery"],[10.2,-4.6,"south passage"],[10.2,20.4,"north passage"]])
    assert.ok(aquariumPath(x, y), "the visitor can stand in the "+place);
  // Closing the tunnel still leaves a way round: that is what makes it a loop.
  const round = new Set([key(0, -22)]), next = [[0, -22]];
  for (const [i, j] of next) for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const at = key(i+a, j+b);
    if (open.has(at) && !round.has(at) && !(Math.abs((i+a)*step) < 4 && (j+b)*step > 1 && (j+b)*step < 15)) { round.add(at); next.push([i+a, j+b]); }
  }
  assert.ok(round.has(key(0, 95)), "the east gallery joins the two halls");
  for (const [x, y] of columns) assert.equal(aquariumPath(x, y), false, "the jelly columns are solid");
  assert.equal(aquariumPath(dome.r+.2, dome.y), false, "the dome's glass is solid");
});

test("the species guide lists every inhabitant in draw order", async () => {
  const { species, counts, total, aquarium } = await import("../../assets/emergence/reef.js");
  assert.deepEqual(species.map(s => s[0]), ["Whale shark", "Shark sucker", "Reef manta", "Hawksbill turtle", "Japanese sardine",
    "Yellowtail fusilier", "Scalloped hammerhead", "Spotted eagle ray", "Emperor angelfish", "Blue tang", "Sea goldie",
    "Broadclub cuttlefish", "Leafy sea dragon", "Chambered nautilus", "Moon jelly", "Pacific sea nettle"]);
  assert.deepEqual(counts, [2, 4, 2, 2, 180, 44, 5, 3, 6, 14, 36, 3, 3, 3, 9, 4]);
  assert.equal(aquarium(0).length, total*8);
  for (const [name, latin, , note] of species) assert.ok(latin.includes(" ") && note.endsWith("."), name);
});

test("every animal faces, pitches and leans along the path it actually swims", async () => {
  const { aquarium, total, swimmers } = await import("../../assets/emergence/reef.js");
  for (const t of [0, 37.3, 211.9, 640.2]) {
    const a = aquarium(t), b = aquarium(t+.01);
    for (let i = 0; i < total; i++) {
      const o = i*8, d = [0,1,2].map(k => b[o+k]-a[o+k]);
      const flat = Math.hypot(d[0], d[1]), speed = Math.hypot(...d);
      assert.ok(Math.abs(a[o+7]) <= .6, `bank of animal ${i}`);
      // Those that hold their place drift, slower than anything that is going somewhere.
      if (i >= swimmers) { assert.ok(speed < .006, `animal ${i} holds its place at ${t}`); continue; }
      const along = d[0]*Math.cos(a[o+4]) + d[1]*Math.sin(a[o+4]);
      assert.ok(along > .98*flat, `heading of animal ${i} at ${t}`);
      assert.ok(Math.abs(Math.atan2(d[2], flat) - a[o+6]) < .1, `pitch of animal ${i} at ${t}`);
      assert.ok(speed > .0005 && speed < .025, `animal ${i} moves at a calm pace at ${t}: ${speed}`);
    }
  }
});

// Points all over an animal's own mesh, in its own frame; a ray's wingtips at both ends of their beat.
async function bodies() {
  const { models: m } = await import("../../assets/emergence/reef.js");
  const meshes = [m.whaleShark(), m.fish("remora"), m.manta(), m.turtle(), m.fish("sardine"), m.fish("fusilier"),
    m.hammerhead(), m.eagleRay(), m.discFish("angelfish"), m.discFish("tang"), m.fish("anthias"), m.cuttlefish()];
  const wings = { 2:[1.9,.34], 7:[1.15,.30] };
  return meshes.map((mesh, k) => {
    const points = new Map();
    for (let i = 0; i < mesh.length; i += 7) points.set([0,1,2].map(c => Math.round(mesh[i+c]*4)).join(), [mesh[i], mesh[i+1], mesh[i+2]]);
    return [...points.values()].flatMap(([x,y,z]) => {
      const beat = wings[k] ? wings[k][1]*(Math.abs(y)/wings[k][0])**1.6 : 0;
      return beat > .05 ? [[x,y,z+beat],[x,y,z-beat]] : [[x,y,z]];
    });
  });
}
// The shader's attitude order: bank about the body axis, pitch, then heading.
const posed = (p, o, local) => local.map(([x,y0,z0]) => {
  const s = p[o+3], h = p[o+4], q = p[o+6], r = p[o+7];
  const y = y0*Math.cos(r)-z0*Math.sin(r), z = y0*Math.sin(r)+z0*Math.cos(r);
  const fx = x*Math.cos(q)-z*Math.sin(q), fz = x*Math.sin(q)+z*Math.cos(q);
  return [p[o]+s*(fx*Math.cos(h)-y*Math.sin(h)), p[o+1]+s*(fx*Math.sin(h)+y*Math.cos(h)), p[o+2]+s*fz];
});
test("no animal touches the glass, the reef or the walls, and the large ones never touch each other", async () => {
  const { aquarium, counts, firsts, species } = await import("../../assets/emergence/reef.js");
  const { interior } = await import("../../assets/emergence/rooms.js");
  const { tank, tunnel, dome } = await import("../../assets/emergence/aquarium.js");
  // How high the reef stands over each quarter metre of the bed, from the mesh that is drawn.
  const cell = .25, spot = (x, y) => Math.floor(x/cell)+","+Math.floor(y/cell), reef = new Map(), mesh = interior(6, null, []);
  for (let i = 0; i < mesh.length; i += 12) {
    if (Math.floor(mesh[i+3]) === 9) continue; // open water
    for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4-a; b++) {
      const [x,y,z] = [0,1,2].map(k => (mesh[i+k]*(4-a-b)+mesh[i+4+k]*a+mesh[i+8+k]*b)/4000);
      const glass = Math.abs(x) < 1.6 && z < 3 || Math.hypot(x, y-dome.y) < 3.3;
      if (!glass && Math.abs(x) < 13.95 && y > .6 && y < 15.4 && z < tank.top-.1) reef.set(spot(x,y), Math.max(z, reef.get(spot(x,y)) ?? -9));
    }
  }
  const room = (x,y,z) => Math.min(tank.x-Math.abs(x), y, tank.north-y, tank.top-z,
    (z < tunnel.spring ? Math.abs(x) : Math.hypot(x, z-tunnel.spring))-tunnel.half,
    Math.hypot(x, y-dome.y, Math.max(0, z-dome.spring))-dome.r);
  const shapes = await bodies(), large = [0,2,3,6,7];
  for (let t = 0; t < 1200; t += 1.7) {
    const p = aquarium(t), giants = [];
    shapes.forEach((shape, k) => {
      for (let i = firsts[k]; i < firsts[k]+counts[k]; i++) {
        const points = posed(p, i*8, shape), who = `${species[k][0]} ${i-firsts[k]} at ${t.toFixed(1)}`;
        for (const [x,y,z] of points) {
          if (room(x,y,z) < .1) assert.fail(`${who} is ${room(x,y,z).toFixed(2)} m from the glass`);
          if (z < (reef.get(spot(x,y)) ?? -9)+.1) assert.fail(`${who} brushes the reef at ${[x,y,z].map(v => v.toFixed(1))}`);
        }
        if (large.includes(k)) giants.push([who, points, p[i*8], p[i*8+1]]);
      }
    });
    for (let a = 0; a < giants.length; a++) for (let b = a+1; b < giants.length; b++) {
      const [one, u, x, y] = giants[a], [two, v, x2, y2] = giants[b];
      if (Math.hypot(x-x2, y-y2) > 7) continue;
      let near = Infinity;
      for (const [q,r,s] of u) for (const w of v) near = Math.min(near, (q-w[0])**2+(r-w[1])**2+(s-w[2])**2);
      assert.ok(Math.sqrt(near) > .3, `${one} is ${Math.sqrt(near).toFixed(2)} m from ${two}`);
    }
  }
});
test("the animals of the galleries stay in their own tanks", async () => {
  const { aquarium, counts, firsts } = await import("../../assets/emergence/reef.js");
  const { alcoves, columns, columnRadius } = await import("../../assets/emergence/aquarium.js");
  for (let t = 0; t < 900; t += 3.1) {
    const p = aquarium(t);
    for (const [k, tank] of [[12,0],[13,1]]) for (let i = firsts[k]; i < firsts[k]+counts[k]; i++) {
      const [x,y,z] = p.slice(i*8, i*8+3), { x:[l,r], y:ys } = alcoves[tank];
      assert.ok(x > l+.35 && x < r-.35 && y > Math.min(...ys)+.12 && y < Math.max(...ys)-.12 && z > 1 && z < 2.3, `animal ${i} in its small tank at ${t}: ${[x,y,z]}`);
    }
    for (const [k, c] of [[14,0],[15,1]]) for (let i = firsts[k]; i < firsts[k]+counts[k]; i++)
      assert.ok(Math.hypot(p[i*8]-columns[c][0], p[i*8+1]-columns[c][1]) < columnRadius-.5*p[i*8+3], `jelly ${i} inside its column at ${t}`);
  }
});
test("the shadow casters follow their animals", async () => {
  const { aquarium, casters, firsts } = await import("../../assets/emergence/reef.js");
  const rays = firsts[7];
  for (const t of [0, 90, 400, 999]) {
    const p = aquarium(t), c = casters(p);
    assert.equal(c.length, 11*8);
    for (const [at, animal] of [[0,0],[2,1],[4,6],[5,7],[6,8],[7,9],[8,rays],[9,rays+1],[10,rays+2]])
      assert.ok(Math.hypot(c[at*8]-p[animal*8], c[at*8+1]-p[animal*8+1]) < 1, `caster ${at}`);
    for (let k = 0; k < 11; k++) assert.ok(c[k*8+4] > 0 && c[k*8+5] > 0 && c[k*8+6] > 0 && c[k*8+6] < 1);
  }
});
test("animal meshes carry smooth unit normals that agree with their surfaces", async () => {
  const { models } = await import("../../assets/emergence/reef.js");
  for (const [name, mesh] of [["shark", models.whaleShark()], ["manta", models.manta()], ["turtle", models.turtle()],
    ["sardine", models.fish("sardine")], ["fusilier", models.fish("fusilier")], ["remora", models.fish("remora")],
    ["kelp", models.kelp()], ["light kelp", models.kelp(true)], ["far kelp", models.kelp(false, true)],
    ["hammerhead", models.hammerhead()], ["eagle ray", models.eagleRay()], ["angelfish", models.discFish("angelfish")], ["tang", models.discFish("tang")],
    ["goldie", models.fish("anthias")], ["cuttlefish", models.cuttlefish()], ["sea dragon", models.seaDragon()], ["nautilus", models.nautilus()],
    ["far sardine", models.fish("sardine", true)], ["far tang", models.discFish("tang", true)]]) {
    assert.equal(mesh.length % 21, 0, name + " is whole triangles");
    // Weighted by area, which is what a viewer sees.
    let faces = 0, agree = 0, outward = 0, inward = 0;
    for (let i = 0; i < mesh.length; i += 21) {
      const v = [0,7,14].map(k => [mesh[i+k], mesh[i+k+1], mesh[i+k+2]]);
      const e1 = v[1].map((c,k) => c-v[0][k]), e2 = v[2].map((c,k) => c-v[0][k]);
      const f = [e1[1]*e2[2]-e1[2]*e2[1], e1[2]*e2[0]-e1[0]*e2[2], e1[0]*e2[1]-e1[1]*e2[0]];
      const area = Math.hypot(...f);
      for (const k of [0,7,14]) assert.ok(Math.abs(Math.hypot(mesh[i+k+4], mesh[i+k+5], mesh[i+k+6]) - 1) < 1e-4, name + " normal length");
      if (area < 1e-7) continue;
      faces += area;
      // Smooth normals stay close to the face; one winding means none were flipped inward.
      const d = [0,7,14].map(k => (f[0]*mesh[i+k+4]+f[1]*mesh[i+k+5]+f[2]*mesh[i+k+6])/area);
      if (d.every(x => Math.abs(x) > .3)) agree += area;
      if (d.every(x => x > 0)) outward += area;
      if (d.every(x => x < 0)) inward += area;
    }
    // Sheets as thin as a leaf, and the models drawn only from a distance, have fewer corners to round.
    const bar = name.startsWith("far") || name==="sea dragon" ? .94 : .97;
    assert.ok(agree/faces > bar, `${name}: ${(100*agree/faces).toFixed(1)}% of faces match their normals`);
    // Mixed faces count for neither side.
    const wound = Math.max(outward, inward)/faces;
    assert.ok(wound > bar, `${name}: winding agrees with normals on ${(100*wound).toFixed(1)}%`);
  }
});

test("the chandelier hangs inside the dome, over every head and clear of the glass", async () => {
  const { chandelierMesh, chandelier } = await import("../../assets/emergence/chandelier.js");
  const { dome, standing } = await import("../../assets/emergence/aquarium.js");
  const mesh = chandelierMesh(), kinds = new Set();
  assert.equal(mesh.length % 21, 0, "it is whole triangles");
  let low = 9, high = 0, wide = 0;
  for (let i = 0; i < mesh.length; i += 7) {
    const [x,y,z,kind,...facing] = mesh.subarray(i,i+7);
    assert.ok([x,y,z,...facing].every(Number.isFinite), "every corner has a place");
    assert.ok(Math.abs(Math.hypot(...facing)-1) < 1e-4, "every corner faces one way");
    kinds.add(kind); low = Math.min(low,z); high = Math.max(high,z); wide = Math.max(wide,Math.hypot(x-chandelier.x,y-chandelier.y));
    // The glass is a dome of radius 3 that springs at .55. The chain alone reaches the rose at its crown.
    if (Math.hypot(x,y-dome.y) > .05) assert.ok(Math.hypot(x,y-dome.y,z-dome.spring) < dome.r-.15, "clear of the glass at "+[x,y,z]);
  }
  assert.deepEqual([...kinds].sort(), [0,1,2,3], "silver, crystal, pearls and shells");
  assert.ok(Math.abs(low-chandelier.tip) < .001, "its lowest drop is where the plan says: "+low);
  assert.ok(low > standing+.5, "over a visitor's head: "+low);
  assert.ok(high > dome.crown-.105 && high < dome.crown, "its chain meets the rose: "+high);
  assert.ok(wide > .6 && wide < 1, "as wide as it should be: "+wide);
});
test("welded animal meshes draw exactly the original triangles with fewer vertices", async () => {
  const { models } = await import("../../assets/emergence/reef.js"), { weld } = await import("../../assets/emergence/mesh.js");
  for (const mesh of [models.whaleShark(), models.manta(), models.turtle(), models.fish("sardine"), models.kelp()]) {
    const { vertices, index } = weld(mesh);
    assert.equal(index.length * 7, mesh.length);
    assert.ok(vertices.length * 4 < mesh.length, "each welded vertex serves more than four triangle corners on average");
    for (let i = 0; i < index.length; i++)
      for (let q = 0; q < 7; q++) assert.equal(vertices[index[i]*7+q], mesh[i*7+q]);
  }
});

test("the aquarium's kelp is planted as swaying plants, not baked into the reef", async () => {
  const { interior } = await import("../../assets/emergence/rooms.js");
  const { models, kelpBed, kelpBlades, kelpShadow } = await import("../../assets/emergence/reef.js");
  const strands = [];
  interior(6, null, strands);
  assert.equal(strands.length, 176);
  const bed = kelpBed(strands);
  for (const [x, y, z, height, heading, phase] of bed) {
    assert.ok(Math.abs(x) > 1.7 && Math.abs(x) < 13.6 && y > .7 && y < 15.6 && Math.hypot(x, y-8) > 3.4 && z === -.8, `holdfast on the reef, clear of the glass, at ${x}, ${y}`);
    // Low over the reef; tall only in the two south corners, where nothing large passes.
    assert.ok(height >= .65 && height <= (Math.abs(x) > 11 && y < 2.2 ? 5.6 : 2.2) && Number.isFinite(heading) && Number.isFinite(phase), `height ${height} at ${x}, ${y}`);
  }
  // Stipe (24), then a blade and a bladder per anchor (32+2k, 33+2k); the shader derives anchors from k.
  const mesh = models.kelp(), used = new Set();
  for (let i = 3; i < mesh.length; i += 7) used.add(mesh[i]);
  assert.deepEqual([...used].sort((a,b) => a-b), [24, ...kelpBlades.flatMap((_,k) => [32+2*k, 33+2*k])]);
  kelpBlades.forEach(({at}, k) => assert.ok(Math.abs(at - (.16+.07*k)) < 1e-9, `blade ${k} anchor`));
  // Every blade reaches the stipe: by its bladder in the full plant, at its root in the light bed.
  for (const light of [false, true]) {
    const plant = models.kelp(light), nearest = new Map();
    for (let i = 0; i < plant.length; i += 7) {
      if (plant[i+3] < 32) continue;
      const blade = plant[i+3] - plant[i+3]%2;
      nearest.set(blade, Math.min(nearest.get(blade) ?? Infinity, Math.hypot(plant[i], plant[i+1])));
    }
    for (const [blade, r] of nearest) assert.ok(r < .03, `${light ? "light" : "full"} blade ${blade} starts ${r.toFixed(3)} m from the stipe axis`);
  }
  // The rest pose casts the static sun shadow and is never drawn to the screen.
  const shade = kelpShadow(bed);
  assert.equal(shade.length, bed.length * (6*12 + kelpBlades.length*6) * 4);
  for (let i = 3; i < shade.length; i += 4) assert.equal(shade[i], 16);
  // Rooms without kelp list none.
  const none = [];
  interior(7, null, none);
  assert.equal(none.length, 0);
});

test("no large animal ever swims through the swaying kelp", async () => {
  const { interior } = await import("../../assets/emergence/rooms.js");
  const { aquarium, counts, firsts, kelpBed, kelpBlades } = await import("../../assets/emergence/reef.js");
  const strands = [];
  interior(6, null, strands);
  const bed = kelpBed(strands);
  // The shader bends a plant by at most .197 of its height at the crown, and
  // blades reach .04 + length out from the stipe and flutter by .05 of that.
  const reach = Math.max(...kelpBlades.map(b => .04 + b.length*Math.cos(b.rise)));
  const rise = Math.max(...kelpBlades.map(b => b.at - 1 + b.length*Math.sin(b.rise)));
  const shapes = await bodies();
  for (let t = 0; t < 1200; t += 1.7) {
    const p = aquarium(t);
    for (const k of [0,2,3,6,7]) for (let i = firsts[k]; i < firsts[k]+counts[k]; i++)
      for (const [x,y,z] of posed(p, i*8, shapes[k])) for (const [kx,ky,kz,height] of bed) {
        if (z > kz + height*(1+Math.max(0,rise)) + .1) continue;
        const u = Math.min(1, Math.max(0, (z-kz)/height));
        const r = reach*1.05 + .197*height*u**1.6 + .1;
        assert.ok(Math.hypot(x-kx, y-ky) > r, `animal ${i} clears the kelp at ${kx.toFixed(2)}, ${ky.toFixed(2)} at ${t}`);
      }
  }
});

test("ambient events release their nodes: bubbles share one filter, however long the visit", async () => {
  const { createAmbience } = await import("../../assets/emergence/ambience.js");
  // A minimal Web Audio stand-in that counts the nodes the ambience creates.
  const made = {}, oscillators = [];
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const node = kind => {
    made[kind] = (made[kind] || 0) + 1;
    const made_ = { gain: param(), frequency: param(), Q: param(), playbackRate: param(), type: "", buffer: null, loop: false,
      connect(to) { return to; }, start(at = 0) { this.started = at; }, stop(at = 0) { this.stopped = at; } };
    if (kind === "oscillator") oscillators.push(made_);
    return made_;
  };
  const ctx = { sampleRate: 8000, currentTime: 0, destination: node("destination"),
    createGain: () => node("gain"), createBiquadFilter: () => node("filter"), createOscillator: () => node("oscillator"),
    createBufferSource: () => node("source"), createConvolver: () => node("convolver"),
    createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n), copyToChannel() {} }),
    resume() {}, suspend() {} };
  const timers = [];
  const saved = { document: globalThis.document, setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval };
  globalThis.document = { hidden: false, addEventListener() {} };
  globalThis.setInterval = fn => timers.push(fn);
  globalThis.clearInterval = () => {};
  try {
    const ambience = createAmbience(ctx);
    ambience.play("aquarium");
    const tick = timers.at(-1), built = made.filter, bed = oscillators.length;
    for (let s = 0; s < 600; s += .25) { ctx.currentTime = s; tick(); }
    assert.equal(made.filter, built, "ten minutes of bubbles add no filters");
    assert.ok(made.oscillator > 200, "bubbles kept rising");
    // The bed drones on; every bubble after it is scheduled to stop after it starts, so none piles up.
    const bubbles = oscillators.slice(bed);
    assert.ok(bubbles.length > 200);
    for (const o of bubbles) assert.ok(o.stopped > o.started, `a bubble starting at ${o.started} stops at ${o.stopped}`);
  } finally {
    Object.assign(globalThis, saved);
  }
});

test("every space has a score of its own, made from its exhibit, and an empty room's costs nothing", async (t) => {
  const { createAmbience, spaceOf } = await import("../../assets/emergence/ambience.js");
  const { spaces, langton, lag, widening } = await import("../../assets/emergence/scores.js");
  const { bays } = await import("../../assets/emergence/bays.js");
  // The walk's numbers for its rooms, and the hall for anything else, as the dialog's data-space says them.
  assert.deepEqual(bays.map(bay => spaceOf(String(bay.room))), ["orbits","flight","grove","tide","pavilion","lattice","sorting"]);
  assert.deepEqual([spaceOf("6"),spaceOf("7"),spaceOf("-1"),spaceOf(undefined)], ["aquarium","garden","hall","hall"]);
  // The ant's road: after its wandering, the same eight phrases of thirteen steps, over and over, and not before.
  const ant = langton(), walked = Array.from({ length:60 }, () => ant.next().value.map(([right]) => right ? "R" : "L").join(""));
  for (let k = 30; k < 52; k++) assert.equal(walked[k], walked[k+8]);
  assert.equal(new Set(walked.slice(30,38)).size, 8);
  assert.ok(walked.slice(0,8).some((phrase, k) => phrase !== walked[k+8]), "it still wanders at first");
  // The bells: together at first, further apart with every beat, never by more than half of one.
  assert.ok(lag(0) < .002 && lag(20) < .012, "nobody hears the first lag");
  for (let k = 1; k < 104; k++) assert.ok(lag(k) >= lag(k-1) && lag(k) < .65);
  assert.ok(lag(60) > .3);
  // The harp: wider each turn, back to where it began every time.
  const reach = turn => Math.max(...widening(turn).map(Math.abs));
  assert.deepEqual([0,1,2,3,4,5].map(reach), [1,2,3,4,5,1]);
  for (let turn = 0; turn < 5; turn++) assert.ok(widening(turn)[0] === 0 && widening(turn).at(-1) === 0);

  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(v) { this.value = v; } });
  const node = kind => ({ kind, gain: param(), frequency: param(), Q: param(), playbackRate: param(), pan: param(), outs: new Set(),
    connect(to) { this.outs.add(to); to.from = (to.from || new Set()).add(this); return to; }, disconnect(to) { for (const out of to ? [to] : this.outs) { out.from.delete(this); this.outs.delete(out); } }, start(at) { this.at = at; }, stop() {} });
  const speakers = node("speakers"), sources = [];
  const source = kind => { const s = node(kind); sources.push(s); return s; };
  const ctx = { sampleRate: 4000, currentTime: 0, destination: speakers, createGain: () => node("gain"), createBiquadFilter: () => node("filter"), createStereoPanner: () => node("pan"),
    createOscillator: () => source("tone"), createBufferSource: () => source("buffer"), createConvolver: () => node("reverb"),
    createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n), copyToChannel() {} }), resume() {}, suspend() {} };
  // What still reaches the speakers.
  const heard = () => { const seen = new Set([speakers]); for (const n of seen) for (const from of n.from || []) seen.add(from); return new Set([...seen].filter(n => sources.includes(n))); };
  const saved = globalThis.document;
  globalThis.document = { hidden: false, addEventListener() {} };
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  try {
    const ambience = createAmbience(ctx), beds = [];
    for (const name of ["hall", ...spaces, "forecourt"]) {
      const before = sources.length;
      ambience.play(name);
      const own = sources.slice(before);
      assert.ok(own.length > 2, name+" has a bed of its own");
      beds.push(own);
      // A minute in the room: something plays, and every pitch and level is a number.
      for (let k = 0; k < 240; k++) { ctx.currentTime += .25; t.mock.timers.tick(250); }
      const played = sources.slice(before+own.length);
      assert.ok(played.length > 5, `${name} played ${played.length} notes in a minute`);
      for (const s of played) assert.ok(Number.isFinite(s.at) && Number.isFinite(s.playbackRate.value) && Number.isFinite(s.frequency.value), name);
      const live = heard();
      for (const [k, bed] of beds.entries()) assert.equal(bed.some(s => live.has(s)), k === beds.length-1, `${name}: only the room the visitor is in is still sounding`);
    }
    // Back through a door already used, nothing is built again.
    const built = sources.length;
    ambience.play("hall");
    assert.equal(sources.length, built);
    assert.ok(beds[0].some(s => heard().has(s)));
  } finally {
    t.mock.timers.reset();
    globalThis.document = saved;
  }
});

test("sounds have places: they grow as the visitor nears, cross over as they turn, and steps follow the floor", async () => {
  const { createAmbience } = await import("../../assets/emergence/ambience.js");
  const { falls, paving, immersed, airStones } = await import("../../assets/emergence/places.js");
  const { gardenPath } = await import("../../assets/emergence/garden.js");
  const { aquariumPath } = await import("../../assets/emergence/aquarium.js");
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(v) { this.value = v; } });
  const pans = [], sources = [], oscillators = [];
  const node = list => { const n = { gain: param(), frequency: param(), Q: param(), playbackRate: param(), pan: param(), loop: false,
    connect(to) { this.to = to; return to; }, start() { this.started = true; }, stop() { this.stopped = true; } }; list?.push(n); return n; };
  const gains = [];
  const ctx = { sampleRate: 4000, currentTime: 0, destination: node(), createGain: () => node(gains), createBiquadFilter: () => node(), createOscillator: () => node(oscillators),
    createBufferSource: () => node(sources), createConvolver: () => node(), createStereoPanner: () => node(pans),
    createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n), copyToChannel() {} }), resume() {}, suspend() {} };
  const saved = { document: globalThis.document, setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval };
  globalThis.document = { hidden: false, addEventListener() {} };
  globalThis.setInterval = () => 1;
  globalThis.clearInterval = () => {};
  try {
    const ambience = createAmbience(ctx), [x, y] = falls[0];
    ambience.stand(0, -4.4, 0, 7);
    ambience.play("garden");
    // The falls are the fifth place of the garden's list, after the four pools.
    const pan = pans[4], level = gains.find(g => g.to === pan);
    const far = level.gain.value;
    ambience.stand(x-1.5, y+2.2, 0, 7);
    assert.ok(level.gain.value > 8*far, "the falls are much louder beside them than at the door");
    ambience.stand(x-3, y, 0, 7);
    assert.ok(pan.pan.value > .5, "facing north, the falls lie to the right");
    ambience.stand(x-3, y, Math.PI, 7);
    assert.ok(pan.pan.value < -.5, "facing south, to the left");
    // Two metres of walking make two steps; a cut to another place makes none.
    const before = sources.length;
    for (let k = 0; k < 20; k++) ambience.stand(-6, 10+k*.1, 0, 7, 0, "wood");
    const walked = sources.length-before;
    assert.ok(walked >= 2 && walked <= 3, `${walked} steps in two metres`);
    ambience.stand(0, 0, 0, 7);
    assert.equal(sources.length-before, walked);
    assert.ok(sources.slice(before).every(s => s.stopped), "each step ends");
    // The spout knocks only in the garden, and only with the sound on.
    const notes = oscillators.length;
    ambience.cue("spout");
    assert.ok(oscillators.length > notes);
    ambience.stop();
    const quiet = oscillators.length;
    ambience.cue("spout");
    for (let k = 0; k < 20; k++) ambience.stand(-6, 10+k*.1, 0, 7, 0, "wood");
    assert.equal(oscillators.length, quiet, "nothing is made while the sound is off");
  } finally {
    Object.assign(globalThis, saved);
  }
  assert.deepEqual([paving(0,0), paving(6,12), paving(0,14), paving(0,21)], ["stone","wood","wood","stone"]);
  assert.ok(gardenPath(6,12) && gardenPath(0,14) && gardenPath(0,21));
  assert.equal(immersed(0,8), 1); assert.equal(immersed(0,3), 1); assert.equal(immersed(0,-4.4), 0); assert.equal(immersed(16,8), 0);
  for (const [x, y] of airStones) assert.equal(aquariumPath(x,y), false, "air stones lie in the tank");
});
test("Sound off suspends the context only after the latest stop's full 700 ms fade", async (t) => {
  const { createAmbience } = await import("../../assets/emergence/ambience.js");
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const node = () => ({ gain: param(), frequency: param(), Q: param(), playbackRate: param(), type: "", buffer: null, loop: false,
    connect(to) { return to; }, start() {}, stop() {} });
  const suspended = [];
  const ctx = { sampleRate: 8000, currentTime: 0, destination: node(),
    createGain: node, createBiquadFilter: node, createOscillator: node, createBufferSource: node, createConvolver: node,
    createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n), copyToChannel() {} }),
    resume() {}, suspend() { suspended.push(clock); } };
  const saved = globalThis.document;
  globalThis.document = { hidden: false, addEventListener() {} };
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  let clock = 0;
  const wait = ms => { clock += ms; t.mock.timers.tick(ms); };
  try {
    const ambience = createAmbience(ctx);
    ambience.play("aquarium");
    ambience.stop();
    wait(699);
    assert.deepEqual(suspended, [], "a single stop waits for its fade");
    wait(1);
    assert.deepEqual(suspended, [700]);
    // Stop, restart and stop again: the first stop's timer must neither suspend the replay nor cut the second fade short.
    suspended.length = 0; clock = 0;
    ambience.play("aquarium");
    ambience.stop();
    wait(300);
    ambience.play("garden");
    wait(100);
    ambience.stop();
    wait(699);
    assert.deepEqual(suspended, [], "the earlier stop's timer was cleared");
    wait(1);
    assert.deepEqual(suspended, [1100]);
    // Two stops in a row: the second fade gets its full 700 ms too.
    suspended.length = 0; clock = 0;
    ambience.play("aquarium");
    ambience.stop();
    wait(300);
    ambience.stop();
    wait(699);
    assert.deepEqual(suspended, [], "the first of two stops does not cut the second fade short");
    wait(1);
    assert.deepEqual(suspended, [1000]);
  } finally {
    t.mock.timers.reset();
    globalThis.document = saved;
  }
});

test("the whole of the hall's floor is one piece, with room to stand at every exhibit and at the guest book", async () => {
  const { bays, hallPath } = await import("../../assets/emergence/bays.js"), { lectern } = await import("../../assets/emergence/lectern.js"), { hallAdditions } = await import("../../assets/emergence/rooms.js");
  for (const { turn, stand } of [...bays, lectern]) assert.ok(hallPath(stand*Math.sin(turn), stand*Math.cos(turn)), `a visitor can stand at ${turn}`);
  // Spread out from the middle in steps of 10 cm. Nowhere a visitor could be put is out of reach.
  const key = (i, j) => i+","+j, seen = new Set([key(0, 0)]), edge = [[0, 0]];
  while (edge.length) {
    const [i, j] = edge.pop();
    for (const [a, b] of [[i+1, j], [i-1, j], [i, j+1], [i, j-1]]) if (!seen.has(key(a, b)) && hallPath(a/10, b/10)) { seen.add(key(a, b)); edge.push([a, b]); }
  }
  const lost = [];
  for (let i = -57; i <= 57; i++) for (let j = -57; j <= 57; j++) if (hallPath(i/10, j/10) && !seen.has(key(i, j))) lost.push([i/10, j/10]);
  assert.deepEqual(lost, []);
  // Nobody can walk into the lectern: none of it stands where a visitor can.
  const mesh = hallAdditions();
  for (let i = 0; i < mesh.length; i += 4) {
    const x = mesh[i]/1000, y = mesh[i+1]/1000;
    if (Math.hypot(x-lectern.x, y-lectern.y) < 1) assert.ok(!hallPath(x, y), `the lectern reaches the floor walked at ${x}, ${y}`);
  }
});

test("study tubes occupy a clear volume in the three sculpture rooms", async () => {
  const { interior } = await import("../../assets/emergence/rooms.js");
  // Exercise all corners of the normalized domain, even if a run misses them.
  const points = Array.from({length: 32}, (_,i) => [1,2,4].map(bit => i & bit ? .5 : -.5));
  for (const id of [0,2,4]) {
    const mesh = interior(id, () => [points]);
    const first = 3*36*4; // deck and two edge strips
    const end = first + (points.length-1)*24*4;
    for (let i=first; i<end; i+=4) {
      assert.ok(Math.abs(mesh[i])<1850 && mesh[i+1]>1700 && mesh[i+1]<3150);
      assert.ok(mesh[i+2]>800 && mesh[i+2]<3650);
    }
    for (let i=end; i<mesh.length; i+=12) {
      const outside = (axis, sign, limit) => [0,4,8].every(j => sign*mesh[i+j+axis]>limit);
      assert.ok(outside(0,1,1850) || outside(0,-1,1850) || outside(1,1,3150) ||
        outside(1,-1,-1700) || outside(2,1,3650) || outside(2,-1,-800),
        'architecture enters display in room ' + id + ' at ' + mesh.slice(i,i+4));
    }
  }
});

test("Tide hall resolves both wave fields up to the pier without crossing it, and closes the sea behind it", async () => {
  const { interior } = await import("../../assets/emergence/rooms.js");
  const mesh = interior(3);
  const ease=(a,b,v)=>{ const t=Math.min(1,Math.max(0,(v-a)/(b-a))); return t*t*(3-2*t); };
  let samples = 0;
  for (let i=0; i<mesh.length; i+=4) {
    if (mesh[i+3] !== 11) continue;
    const x=mesh[i]/1000, y=mesh[i+1]/1000;
    assert.ok(Math.abs(x)>=1.8399 || y>=5.25, "no water stands on the pier");
    const shelter=Math.exp(-x*x/4.8)*ease(3.6,5.4,y)*(1-ease(7,11.5,y));
    const height=.1-.36*shelter+(1-.8*shelter)*(.54*Math.sin(2*x+.7*y)+.24*Math.cos(3*y+x)+.38*Math.sin(x-y));
    assert.ok(Math.abs(mesh[i+2]/1000-height)<.0001);
    samples++;
  }
  assert.equal(samples,(2*98*90+28*37)*6);
});

test("the boat in the Tide hall lies in the water, clear of the pier's end", async () => {
  const { interior } = await import("../../assets/emergence/rooms.js");
  const { berth, acts } = await import("../../assets/emergence/exhibits.js");
  const mesh = interior(3), boat = [], pier = [];
  for (let i=0; i<mesh.length; i+=4) {
    const p=[mesh[i]/1000,mesh[i+1]/1000,mesh[i+2]/1000];
    // The boat's vertices carry phase .5 and are meshed about y = 5; the shader floats them at the berth.
    if (Math.abs(mesh[i+3]%1-.5)<1e-6) boat.push([p[0],p[1]-5+berth,p[2]]);
    else if (Math.floor(mesh[i+3])===12 && Math.abs(p[0])<1.8) pier.push(p[1]);
  }
  assert.ok(boat.length>6000, "a planked hull, not a stack of boxes");
  assert.ok(Math.min(...boat.map(p=>p[1]))-Math.max(...pier)>.8, "open water between the pier and the boat");
  assert.ok(Math.min(...boat.map(p=>p[2]))<.75 && Math.max(...boat.map(p=>p[2]))>3.5, "a keel below the waterline and a mast above it");
  assert.equal(acts[3].at[1], berth, "a tap on the boat finds it");
});

test("the koi keep to their pond, swim smoothly and come when they are fed", async () => {
  const { life, feeding, crowd, visitors, piers, feedingLasts } = await import("../../assets/emergence/pond.js");
  const { pond, pondField, pondBed, pads, gardenPath } = await import("../../assets/emergence/garden.js");
  const koi = visitors[0][2], step = 1/30, out = new Float32Array(crowd*8);
  assert.deepEqual([...life(3,null)],[...life(3,null)], "the same moment always looks the same");
  const swim = (from,to,feed) => {
    let before;
    for (let t=from;t<to;t+=step) {
      life(t,feed(t),out);
      assert.ok(out.every(Number.isFinite));
      for (let i=0;i<koi;i++) {
        const [x,y,z] = out.subarray(i*8,i*8+3);
        assert.ok(pondField(x,y)<.8, `fish ${i} leaves the water at t=${t.toFixed(2)}`);
        assert.ok(z<pond.level-.08 && z>pondBed(x,y)+.1, `fish ${i} breaks the surface or the floor`);
        if (before) assert.ok(Math.hypot(x-before[i*8],y-before[i*8+1],z-before[i*8+2])<2.6*step, `fish ${i} jumps at t=${t.toFixed(2)}`);
      }
      before = out.slice();
    }
  };
  swim(0,30,() => null);
  // Undisturbed loops never pass through a pier, and most fish are out in the open.
  let open = 0, seen = 0;
  for (let t=0;t<900;t+=.4) {
    life(t,null,out);
    for (let i=0;i<koi;i++) {
      const x = out[i*8], y = out[i*8+1];
      assert.ok(piers.every(([u,v]) => Math.hypot(x-u,y-v)>.25), `fish ${i} meets a pier at t=${t.toFixed(1)}`);
      seen++;
      if (!gardenPath(x,y)) open++;
    }
  }
  assert.ok(open/seen>.65, `only ${open/seen} of the koi are clear of the bridge`);
  // A second handful while the first is still in the water does not make any fish jump.
  const first = feeding(3.4,14.6,40), second = feeding(-3,15,46,first), third = feeding(3,12,52,second);
  swim(38,82,t => t<40 ? null : t<46 ? first : t<52 ? second : third);
  life(46,first,out);
  const near = Array.from({length:koi},(_,i) => Math.hypot(out[i*8]-first.x,out[i*8+1]-first.y)).filter(d => d<1.2).length;
  assert.ok(near>=12, `only ${near} fish came to the food`);
  life(40+feedingLasts,first,out);
  assert.deepEqual([...out.subarray(0,koi*8)],[...life(40+feedingLasts,null).subarray(0,koi*8)], "every fish goes back to its own way");
  // Food thrown at a lily pad, a bank or the bridge lands in clear water.
  for (const [x,y] of [[-3.05,12.2],[-3.75,13.15],[9,30],[0,14.4],[-4.6,14.4],[2.75,18.05]]) {
    const feed = feeding(x,y,0);
    assert.ok(pondField(feed.x,feed.y)<.45);
    assert.ok(pads.every(([u,v,r]) => Math.hypot(feed.x-u,feed.y-v)>r+.5), `food at ${x}, ${y} lands on a pad`);
  }
});
test("the garden crossings join all three paths without letting visitors enter the ponds", async () => {
  const { gardenPath, gardenCrossings, interior } = await import("../../assets/emergence/rooms.js");
  for (const y of gardenCrossings)
    for (let i=-60;i<=60;i++) assert.ok(gardenPath(i/10,y));
  for (const x of [-6,0,6])
    for (let i=-45;i<=75;i++) assert.ok(gardenPath(x,i/10));
  for (const x of [-3.35,3.35])
    for (const y of [-1.5,4.5]) assert.ok(!gardenPath(x,y));
  for (const [x,y] of [[0,22.7],[1,-6],[-1,-6],[0,-8.7],[7.1,1.5],[-7.1,1.5]]) assert.ok(!gardenPath(x,y));
  // South of the walk there is the doorway's passage, and nothing else.
  const { inPassage } = await import("../../assets/emergence/threshold.js");
  // The walk's chart draws the paths from these bounds, so it shows exactly where a visitor can stand.
  const { gardenChart } = await import("../../assets/emergence/rooms.js");
  const rects = gardenChart();
  const charted = (x,y) => rects.some(([u,v,w,h]) => Math.abs(x-u)<w/2 && Math.abs(y-v)<h/2);
  // Sample the whole garden and beyond on a grid offset from every edge, including the shore walk at y=8.3.
  // The pavilion's two front posts stand on the terrace and a stone of the cascade juts over the shore path: a visitor
  // goes round them, and nowhere else is barred.
  const post = (x,y) => Math.hypot(Math.abs(x)-1.95,y-20.7)<=.4 || Math.hypot(x-4.9,y-19.1)<=.4;
  for (let x=-7.53; x<7.6; x+=.05) for (let y=-9.53; y<23.6; y+=.05)
    assert.equal(charted(x,y) && !post(x,y) || inPassage(7,x,y), gardenPath(x,y), `x=${x.toFixed(2)} y=${y.toFixed(2)}`);
  assert.ok(!gardenPath(1.95,20.7) && !gardenPath(-1.95,20.7));
  assert.ok(!charted(3,8.3) && !gardenPath(3,8.3));
  // From the entrance a visitor can walk the bridge, the terrace and both wisteria tunnels round again.
  for (let y=-5.8;y<22.5;y+=.05) assert.ok(gardenPath(0,y), "the middle walk breaks at y="+y.toFixed(2));
  for (const x of [-6,6]) for (let y=-5.8;y<22.5;y+=.05) assert.ok(gardenPath(x,y));
  for (let x=-6.9;x<7;x+=.05) assert.ok(gardenPath(x,21.3));
  assert.ok(!gardenPath(4.9,0) && gardenPath(1.5,0) && gardenPath(5.5,0));
  const mesh=interior(7);
  assert.equal(mesh.length%12,0);
  assert.ok(mesh.every(Number.isFinite));
});

// The highest surface over each 25 mm of a room's floor, up to 1.5 m so that a plinth hides what it stands on, and the
// next one below it if that is another material and just as level. Petals, leaves and pebbles are too small to count.
function floorOf(mesh, [left,right,south,north], moving) {
  const cell = .025, wide = Math.round((right-left)/cell), deep = Math.round((north-south)/cell), found = Array.from({length:wide*deep}, () => []);
  for (let i=0; i<mesh.solid; i+=3) {
    const [a,b,c] = [0,1,2].map(k => [0,1,2,3].map(j => mesh[(i+k)*4+j]/(j<3 ? 1000 : 1))), heights = [a[2],b[2],c[2]];
    const area = (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]), material = Math.floor(a[3]);
    if (Math.abs(area)<.03 || Math.max(...heights)>1.5 || Math.min(...heights)<-1.6 || material===6 || moving && a[3]%1) continue;
    const range = (axis, low, count) => [Math.max(0,Math.floor((Math.min(a[axis],b[axis],c[axis])-low)/cell)), Math.min(count-1,Math.ceil((Math.max(a[axis],b[axis],c[axis])-low)/cell))];
    const [x0,x1] = range(0,left,wide), [y0,y1] = range(1,south,deep);
    for (let y=y0; y<=y1; y++) for (let x=x0; x<=x1; x++) {
      const u = left+(x+.5)*cell, v = south+(y+.5)*cell, part = (p,q) => ((q[0]-p[0])*(v-p[1])-(q[1]-p[1])*(u-p[0]))/area;
      const [k,l,m] = [part(b,c),part(c,a),part(a,b)];
      if (k>=0 && l>=0 && m>=0) found[y*wide+x].push([k*a[2]+l*b[2]+m*c[2],material,Math.max(...heights)-Math.min(...heights) < .02]);
    }
  }
  return found.map((stack,i) => {
    const [top,...rest] = stack.sort((p,q) => q[0]-p[0]);
    return { x:left+(i%wide+.5)*cell, y:south+(Math.floor(i/wide)+.5)*cell, top, under:rest.find(([,m]) => m!==top[1]) };
  });
}

test("no floor has a gap where the garden shows the sky, and no two floors lie at one height", async () => {
  const { interior } = await import("../../assets/emergence/rooms.js");
  const at = ({ x, y }) => x.toFixed(2)+", "+y.toFixed(2);
  const line = () => [Array.from({length:400}, (_,k) => [.4*Math.sin(k*.1),.4*Math.cos(k*.13),.3*Math.sin(k*.07)])];
  const plans = { 6:[-6.4,17.2,-5.9,21.4], 7:[-7,7,-5.8,22.6], 8:[-6.4,8,-6,23] };
  for (let room=0; room<9; room++) {
    const floor = floorOf(interior(room,line),plans[room] ?? [-3.8,3.8,-6,6.8],room===7);
    if (room===7) assert.deepEqual(floor.filter(spot => !spot.top).slice(0,3).map(at),[]);
    // Under a hundredth of a square metre in all is corners and joints, not a floor.
    const clash = floor.filter(({ top, under }) => under && top[2] && under[2] && top[0]<.4 && top[0]-under[0]<4e-4);
    assert.ok(clash.length<16, "room "+room+": "+clash.length+" spots, the first at "+clash.slice(0,3).map(at).join("; "));
  }
});

test("every room is built from finite points, and only the garden's pond is set apart", async () => {
  const { interior, meshed, spaces } = await import("../../assets/emergence/rooms.js"), { upperModel } = await import("../../assets/emergence/upper.js");
  const runs = emergence.studies.map((s) => s.seeds.map((seed) => emergence.integrate(s, seed)));
  const line = i => runs[i].map(run => run.map((_,k) => [.4*Math.sin(k*.01),.4*Math.cos(k*.013),.3*Math.sin(k*.007)]));
  for (let room=0; room<spaces.length; room++) {
    // The wave room is worked out along each line of sight and has no mesh. The planetarium, the hall of mirrors and the lower level have
    // passes of their own, and
    // the gallery stands in the hall's own model.
    if (["Wave room","Planetarium","Hall of mirrors","The lower level"].includes(spaces[room][0])) continue;
    if (spaces[room][0]==="Museum of Emergence") {
      const { at, normal, index, count } = (await import("../../assets/emergence/portico.js")).entranceModel();
      assert.ok(count > 100000 && at.length === 3*count && normal.length === 3*count && at.every(Number.isFinite) && index.every(k => k < count), "the entrance has a point that is nowhere");
      continue;
    }
    if (spaces[room][0]==="The gallery") {
      const upstairs = meshed(upperModel);
      assert.ok(upstairs.length > 12000 && upstairs.length%12 === 0 && upstairs.every(Number.isFinite), "the gallery has a point that is nowhere");
      continue;
    }
    const mesh = interior(room,line);
    assert.equal(mesh.length%12,0);
    assert.ok(mesh.every(Number.isFinite), "room "+room+" has a point that is nowhere");
    assert.equal(mesh.solid < mesh.length/4, room===7);
  }
});

test("no lantern, beam, post or raceme in the garden is where a visitor's head passes", async () => {
  const { interior, gardenPath } = await import("../../assets/emergence/rooms.js");
  // Leaves may brush past; timber, lacquer, bronze, stone and paper may not, and the wisteria hangs above the eyes.
  // Points are in thousandths.
  const mesh = interior(7), hard = new Set([0,1,2,3,12,19,26]), wisteria = new Set([17,18,20]), struck = new Set();
  for (let t=0; t<mesh.length; t+=12) {
    const kind = Math.floor(mesh[t+3]), top = hard.has(kind) ? 2.1 : wisteria.has(kind) ? 1.7 : 0;
    if (!top) continue;
    for (let a=0; a<=6; a++) for (let b=0; b<=6-a; b++) {
      const [x,y,z] = [0,1,2].map(i => (mesh[t+i]*a+mesh[t+4+i]*b+mesh[t+8+i]*(6-a-b))/6000);
      if (z>1.35 && z<top && gardenPath(x,y)) struck.add(mesh[t+3]+" at "+x.toFixed(1)+", "+y.toFixed(1)+", "+z.toFixed(1));
    }
  }
  assert.deepEqual([...struck],[]);
});

test("each room's door is where a visitor sees it, and only from in front", async () => {
  const { door, throughDoor } = await import("../../assets/emergence/landmarks.js");
  for (const room of [0,3,6,7]) {
    const y = -2, far = y-door.at(room);
    assert.ok(throughDoor(room,0,y,0,-1,0), "straight ahead at eye height");
    assert.ok(throughDoor(room,0,y,0,-1,(door.spring+door.half-1.85)/far), "just under the crown");
    assert.ok(!throughDoor(room,0,y,0,-1,(door.spring+door.half-1.75)/far), "over the crown");
    assert.ok(!throughDoor(room,0,y,(door.half+.05)/far,-1,0), "beside the opening");
    assert.ok(!throughDoor(room,0,y,0,-1,-1.85/far), "the floor in front of it");
    assert.ok(!throughDoor(room,0,y,0,1,0), "facing the exhibit");
    // Someone sitting down looks from lower: the crown is higher above them and the floor nearer.
    assert.ok(throughDoor(room,0,y,0,-1,(door.spring+door.half-.88)/far,.83), "just under the crown, from a seat");
    assert.ok(!throughDoor(room,0,y,0,-1,-.88/far,.83), "the floor in front of it, from a seat");
  }
});

test("airliners leave and land on the Flight deck's runways without a jump, and each is seen away into the stars", async () => {
  const { fleet, clocks, turnaround, touchdown, liftoff, runways, level, movers } = await import("../../assets/emergence/airport.js");
  const poses = time => { const f = fleet(time); return Array.from({ length:movers }, (_, k) => { const [x, y, z, size, yaw, climb, bank, seen] = f.slice(8*k, 8*k+8); return { x, y, z, size, yaw, climb, bank, seen }; }); };
  const step = .05, eye = [0, -2, 1.8];
  let before = poses(0), highest = 0;
  for (let time=step; time<1224; time+=step) {
    const now = poses(time);
    now.forEach((p, k) => {
      const q = before[k], u = clocks(time)[k];
      // It may only be put back at the start of its round while its lights are out.
      if (p.seen>.01 && q.seen>.01) assert.ok(Math.hypot(p.x-q.x, p.y-q.y, p.z-q.z) < 11*step, `aircraft ${k} jumps at ${time.toFixed(2)}`);
      if (p.seen>.01 && q.seen>.01) assert.ok(Math.abs(Math.sin((p.yaw-q.yaw)/2)) < .05, `aircraft ${k} spins at ${time.toFixed(2)}`);
      // The sky is a box: nothing may leave it, wings and all.
      assert.ok(Math.abs(p.x)+2.7*p.size < 29+2.7 && Math.abs(p.x) < 29 && p.y > -20 && p.y < 38 && p.z < 30 && p.z > level-1e-6, `aircraft ${k} is at ${[p.x,p.y,p.z].map(v => v.toFixed(1))}`);
      if (k===0 && u<liftoff) assert.ok(Math.abs(p.z-level) < .006, "its wheels stay down until it lifts off");
      if (k===1 && u>touchdown) assert.ok(Math.abs(p.z-level) < 1e-6, "its wheels stay down once they have touched");
    });
    before = now;
  }
  // The moment of leaving the ground is on the runway to the west, and of touching down on the one to the east.
  const start = turnaround-clocks(0)[0], off = poses(start+liftoff)[0], down = poses(turnaround-clocks(0)[1]+touchdown)[1];
  assert.ok(Math.abs(off.x-runways.west.x) < .1 && off.y > runways.west.from && off.y < runways.west.to-8);
  assert.ok(Math.abs(down.x-runways.east.x) < 1 && down.y < runways.east.to);
  // Going away it only rises, only shrinks, and shows its tail the whole time.
  let last = off;
  for (let u=liftoff+2; u<60; u+=1) {
    const p = poses(start+u)[0], rise = q => (q.z-eye[2])/Math.hypot(q.x-eye[0], q.y-eye[1]);
    assert.ok(rise(p) > rise(last) && p.size <= last.size+1e-9, `still climbing away after ${u} s`);
    const away = [p.x-eye[0], p.y-eye[1]], nose = [Math.sin(p.yaw), Math.cos(p.yaw)];
    if (u>liftoff+4) assert.ok((away[0]*nose[0]+away[1]*nose[1])/Math.hypot(...away) > .8, "a visitor sees it from behind");
    assert.ok(p.seen === 1);
    last = p; highest = rise(p);
  }
  assert.ok(highest > .3, "it ends well above the ridge");
});
test("what is heard on the Flight deck is what is seen: engines before a roll, and before the wheels touch", async () => {
  const { heard, clocks, turnaround, touchdown, liftoff } = await import("../../assets/emergence/airport.js");
  let before = heard(0), rolls = 0, lands = 0;
  for (let time=.1; time<turnaround*3; time+=.1) {
    const now = heard(time), [leaving, coming] = clocks(time);
    if (now[0][1]>before[0][1]) { rolls++; assert.ok(leaving > liftoff-13 && leaving < liftoff-8, `the engines open up at ${leaving}`); }
    if (now[1][1]>before[1][1]) { lands++; assert.ok(coming > touchdown-9 && coming < touchdown-5, `it is heard coming at ${coming}`); }
    before = now;
  }
  assert.deepEqual([rolls, lands], [3, 3]);
  // The sound of the room answers to the same names.
  assert.deepEqual(heard(0).map(([name]) => name), ["roll", "land"]);
  const score = require("node:fs").readFileSync("assets/emergence/scores.js", "utf8");
  for (const [name] of heard(0)) assert.ok(score.includes(`cue:"${name}"`), name);
});
test("the airfield fits under its sky, its aircraft stand clear of each other, and no light of it flashes", async () => {
  const { gates, masts, terminal, hangars, runways, taxiway, lamps, manner, level, movers, tags } = await import("../../assets/emergence/airport.js");
  const { interior, landmarks } = { ...await import("../../assets/emergence/rooms.js"), landmarks:(await import("../../assets/emergence/landmarks.js")).pivots };
  const mesh = interior(1, null, []);
  for (let i=0; i<mesh.length; i+=4) {
    const [x, y, z, m] = [mesh[i]/1000, mesh[i+1]/1000, mesh[i+2]/1000, mesh[i+3]];
    if ((m|0)===6 || tags.includes(m%1)) continue;
    assert.ok(Math.abs(x)<29 && y>-20 && y<38 && z>level-1 && z<30, `${[x,y,z]} of material ${m}`);
  }
  // The outline of an aircraft: nose, tail, and the ends of its wings; checked against the others along both.
  const outline = ({ x, y, turn }) => { const out = [], c = Math.cos(turn), s = Math.sin(turn), at = (u, v) => out.push([x+u*c+v*s, y-u*s+v*c]);
    for (let k=0; k<=20; k++) at(0, 2.8-5.6*k/20); for (let k=0; k<=20; k++) for (const e of [-1,1]) at(e*2.64*k/20, .3-1.15*k/20); return out; };
  const near = (a, b) => Math.min(...a.map(([x,y]) => Math.min(...b.map(([u,v]) => Math.hypot(x-u, y-v)))));
  gates.forEach((g, i) => {
    for (const h of gates.slice(i+1)) assert.ok(near(outline(g), outline(h)) > .25, `the aircraft at ${[g.x,g.y]} and ${[h.x,h.y]} are clear of each other`);
    assert.ok(near(outline(g), masts) > .2, `no mast stands in the wing at ${[g.x,g.y]}`);
    assert.ok(near(outline(g), [landmarks[1]]) > .95, "the tower stands clear");
    assert.ok(outline(g).every(([x,y]) => Math.abs(x) > 4.6 && Math.abs(x) < taxiway.x-taxiway.half && y < terminal.y-terminal.deep), "it is on the apron");
  });
  for (const { x, half } of Object.values(runways)) assert.ok(Math.abs(x)-half > taxiway.x+taxiway.half && Math.abs(x)+half < Math.abs(hangars[0].x)-3.4);
  const all = lamps();
  assert.ok(all.length > 300 && all.length < 900, `${all.length} lights`);
  assert.ok(all.every(l => l.length===10 && l.every(Number.isFinite) && Object.values(manner).includes(l[7]) && l[9]>=-1 && l[9]<movers));
  // Every aircraft carries red to port, green to starboard, white behind, and a red light on its fin.
  for (let k=0; k<movers; k++) {
    const own = all.filter(l => l[9]===k), one = (how, test) => own.filter(l => l[7]===how && test(l)).length;
    assert.equal(one(manner.steady, l => l[0]<0 && l[4]>.9 && l[5]<.3), 1); assert.equal(one(manner.steady, l => l[0]>0 && l[5]>.9 && l[4]<.3), 1);
    assert.equal(one(manner.astern, l => l[1]<-2.7), 1); assert.equal(one(manner.fin, l => l[2]>1.5 && l[4]>.9), 1);
  }
  // Three flashes a second is where flashing can do harm. Nothing here comes round even once a second.
  const { lightsSources } = await import("../../assets/emergence/lights.js");
  const beats = [...lightsSources.join("\n").matchAll(/clockTime\*(\d*\.\d+)/g)].map(m => +m[1]);
  assert.ok(beats.length >= 4 && Math.max(...beats) < 1, `${beats}`);
});
test("the sorting hall holds one pigeonhole for each document the case study counts", async () => {
  const { kinds, wall, post, hole, letters, posted, sorting, mailroomPath, desk } = await import("../../assets/emergence/mailroom.js");
  const page = readFileSync(path.join(ROOT, "projects/digital-mailroom/appendix.qmd"), "utf8").replace(/,/g, "");
  const total = kinds.reduce((sum, [, n]) => sum+n, 0);
  assert.equal(total, 3302);
  assert.equal(wall.columns*wall.rows, total);
  for (const [kind, n] of kinds) assert.match(page, new RegExp("\\b"+n+"\\b"), kind+" is not "+n+" in the appendix");
  // A letter goes to a hole of its own kind: the wall is filled column by column, kind after kind.
  post.forEach((kind, k) => {
    if (kind > 4) return assert.equal(hole(k), null);
    const n = hole(k)[0]*wall.rows+hole(k)[1], from = kinds.slice(0, kind).reduce((sum, v) => sum+v[1], 0);
    assert.ok(n >= from && n < from+kinds[kind][1], `letter ${k} lies in another kind's block`);
  });
  // Whatever the moment, every letter is somewhere inside the hall, moves without a jump and never turns inside out.
  const rows = (time, since) => { const at = letters(time, since); return post.map((_, k) => at.subarray(8*k, 8*k+8)); };
  for (const since of [-1, 0]) {
    let before = null;
    for (let t = 0; t < (since < 0 ? 70 : sorting.lasts); t += .02) {
      const now = rows(t, since < 0 ? -1 : t);
      now.forEach((l, k) => {
        assert.ok(l.every(Number.isFinite), `letter ${k} at ${t}`);
        if (l[6] > 0) assert.ok(l[2] > .8 && l[2] < 9.6 && Math.hypot(l[0], l[1]-wall.y) < wall.r, `letter ${k} leaves the hall at ${t}`);
        if (before && l[6] > 0 && before[k][6] > 0) assert.ok(Math.hypot(...[0, 1, 2].map(c => l[c]-before[k][c])) < .35, `letter ${k} jumps at ${t}`);
      });
      before = now;
    }
  }
  // A round leaves nothing of its own behind, and exactly one of its letters is laid on the desk.
  assert.deepEqual([...letters(3, sorting.lasts)], [...letters(3, -1)]);
  const landed = rows(3, sorting.person+1.8).filter(l => l[6] > 0 && Math.abs(l[0]-desk[0]) < .5 && Math.abs(l[1]-desk[1]) < .4 && l[2] < 1);
  assert.equal(landed.length, 1);
  assert.ok(posted(0, 8).some(v => v > 0), "a hole lights as its letter goes in");
  // A visitor can go round the tree and along the wall, but not through the tree, the desk or the wall.
  for (const [x, y] of [[0, -4.4], [-1.7, 1.4], [0, 3.4], [0, 7.2], [-5.8, 1.4], [5.8, 3]]) assert.ok(mailroomPath(x, y), `${x}, ${y}`);
  for (const [x, y] of [[0, 1.4], desk, [0, 7.8], [-6.4, -3], [1, -6], [-1, -6], [0, -8.7]]) assert.ok(!mailroomPath(x, y), `${x}, ${y}`);
});

test("the hall's seven exhibits are met in order, and each is stood before from open floor", async () => {
  const { bays, tour, swing, isGallery } = await import("../../assets/emergence/bays.js");
  const { spaces } = await import("../../assets/emergence/rooms.js");
  const { constellations } = await import("../../assets/emergence/ceiling.js");
  assert.deepEqual(tour, [0, 1, 2, 3, 4, 6, 5]);
  assert.deepEqual(bays.map(b => b.room), [0, 1, 2, 3, 4, 5, 8]);
  assert.ok(bays.every(b => spaces[b.room] && !isGallery(b.room)));
  // One step round is always the short way, and seven of them come back to the start.
  const steps = tour.map((i, k) => swing(i, tour[(k+1)%tour.length]));
  assert.ok(steps.every(a => a > 0 && a < Math.PI/3+.01), steps.join(" "));
  assert.ok(Math.abs(steps.reduce((a, b) => a+b)-2*Math.PI) < 1e-9);
  for (const { turn, stand } of bays) {
    const x = stand*Math.sin(turn), y = stand*Math.cos(turn);
    assert.ok(bays.every(b => Math.hypot(b.x-x, b.y-y) >= b.clear), `the spot at ${turn} is inside a plinth`);
  }
  // The ceiling has a figure straight over every exhibit.
  for (const { turn } of bays) assert.ok(constellations.some(c => c.name && Math.abs(c.turn-turn) < 1e-6), `nothing over ${turn}`);
});

test("the fireflies fall into step and out again, one frog calls at a time, and nobody stands in a flower bed", async () => {
  const { swarm, chorus, beat, croaks, puff, caller } = await import("../../assets/emergence/fauna.js");
  const { life, visitors, crowd } = await import("../../assets/emergence/pond.js");
  const { pondField, pads, gardenPath } = await import("../../assets/emergence/garden.js");
  // Kuramoto's measure of agreement: 1 when all flash together, near 0 when each keeps its own time.
  const together = t => {
    let u = 0, v = 0;
    for (let i=0; i<swarm; i++) { const a = beat(i,t)*2*Math.PI; u += Math.cos(a); v += Math.sin(a); }
    return Math.hypot(u,v)/swarm;
  };
  let low = 1, high = 0;
  for (let t=0; t<chorus; t+=.5) { low = Math.min(low,together(t)); high = Math.max(high,together(t)); }
  assert.ok(low<.35 && high>.9, `agreement runs from ${low.toFixed(2)} to ${high.toFixed(2)}`);
  let calls = 0;
  for (let t=0; t<400; t+=.05) {
    // One throat may still be going down as the next fills, but two are never full together.
    const blown = [0,1,2].filter(i => puff(i,t)>.6);
    assert.ok(blown.length<2, "two frogs call at once at t="+t.toFixed(2));
    calls += blown.length;
  }
  assert.ok(calls>20, "the frogs are heard");
  assert.ok([1,2,3].every(n => caller(n)>=0 && caller(n)<3) && croaks(400)>croaks(0));
  const first = name => visitors.slice(0,visitors.findIndex(v => v[0]===name)).reduce((n,v) => n+v[2],0);
  const at = life(20,null), frogs = first("Japanese tree frogs");
  assert.equal(at.length,crowd*8);
  for (let i=0; i<3; i++) {
    const [x,y] = at.subarray((frogs+i)*8), [u,v,r] = pads[i];
    assert.ok(Math.hypot(x-u,y-v)<r*.8, `frog ${i} sits on its pad`);
  }
  const [px,py] = at.subarray(first("Peacock")*8);
  assert.ok(pondField(px,py)>1 && !gardenPath(px,py), "the peacock keeps to the bank, off the path");
});

test("the UHD buffer never exceeds its pixel budget after rounding", async () => {
  const { bufferSize } = await import("../../assets/emergence/walk.js");
  for (const [cw, ch] of [[1600, 1000], [1920, 1080], [1280, 800], [1366, 1024], [375, 812]]) {
    const factor = Math.min(3840/Math.max(cw, ch), Math.sqrt(8294400/(cw*ch)));
    const [w, h] = bufferSize(cw, ch, factor);
    assert.ok(w*h <= 8294400, `${cw}×${ch} gives ${w}×${h}`);
    assert.ok(w >= Math.floor(cw*factor) && h >= Math.floor(ch*factor), `${cw}×${ch} keeps full size`);
  }
  assert.deepEqual(bufferSize(1920, 1080, 2), [3840, 2160]);
  // 1600×1000 rounded up to 3643×2277 (8,295,111 pixels) before the fix.
  assert.deepEqual(bufferSize(1600, 1000, Math.sqrt(8294400/1.6e6)), [3642, 2276]);
});

test("walls hide the animals behind them, and glass does not", async () => {
  const { throughGlass } = await import("../../assets/emergence/walk.js");
  const { aquarium, firsts, swimmers } = await import("../../assets/emergence/reef.js");
  const poses = aquarium(0), share = (from, to = swimmers) => {
    let seen = 0;
    for (let i = 0; i < to; i++) seen += throughGlass(from, poses[i*8], poses[i*8+1], poses[i*8+2]);
    return seen/to;
  };
  // From the entrance, under the dome and in either gallery, most of the tank is in view through the glass.
  for (const [place, x, y] of [["entrance",0,-4.4],["dome",0,8],["far gallery",0,17.6],["east gallery",16,8]])
    assert.ok(share({ x, y }) > .8, `${share({ x, y })} of the tank from the ${place}`);
  // From the passages, which have no window on the tank, next to none.
  for (const y of [-4.6, 20.4]) assert.ok(share({ x:10.2, y }) < .1, "the passage hides the tank");
  const entrance = { x:0, y:-4.4 };
  // Beside the south window, below its sill, and through the wall beyond its end.
  assert.equal(throughGlass(entrance, 0, 3, -2), false);
  assert.equal(throughGlass({ x:5.5, y:-5.5 }, 12.5, 3, 2), false);
  assert.equal(throughGlass(entrance, 0, -5, 1.8), true, "nothing stands between points of one room");
  // Each small tank shows itself to its own passage only.
  const dragon = [...poses.slice(firsts[12]*8, firsts[12]*8+3)], nautilus = [...poses.slice(firsts[13]*8, firsts[13]*8+3)];
  assert.equal(throughGlass({ x:10.2, y:-4.6 }, ...dragon), true);
  assert.equal(throughGlass({ x:10.2, y:20.4 }, ...dragon), false);
  assert.equal(throughGlass({ x:10.2, y:20.4 }, ...nautilus), true);
  assert.equal(throughGlass({ x:0, y:8 }, ...nautilus), false);
});

test("Auto holds a steady resolution, sheds sustained load and resets on rotation", async () => {
  const {frameBudget} = await import("../../assets/emergence/walk.js");
  for (const room of [6,7]) {
    const budget=frameBudget();
    const sample=dt=>budget.sample(room,375,812,2,true,true,dt);
    for (let i=0;i<120;i++) assert.equal(sample(i===8 ? .08 : 1/60),1624);
    for (let i=0;i<4;i++) sample(.075);
    const reduced=sample(1/60);
    assert.ok(reduced<1624);
    assert.equal(budget.light,room===6);
    for (let i=0;i<60;i++) assert.equal(sample(1/60),reduced);
    assert.equal(budget.sample(room,812,375,2,true,true,0),1624);
    assert.equal(budget.light,false);
    assert.equal(budget.sample(room,812,375,2,false,true,.1),3840);
  }
});

test("camera culling keeps every potentially visible triangle in the living rooms", async () => {
  const {interior}=await import("../../assets/emergence/rooms.js");
  const {roomChunks,visibleRanges}=await import("../../assets/emergence/walk.js");
  for (const room of [6,7]) {
    const mesh=interior(room), chunks=roomChunks(mesh);
    let submitted=0;
    for (let i=0;i<16;i++) {
      const angle=i*Math.PI/8, s=Math.sin(angle), c=Math.cos(angle);
      const x=i%2?5.5:0, y=room===7 && i%3===0?1.5:-4.4, scale=i%2?.72:1.24;
      const seen=new Uint8Array(mesh.length/12);
      visibleRanges(chunks,x,y,angle,scale,(start,n)=>{
        assert.equal(start%3,0);
        assert.equal(n%3,0);
        seen.fill(1,start/3,(start+n)/3);
        submitted+=n;
      });
      for(let j=0;j<mesh.length;j+=12) {
        if(seen[j/12]) continue;
        let left=true,right=true;
        for(let k=j;k<j+12;k+=4) {
          const u=mesh[k]/1000-x,v=mesh[k+1]/1000-y;
          const depth=u*s+v*c, side=scale*(u*c-v*s);
          left &&= side < -depth;
          right &&= side > depth;
        }
        assert.ok(left || right);
      }
    }
    assert.ok(submitted < 16*mesh.length/4);
  }
});

test("sorting a room into parts and sharing its corners keeps every triangle", async () => {
  const { interior } = await import(path.join(ROOT, "assets/emergence/rooms.js"));
  const { inParts, partOf, welded } = await import(path.join(ROOT, "assets/emergence/walk.js"));
  for (const room of [3, 7]) {
    const list = interior(room), { mesh, ends } = inParts(list, room), { vertices, index } = welded(mesh);
    assert.equal(mesh.length, list.length);
    assert.equal(ends[2], list.length / 4);
    assert.ok(vertices.length < mesh.length * .6, "corners are shared");
    let part = 0;
    for (let i = 0; i < index.length; i++) {
      while (i >= ends[part]) part++;
      for (let c = 0; c < 4; c++) if (vertices[4*index[i]+c] !== mesh[4*i+c]) assert.fail(`corner ${i} moved`);
      if (partOf(mesh[4*i+3], room) !== part) assert.fail(`corner ${i} is in part ${part}`);
    }
    // The same triangles, in any order.
    const key = data => { const sums = [0,0,0,0]; for (let i = 0; i < data.length; i++) sums[i%4] += Math.fround(data[i]); return sums.map(v => v.toFixed(2)); };
    assert.deepEqual(key(mesh), key(list));
  }
});

test("a device that stalls on every short tap drops the glow, and one hitch does not", async () => {
  const { frameBudget } = await import("../../assets/emergence/walk.js");
  const tap = (budget, ...frames) => {
    for (const dt of frames) budget.sample(7, 375, 812, 2, true, true, dt);
    budget.sample(7, 375, 812, 2, true, false, 0);   // the tap ends and the room stands still
  };
  const slow = frameBudget();
  tap(slow, .15);
  tap(slow, .15);
  assert.equal(slow.effects, true, "two single stalls can be two shader compiles");
  tap(slow, .15);
  assert.equal(slow.effects, false);
  const quick = frameBudget();
  for (let i = 0; i < 9; i++) tap(quick, .15, .008, .008);
  assert.equal(quick.effects, true, "a stall followed by quick frames is a hitch");
});

test("Auto sharpens on a quick device, steps back once and gives up sharpness before the reflections", async () => {
  const { frameBudget } = await import("../../assets/emergence/walk.js");
  const run = (budget, dt, frames, room = 0) => {
    let limit;
    for (let i = 0; i < frames; i++) limit = budget.sample(room, 1728, 1117, 2, true, true, dt);
    return limit;
  };
  const quick = frameBudget(), start = run(quick, 1/60, 1);
  assert.equal(start, 1920);
  const best = run(quick, 1/60, 2000);
  assert.ok(best > 2600, `${best} after half a minute of steady frames`);
  assert.ok(best*best*1117/1728 <= 5.01e6, "small enough to keep its smooth edges");
  assert.equal(run(quick, 1/60, 1, 1), best, "the next room starts as sharp");
  assert.equal(run(quick, .03, 12, 1), 1920, "a heavier room gives up the extra sharpness first");
  assert.equal(quick.deep, true);
  run(quick, .03, 12, 1);
  assert.deepEqual([quick.deep, quick.effects], [false, true]);
  run(quick, .03, 12, 1);
  assert.equal(quick.effects, false);

  // What a wide screen earned is not carried past the pixel cap of a squarer one.
  const wide = frameBudget();
  let earned;
  for (let i = 0; i < 2000; i++) earned = wide.sample(0, 1720, 720, 2, true, true, 1/60);
  assert.ok(earned > 3000, `${earned} on the wide screen`);
  const square = wide.sample(0, 1280, 1280, 2, true, true, 1/60);
  assert.ok(square*square <= 5.01e6, `${square} on the square one`);

  // One that can only just manage 1920 tries once, goes back and stays there.
  const modest = frameBudget(), seen = [];
  let limit = 1920;
  for (let i = 0; i < 2000; i++) {
    limit = modest.sample(0, 1728, 1117, 2, true, true, limit > 1920 ? .03 : 1/60);
    if (limit !== seen.at(-1)) seen.push(limit);
  }
  assert.deepEqual(seen, [1920, 2400, 1920]);
  assert.equal(modest.deep, true);
});

test("a stall at the door or a phone held to 30 frames a second does not leave a room blurred", async () => {
  const { frameBudget } = await import("../../assets/emergence/walk.js");
  // An iPhone's page is 430 by 775 points in Safari, and 1550 pixels is the most Auto draws there.
  const visit = (frame, seconds = 20) => {
    const budget = frameBudget(), seen = [];
    let limit = 1550;
    for (let t = 0; t < seconds;) {
      const dt = frame(t, limit);
      limit = budget.sample(9, 430, 775, 2, true, true, dt);
      t += dt;
      seen.push([t, limit]);
    }
    return { limit, effects: budget.effects, deep: budget.deep, blurred: seen.filter(([t, l]) => l < 775).length, dull: seen.filter(([t, l]) => t > 5 && l < 1550).length };
  };
  const whole = { limit: 1550, effects: true, deep: true, blurred: 0, dull: 0 };
  assert.deepEqual(visit(() => 1/60), whole);
  assert.deepEqual(visit(() => 1/30), whole, "half the pixels are no quicker, so none are given up");
  assert.deepEqual(visit(() => 1/40), whole, "something else on the phone takes the time");
  assert.deepEqual(visit(t => t < .5 ? .07 : 1/60), whole, "a room that is still being set up");
  const stalled = visit(t => t < 1 ? .16 : 1/60);
  assert.deepEqual([stalled.limit, stalled.effects, stalled.deep, stalled.dull], [1550, true, true, 0], "a stall gives back what it took");
  const both = visit(t => t < 1 ? .16 : 1/30);
  assert.deepEqual([both.limit, both.effects, both.deep], [1550, true, true], "a stall on a phone held to 30 frames a second");
  // Where the pixels are what is slow, the picture shrinks and stays so, but never under one pixel a point while it moves.
  const heavy = visit((t, limit) => Math.ceil(60*(.004+.040*(limit/1550)**2)-.02)/60, 60);
  assert.ok(heavy.limit >= 775 && heavy.limit < 1100, `${heavy.limit} on a phone that is too slow for 1550`);
  assert.equal(heavy.blurred, 0);
  assert.equal(heavy.effects, false);
  assert.equal(visit((t, limit) => .02+.5*(limit/1550)**2, 60).limit, 352, "one without a graphics chip still moves");
});

test("what one room taught about a device's pace does not hold in the next", async () => {
  const { frameBudget } = await import("../../assets/emergence/walk.js");
  const budget = frameBudget(), walk = (room, dt) => budget.sample(room, 430, 775, 2, true, true, dt);
  for (let i = 0; i < 12; i++) walk(7, .075);
  let limit = 1550, dt;
  for (let t = 0; t < 20; t += dt) limit = walk(6, dt = .004+.076*(limit/1550)**2);
  assert.ok(limit < 1100, `${limit} in a room where the pixels are what is slow`);
  // Two stalled frames before a door and one behind it are not three in a row.
  const calm = frameBudget();
  for (const room of [7, 7, 6]) {
    calm.sample(room, 430, 775, 2, true, true, .16);
    calm.sample(room, 430, 775, 2, true, false, 0);
  }
  assert.equal(calm.effects, true);
});

test("the exhibits perform real runs, and the ant's highway climbs clear of the floor", async () => {
  const { parting, runsOf, tracePoint, heads, acts } = await import("../../assets/emergence/exhibits.js");
  const { interior } = await import("../../assets/emergence/rooms.js");
  const cache = {};
  const portrait = i => cache[i] ??= (() => {
    const paths = emergence.runs(i);
    const scales = [[4, 2, 3], [2, 4, 3], [2, 3, 4]][i].map(axis => {
      let lo = Infinity, hi = -Infinity;
      for (const path of paths) for (const p of path) { lo = Math.min(lo, p[axis]); hi = Math.max(hi, p[axis]); }
      return p => (p[axis]-lo)/(hi-lo)-.5;
    });
    return paths.map(path => path.map(p => scales.map(scale => scale(p))));
  })();
  // The Lorenz pair shares one line at first and is well apart by the end; the caption turns where the gap shows.
  const pair = runsOf(0, portrait), split = parting(pair);
  assert.equal(pair.length, 2);
  assert.ok(split > .2 && split < .8, `parted at ${split}`);
  const gap = share => Math.hypot(...tracePoint(0, pair[0], share).map((v, c) => v-tracePoint(0, pair[1], share)[c]));
  assert.ok(gap(split*.4) < .01 && gap(1) > .1, `${gap(split*.4)} then ${gap(1)}`);
  // The beads lead both paths from the first moment to the last.
  const last = heads(0, pair, acts[0].lasts);
  assert.ok([...last].every((v, i) => Math.abs(v-tracePoint(0, pair[i/3|0], 1)[i%3]) < 1e-3));
  // The tiles of the lattice: emissive material 4, its fraction the order the ant last turned them.
  const mesh = interior(5, portrait), tiles = [];
  for (let i = 0; i < mesh.length; i += 4) if (mesh[i+3] > 4 && mesh[i+3] < 5) tiles.push([mesh[i+3]%1, mesh[i+2]/1000]);
  const low = tiles.reduce((m, t) => Math.min(m, t[1]), Infinity), late = tiles.filter(t => t[0] > .92).map(t => t[1]);
  assert.ok(low > 0, `the lowest tile is ${low} m above the floor`);
  assert.ok(Math.min(...late) > 5, `the highway starts at ${Math.min(...late)} m`);
});

test('programs needed together are begun without waiting for one another, and a broken one says why', async () => {
  const { begin, compile } = await import('../../assets/emergence/render-passes.js');
  const asked = [], made = [];
  const gl = {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, LINK_STATUS: 3,
    createProgram: () => { made.push({}); return made.at(-1); },
    createShader: type => ({ type }), shaderSource: (shader, source) => { shader.source = source; },
    compileShader() {}, attachShader: (program, shader) => { program.broken ||= /broken/.test(shader.source); }, deleteShader() {}, linkProgram() {},
    getProgramParameter: program => { asked.push(program); return !program.broken; },
    getShaderInfoLog: shader => /broken/.test(shader.source) ? 'line 3 is wrong' : '', getProgramInfoLog: () => 'did not link',
    getUniformLocation: () => null
  };
  for (const name of ['one', 'two', 'two', 'broken']) begin(gl, 'vertex', name);
  assert.equal(made.length, 3, 'the same program is begun once');
  assert.equal(asked.length, 0, 'beginning asks nothing of the driver');
  assert.equal(compile(gl, 'vertex', 'two'), made[1]);
  assert.equal(made.length, 3, 'a begun program is taken up, not made again');
  assert.throws(() => compile(gl, 'vertex', 'broken'), /line 3 is wrong/);
  assert.notEqual(compile(gl, 'vertex', 'two'), made[1], 'a program belongs to whoever took it');
});

test("nobody walks through the desk chair, the ant's step or the cascade's stone, and no floor is cut off", async () => {
  const { roomPath } = await import("../../assets/emergence/rooms.js"), { gardenPath } = await import("../../assets/emergence/garden.js");
  const { mailroomPath } = await import("../../assets/emergence/mailroom.js");
  for (const [x,y] of [[2.8,-.93],[2.8,-1.2],[2.5,-.95],[3.1,-1]]) assert.equal(mailroomPath(x,y),false);
  for (const [x,y] of [[1.8,2.4],[2.1,1.7],[2.1,3],[1.88,-4.3],[1.4,-4.3]]) assert.equal(roomPath(5,x,y),false);
  for (const [x,y] of [[5.05,19.1],[5.15,19.2]]) assert.equal(gardenPath(x,y),false);
  // The way past each, and one floor in all: every place a visitor may stand can be walked to from the door.
  for (const [path,start] of [[(x,y) => mailroomPath(x,y),[0,-5.5]],[(x,y) => roomPath(5,x,y),[0,-5.5]],[gardenPath,[0,-5.5]]]) {
    const key=(i,j) => i+","+j, first=start.map(v => Math.round(v*10)), seen=new Set([key(...first)]), queue=[first];
    for (const [i,j] of queue) for (const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]])
      if (!seen.has(key(a,b)) && path(a/10,b/10)) { seen.add(key(a,b)); queue.push([a,b]); }
    let floor=0;
    for (let i=-80;i<=80;i++) for (let j=-90;j<=260;j++) if (path(i/10,j/10)) floor++;
    assert.equal(seen.size,floor);
  }
});

test("nobody can stand inside the pavilion's columns, and the way in and round stays open", async () => {
  const { columns, roomPath, limits } = await import("../../assets/emergence/rooms.js");
  const reach=(x,y) => Math.abs(x)<limits[4][0] && y>-5.86 && y<limits[4][1], inReach=columns.filter(([x,y]) => reach(x,y));
  assert.equal(columns.length,19);
  assert.equal(inReach.length,4);
  for (const [x,y] of inReach) for (const [dx,dy] of [[0,0],[.4,0],[-.4,0],[0,.4],[0,-.4]]) assert.equal(roomPath(4,x+dx,y+dy),false,[x+dx,y+dy].join());
  // From the door, through the open bay and between the columns, the floor is one piece.
  const step=.1, key=(i,j) => i+","+j, seen=new Set([key(0,-55)]), queue=[[0,-55]];
  for (const [i,j] of queue) for (const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]])
    if (!seen.has(key(a,b)) && roomPath(4,a*step,b*step)) { seen.add(key(a,b)); queue.push([a,b]); }
  let floor=0;
  for (let i=-30;i<=30;i++) for (let j=-90;j<=10;j++) if (roomPath(4,i*step,j*step)) floor++;
  assert.equal(seen.size,floor);
  // The other rooms keep their plain floors.
  for (const room of [0,1,2,3,5]) assert.equal(roomPath(room,0,0),true);
});

test('a seat is offered from the door to the great window, and by the dome bench, but not on the way between', async () => {
  const { seatBy, arrival, decks } = await import('../../assets/emergence/aquarium.js');
  const [l,r,b] = decks[0];
  for (let x=l+.4;x<r;x+=.4) for (let y=b+.4;y<arrival+1.5;y+=.4) assert(seatBy(x,y),`nothing to sit on from ${x}, ${y}`);
  assert(seatBy(1.6,8));
  assert.equal(seatBy(0,2.5),null);
  assert.equal(seatBy(0,-.9),null);
});

test("the hall gives each exhibit a line of its own, and the figure in it is the case study's", async () => {
  const { captions, welcome } = await import("../../assets/emergence/exhibits.js");
  const { bays } = await import("../../assets/emergence/bays.js");
  assert.equal(captions.length,bays.length);
  assert.equal(new Set(captions).size,captions.length);
  for (const line of [welcome,...captions]) assert(line.length<=115,line.length+": "+line);
  assert.match(welcome,/^Emergence is /);
  // In the order of the bays.
  ["Lorenz","aircraft","neuron","waves","Rössler","ant","letters"].forEach((word,i) => assert(captions[i].includes(word),word));
  const [figure] = captions[1].match(/\d[\d,]+/);
  assert(readFileSync(path.join(ROOT,"projects/aeroglobe.qmd"),"utf8").includes("with "+figure+" in the air"),figure);
  const hall = readFileSync(path.join(ROOT,"assets/emergence/rotunda.js"),"utf8");
  assert.match(hall,/near \|\| settled \? item\.caption : welcome/);
});

test("the Axon grove fires as the study's own run does, and its sound keeps the same time", async () => {
  const { spikes, acts, glowing } = await import("../../assets/emergence/exhibits.js");
  const study = emergence.studies[0], [run] = emergence.runs(0), apart = study.duration/(run.length-1);
  // A spike is a peak of the membrane potential, the third number of a sample.
  const fired = run.flatMap(([,,v],i) => i && i<run.length-1 && v>1 && v>run[i-1][2] && v>=run[i+1][2] ? [i*apart] : []);
  const from = fired.findIndex((_,i) => fired.length-i>=spikes.length && spikes.every((at,k) => Math.abs((fired[i+k]-fired[i])/20-at)<.02));
  assert(from>=0,"these spikes are not in the study's run");
  // Whole bursts: a longer silence before the first and after the last than anywhere inside one.
  const gaps = spikes.slice(1).map((at,i) => at-spikes[i]), silence = Math.max(...gaps), inside = Math.max(...gaps.filter(gap => gap<silence));
  assert(silence>2*inside);
  assert((fired[from]-fired[from-1])/20>inside);
  assert((fired[from+spikes.length]-fired[from+spikes.length-1])/20>inside);
  // The words turn in the silence, and the last spike has left the fibers before the performance ends.
  const { said, lasts } = acts[2], quiet = gaps.indexOf(silence);
  assert(said[1][0]>spikes[quiet] && said[1][0]<said[2][0] && said[2][0]>=spikes[quiet+1] && said[2][0]<spikes[quiet+2]);
  assert(spikes.at(-1)+3<lasts);
  for (const at of spikes) assert(glowing.includes("spikeAt(q,"+at.toFixed(2)+")"));
  assert.match(readFileSync(path.join(ROOT,"assets/emergence/ambience.js"),"utf8"),/for \(const at of spikes/);
});

test("the map names each project beside its room, on the page and clear of the other names", async t => {
  const { floorPlan } = await import("../../assets/emergence/floor-plan.js");
  const { getComputedStyle, document } = globalThis;
  t.after(() => Object.assign(globalThis,{ getComputedStyle, document }));
  // A canvas that draws nothing and writes down what is lettered on it, at a little more than Inter's width.
  const paper = (width,height) => {
    const words = [], held = { font:"10px x", textAlign:"start" };
    const wide = text => text.length*.6*parseFloat(held.font.match(/([\d.]+)px/)[1]);
    const canvas = { width, height, words };
    const ctx = new Proxy(held,{
      get: (_,key) => key==="canvas" ? canvas : key==="measureText" ? text => ({ width:wide(text) })
        : key==="fillText" ? (text,x,y) => { const w=wide(text), h=parseFloat(held.font.match(/([\d.]+)px/)[1]);
            words.push({ text, h, y, x:held.textAlign==="right" ? x-w : held.textAlign==="center" ? x-w/2 : x, w }); }
        : key in held ? held[key] : () => ({ addColorStop() {} }),
      set: (_,key,value) => { held[key]=value; return true; }
    });
    canvas.getContext = () => ctx;
    return canvas;
  };
  Object.assign(globalThis,{ getComputedStyle:() => ({ fontFamily:"Inter" }), document:{ createElement:() => paper(76,76) } });
  const projects = [undefined,"AeroGlobe",undefined,"Wave Laboratory",undefined,"Langton’s Ant","Digital Mailroom"];
  // On a tall screen the names also keep between the toolbar and the placard, however little is left between them.
  // The dark shade behind the placard's text starts below every name. A wide screen's shade reaches up a share of its height;
  // a tall screen's starts at the text, and the names already keep above that.
  const css = readFileSync(path.join(ROOT,"assets/emergence/scope.css"),"utf8");
  const reach = [...css.matchAll(/--reach: ([^;]+);/g)].map(([,value]) => value);
  const [,tall] = css.match(/@media \(max-width: 1020px\) \{\s*\.gallery-base \{[^}]*padding-block: (\d+)px/);
  assert.deepEqual(reach,["min(22dvh,100%)","calc(100% - "+tall+"px)"]);
  assert.match(css,/@media \(orientation: portrait\) \{ \.rotunda:not\(\.walking\):has\(\.plan\[aria-pressed="true"\]\) \.gallery-base \{ --reach:/);
  for (const [w,h,free=[0,h]] of [[1440,813],[1280,600],[1280,515],[812,375],[844,390],[750,1600,[184,1150]],[750,1334,[184,860]],[640,1136,[184,700]]]) {
    const canvas = paper(w,h);
    floorPlan(canvas.getContext("2d"),Array(7).fill(paper(76,76)),projects,0,true,free);
    if (w>h) for (const { text, y, h:size } of canvas.words) assert(y+size*.22<=h*(1-.22),`the shade covers ${text} at ${w} by ${h}`);
    const seen = canvas.words.filter(({ text }) => projects.includes(text));
    assert.deepEqual(seen.map(({ text }) => text).sort(),projects.filter(Boolean).sort());
    for (const a of seen) {
      assert(a.x>=2 && a.x+a.w<=w-2 && a.y-a.h*.75>=free[0] && a.y+a.h*.22<=free[1],`${a.text} runs off a ${w} by ${h} map`);
      for (const b of canvas.words) if (b.text!==a.text)
        assert(a.x+a.w<=b.x || b.x+b.w<=a.x || a.y<=b.y-b.h*.75 || b.y<=a.y-a.h*.75,`${a.text} covers ${b.text} at ${w} by ${h}`);
    }
  }
});

test("a short screen hides how to look round from the eye only", () => {
  const css = readFileSync(path.join(ROOT,"assets/emergence/scope.css"),"utf8");
  const rules = [...css.matchAll(/\.caption \.hint \{([^}]*)\}/g)].map(([,rule]) => rule);
  assert.equal(rules.length,2);
  for (const rule of rules) assert.doesNotMatch(rule,/display: none|visibility: hidden/);
  assert.match(rules[1],/clip-path: inset\(50%\)/);
});

test("a study's single run is marked in the colour its notes name, and the sky never scrolls sideways", () => {
  const reader = readFileSync(path.join(ROOT,"assets/emergence/reader.js"),"utf8");
  assert.match(reader,/pen\.fillStyle = ink\(k \|\| paths\.length===1 \? "--point" : "--brand"\)/);
  const css = readFileSync(path.join(ROOT,"assets/emergence/scope.css"),"utf8");
  assert.match(css,/html:has\(\.scope\[data-study\]\) \{[^}]*overflow-x: hidden/);
});

test('a pass at half size measures the floor where its depth was read, so no row of a small screen loses its reflection', async () => {
  const fs = require('node:fs'), path = require('node:path');
  const source = fs.readFileSync(path.join(__dirname,'../../assets/emergence/render-passes.js'),'utf8');
  // The depth is read at a texel's middle; the height has to be worked out from that same place.
  const pairs = [...source.matchAll(/(floorAt|point)\(([^;]*?),(?:min\()?far\(uv\)/g)].map(([,what,where]) => [what,where]);
  assert.ok(pairs.length >= 3);
  for (const [what,where] of pairs) assert.equal(where,'texelAt(uv)',what);
  // And what that is worth on a phone held sideways, with the lens of walk.js, out to 30 m.
  const lost = (h, snapped) => {
    const scale = 1.2, rows = Math.ceil(h/2), down = v => .3-(v*2-1); let gone = 0;
    for (let k=0;k<rows;k++) {
      const uv = (k+.5)/rows, texel = (Math.floor(uv*h+.25)+.5)/h, z = 1.8*scale/down(texel);
      if (down(texel) >= .02 && z <= 30 && Math.abs(1.8-down(snapped ? texel : uv)*z/scale) >= .012+.0012*z) gone++;
    }
    return gone;
  };
  assert.ok(lost(320,false) > 0); assert.equal(lost(320,true),0);
});
