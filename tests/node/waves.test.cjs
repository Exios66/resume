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

test("the computer can be walked up to, and its screen saver stays on the glass and changes at every wall", async () => {
  const { keyboard, desk, wavePath, seatAhead } = await plan(), { saver } = await import("../../assets/emergence/waveroom.js");
  assert.ok(wavePath(keyboard.x,keyboard.y));
  assert.ok(!seatAhead(desk.x,desk.y));
  assert.ok(Math.sin(keyboard.face)*(desk.x-keyboard.x)+Math.cos(keyboard.face)*(desk.y-keyboard.y) > 1.3, "it is straight ahead");
  let was = saver(0), turns = 0, seen = new Set();
  for (let t=0;t<240;t+=1/15) {
    const now = saver(t);
    assert.ok(now.x >= 0 && now.x+210 <= 320 && now.y >= 0 && now.y+105 <= 240, "off the glass at "+t);
    assert.ok(Math.hypot(now.x-was.x,now.y-was.y) < 2, "a jump at "+t);
    if (now.sun !== was.sun) { turns++; seen.add(now.sun); }
    was = now;
  }
  assert.ok(turns >= 40 && seen.size === 4);
});

test("the pier's computer can be walked up to and past, and its screen stays on the glass, asleep and in use", async () => {
  const { helm, sea } = await import("../../assets/emergence/helm.js"), { roomPath } = await import("../../assets/emergence/rooms.js"), words = [];
  assert.ok(roomPath(3,helm.keys.x,helm.keys.y) && !roomPath(3,helm.x,helm.y));
  assert.ok(Math.sin(helm.keys.face)*(helm.x-helm.keys.x)+Math.cos(helm.keys.face)*(helm.y-helm.keys.y) > 1, "it is straight ahead");
  // The panel stands at the pier's east edge, and leaves the walk past it.
  const { panels } = await import("../../assets/emergence/panels.js"), panel = panels[3];
  for (let y=-5.8;y<4.1;y+=.1) {
    assert.ok(roomPath(3,0,y) && roomPath(3,.9,y), "straight on along the pier to the boat");
    assert.equal(roomPath(3,1.4,y),Math.abs(y-panel.at[1]) > panel.w/2+.22,"east edge at "+y);
  }
  let depth = 0;
  const colours = { addColorStop() {} }, calls = { createLinearGradient:() => colours, save() { depth++; }, restore() { depth--; },
    fillText(text,x,y) { words.push(text); assert.ok(x > 0 && x < 320 && y > 0 && y < 240); }, translate(x,y) { assert.ok(x > 40 && x < 280 && y > 60 && y < 240, "the ship at "+x+","+y); } };
  const ctx = new Proxy({}, { get:(own,name) => calls[name] ?? own[name] ?? (() => {}), set:(own,name,value) => { own[name] = value; return true; } });
  for (let t=0;t<200;t+=.7) sea(ctx,t,t>100);
  assert.equal(depth,0);
  assert.ok(["WAVE LAB","press to set sail","under way"].every(text => words.includes(text)));
});

test("a place is found by its number, its name, its exhibit or another name for it", async () => {
  const { meant } = await import("../../assets/emergence/terminal.js");
  const places = [{ name:"Rotunda", words:["hall"] }, { name:"The lattice", title:"Langton’s Ant", words:["langtons-ant","ant"] }, { name:"Tide hall", title:"Wave Laboratory" },
    { name:"Glass garden", words:["koi pond"] }, { name:"Wave room", words:["pool"] }];
  const find = said => meant(places,said).map(place => place.name);
  assert.deepEqual(find("2"),["The lattice"]);
  assert.deepEqual(find("99"),[]);
  assert.deepEqual(find("GLASS garden"),["Glass garden"]);
  assert.deepEqual(find("the garden"),["Glass garden"]);
  assert.deepEqual(find("ant"),["The lattice"]);
  assert.deepEqual(find("langton"),["The lattice"]);
  assert.deepEqual(find("hall"),["Rotunda"], "a name of its own comes before a word in another");
  assert.deepEqual(find("koi"),["Glass garden"]);
  assert.deepEqual(find("wave room"),["Wave room"]);
  for (const nothing of ["","   ","the","of a","<b>","*",".","atlantis"]) assert.deepEqual(find(nothing),[],nothing);
});

test("a bench is on offer only where the way to it is clear of the alcove's walls", async () => {
  const { alcoves, into, wavePath, waveSeat } = await plan();
  let offered = 0;
  for (let x=-9.6;x<=9.6;x+=.1) for (let y=-6;y<=17;y+=.1) {
    const seat = wavePath(x,y) && waveSeat(x,y);
    if (!seat || seat.y < .1 && seat.y > -.1) continue;
    offered++;
    const nook = alcoves.find(nook => { const [u,v] = into(nook,seat.x,seat.y); return nook.bench && v > 0 && Math.abs(u) < nook.half; });
    for (let k=0;k<=40;k++) {
      const [u,v] = into(nook,x+(seat.x-x)*k/40,y+(seat.y-y)*k/40);
      assert.ok(v < 0 || Math.abs(u) < nook.half-.2, "through the wall from "+x.toFixed(1)+", "+y.toFixed(1));
    }
  }
  assert.ok(offered > 200);
});

test("there is a way on foot from every place in the room to every other, and it keeps to the floor", async () => {
  const { wavePath, waveWay } = await plan(), places = [];
  // Two more stand between a pier and the water, where only the way along the pool is open.
  for (let x=-9.4;x<=9.4;x+=1.7) for (let y=-5.6;y<=17;y+=1.7) if (wavePath(x,y)) places.push([x,y]);
  places.push([-2.85,3.4],[-2.85,9]);
  // And the front of a bench across the pool.
  places.push([8.16,6.2]);
  assert.ok(places.length > 60);
  const ends = places.filter((_,k) => k%4 === 0 || k > places.length-4);
  for (const from of places) for (const to of ends) {
    const way = waveWay(...from,...to);
    assert.ok(way,"no way from "+from+" to "+to);
    assert.deepEqual(way.at(-1),to);
    let [x,y] = from;
    for (const [u,v] of way) {
      for (let k=0;k<=1;k+=.02) assert.ok(wavePath(x+(u-x)*k,y+(v-y)*k),"off the floor from "+from+" to "+to);
      [x,y] = [u,v];
    }
  }
});

test("walls and piers hide what is behind them", async () => {
  const { sees, desk } = await plan(), door = -7.05;
  assert.ok(sees(0,-4.4,0,door) && sees(-7,6.2,desk.x,desk.y) && sees(0,13.6,0,door));
  assert.ok(!sees(-9.3,6.2,0,door), "the door from a bench, through the alcove's side");
  assert.ok(!sees(-9.3,6.2,-9.3,1.2) && !sees(-8.2,6.2,-9.3,1.2), "from one alcove into the next");
  assert.ok(sees(-9.3,6.2,-8.2,6.2) && sees(-9.3,6.2,9.3,6.2), "its own floor, and straight across the pool");
  assert.ok(!sees(-6,3.4,2,3.4), "the pool from behind a pier");
});

test("tap after tap on still water does not dig a hole", async () => {
  const { water } = await import("../../assets/emergence/ripples.js"), sheet = water();
  for (let k=0;k<60;k++) sheet.touch(2,4,.05,.22);
  assert.ok(sheet.height(2,4) >= -.1001 && sheet.height(2,4) < -.05, sheet.height(2,4));
  sheet.run(.2);
  let most = 0;
  for (let k=0;k<120;k++) { sheet.run(.1); most = Math.max(most,...sheet.draw().filter((_,i) => i%4 === 0).map(Math.abs)); }
  assert.ok(most < .2, most);
});

test("the button for the water finds water that can be seen, from every place and whichever way one faces", async () => {
  const { waterAhead, overlooks, overPool } = await plan();
  for (const [x,y] of (await floor()).filter((_,k) => k%29 === 0)) for (let angle=0;angle<6.28;angle+=.785) {
    const [u,v] = waterAhead(x,y,angle);
    assert.ok(overPool(u,v) && overlooks(x,y,u,v),"from "+[x,y,angle]+" to "+[u,v]);
  }
  assert.deepEqual(waterAhead(0,-.7,0).map(v => +v.toFixed(2)),[0,1.9],"straight ahead where nothing is in the way");
});

test("every hour has a tuning of its own", async () => {
  const { tunings } = await import("../../assets/emergence/scores.js"), { hours } = await plan();
  assert.equal(new Set(tunings).size,hours.length);
  assert.equal(tunings.length,hours.length);
});

test("a line of sight that comes down on the desk is told from one that passes it", async () => {
  const { ontoDesk, desk } = await plan(), eye = 1.8, at = (u,v,z,from = [-3,-4.4]) => ontoDesk(...from,u-from[0],v-from[1],z-eye,eye);
  assert.ok(at(desk.x,desk.y,desk.top) && at(-1.84,-1.6,desk.top), "its middle, and its corner over the water");
  assert.ok(!at(-1.2,-1.6,desk.top) && !at(desk.x,-2.9,desk.top), "beside it and in front of it");
  assert.ok(!at(desk.x,desk.y,3), "up over it");
  assert.ok(at(-1.89,-1.61,desk.top,[-3.51,6.2]) && !at(-2.55,-1.75,desk.top,[-3.51,6.2]), "past a pier that hides its middle");
  const [a,b] = desk.facing, corner = (l,d) => [desk.x+b*l+a*d,desk.y-a*l+b*d];
  for (const l of [-.7,.7]) for (const d of [-.4,.4]) assert.ok(at(...corner(l,d),desk.top));
  for (const [l,d] of [[-.75,0],[.75,0],[0,.45],[0,-.45]]) assert.ok(!at(...corner(l,d),desk.top));
});

test("all water zones answer immediately, with or without decoded samples", async () => {
  const { scores } = await import("../../assets/emergence/scores.js");
  const { bells } = await plan();
  assert.equal(bells.length, 8);
  for (const loaded of [true, false]) {
    const touches = [], washes = [];
    const { waves } = scores({
      hour:() => 0, breath() {}, chords() {},
      touch(to, at, rate) { touches.push([to, at, rate]); return loaded; },
      wash(to, at) { washes.push(at); },
      note() {}
    });
    bells.forEach((spot, k) => {
      const voice = waves.sources.find(v => v.cue === "bell"+k);
      assert.deepEqual(voice.at, [spot]);
      const destination = { zone:k };
      voice.event(destination, k);
      voice.event(destination, k+.01);
      assert.equal(touches.length, k+1);
      assert.equal(touches[k][0], destination);
      assert.equal(touches[k][1], k);
      assert.ok(touches[k][2] > 0);
      assert.equal(washes.includes(k), !loaded);
    });
  }
});
