// The stone of the lower level: its portals and piers, and the rules its floors are worked out from.
const test = require("node:test"), assert = require("node:assert/strict");
const museum = name => import("../../assets/emergence/"+name+".js"), { abs, hypot, sqrt, tan, PI } = Math;
// The triangles of what a builder makes, in metres: three corners and a material.
async function built(build) {
  const { meshed } = await museum("rooms"), mesh = meshed(build), tris = [];
  for (let i=0;i<mesh.length;i+=12) tris.push([0,4,8].map(k => [mesh[i+k]/1000,mesh[i+k+1]/1000,mesh[i+k+2]/1000]).concat(Math.round(mesh[i+3])));
  return tris;
}
const across = (tri, k) => { const v = tri.slice(0,3).map(p => p[k]); return [Math.min(...v),Math.max(...v)]; };
const near = (a, b, by, says) => assert.ok(abs(a-b) <= by,says+": "+a+", not "+b);

test("every portal leaves the whole opening free, stands clear of where people walk, and costs little", async () => {
  const { gateway } = await museum("foundations"), { cellar, arch, sites, openingAt } = await museum("undercroft"), level = .03;
  for (let k=0;k<sites.length;k++) {
    const tris = await built(kit => gateway(kit,k));
    // It is there: jambs on both sides, and stone over the crown of the opening.
    const top = tris.map(tri => across(tri,2)[1]), side = s => tris.some(tri => s*across(tri,0)[s>0 ? 0 : 1] > arch.half && across(tri,2)[1] > 1);
    assert.ok(tris.length > 200 && side(-1) && side(1) && Math.max(...top) > openingAt(0),sites[k].slug+" has no portal");
    for (const tri of tris) for (const [x,y,z] of tri.slice(0,3)) {
      assert.ok([x,y,z].every(Number.isFinite));
      if (z > level) {
        // The bead along the edge of the arch is a centimetre proud.
        assert.ok(abs(x) >= arch.half-.002 || z > openingAt(x)-.02,sites[k].slug+" is in the opening at "+[x,y,z]);
        assert.ok(y > cellar.wall-.95+.5 && y < cellar.wall+arch.thick+.03 && abs(x) < 2.2,sites[k].slug+" is in the way at "+[x,y,z]);
      }
      assert.ok(z < cellar.spring,"it stays under the vault");
    }
    assert.ok(tris.length*3 <= 14000,sites[k].slug+": "+tris.length*3+" corners");
  }
});

test("the name over each arch fits its band and is the name in the sill", async () => {
  const { nameOn, gateway, portal } = await museum("foundations"), { sites, cellar } = await museum("undercroft"), { made } = await museum("materials");
  for (let k=0;k<sites.length;k++) {
    const [wide,room] = nameOn(k); assert.ok(wide < room*.8,sites[k].name);
    const tris = await built(kit => gateway(kit,k)), face = cellar.wall-portal.front-.003;
    const over = tris.filter(t => t[3]===made("verde",0) && across(t,1).every(y => abs(y-face) < 1e-3)).length, sill = tris.filter(t => t[3]===made("ivory",0) && across(t,2).every(z => abs(z-.0195) < 1e-3)).length;
    assert.ok(over > 40 && over === sill,sites[k].name+": "+over+" and "+sill);
  }
});

test("what is inlaid lies flat in the slate, inside its field", async () => {
  const { floors, field } = await museum("inlays"), { cellar } = await museum("undercroft");
  assert.ok(field.half < field.from*tan(cellar.eighth),"the field is inside the floor of its own hall");
  for (const [k,floor] of floors.entries()) {
    const tris = await built(floor); assert.ok(tris.length > 40);
    for (const tri of tris) {
      const [low,high] = across(tri,2), [x,u] = across(tri,0), [y,v] = across(tri,1);
      assert.ok(low===high && low > 0 && low < .005,"floor "+k);
      assert.ok(x >= -field.half-.02 && u <= field.half+.02 && y >= field.from-.02 && v <= field.to+.02,"floor "+k+" leaves its field at "+[x,u,y,v]);
    }
  }
});

test("the ledger's floor and its columns fill what has been paid and outline what has not", async () => {
  const { floors, shares, field } = await museum("inlays"), { paidDiscs, discs } = await museum("foundations"), { paid } = await museum("undercroft"), { made } = await museum("materials"), { stuff } = await museum("worksites");
  for (const row of shares) { assert.equal(row.at(-1),1); for (let i=1;i<row.length;i++) assert.ok(row[i] > row[i-1]); }
  const tris = await built(floors[0]), solid = tris.filter(t => t[3]===made("ivory",1)), wire = tris.filter(t => t[3]===stuff.inlay);
  assert.equal(solid.length/2,paid.flat().length); assert.equal(wire.length/8,100-paid.flat().length);
  // The square of the newest year's first payment is as large as its share.
  const pitch = 2*field.half/10, [x,u] = across(solid.at(-1),0);
  near((u-x)/2,(pitch/2-.014)*sqrt(shares[9][0]),.002,"the last square");
  assert.ok(paidDiscs["-1"] > paidDiscs["1"] && paidDiscs["-1"] < discs,"the older year has more paid");
});

test("a car's stopping distance: the wait grows with its speed and the braking with its square", async () => {
  const { distances, floors, stopping } = await museum("inlays"), { stuff } = await museum("worksites");
  const [a,b] = distances(10), [c,d] = distances(20);
  near(c/a,2,1e-9,"the wait"); near(d/b,4,1e-9,"the braking");
  near(distances(30)[1],30*30/14,1e-9,"v squared over twice the braking");
  const tris = await built(floors[1]), long = m => tris.filter(t => t[3]===m).map(t => across(t,1)).map(([y,v]) => v-y);
  const brass = long(stuff.inlay); assert.equal(brass.length,2*(2*stopping.strips-1));
  near(Math.max(...brass)/Math.min(...brass),stopping.strips,1.2,"the fastest waits as many times as long as the slowest");
});

test("the town comes to rest with everybody content, divided, and nobody lost", async () => {
  const { mixed, settled, content, town } = await museum("inlays"), each = plots => plots.flatMap((row,y) => row.map((kind,x) => [kind,x,y])).filter(([kind]) => kind);
  const alike = plots => { let same = 0, all = 0; for (const [kind,x,y] of each(plots)) for (const [a,b] of [[1,0],[0,1]]) { const other = plots[y+b]?.[x+a]; if (other) { all++; same += other===kind; } } return same/all; };
  for (const kind of [1,2]) assert.equal(each(settled).filter(([k]) => k===kind).length,each(mixed).filter(([k]) => k===kind).length);
  assert.ok(each(mixed).filter(([,x,y]) => !content(mixed,x,y)).length > 100);
  assert.deepEqual(each(settled).filter(([,x,y]) => !content(settled,x,y)),[]);
  assert.ok(alike(mixed) < .55 && alike(settled) > .72 && town.asks === .5,alike(mixed)+" then "+alike(settled));
});

test("every player plays a fair game, one chip a round, and luck's reach grows with the root of the rounds", async () => {
  const { fortunes, game, floors } = await museum("inlays"), { stuff } = await museum("worksites");
  assert.equal(fortunes.length,game.players);
  for (const sums of fortunes) { assert.equal(sums.length,game.rounds+1); assert.equal(sums[0],0); for (let i=1;i<sums.length;i++) assert.equal(abs(sums[i]-sums[i-1]),1); }
  const ends = fortunes.map(sums => sums.at(-1)), up = fortunes.flatMap(sums => sums.slice(1).map((v,i) => v-sums[i])).filter(v => v>0).length;
  near(up/(game.players*game.rounds),.5,.04,"as many wins as losses");
  const inside = ends.filter(v => abs(v) <= sqrt(game.rounds)).length/ends.length; assert.ok(inside >= .5 && inside <= .9,"about two in three end inside the lines: "+inside);
  const brass = (await built(floors[3])).filter(t => t[3]===stuff.inlay).map(t => [across(t,0)[1],across(t,1)[1]]).filter(([x]) => x > .05), y0 = Math.min(...brass.map(([,y]) => y)), last = brass.reduce((a,b) => b[1]>a[1] ? b : a);
  const half = brass.reduce((a,b) => abs(b[1]-(y0+last[1])/2) < abs(a[1]-(y0+last[1])/2) ? b : a);
  near(half[0]/last[0],sqrt(.5),.05,"half way along");
});

test("the five rings are as wide as what the five fifths of drivers pay", async () => {
  const { collar } = await museum("foundations"), { tiers } = await museum("undercroft");
  tiers.forEach((tier,i) => near(collar(i)/collar(0),Number(tier.slice(1))/.7,1e-9,tier));
});

test("what is drawn only when its ground is in view stands wholly on that ground", async () => {
  // cellar.js leaves out a part when this box is outside the view, so nothing of the part may reach out of it.
  const { reaches, cellarParts } = await museum("cellar"), { pieces, closed } = await museum("worksites"), { cellar, arch } = await museum("undercroft"), inner = cellar.wall+arch.thick;
  const holds = async (name, build, out = 0) => {
    const [half,from,to] = reaches[name], tris = await built(build); assert.ok(tris.length,name+" is not built");
    for (const tri of tris) for (const [x,y] of tri.slice(0,3)) assert.ok(abs(x) <= half+1e-6 && y+out >= from-1e-6 && y+out <= to+1e-6,name+" reaches "+[x,y+out]);
  };
  await holds("slice",cellarParts.slice); await holds("post",cellarParts.post); await holds("works",closed,cellar.wall);
  for (let k=0;k<4;k++) { await holds("front",cellarParts.front(k)); await holds("works",pieces[k],inner); }
});

test("each material of the lower level is drawn by one of its three programs, and that program knows it", async () => {
  const { partOf, cellarSources } = await museum("cellar"), { stuff, pieces, closed } = await museum("worksites"), { cellarParts } = await museum("cellar"), { isMade, library } = await museum("materials");
  // The stones' program knows the library's materials by their numbers, and draws all it does not know as broken ivory: 64 to 73.
  const stones = cellarSources[1][1].slice(cellarSources[1][1].indexOf("#if PART==1"),cellarSources[1][1].indexOf("#elif PART==2"));
  assert.match(stones,/if \(m>=256\) \{\s*int id=\(m-256\)&15;\s*base=quarried\(id,/); assert.match(stones,/else \{\s*\/\/ Ivory as it was broken/);
  const used = new Set(); for (const build of [...pieces,closed,cellarParts.slice,cellarParts.post,...[0,1,2,3].map(cellarParts.front)]) for (const tri of await built(build)) used.add(tri[3]);
  assert.ok(used.size > 25);
  for (const w of used) {
    const part = partOf(w); assert.ok([0,1,2].includes(part)); if (w >= 64) { assert.equal(part,1); assert.ok(w < 256 ? w < 74 : isMade(w) && (w&15) < Object.keys(library).length,"the stones' program has no stone "+w); continue; }
    const source = cellarSources[part][1], own = part===2 ? source.slice(source.indexOf("#elif PART==2"),source.indexOf("#else",source.indexOf("#elif PART==2"))) : source.slice(source.indexOf("#else",source.indexOf("#elif PART==2")));
    assert.ok(own.includes("m=="+w+")"),"no program draws "+(Object.keys(stuff).find(name => stuff[name]===w) ?? w));
  }
});
