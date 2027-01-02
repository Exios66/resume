// The doorway between the museum's hall and a world (threshold.js): its stone, its words, the pattern in its floor and its passage.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const load = name => import("../../assets/emergence/"+name+".js");
const { min, max, abs, sin, cos, hypot } = Math;

// A stand-in for the studies' runs, which the Tide hall does not use.
const line = () => [Array.from({ length:400 },(_,k) => [.4*sin(k*.1),.4*cos(k*.13),.3*sin(k*.07)])];
// A room's triangles in metres: [a, b, c, material].
// The planetarium and the hall of mirrors keep theirs in files of their own.
async function built(room) {
  const { interior, meshed } = await load("rooms"), own = { 11:"dome", 12:"glasshouse" }[room], mesh = own ? meshed((await load(own)).furniture) : interior(room,line,[]), tris = [];
  for (let i=0;i<mesh.length;i+=12) tris.push([...[0,4,8].map(k => [mesh[i+k]/1000,mesh[i+k+1]/1000,mesh[i+k+2]/1000]),Math.floor(mesh[i+3])]);
  return tris;
}
const across = (tri, k) => { const v = tri.slice(0,3).map(p => p[k]); return [min(...v),max(...v)]; };
const atTheDoor = (tris, north = -4.8) => tris.filter(t => across(t,1)[1] < north && across(t,0)[0] > -2.6 && across(t,0)[1] < 2.6);

test("every room has the doorway of jointed ivory and bronze, whether its door stands free or is cut in a wall", async () => {
  const { library } = await load("materials"), names = Object.keys(library);
  const used = async room => [...new Set(atTheDoor(await built(room)).map(t => t[3]).filter(m => m >= 256).map(m => names[(m-256)&15]))].sort();
  const free = [0,1,2,3,4,5,7,8,11], cut = [6,12], { built:rooms } = await load("threshold"), { columns } = await load("columns"), { patterns } = await load("patterns");
  assert.deepEqual([...rooms].sort((a,b) => a-b),[...free,...cut].sort((a,b) => a-b));
  for (const room of rooms) assert.deepEqual(await used(room),["bronze","ivory","verde"],"room "+room);
  // Each that stands free has columns of its own, and each has a floor of its own but the aquarium, whose floor is one spiral.
  for (const [own,all] of [[columns,free],[patterns,[...free,12]]]) { assert.deepEqual(Object.keys(own).map(Number),all); assert.equal(new Set(Object.values(own)).size,all.length); }
});
test("the doorway's opening stays 2.16 m wide and 3.23 m high at its face, and clear behind it", async () => {
  const { door } = await load("landmarks"), { built:rooms } = await load("threshold");
  for (const room of rooms) {
  const y = door.at(room), end = y-1.85;
  const tris = atTheDoor(await built(room));
  const reaching = (north, south, wide) => tris.filter(t => across(t,1)[0] < north && across(t,1)[1] > south && across(t,2)[1] > .02 &&
    t.slice(0,3).some(([u,,w]) => w > .02 && (w < door.spring ? abs(u) : hypot(u,w-door.spring)) < wide));
  // A centimetre wider, and the stones on either side are in the way: the doorway is there to be looked at.
  assert.ok(reaching(y+.04,y-.85,1.08+.01).length > 20 && reaching(y-.95,end,.94+.01).length > 20);
  assert.equal(reaching(y+.04,y-.85,1.08-.004).length,0,"room "+room);
  assert.equal(reaching(y-.95,end,.94-.004).length,0,"room "+room);
  }
});
test("the sign beside each door upstairs can be read whole from before it, clear of the doorway's stone", async () => {
  const { upstairsLabels } = await load("origins"), stand = -3.4, seen = ([x,y]) => x/(stand-y);
  for (const room of [11,12]) {
    const [{ print:{ at:[x,y,z], w, h, face } }] = upstairsLabels[room], edge = seen([x-w/2*cos(face),y+w/2*sin(face)]);
    const beside = atTheDoor(await built(room)).filter(t => t[3] >= 256 && across(t,2)[1] > z-h/2 && across(t,2)[0] < z+h/2), stone = Math.max(...beside.flatMap(t => t.slice(0,3).map(seen)));
    assert.ok(beside.length > 20 && edge > stone+.02,`room ${room}: the sign begins at ${edge.toFixed(3)}, the stone ends at ${stone.toFixed(3)}`);
  }
});
test("only the passage lies in its own dusk, and not the wall beside it or the beam over it", async () => {
  const { inThePassage } = await load("masonry"), { door } = await load("landmarks"), { built:rooms } = await load("threshold");
  for (const room of rooms) {
    const y = door.at(room), dusk = new Function("p","abs","return "+inThePassage(room,"p")), at = (x, v, z) => dusk({ x, y:v, z },abs);
    for (const [x,z] of [[0,.01],[1.08,1],[-1.08,1],[0,3.23],[.76,2.91]]) assert.ok(at(x,y-.3,z),`room ${room}: ${x}, ${z}`);
    // The face itself, the wall to either side, and the three courses of the beam.
    for (const [x,v,z] of [[1.3,y,1],[1.5,y-.05,1],[-3,y-.05,2],[0,y-.02,4.47],[1,y-.3,4.19]]) assert.ok(!at(x,v,z),`room ${room}: ${x}, ${v-y}, ${z}`);
  }
});
test("the bronze sill runs on to the feet of the shafts, with no gap beside it", async () => {
  const { made } = await load("materials"), { sill, level } = await load("threshold"), tris = atTheDoor(await built(3));
  const strip = tris.filter(t => t[3]===made("bronze") && across(t,2)[1]-across(t,2)[0] < 1e-4 && abs(across(t,2)[0]-level.stone) < .0006 && abs(across(t,1)[1]-sill.to) < .002);
  const foot = tris.filter(t => across(t,2)[0] < .001 && across(t,2)[1] > .2 && across(t,2)[1] < .25 && across(t,0)[0] > 1.1);
  assert.ok(strip.length && foot.length,strip.length+" and "+foot.length);
  const gap = min(...foot.map(t => across(t,0)[0]))-max(...strip.map(t => across(t,0)[1]));
  assert.ok(gap < .002,(100*gap).toFixed(1)+" cm of it is bare");
});
test("nothing on the doorway's floor stands 4 mm over the pier's seams", async () => {
  const flat = atTheDoor(await built(3)).filter(t => across(t,2)[1]-across(t,2)[0] < 1e-4 && across(t,2)[1] < .1 && across(t,0)[0] > -1.45 && across(t,0)[1] < 1.45);
  assert.ok(flat.length > 20);
  for (const t of flat) assert.ok(across(t,2)[1] <= .017,across(t,2)[1]+" m");
});
// What each room was built of before it had the doorway, with this file's stand-in for the runs.
const before = { 0:60324, 1:86625, 2:145650, 3:179589, 4:40992, 5:74688, 7:551400, 8:131946 };
test("the doorway costs at most 8,000 corners more than the room had, and the small pieces beyond it at most 4,000", async () => {
  for (const [room,had] of Object.entries(before)) {
    // The edges of the observatories' steps and the pier's cleats (details.test.cjs). What else is of bronze there took the place of brass.
    const tris = await built(Number(room)), piece = { 0:t => across(t,2)[1] < 1.2, 3:t => across(t,2)[1] < .2 }[room];
    // The other six rooms have none: there, every new corner counts as the doorway's.
    const beyond = piece ? 3*tris.filter(t => t[3] >= 256 && across(t,1)[0] > -4.8 && piece(t)).length : 0, more = 3*tris.length-had-beyond;
    assert.ok(more <= 8000,"room "+room+": "+more+" corners"); if (piece) assert.ok(beyond > 0 && beyond <= 4000,"room "+room+": "+beyond+" corners beyond the door");
  }
});
test("the columns stand clear of the opening and the floor's pattern, from the floor to the beam", async () => {
  const { columns } = await load("columns"), { apron } = await load("threshold"), { workshop } = await load("rooms");
  for (const [room,column] of Object.entries(columns)) for (const s of [-1,1]) {
    const kit = workshop(); column(kit,s*1.72,0,s);
    const seen = Array.from({ length:kit.data.length/4 },(_,i) => kit.data.slice(4*i,4*i+3).map(v => v/1000));
    const [xs,zs] = [0,2].map(k => seen.map(p => p[k]*(k ? 1 : s)));
    assert.ok(seen.length > 100,"room "+room);
    assert.ok(min(...xs) > apron.half+.03 && max(...xs) < 1.72+.33,`room ${room}: ${min(...xs).toFixed(3)} to ${max(...xs).toFixed(3)}`);
    assert.ok(min(...zs) > -.02 && min(...zs) < .01 && abs(max(...zs)-3.98) < .012,`room ${room}: ${min(...zs)} to ${max(...zs)} m`);
  }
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
  // The entrance has no sill to cut it in.
  for (const [name] of spaces.slice(0,14)) {
    const us = [];
    along(named(name),{ at:(u,v) => [u,v,0], tall:sill.tall, bold:.022, material:1 },{ quad:(...four) => us.push(...four.slice(0,4).map(p => p[0])) });
    assert.ok(us.length > 0,named(name)+" is not cut at all");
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
  const west = min(...over.map(t => across(t,0)[0])), last = over.filter(t => across(t,0)[0] < west+.02);
  assert.ok(last.length > 0);
  assert.ok(!last.some(t => across(t,2)[1]-across(t,2)[0] > .08),"the last E is open at its end");
  // Walking in from the south one reads the sill with its feet near: the T's bar lies to the north.
  const left = min(...under.map(t => across(t,0)[0])), bar = under.filter(t => across(t,0)[0] < left+.02);
  assert.ok(bar.length > 0);
  assert.ok(bar.every(t => across(t,1)[0] > -7.08),"the T's bar is at the far side");
});

test("in the Tide hall's floor the crests run twice as fast as their group, as they do in deep water", async () => {
  const { waveGroup, crest, swelling } = await load("patterns"), { length, speed, widest } = waveGroup;
  const near = (a, b) => assert.ok(abs(a-b) < 1e-9,a+" is not "+b);
  for (const t of [-1.4,0,1.4]) near(crest(3,t)-crest(2,t),length);
  near((crest(0,1)-crest(0,0))/speed,2);
  // A crest is broadest where it meets the middle of the group. It grows before that and dies away after it.
  near(swelling(0,0),widest);
  assert.ok(swelling(0,1.4) < swelling(0,.7) && swelling(0,.7) < widest && swelling(0,-1.4) < swelling(0,-.7));
  // The next crest behind takes its place a little later: the group goes on while its crests pass through it.
  near(swelling(-1,length/speed),widest);
  assert.ok(2*widest < length,"crests never touch");
});
// What a room's pattern lays, as triangles: [a, b, c, material].
async function laid(room) {
  const { patterns } = await load("patterns"), { apron } = await load("threshold"), tris = [], tri = (a, b, c, m) => tris.push([a,b,c,m]);
  patterns[room]({ tri, quad:(a, b, c, d, m) => { tri(a,b,c,m); tri(a,c,d,m); } },apron);
  return tris;
}
const size = ([a,b,c]) => abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/2;
test("a pattern is inlaid in the floor its room has, with no ground or frame of its own", async () => {
  // Half the breadth of each room's floor, whose stone or boards end at -.005 m.
  for (const [room,half] of Object.entries({ 0:3.75, 1:4, 2:3.4, 3:1.8, 4:3.5, 7:2.1, 8:6.2 })) {
    const tris = await laid(room);
    assert.ok(tris.length > 100,"room "+room);
    for (const t of tris) {
      assert.ok(size(t) < .05,`room ${room}: one piece of ${size(t).toFixed(3)} square metres`);
      for (const [x,y,z] of t.slice(0,3)) assert.ok(abs(x) < half && y > -6.95 && y < -3.4 && z > -.003 && z < .0035,"room "+room+": "+[x,y,z].join(", "));
    }
  }
});
test("the waves in the pier's boards run from rail to rail", async () => {
  const crests = (await laid(3)).filter(t => t[3]>=256);
  assert.ok(crests.length > 100);
  assert.ok(max(...crests.map(t => across(t,0)[1])) > 1.7 && min(...crests.map(t => across(t,0)[0])) < -1.7);
});
test("the Lattice has one floor of tiles, from the sill to the far end and from wall to wall", async () => {
  const { tiles, tilesEnd, tilesSource } = await load("tiles"), tris = await laid(5), flat = tris.filter(t => across(t,1)[1] > -6.9);
  // Whole rows of squares in two colours, with one in the middle of the way in.
  assert.ok(tiles.across%2===1 && Number.isInteger(tiles.along) && tiles.along > 30);
  assert.ok(tris.every(t => t[3]===2 && across(t,2).join()===[tiles.level,tiles.level].join()));
  assert.ok(flat.length===2 && flat.every(t => across(t,0).join()===[-tiles.half,tiles.half].join() && across(t,1).join()===[-6.95,tilesEnd].join()));
  // The blocks at the walls begin at 2.555 m, and the room ends at 7 m. The band beside the last tiles is a hand's breadth at most.
  assert.ok(tiles.half > 2.555 && tilesEnd >= 7 && tilesEnd < 7.05);
  const band = tiles.half-tiles.across*tiles.pitch/2; assert.ok(band >= 0 && band < .08,band);
  // Nothing else lies on it: the strips at the edges of the deck are below it.
  const other = (await built(5)).filter(t => across(t,2)[1] < .05 && across(t,2)[1] > tiles.level+1e-4 && across(t,0)[0] > -2.3 && across(t,0)[1] < 2.3 && across(t,1)[0] > -6.9 && size(t) > .02);
  assert.deepEqual(other.map(t => t[3]),[]);
  // The shader draws the same squares as the mesh makes room for.
  assert.ok(tilesSource.includes("pitch="+tiles.pitch) && tilesSource.includes("reach="+(tiles.pitch*tiles.across/2).toFixed(5)));
});
test("the runway's marks on the Flight deck begin north of the routes on its map", async () => {
  const routes = max(...(await laid(1)).map(t => across(t,1)[1]));
  // The marks are the flat boxes down the middle, 3 cm high.
  const marks = (await built(1)).filter(t => across(t,0)[0] > -.05 && across(t,0)[1] < .05 && across(t,2)[1] > .01 && across(t,2)[1] < .03 && across(t,1)[0] > -6 && across(t,1)[1]-across(t,1)[0] > .5);
  assert.ok(marks.length > 20,marks.length); assert.ok(min(...marks.map(t => across(t,1)[0])) > routes,"one lies over a route");
});
test("the visitor's arrow is whole on the small plan, wherever one can stand and look north", async () => {
  const { compass } = await load("compass"), rooms = [0,1,2,3,4,5,7,8], { roomPath } = await load("rooms"), { gardenPath } = await load("garden"), { mailroomPath } = await load("mailroom");
  let here; const was = globalThis.document, sheet = new Proxy({ translate(...at) { here = at; } },{ get:(own, k) => own[k] ?? (() => ({ width:10 })), set:(own, k, v) => { own[k] = v; return true; } });
  globalThis.document = { createElement:() => ({ setAttribute() {}, append() {}, remove() {}, getClientRects:() => [], getContext:() => sheet, classList:{ add() {}, toggle() {} } }) };
  try {
    const plan = compass({ append() {}, querySelector:() => ({ hidden:true }) },() => []);
    for (const room of rooms) {
      let north = -9; for (let x=-3;x<=3;x+=.1) for (let y=-5;y<20;y+=.05) if (y > north && (room===7 ? gardenPath(x,y) : room===8 ? mailroomPath(x,y) : roomPath(room,x,y))) north = y;
      plan.draw(room,0,north,0,0);
      // Its tip is 19 px ahead and its outline 2 px more, both drawn 1.6 times as large on the small plan.
      assert.ok(here[1] > 1.6*21,`room ${room}: the tip is ${(1.6*21-here[1]).toFixed(1)} px off the paper`);
    }
  } finally { globalThis.document = was; }
});
test("the room's directions say what the floor at the door shows", async () => {
  const { routes } = await load("rooms"), says = { 0:/start almost together, and then part/, 1:/^(?!.*grid).*shortest ways.*curves/, 2:/branches thin out/, 3:/crest.*twice/, 4:/thrown up and folded back/, 5:/squares are the kind of grid the ant walks on/, 7:/turned on from the last by the same angle/, 8:/three questions/, 9:/rings from two touches/, 11:/star nearest/, 12:/between two mirrors/ };
  for (const [room,words] of Object.entries(says)) { assert.match(routes[room],room==='5' ? /^A floor of ivory and night-blue marble/ : /floor at the door/,room); assert.match(routes[room],words); }
});

test("the passage can be walked from the lit doors to the pier, and nobody can step into its stone", async () => {
  const { roomPath } = await load("rooms"), { passage, passageOf, built:rooms } = await load("threshold"), { wavePath } = await load("poolroom");
  const { aquariumPath } = await load("aquarium"), { skyPath } = await load("planetarium"), { hallPath } = await load("mirrors");
  const { gardenPath } = await load("garden"), { mailroomPath } = await load("mailroom");
  for (const room of [...rooms,9]) {
    const path = { 6:aquariumPath, 7:gardenPath, 8:mailroomPath, 9:wavePath, 11:skyPath, 12:hallPath }[room] ?? ((x, y) => roomPath(room,x,y)), { start, end } = passageOf(room);
    for (let y=start;y<-4.4;y+=.05) for (const x of [-.6,0,.6]) assert.ok(path(x,y),`room ${room}: ${x}, ${y.toFixed(2)}`);
    for (const [x,y] of [[.7,end+.3],[-.7,end+.1],[0,end-.05]]) assert.ok(!path(x,y),`room ${room}: ${x}, ${y}`);
  }
  // Shoulders keep clear of the jambs all the way in.
  const { door } = await load("landmarks");
  assert.ok(passage.half+.25 < door.half-.14);
  // The wave room's door is a hand and a half deep: a visitor starts in the opening itself. Everywhere else it is in the passage.
  const { doorway, hall } = await load("poolroom"), { start } = passageOf(9);
  assert.ok(start < hall.y[0] && start > hall.y[0]-doorway.deep+.1);
  for (const room of rooms) assert.ok(abs(passageOf(room).start-door.at(room)+1.45) < 1e-9,room);
});

test("from inside the passage the way back to the hall is the lit doors, and from the pier it is the whole opening", async () => {
  const { throughDoor } = await load("landmarks");
  for (const y of [-4.4,-6.9,-7.05,-7.5,-8.5]) {
    assert.ok(throughDoor(3,0,y,0,-1,0),"looking south from y="+y);
    assert.ok(!throughDoor(3,0,y,0,1,0),"looking north from y="+y);
  }
  // From half a metre a line to the jamb beside the doors misses them, and so does one to the floor.
  assert.ok(!throughDoor(3,0,-8.5,1,-.45,0) && !throughDoor(3,0,-8.5,0,-1,-4));
  // The wave room's passage is shallow: its lit door stands at the back of an alcove, as wide as the opening.
  const { doorway } = await load("poolroom"), { passageOf } = await load("threshold"), { door } = await load("landmarks"), y = passageOf(9).start, far = y-(door.at(9)-doorway.deep);
  assert.ok(far > 0 && far < .3,"the visitor stands before the glass");
  for (const u of [-.98,-.6,0,.6,.98]) assert.ok(throughDoor(9,0,y,doorway.half*u/far,-1,0),"on the glass at "+u);
  for (const u of [-1.04,1.04]) assert.ok(!throughDoor(9,0,y,doorway.half*u/far,-1,0),"on the jamb at "+u);
});

test("inside the passage there is stone or a lit door wherever one looks, except out to the world", async () => {
  const { passage } = await load("threshold"), { door } = await load("landmarks"), tris = atTheDoor(await built(3)), minus = (a, b) => a.map((v,i) => v-b[i]);
  const cross = ([a,b,c], [d,e,f]) => [b*f-c*e,c*d-a*f,a*e-b*d], dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const hit = (from, way) => tris.some(([a,b,c]) => {
    const ab = minus(b,a), ac = minus(c,a), p = cross(way,ac), det = dot(ab,p);
    if (abs(det) < 1e-12) return false;
    const s = minus(from,a), u = dot(s,p)/det, q = cross(s,ab), v = dot(way,q)/det;
    return u >= -1e-6 && v >= -1e-6 && u+v <= 1+1e-6 && dot(ac,q)/det > 0;
  });
  const open = [];
  for (const from of [[0,passage.start,1.8],[.6,passage.start,1.8],[-.6,-7.8,1.8],[.55,-7.2,1.8]]) for (let turn=0;turn<360;turn+=1.5) for (let rise=-80;rise<=80;rise+=8) {
    const a = turn*Math.PI/180, b = rise*Math.PI/180, way = [sin(a)*cos(b),cos(a)*cos(b),sin(b)];
    // Out through the mouth is the world. The joint at the edge of the rim is left out.
    const t = (door.at(3)+.03-from[1])/way[1], x = from[0]+t*way[0], z = from[2]+t*way[2], edge = z<0 ? 9 : (z<door.spring ? abs(x) : hypot(x,z-door.spring))-door.half;
    if (way[1] > 0 && (edge < .03 || z < .05 && abs(x) < door.half+.03)) continue;
    if (!hit(from,way)) open.push(`from ${from} toward ${turn}°, ${rise}° up`);
  }
  assert.deepEqual(open.slice(0,4),[],open.length+" ways out");
});

// Each pattern is checked against its rule, worked out here another way.
test("in the floor of Twin orbits two paths of the same system run as one, and then part", async () => {
  const { pair } = await load("patterns"), apart = pair[0].map((p,i) => hypot(...p.map((v,k) => v-pair[1][i][k])));
  assert.ok(apart[0] < .021 && max(...apart.slice(0,400)) < .6 && apart.at(-1) > 20 && pair[0].at(-1)[0]*pair[1].at(-1)[0] < 0,[apart[0],max(...apart.slice(0,400)),apart.at(-1)].join());
  // Lorenz's equations hold along the way, by the differences between the points themselves.
  for (const path of pair) for (let i=1;i<path.length-1;i+=37) {
    const [x,y,z] = path[i], rate = [10*(y-x),x*(28-z)-y,x*y-8/3*z];
    for (let k=0;k<3;k++) assert.ok(abs((path[i+1][k]-path[i-1][k])/.01-rate[k]) < 1,`step ${i}, ${k}`);
  }
});
test("in the floor of the Flight deck every way is the shortest there is", async () => {
  const { ports, ways, greatCircle } = await load("patterns"), on = ([a,b]) => [cos(a*Math.PI/180)*cos(b*Math.PI/180),cos(a*Math.PI/180)*sin(b*Math.PI/180),sin(a*Math.PI/180)];
  const angle = (p, q) => Math.acos(min(1,on(p).reduce((sum,v,k) => sum+v*on(q)[k],0)));
  assert.ok(ways.length > 5);
  for (const [a,b] of ways) { const way = greatCircle(ports[a],ports[b],22), long = way.slice(1).reduce((sum,p,i) => sum+angle(way[i],p),0); assert.ok(abs(long-angle(ports[a],ports[b])) < 1e-5,a+" to "+b); }
  // London to Los Angeles, 8,800 km, goes over Greenland's latitude though both lie far south of it.
  assert.ok(abs(6371*angle(ports.LHR,ports.LAX)-8780) < 60);
  assert.ok(max(...greatCircle(ports.LHR,ports.LAX,40).map(p => p[0])) > 60);
});
test("in the floor of the Axon grove the branches thin out by Rall's rule", async () => {
  const { thinner, fork } = await load("patterns");
  assert.ok(abs(2*thinner**1.5-1) < 1e-12 && fork.levels >= 7 && fork.shorter < 1);
});
test("in the floor of the Spiral pavilion the path winds outward, is thrown up and comes back nearer the middle", async () => {
  const { winding } = await load("patterns"), up = winding.map(p => p[2]), out = winding.map(p => hypot(p[0],p[1]));
  const first = up.findIndex(z => z > 1), back = up.findIndex((z,i) => i > first && z < .1);
  assert.ok(first > 1000 && back > first && back < winding.length,first+", "+back);
  assert.ok(out[first] > 2*out[0] && min(...out.slice(back,back+700)) < .8*out[first]);
  for (let i=1;i<winding.length-1;i+=97) { const [x,y,z] = winding[i], rate = [-y-z,x+.2*y,.2+z*(x-5.7)]; for (let k=0;k<3;k++) assert.ok(abs((winding[i+1][k]-winding[i-1][k])/.02-rate[k]) < .2,i+", "+k); }
});
test("in the floor of the Glass garden the seeds are turned by the golden angle and never crowd", async () => {
  const { golden, seed } = await load("patterns"), phi = (1+Math.sqrt(5))/2;
  assert.ok(abs(golden-2*Math.PI/phi**2) < 1e-12);
  const all = Array.from({ length:400 },(_,i) => seed(i+1));
  for (let i=0;i<all.length;i++) { assert.ok(abs(hypot(...all[i])**2-i-1) < 1e-9); for (let j=0;j<i;j++) assert.ok(hypot(all[i][0]-all[j][0],all[i][1]-all[j][1]) > 1.5,i+" and "+j); }
});
test("in the floor of the Sorting hall the lit way goes from one answer to the next, to one box", async () => {
  const { taken } = await load("patterns");
  assert.equal(taken.length,4); assert.equal(taken[0],0);
  for (let n=1;n<4;n++) assert.equal(taken[n]>>1,taken[n-1]);
});
test("in the planetarium's floor every point belongs to its nearest star", async () => {
  const { starField, cells } = await load("patterns"), inside = (poly, [x,y]) => { let odd = false; poly.forEach(([a,b],i) => { const [c,d] = poly[(i+1)%poly.length]; if (b>y !== d>y && x < a+(c-a)*(y-b)/(d-b)) odd = !odd; }); return odd; };
  const area = { half:1.3, from:-6.9, to:-4.9 }, stars = starField(area), polys = cells(stars,area);
  assert.ok(stars.length > 24 && stars.every(([x,y]) => abs(x) < area.half && y > area.from && y < area.to));
  for (let n=1;n<600;n++) {
    const p = [(n*.754877666%1*2-1)*area.half,area.from+(n*.569840291%1)*(area.to-area.from)], own = polys.findIndex(poly => inside(poly,p)), off = stars.map(([x,y]) => hypot(x-p[0],y-p[1]));
    assert.ok(own >= 0 && off[own]-min(...off) < 1e-9,p+" lies in the cell of star "+own);
  }
});
test("in the hall of mirrors one figure is repeated between two mirrors", async () => {
  const { reflected, between } = await load("patterns"), figure = reflected(0), same = (p, q) => hypot(p[0]-q[0],p[1]-q[1]) < 1e-9;
  // It is not its own mirror image, or nobody could see that the next one is turned round.
  assert.ok(figure.flat().some(([x,y]) => !figure.flat().some(q => abs(q[0]+x) < .004 && abs(q[1]-y) < .004)));
  // Each image is the one before it, seen in the mirror between the two; and two mirrors make them all.
  for (let n=-2;n<3;n++) {
    const line = (2*n+1)*between, next = reflected(n+1).flat();
    reflected(n).flat().forEach(([x,y],i) => assert.ok(same([2*line-x,y],next[i]),"image "+(n+1)));
  }
});
test("in the wave room rings spread from two touches and cross", async () => {
  const { touches, rings } = await load("waveroom"), { readFileSync } = require("node:fs"), source = readFileSync(require("node:path").join(__dirname,"../../assets/emergence/waveroom.js"),"utf8");
  // The floor's own line in the shader, worked out here: one height for each touch.
  const drawn = source.match(/vec2 waves=(cos\(.*\)), crest;/)[1].replace(/\$\{f\(rings\)\}/,rings).replace(/\$\{touches\[(\d)\]\.map\(f\)\.join\(\)\}/g,(_,i) => touches[i].join());
  const waves = new Function("cos","distance","vec2","p","return "+drawn.replace(/^cos\(([\d.]+)\*vec2\((.*)\)\)$/,"[$2].map(v => cos($1*v))"));
  const high = (x, y) => waves(cos,([a,b],[u,v]) => hypot(a-u,b-v),(u,v) => [u,v],{ xy:[x,y] }).reduce((sum,v) => sum+v,0);
  assert.equal(touches.length,2);
  const [[a,b],[c,d]] = touches;
  assert.ok(b===d && a===-c,"the two lie side by side");
  const wave = 2*Math.PI/rings;
  assert.ok(abs(a) > wave && abs(a) < 1.45 && b > -6.9 && b < -4.9,"both lie in the floor, apart from one another");
  // Half way between them the two are in step: the water there stands twice as high as one ring alone.
  let crest = 0;
  for (let y=-6.9;y<-4.9;y+=.005) crest = max(crest,high(0,y));
  assert.ok(crest > 1.98,"a crest of "+crest);
  // A quarter of a wave to one side, one of them has come half a wave farther, and they cancel.
  for (const x of [-wave/4,wave/4]) assert.ok(abs(high(x,b)) < 1e-9,high(x,b)+" at "+x);
});
test("a path keeps its shape when it is laid with fewer points", async () => {
  const { lean } = await load("patterns"), path = Array.from({ length:400 },(_,i) => [cos(i*.02)*(1+i*.002),sin(i*.02)*(1+i*.002)]), few = lean(path,.003);
  assert.ok(few.length < 80 && few.length > 20,few.length);
  for (const [x,y] of path) assert.ok(few.slice(1).some(([u,v],i) => { const [a,b] = few[i], dx = u-a, dy = v-b, t = max(0,min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy))); return hypot(a+t*dx-x,b+t*dy-y) < .0031; }));
});
test("the small plan shows the whole passage of every doorway, over the ground of the room's own plan", async () => {
  const { compass } = await load("compass"), { passageOf } = await load("threshold"), rooms = [0,1,2,3,4,5,6,7,8,9,11,12];
  let here;
  const fills = [], sheet = new Proxy({ fillRect(...at) { fills.push({ at, tone:this.fillStyle }); }, translate(...at) { here = at; } },{ get:(own, k) => own[k] ?? (() => ({ width:10 })), set:(own, k, v) => { own[k] = v; return true; } });
  const element = () => ({ setAttribute() {}, append() {}, remove() {}, getClientRects:() => [], getContext:() => sheet, classList:{ add() {}, toggle() {} } }), was = globalThis.document;
  globalThis.document = { createElement:element };
  try {
    const plan = compass({ append() {}, querySelector:() => ({ hidden:true }) },() => []);
    for (const room of rooms) {
      fills.length = 0; plan.draw(room,0,0,0,0);
      // The passage is the one strip as wide and as long as that, whatever the plan's scale. Nothing may be drawn on it after.
      const passage = passageOf(room), shape = (passage.mouth-passage.end+.1)/(2*passage.half), k = fills.findLastIndex(({ at:[,,w,h] }) => abs(h/w-shape) < .02);
      assert.ok(k >= 0,"room "+room+" has no passage on its plan");
      const [x,y,w,h] = fills[k].at;
      assert.ok(x > 0 && y > 0 && x+w < 320 && y+h < 320,"room "+room+": off the paper");
      // It lies due south of the visitor, who stands in the middle of the room and whose mark is drawn last, and as far off as it is.
      const scale = w/(2*passage.half);
      assert.ok(abs(x+w/2-here[0]) < .01,"room "+room+": not in line with the door");
      assert.ok(abs(y+h/2-here[1]+scale*(passage.end+passage.mouth)/2) < .01,"room "+room+": not where the door is");
      for (const { at:[a,b,c,d] } of fills.slice(k+1)) assert.ok(a >= x+w-.01 || a+c <= x+.01 || b >= y+h-.01 || b+d <= y+2,"room "+room+": something lies over the passage");
    }
  } finally { globalThis.document = was; }
});
