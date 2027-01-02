// The museum's night skies and its entrance, without a browser. The stars are held against places looked up elsewhere.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), { spawnSync } = require("node:child_process");
const museum = name => import("../../assets/emergence/"+name+".js"), file = name => path.join(__dirname,"../../assets/emergence/firmament",name);
const sphere = (hours, degrees) => { const a = hours*Math.PI/12, b = degrees*Math.PI/180; return [Math.cos(b)*Math.cos(a),Math.cos(b)*Math.sin(a),Math.sin(b)]; };
const apart = (a, b) => Math.acos(Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2]))*180/Math.PI;
const figures = () => JSON.parse(fs.readFileSync(file("figures.json"),"utf8")).figures;
async function catalogue(name = "stars.bin") {
  const { unpacked } = await museum("firmament"), bytes = fs.readFileSync(file(name)), { n, at, look } = unpacked(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length));
  return Array.from({ length:n },(_,k) => ({ at:[...at.subarray(3*k,3*k+3)], bright:look[2*k], warm:look[2*k+1] }));
}
// Right ascension in hours, declination in degrees (J2000) and visual magnitude.
const known = { Sirius:[6.7525,-16.716,-1.46], Vega:[18.6156,38.784,.03], Polaris:[2.5303,89.264,1.98], Betelgeuse:[5.9195,7.407,.5], Rigel:[5.2423,-8.202,.13], Antares:[16.4901,-26.432,1.06], Acrux:[12.4433,-63.099,.77] };

test("the brightest stars stand where they do in the sky, as bright and as warm", async () => {
  const stars = await catalogue();
  assert.ok(stars.length > 8000, "a dark sky shows some nine thousand");
  for (const [name, [hours, degrees, bright]] of Object.entries(known)) {
    const there = stars.filter(star => apart(star.at,sphere(hours,degrees)) < .05).sort((a, b) => a.bright-b.bright)[0];
    assert.ok(there, name+" is missing");
    assert.ok(Math.abs(there.bright-bright) < .75, name+" is of magnitude "+there.bright);
  }
  const warmth = name => stars.filter(star => apart(star.at,sphere(...known[name])) < .05)[0].warm;
  assert.ok(warmth("Betelgeuse") > 1.2 && warmth("Rigel") < .2, "Orion's shoulder is red and his foot blue");
  for (let k=1;k<stars.length;k++) assert.ok(stars[k].bright >= stars[k-1].bright-.06, "the catalogue runs from bright to faint");
});

test("each of the 88 constellations is drawn between stars that are there", async () => {
  const stars = await catalogue(), list = figures();
  assert.equal(new Set(list.map(figure => figure.id)).size, 88);
  for (const { name, lines, means } of list) {
    assert.ok(lines.length && means, name);
    for (const line of lines) {
      assert.ok(line.every(k => stars[k]), name+" names a star that is not in the catalogue");
      assert.ok(line[0] !== line[1] && apart(...line.map(k => stars[k].at)) < 45, name+" has a line across half the sky");
    }
  }
  const orion = new Set(list.find(({ id }) => id === "Ori").lines.flat());
  for (const name of ["Betelgeuse","Rigel"]) assert.ok([...orion].some(k => apart(stars[k].at,sphere(...known[name])) < .05), "Orion has lost "+name);
});

test("over each room the sky stands as it does over its place", async () => {
  const { places, skyOver, apply, openAir } = await museum("firmament"), up = v => Math.asin(v[2])*180/Math.PI;
  for (const [key, place] of Object.entries(places)) {
    const sky = skyOver(key), pole = apply(sky,[0,0,1]);
    assert.ok(Math.abs(up(pole)-place.lat) < 1e-6 && Math.abs(pole[0]) < 1e-9 && Math.abs(pole[1]-Math.cos(place.lat*Math.PI/180)) < 1e-9, "the pole over "+place.from+" is not as high as its latitude, due north");
    // What the clock names stands due south at its highest, or due north when that is over the equator's far side.
    if (!place.tonight) assert.ok(Math.abs(apply(sky,sphere(place.hour,0))[0]) < 1e-9, place.from);
    // A turn and no mirror image: east stays left of south, as one sees it looking up.
    const [x, y, z] = [[1,0,0],[0,1,0],[0,0,1]].map(v => apply(sky,v)), cross = [x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
    cross.forEach((v, i) => assert.ok(Math.abs(v-z[i]) < 1e-9, "the sky over "+place.from+" is turned inside out"));
  }
  assert.ok(up(apply(skyOver(0),sphere(17.7611,-29.008))) > 40, "the heart of the Milky Way stands high over the room it is shown in");
  const { entrance } = await museum("bays");
  assert.deepEqual([0,1,2,3,4,5,6,7,8,9,10,11,12,entrance].filter(openAir), [0,1,2,3,4,5,7,8,entrance]);
});

test("the evening over the entrance is tonight's own", async () => {
  const { siderealHour, thisEvening } = await museum("firmament");
  // Greenwich mean sidereal time at noon on 1 January 2000 was 18 h 41 m 50.5 s.
  assert.ok(Math.abs(siderealHour(Date.UTC(2000,0,1,12),0)-18.69737) < 1e-4);
  const ten = thisEvening(Date.UTC(2027,0,15,18)), local = new Intl.DateTimeFormat("en-US",{ timeZone:"America/Chicago", hour:"numeric", minute:"2-digit" }).format(ten);
  assert.equal(local, "10:00 PM");
  // The clocks go forward on the first of these days and back on the second, both after the moment asked at.
  for (const now of [Date.UTC(2027,2,14,6),Date.UTC(2027,10,7,5),Date.UTC(2027,2,14,20),Date.UTC(2027,10,7,20),Date.UTC(2027,6,4,4,59,59)]) {
    const shown = ms => new Intl.DateTimeFormat("en-US",{ timeZone:"America/Chicago", month:"numeric", day:"numeric", hour:"numeric", minute:"2-digit" }).format(ms);
    assert.equal(shown(thisEvening(now)), shown(now).split(",")[0]+", 10:00 PM");
  }
  const day = 86400000, later = siderealHour(ten+day,-89.4)-siderealHour(ten,-89.4);
  assert.ok(Math.abs((later+24)%24-.0657) < .001, "the same hour comes four minutes earlier each night");
});

test("the way in leads from the court up the steps to the doors, and nowhere through stone", async () => {
  const { entrancePath, entranceWay, court, door, groundAt, podium, columns, pools } = await museum("portico");
  assert.ok(entrancePath(0,court.start) && entrancePath(0,door.y-.8), "the visitor's first and last steps");
  for (let y=court.start;y<door.y-.8;y+=.1) assert.ok(entrancePath(0,y), "something stands in the middle of the way at "+y.toFixed(1));
  for (const [x, y] of columns) assert.ok(!entrancePath(x,y), "a column can be walked through");
  assert.ok(!entrancePath((pools.inner+pools.outer)/2,-15), "a visitor walks on the water");
  assert.deepEqual([groundAt(0,-20),groundAt(0,9)], [0,podium]);
  let was = 0;
  for (let y=-5;y<8;y+=.05) { const now = groundAt(0,y); assert.ok(now >= was && now-was < .06, "the steps jump"); was = now; }
  for (const from of [[-10.7,-30],[10.7,-34],[7.5,6],[-3,court.stop]]) {
    assert.ok(entrancePath(...from), from+" is no place to set out from");
    const way = entranceWay(...from,0,door.y-.8);
    assert.deepEqual(way.at(-1), [0,door.y-.8], "no way in from "+from);
    let [a, b] = from;
    for (const [x, y] of way) {
      for (let t=0;t<=1;t+=.02) assert.ok(entrancePath(a+(x-a)*t,b+(y-b)*t), "the way from "+from+" goes through something");
      [a, b] = [x, y];
    }
  }
});

test("there is stone underfoot all the way from the court to the doors", async () => {
  const { entranceModel, groundAt, court, door } = await museum("portico"), { at, index } = entranceModel();
  const flat = [];
  for (let i=0;i<index.length;i+=3) {
    const t = [0,1,2].map(k => [0,1,2].map(c => at[3*index[i+k]+c]));
    if (Math.max(...t.map(p => p[2]))-Math.min(...t.map(p => p[2])) < .01 && t.some(p => p[0] < 1.3) && t.some(p => p[0] > 1.3)) flat.push(t);
  }
  const under = (x, y, [a,b,c]) => {
    const side = (p, q) => (q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0]), s = [side(a,b),side(b,c),side(c,a)];
    return s.every(v => v >= -1e-9) || s.every(v => v <= 1e-9);
  };
  for (let y=court.start+.013;y<door.y-.1;y+=.05) {
    const floor = flat.filter(t => under(1.3,y,t)).map(t => t[0][2]), high = groundAt(1.3,y);
    assert.ok(floor.some(z => Math.abs(z-high) < .17), "nothing to stand on at "+y.toFixed(2));
  }
});

test("a part of the sky that never ends coming is given up, and so is one whose visit is over", async t => {
  const { fetched } = await museum("firmament"), ask = globalThis.fetch, visit = new AbortController();
  t.after(() => { globalThis.fetch = ask; });
  const stalls = (_, { signal }) => new Promise((_, fail) => signal.addEventListener("abort",() => fail(signal.reason)));
  t.mock.timers.enable({ apis:["setTimeout"] });
  for (const answers of [stalls,async (at, options) => ({ ok:true, arrayBuffer:() => stalls(at,options) })]) {
    globalThis.fetch = answers;
    const given = assert.rejects(fetched("firmament/stars.bin","arrayBuffer",visit.signal),{ name:"AbortError" });
    await new Promise(setImmediate);
    t.mock.timers.tick(30000);
    await given;
  }
  // The next one to ask gets an answer.
  globalThis.fetch = async () => ({ ok:true, arrayBuffer:async () => "stars" });
  assert.equal(await fetched("firmament/stars.bin","arrayBuffer",visit.signal), "stars");
  globalThis.fetch = stalls;
  const left = assert.rejects(fetched("firmament/stars.bin","arrayBuffer",visit.signal),{ name:"AbortError" });
  visit.abort();
  await left;
});

test("stars that stalled are asked for again by the next room, and what had come is kept", async t => {
  const { skyPass } = await museum("firmament"), { fetch, self, createImageBitmap } = globalThis, asked = {};
  t.after(() => { Object.assign(globalThis,{ fetch, self, createImageBitmap }); });
  t.mock.timers.enable({ apis:["setTimeout"] });
  Object.assign(globalThis,{ self:globalThis, createImageBitmap:async () => ({}) });
  globalThis.fetch = async (at, { signal }) => {
    const name = at.pathname.split("/").pop(), turn = asked[name] = (asked[name] ?? 0)+1;
    if (name === "stars.bin" && turn === 1) return new Promise((_, fail) => signal.addEventListener("abort",() => fail(signal.reason)));
    return { ok:true, arrayBuffer:async () => new ArrayBuffer(0), json:async () => ({}), blob:async () => ({}) };
  };
  // A device whose context is lost: the sky fetches all it needs and then draws nothing.
  const sky = skyPass(new Proxy({},{ get:(_, key) => key === "isContextLost" ? () => true : /^[A-Z]/.test(key) ? 0 : () => ({}) }));
  const first = assert.rejects(sky.prepare(4),{ name:"AbortError" });
  await new Promise(setImmediate);
  t.mock.timers.tick(30000);
  await first;
  await sky.prepare(4);
  assert.equal(asked["stars.bin"], 2);
  assert.equal(asked["figures.json"], 1);
  await sky.prepare(4);
  assert.equal(asked["stars.bin"], 2);
});

// The two bakes, with a browser that is none: it paints each picture with its own name, and fails at the one it is told to.
function bake(script, folder, fails, ...names) {
  const stub = path.join(folder,"browser.cjs");
  fs.writeFileSync(stub,`const real = require("node:module"), load = real._load;
    let n = 0;
    const page = { on() {}, goto:async () => {}, clock:{ setFixedTime:async t => console.log("clock "+t.toISOString()) },
      evaluate:async (f, job) => {
        if (!job && !/convertToBlob/.test(f)) return Array.from({ length:7 },() => ({ turn:0, stand:0 }));
        if (++n === ${fails}) throw Error("This one cannot be painted");
        return Buffer.from("new").toString("base64");
      } };
    real._load = (name, ...rest) => name === "playwright" ? { chromium:{ launch:async () => ({ newPage:async () => page, close:async () => {} }) } } : load(name,...rest);`);
  return spawnSync(process.execPath,["-r",stub,path.join(__dirname,"../../scripts/build",script),path.join(folder,"out"),...names],{ encoding:"utf8" });
}

test("a bake that fails half way leaves every picture as it was", t => {
  for (const [script, files, last] of [["make-hall.cjs",["atrium.webp","plinth.webp","front.webp"],9],["make-murals.cjs",["murals.webp","firmament/skylight.webp"],2]]) {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(),"bake-"));
    t.after(() => fs.rmSync(folder,{ recursive:true }));
    fs.mkdirSync(path.join(folder,"out/firmament"),{ recursive:true });
    const all = what => files.forEach(name => assert.equal(fs.readFileSync(path.join(folder,"out",name),"utf8"),what,script+" "+name));
    files.forEach(name => fs.writeFileSync(path.join(folder,"out",name),"old"));
    assert.equal(bake(script,folder,last).status, 1, script);
    all("old");
    if (script === "make-hall.cjs") {
      assert.match(bake(script,folder,0,"front","nowhere").stderr, /No such view: nowhere/);
      all("old");
    }
    const done = bake(script,folder,0);
    assert.equal(done.status, 0, done.stderr);
    all("new");
    // The front shows one evening's sky, whenever it is baked.
    if (script === "make-hall.cjs") assert.match(done.stdout, /^clock 2027-01-15T18:00:00.000Z/);
  }
});

test("the lamplight's picture has a place for every corner of the entrance and every leaf", async () => {
  const { entranceModel } = await museum("portico"), { grown } = await museum("grove"), count = entranceModel().count+grown().length, png = fs.readFileSync(file("entrance.png"));
  // First each corner's light and then where it comes from, a pixel each, then three corners' share of the sky to a pixel.
  const wide = 512, rows = 2*Math.ceil(count/wide)+Math.ceil(Math.ceil(count/3)/wide);
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)], [wide,rows], count+" corners do not fit their light: run scripts/build/make-entrance.mjs");
});
