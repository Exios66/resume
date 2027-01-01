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
  // A centimetre wider, and the stones on either side are in the way: the doorway is there to be looked at.
  assert.ok(reaching(y+.04,y-.85,1.08+.01).length > 20 && reaching(y-.95,-8.9,.94+.01).length > 20);
  assert.equal(reaching(y+.04,y-.85,1.08-.004).length,0);
  assert.equal(reaching(y-.95,-8.9,.94-.004).length,0);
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
test("the pattern fills its frame and stays inside it, and no seam of the pier shows through", async () => {
  const { patterns } = await load("patterns"), { made } = await load("materials"), { apron } = await load("threshold"), tris = [];
  const tri = (a, b, c, m) => tris.push([a,b,c,m]);
  patterns[3]({ tri, quad:(a, b, c, d, m) => { tri(a,b,c,m); tri(a,c,d,m); } },apron);
  for (const t of tris) for (const [x,y,z] of t.slice(0,3)) assert.ok(abs(x) <= apron.half+1e-6 && y >= apron.from-1e-6 && y <= apron.to+1e-6 && z >= .0140 && z <= .0165,[x,y,z].join(", "));
  const crests = tris.filter(t => t[3]===made("verde"));
  assert.ok(crests.length > 100);
  assert.ok(max(...crests.map(t => across(t,0)[1])) > apron.half-.01 && min(...crests.map(t => across(t,0)[0])) < .01-apron.half);
  const seams = (await built(3)).filter(t => t[3]===2 && across(t,2)[1] < .02 && across(t,1)[0] > apron.from && across(t,1)[1] < apron.to);
  assert.ok(seams.length > 0 && seams.every(t => across(t,0)[0] > 1.39 || across(t,0)[1] < -1.39),"a seam lies under the apron");
});
test("the room's directions say what the floor at the door shows", async () => {
  assert.match((await load("rooms")).routes[3],/floor at the door.*crest.*twice/);
});

test("the passage can be walked from the lit doors to the pier, and nobody can step into its stone", async () => {
  const { roomPath } = await load("rooms"), { passage } = await load("threshold");
  assert.ok(roomPath(3,0,passage.start));
  for (let y=passage.start;y<-4.4;y+=.05) for (const x of [-.6,0,.6]) assert.ok(roomPath(3,x,y),x+", "+y.toFixed(2));
  for (const [x,y] of [[.7,-7],[-.7,-6],[0,-8.6],[1.2,-5.9]]) assert.ok(!roomPath(3,x,y),x+", "+y);
  for (const room of [0,1,2,4,5]) assert.ok(!roomPath(room,0,-7),"room "+room+" has no passage yet");
  // Shoulders keep clear of the jambs all the way in.
  const { door } = await load("landmarks");
  assert.ok(passage.half+.25 < door.half-.14);
});

test("from inside the passage the way back to the hall is the lit doors, and from the pier it is the whole opening", async () => {
  const { throughDoor } = await load("landmarks");
  for (const y of [-4.4,-6.9,-7.05,-7.5,-8.5]) {
    assert.ok(throughDoor(3,0,y,0,-1,0),"looking south from y="+y);
    assert.ok(!throughDoor(3,0,y,0,1,0),"looking north from y="+y);
  }
  // From half a metre a line to the jamb beside the doors misses them, and so does one to the floor.
  assert.ok(!throughDoor(3,0,-8.5,1,-.45,0) && !throughDoor(3,0,-8.5,0,-1,-4));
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
