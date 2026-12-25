// The wave room's plan and its water, without a browser.
const test = require("node:test"), assert = require("node:assert/strict");
const plan = () => import("../../assets/emergence/poolroom.js"), ripples = () => import("../../assets/emergence/ripples.js");

// Every place a visitor can walk to from the door, on a grid of a tenth of a metre.
async function floor() {
  const { wavePath } = await plan(), key = (i, j) => i+","+j, seen = new Set([key(0,-44)]), queue = [[0,-44]];
  for (const [i,j] of queue) for (const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const at = key(i+a,j+b);
    if (!seen.has(at) && wavePath((i+a)/10,(j+b)/10)) { seen.add(at); queue.push([i+a,j+b]); }
  }
  return queue.map(([i,j]) => [i/10,j/10]);
}

test("the wave room can be walked all round, into every alcove and never into the water", async () => {
  const { wavePath, overPool, alcoves, into, hall, desk, piers, pierRadius } = await plan(), walked = await floor();
  assert.ok(walked.length > 5000);
  assert.ok(wavePath(0,-5.8) && wavePath(0,-4.4), "the way in from the door is clear");
  for (const [x,y] of walked) {
    assert.ok(!overPool(x,y), x+","+y+" is over the pool");
    assert.ok(Math.hypot(x-desk.x,y-desk.y) > desk.half[1]+.2, "clear of the desk");
    assert.ok(piers.every(([u,v]) => Math.hypot(x-u,y-v) > pierRadius+.2), "clear of the piers");
  }
  for (const nook of alcoves) assert.ok(walked.some(([x,y]) => { const [u,v] = into(nook,x,y); return Math.abs(u) < nook.half && v > .3; }), "an alcove is shut: "+nook.wall+nook.at);
  // Both long walks and the far end belong to one floor.
  for (const [u,v] of [[hall.x[0]+1,6],[hall.x[1]-.8,6],[1.8,hall.y[1]-1]]) assert.ok(walked.some(([x,y]) => Math.hypot(x-u,y-v) < .2), u+","+v);
});

test("every seat in the wave room looks at the pool from inside the hall", async () => {
  const { waveSeat, onWaveSeat, alcoves, into, pool, overlooks } = await plan(), walked = await floor(), taken = new Map();
  for (const [x,y] of walked) { const seat = waveSeat(x,y); if (seat) taken.set([seat.x.toFixed(1),seat.y.toFixed(1)].join(),seat); }
  const benches = alcoves.filter(nook => nook.bench);
  for (const nook of benches) assert.ok([...taken.values()].some(({ x, y }) => { const [u,v] = into(nook,x,y); return Math.abs(u) < nook.half && v > 0 && v < nook.deep; }), "nobody can sit in "+nook.wall+nook.at);
  assert.ok([...taken.values()].some(({ x, y }) => Math.abs(y) < .1 && x > pool.x[0] && x < pool.x[1]), "nobody can sit at the edge of the pool");
  for (const { x, y, eye, face } of taken.values()) {
    assert.ok(onWaveSeat(x,y), "a tap on the seat at "+x+","+y+" means it");
    assert.ok(eye > .7 && eye < 1.4);
    // Something of the water lies ahead, a pier in the way or not.
    const seen = [-.3,-.1,.1,.3].some(turn => [3,5,7,9,11,13].some(d => { const u = x+d*Math.sin(face+turn), v = y+d*Math.cos(face+turn); return u > pool.x[0] && u < pool.x[1] && v > pool.y[0] && v < pool.y[1] && overlooks(x,y,u,v); }));
    assert.ok(seen, "no water in view from "+x.toFixed(1)+","+y.toFixed(1));
  }
});

test("water can be touched only where it can be seen", async () => {
  const { overlooks, alcoves, outOf, piers } = await plan();
  assert.ok(overlooks(0,-4.4,2,6));
  const nook = alcoves.find(({ wall }) => wall==="w"), [x,y] = outOf(nook,0,nook.deep-.34);
  assert.ok(overlooks(x,y,2,nook.at), "straight out of the alcove");
  assert.ok(!overlooks(x,y,-2,nook.at+10), "not through its side wall");
  const [u,v] = piers[0];
  assert.ok(!overlooks(u-2,v,u+4,v), "not through a pier");
});

test("the water stays level, bounded and alive for an hour", async () => {
  const { water, across, along } = await ripples(), pond = water();
  pond.settle(3600);
  const sheet = pond.draw();
  assert.equal(sheet.length,across*along*4);
  let sum = 0, most = 0;
  for (let i=0;i<sheet.length;i+=4) { assert.ok(Number.isFinite(sheet[i])); sum += sheet[i]; most = Math.max(most,Math.abs(sheet[i])); }
  assert.ok(Math.abs(sum/across/along) < .02, "it fills or drains: "+sum/across/along);
  assert.ok(most > .015 && most < .10, "the swell is "+most+" m high");
});

test("a touch sends a ring outward at one speed, and two rings pass through each other", async () => {
  const { water } = await ripples(), { swellSpeed } = await plan();
  // The rule is linear, so what a touch adds is the difference it makes. Three waters run side by side.
  const run = (...touches) => { const w = water(); w.settle(4); for (const [x,y] of touches) w.touch(x,y,.04,.2); const heard = []; for (let i=0;i<180;i++) { w.run(1/60); heard.push(w.height(2,6)); } return heard; };
  const still = run(), a = run([2,4]).map((v,i) => v-still[i]), b = run([3.5,6]).map((v,i) => v-still[i]), both = run([2,4],[3.5,6]).map((v,i) => v-still[i]);
  const first = list => list.findIndex(v => Math.abs(v) > .15*Math.max(...list.map(Math.abs)))/60;
  assert.ok(Math.abs(first(a)-2/swellSpeed) < .35, "two metres took "+first(a)+" s");
  assert.ok(first(b) < first(a));
  both.forEach((v,i) => assert.ok(Math.abs(v-a[i]-b[i]) < 1e-5));
});

test("a swell reaches the steps when it is heard to", async () => {
  const { water } = await ripples(), { swellEvery, lapsBy } = await plan(), pond = water();
  pond.settle();
  let laps = lapsBy(pond.time), heard = [], highs = [], list = [];
  for (let i=0;i<60*90;i++) {
    pond.run(1/60);
    if (lapsBy(pond.time)!==laps) { laps = lapsBy(pond.time); heard.push(pond.time); }
    list.push([pond.time,pond.height(1.8,.9)]);
  }
  assert.ok(Math.abs(heard.length-90/swellEvery) <= 1);
  for (const at of heard.slice(1,-1)) {
    const near = list.filter(([t]) => Math.abs(t-at) < swellEvery/2), [when] = near.reduce((p,q) => q[1] > p[1] ? q : p);
    highs.push(Math.abs(when-at));
  }
  assert.ok(highs.reduce((p,q) => p+q,0)/highs.length < .6, "the crest is off by "+highs.map(v => v.toFixed(1)).join(" "));
});

test("each hour blends into the next and names itself", async () => {
  const { hours, between } = await plan();
  assert.equal(new Set(hours.map(({ name }) => name)).size,4);
  for (const [i,hour] of hours.entries()) {
    const next = hours[(i+1)%hours.length];
    assert.ok(hour.said.startsWith(hour.name));
    assert.deepEqual(between(hour,next,0).water,hour.water);
    for (const [key,v] of Object.entries(between(hour,next,.5))) assert.ok([v].flat().every(Number.isFinite), key);
  }
});

test("every bell lies under the water it is touched through", async () => {
  const { bells, bellAt, drips, dripAt, dripsBy, overPool } = await plan();
  bells.forEach(([x,y],k) => assert.equal(bellAt(x,y),k));
  for (const [x,y] of drips) assert.ok(overPool(x,y));
  for (let t=0,last=dripsBy(0);t<600;t+=.1) { const now = dripsBy(t); assert.ok(now-last===0 || now-last===1, "drops come one at a time"); last = now; assert.ok(drips[dripAt(now)]); }
});
