// The museum's second floor, without a browser: the lift, the gallery round the hall and the planetarium.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const museum = name => import("../../assets/emergence/"+name+".js"), atlas = name => path.join(__dirname,"../../assets/emergence/atlas",name);
const stories = () => JSON.parse(fs.readFileSync(atlas("stories.json"),"utf8")), ring = layer => JSON.parse(fs.readFileSync(atlas("ring-"+layer+".json"),"utf8"));
const between = (value, low, high, says) => assert.ok(value >= low && value <= high, says+": "+value);

// Every place that can be walked to from one spot, on a grid of a tenth of a metre, and those that cannot.
function floor(open, [x, y], far) {
  const key = (i, j) => i+","+j, start = [Math.round(x*10),Math.round(y*10)], seen = new Set([key(...start)]), queue = [start], lost = [];
  assert.ok(open(start[0]/10,start[1]/10), "nobody can stand where they arrive");
  for (const [i, j] of queue) for (const [a, b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]) {
    if (!seen.has(key(a,b)) && open(a/10,b/10)) { seen.add(key(a,b)); queue.push([a,b]); }
  }
  for (let i = -far*10; i <= far*10; i++) for (let j = -far*10; j <= far*10; j++) if (open(i/10,j/10) && !seen.has(key(i,j))) lost.push([i/10,j/10]);
  return { walked:queue.map(([i, j]) => [i/10,j/10]), lost };
}

test("the lift rises and sinks smoothly, with a pair of doors shut whenever the cab is away from their floor", async () => {
  const { journey, lift, ride } = await museum("lift"), whole = 2*ride.doors+ride.travel;
  between(whole, 5, 14, "a ride's length in seconds");
  for (const up of [true, false]) {
    let was = journey(up,0);
    assert.deepEqual([was.ground,was.done], [up ? 0 : lift.up,false]);
    for (let t = .05; t <= whole+.2; t += .05) {
      const now = journey(up,t), [height, below, above] = now.hoist;
      assert.equal(height, now.ground, "whoever rides stands on the cab's floor");
      if (height > .02) assert.equal(below, 0, "the doors below are open under a cab that has left");
      if (height < lift.up-.02) assert.equal(above, 0, "the doors above are open over the shaft");
      const step = Math.abs(now.ground-was.ground);
      assert.ok(step <= 2.2*.05 && (up ? now.ground >= was.ground : now.ground <= was.ground), "the cab jumps or turns back");
      was = now;
    }
    assert.deepEqual([was.done,was.ground], [true,up ? lift.up : 0]);
    assert.equal(was.hoist[up ? 2 : 1], 1, "the doors stand open at the end");
  }
});

test("nobody walks through the lift's cage in the hall, and there is room to wait before its doors", async () => {
  const { lift, byLift } = await museum("lift"), { hallPath } = await museum("bays");
  assert.ok(hallPath(...byLift(0,lift.stand)));
  for (let turn = 0; turn < 6.3; turn += .1) for (const r of [0,.4,lift.shaft]) {
    assert.ok(!hallPath(lift.x+r*Math.sin(turn),lift.y+r*Math.cos(turn)), "the cage can be walked through at "+turn);
  }
});

test("the gallery can be walked all the way round, clear of its bronzes, benches, wall and rail", async () => {
  const { upperPath, upperWay, benchBy, onBench, bronzes, portals } = await museum("upper"), { lift, ring, byLift } = await museum("lift");
  const landing = byLift(0,8.2), { walked, lost } = floor(upperPath,landing,11);
  assert.deepEqual(lost, []);
  assert.ok(walked.length > 4000, "only "+walked.length+" spots");
  for (const [x, y] of walked) {
    // Off the rail, a visitor is either in the lift or on the way out of it.
    assert.ok(Math.hypot(x,y) > ring.inner+.4 || Math.hypot(x-lift.x,y-lift.y) < 2.7, x+","+y+" is over the hall");
    assert.ok(Math.hypot(x,y) < ring.outer-.5);
    for (const { turn, r } of bronzes) assert.ok(Math.hypot(x-r*Math.sin(turn),y-r*Math.cos(turn)) > .7, "a bronze stands at "+x+","+y);
  }
  for (const { room, stand, turn } of portals) assert.ok(upperPath(stand*Math.sin(turn),stand*Math.cos(turn)), "the door to room "+room+" is blocked");
  // From anywhere, the way to anywhere keeps to the floor.
  for (const from of [[8.5,0],[0,8.6],[-8.5,.4],[3,-8]]) for (const to of [[8.9,0],[-6,-6],[0,8.5],landing]) {
    let [x, y] = from;
    for (const [u, v] of upperWay(x,y,...to)) {
      for (let k = 0; k <= 20; k++) assert.ok(upperPath(x+(u-x)*k/20,y+(v-y)*k/20), "the way from "+from+" to "+to+" leaves the floor");
      [x, y] = [u, v];
    }
    assert.deepEqual([x,y], to);
  }
  const seats = walked.map(([x, y]) => benchBy(x,y)).filter(Boolean);
  assert.ok(new Set(seats.map(seat => seat.face.toFixed(2))).size === 6, "six benches can be sat on");
  for (const { x, y, eye, face } of seats) {
    assert.ok(onBench(x,y)); between(eye,1.05,1.35,"eyes of someone sitting");
    assert.ok(Math.sin(face)*x+Math.cos(face)*y < 0, "a bench looks at the wall");
  }
});

test("each arch over a bench has a line drawing that keeps inside it", async () => {
  const { drawings } = await museum("drawings");
  assert.deepEqual(Object.keys(drawings).map(Number), [0,2,4,6,8,10]);
  for (const [panel, drawing] of Object.entries(drawings)) {
    let lines = 0, dots = 0;
    // The arch springs at 1.15 and rounds off to 1.74 in the middle.
    const inside = ([x, z]) => assert.ok(Math.abs(x) < 1.5 && z > .15 && z < 1.15+.594*Math.sqrt(1-(x/1.65)**2)-.04, "drawing "+panel+" leaves its arch at "+x+","+z);
    drawing({ line(points) { lines++; points.forEach(inside); }, dot(point) { dots++; inside(point); } });
    assert.ok(lines > 5 && dots > 0);
  }
});

test("the planetarium can be walked round its projector, console and couches, which look up at the sky", async () => {
  const { skyPath, skyWay, skySeat, onSkySeat, projector, desk, room } = await museum("planetarium"), { inPassage } = await museum("threshold");
  const { walked, lost } = floor(skyPath,[0,-4],8);
  assert.deepEqual(lost, []);
  assert.ok(skyPath(0,-5.8) && walked.length > 6000);
  for (const [x, y] of walked) {
    assert.ok(Math.hypot(x,y) > projector.r && (Math.hypot(x,y) < room.r-.4 || inPassage(11,x,y)));
    assert.ok(Math.abs(x-desk.x) > desk.half || Math.abs(y-desk.y) > desk.deep, "the console can be walked through at "+x+","+y);
  }
  const ends = [[0,-4],[0,4.5],[-5,-1],[5,1],[0,-1.2],[.5,-1.4],[-.6,-1.2],[4.46,3.05],[-.9,-3.1]];
  assert.ok(ends.every(at => skyPath(...at)));
  for (const from of [...ends,[4,3],[-4.5,1]]) for (const to of ends) {
    let [x, y] = from;
    for (const [u, v] of skyWay(x,y,...to)) {
      for (let k = 0; k <= 20; k++) assert.ok(skyPath(x+(u-x)*k/20,y+(v-y)*k/20), "the way from "+from+" to "+to+" is blocked at "+[x+(u-x)*k/20,y+(v-y)*k/20]);
      [x, y] = [u, v];
    }
    assert.deepEqual([x,y], to);
  }
  const seats = walked.map(([x, y]) => skySeat(x,y)).filter(Boolean);
  assert.ok(seats.length > 100 && seats.every(seat => onSkySeat(seat.x,seat.y) && seat.aim < -.3), "a couch looks at the floor");
});

test("a line of sight to each lever finds that lever, and one to the door or the sky finds none", async () => {
  const { controls, controlAt, onDesk } = await museum("planetarium");
  for (const eye of [[0,-4,1.8],[.5,-3.7,1.8],[-.4,-4.4,1.8]]) {
    for (const [name, u] of controls) { const at = onDesk(u,0,.05); assert.equal(controlAt(eye,at.map((v, i) => v-eye[i])), name); }
    for (const to of [[0,-7,1.4],[3,3,1.2],[0,6,3.5],[0,0,2.2]]) assert.equal(controlAt(eye,to.map((v, i) => v-eye[i])), null);
  }
});

test("every star has a place on the dome, and the sky empties to the study's own counts", async () => {
  const { charted, left, starAt, nearest, layers, neurons, room } = await museum("planetarium"), { counts } = stories();
  const stars = charted(new Uint8Array(fs.readFileSync(atlas("sky.bin")))), lit = sift => Array.from({ length:layers*neurons },(_, k) => left(stars[4*k+3],sift)).filter(share => share > .5).length;
  assert.equal(stars.length, 4*layers*neurons);
  assert.deepEqual([lit(0),lit(1),lit(2)], [counts.neurons,counts.above,counts.held]);
  for (let k = 0; k < layers*neurons; k += 7) {
    const [x, y, z] = starAt(stars,k,40);
    assert.ok(Math.abs(Math.hypot(x,y,z-room.spring)-room.r) < .05 && z > room.spring, "star "+k+" is off the dome");
  }
  // The star under the finger is the one found, and one that has been dimmed is not.
  const seen = ([x, y]) => ({ x:x*100, y:y*100 }), bright = 4*neurons+803, at = seen(starAt(stars,bright,12));
  assert.equal(nearest(stars,12,1,seen,at.x,at.y,12), bright);
  assert.notEqual(nearest(stars,12,2,seen,at.x,at.y,12), bright, "it did not hold up on enough new stories");
  assert.equal(nearest(stars,12,1,seen,4000,0,12), -1);
});

test("what the console says is what was recorded: the counts, the story and how it did against random pushes", async () => {
  const { guide, neurons } = await museum("planetarium"), data = stories(), says = guide(data), { counts } = data;
  assert.match(says.sifted[1].name, /^41 /); assert.match(says.sifted[1].note, /all 256 random pushes.*about 32/);
  assert.match(says.sifted[2].name, /^21 /); assert.match(says.sifted[2].note, /of the 41/);
  assert.equal(new Set(says.dial).size, data.curated.length);
  const hide = 4*neurons+803, pushed = says.pushed(hide,100,ring(4)), alone = says.chosen(hide);
  assert.equal(pushed.name, "Run and hide");
  assert.match(pushed.note, /outdoes every random push tried in its layer, and 88% on new stories/);
  assert.match(pushed.page.story, /He hid under his bed/);
  assert.equal(alone.page.story, data.openings[data.opening].plain);
  const chance = says.random(hide,5,ring(4));
  assert.equal(chance.page.story, ring(4).random[5][2]);
  assert.match(chance.note, new RegExp("theme in "+counts.themeControls+"% of random pushes, and in "+counts.themeNeurons+"% of neurons"));
  // No sentence ends in half a word: the recorded words are cut at their apostrophes.
  for (let layer = 0; layer < 8; layer++) {
    const each = ring(layer);
    assert.deepEqual([each.neurons.length,each.random.length], [neurons,counts.controls/8]);
    for (let n = 0; n < neurons; n += 31) for (const { note } of [says.pushed(layer*neurons+n,50,each),says.random(layer*neurons+n,n%256,each)]) {
      assert.doesNotMatch(note, /\b(didn|couldn|wasn|wouldn|doesn|isn|undefined|NaN)\b(?!’)/);
    }
  }
});

test("every recorded story is set whole, in letters large enough to read, wherever it is read", async () => {
  const { guide, laid, neurons } = await museum("planetarium"), data = stories(), says = guide(data);
  // About as wide as the placard's letters are. The browser measures the real ones.
  const wide = (text, size, small) => text.length*size*(small ? .56 : .44);
  const pages = says.dial.map(k => says.chosen(k).page);
  for (let layer = 0; layer < 8; layer++) {
    const each = ring(layer);
    for (let n = 0; n < neurons; n += 13) pages.push(says.pushed(layer*neurons+n,50,each).page,says.random(layer*neurons+n,n%256,each).page);
  }
  // What the buttons leave free on a small phone, on a common one upright and on its side, and on a desk.
  for (const [w,h,least] of [[288,215,14.5],[343,330,20],[612,150,17],[720,480,28]]) for (const page of pages) {
    const { rows, size, high } = laid(page,w,h,wide), of = part => rows.filter(row => row.part===part).map(row => row.text).join(" ");
    assert.ok(size>=least, page.story+" is set at "+size+" in "+w+" by "+h);
    assert.ok(rows.every(row => row.size>=14), "a label is under 14 px in "+w+" by "+h);
    assert.ok(high<=h && rows.every(row => wide(row.text,row.size,!row.part)<=w));
    // Only a word longer than a line is ever broken.
    const letters = text => text.replaceAll(" ","");
    assert.equal(of(1), page.lead); assert.equal(letters(of(2)), letters(page.story));
    if (Math.max(...page.story.split(" ").map(word => word.length)) < 20) assert.equal(of(2), page.story);
    assert.equal(of(0), "The story begins "+page.after);
  }
});

test("a story is set in even lines that keep every word", async () => {
  const { wrapped } = await museum("planetarium");
  for (const { plain } of stories().openings) for (const wide of [22,30,37]) {
    const lines = wrapped(plain,wide);
    assert.equal(lines.join(" "), plain);
    assert.ok(lines.every(line => line.length <= wide));
    assert.ok(lines.length < 3 || lines.at(-1).includes(" "), "a word is left alone: "+lines.at(-1));
  }
  assert.deepEqual(wrapped("",20), [""]);
});

test("the hall of mirrors can be walked round its figure, plinths and benches, and nothing in it stands in the way", async () => {
  const { hallPath, hallWay, hallSeat, onHallSeat, figure, plinths, hall } = await museum("mirrors"), { furniture, layFigure } = await museum("glasshouse"), { meshed } = await museum("rooms");
  const { walked, lost } = floor(hallPath,[0,-2.7],8);
  assert.deepEqual(lost, []);
  assert.ok(hallPath(0,-5.8) && walked.length > 4000, walked.length+" spots");
  // Whatever stands between the knees and the eyes keeps clear of everywhere a visitor can be.
  const spots = new Set(walked.map(([x, y]) => Math.round(x*10)+","+Math.round(y*10)));
  for (const [build, dx, dy] of [[furniture,0,0],[layFigure,figure.x,figure.y]]) {
    const mesh = meshed(build);
    assert.ok(mesh.length > 12000 && mesh.length%12 === 0 && mesh.every(Number.isFinite), "a point is nowhere");
    for (let k = 0; k < mesh.length; k += 4) {
      const [x, y, z] = [mesh[k]/1000+dx,mesh[k+1]/1000+dy,mesh[k+2]/1000];
      if (z > .4 && z < 1.95) assert.ok(!spots.has(Math.round(x*10)+","+Math.round(y*10)), "something stands at "+[x,y,z]);
    }
  }
  for (const [x, y] of walked) assert.ok(Math.abs(x) < hall.half-.5 && plinths.every(p => Math.hypot(x-p.x,y-p.y) > .7));
  // The last two give a line that only just cuts the figure's corner.
  const ends = [[0,-5.8],[-1.9,5.8],[1.9,5.8],[0,6.1],[-1.4,.2],[2.1,3.2],[0,3.2],[-2.1,-3],[-1.64,6.2],[0,.9]];
  for (const from of ends) for (const to of ends) {
    let [x, y] = from;
    for (const [u, v] of hallWay(x,y,...to)) {
      for (let k = 0; k <= 400; k++) assert.ok(hallPath(x+(u-x)*k/400,y+(v-y)*k/400), "the way from "+from+" to "+to+" is blocked");
      [x, y] = [u, v];
    }
    assert.deepEqual([x,y], to);
  }
  const seats = walked.map(([x, y]) => hallSeat(x,y)).filter(Boolean);
  assert.equal(new Set(seats.map(seat => Math.sign(seat.x)+","+Math.sign(seat.y))).size, 4, "four benches can be sat on");
  for (const { x, y, eye, face } of seats) { assert.ok(onHallSeat(x,y)); between(eye,1.05,1.35,"eyes of someone sitting"); assert.ok(Math.sin(face)*x < 0, "a bench looks at the wall"); }
});

test("each end mirror parts its two images evenly, by the average miss drawn from zero on one scale, and shows them clear of the figure", async () => {
  const { steps, always, images, ends, parted, beyond, hall, figure, view, seesMirrors, hallPath } = await museum("mirrors"), { layFigure } = await museum("glasshouse"), { meshed } = await museum("rooms");
  assert.equal(parted(0), 0);
  // How broad the figure is, and how much of what lies at some depth it hides from where a visitor is taken.
  const broad = Math.max(...meshed(layFigure).filter((_, k) => k%4 === 0).map(x => Math.abs(x/1000)).filter(x => x < .45));
  const hidden = y => broad*(y-view.y)/(figure.y-view.y);
  assert.ok(hallPath(view.x,view.y) && seesMirrors(view.x,view.y,view.face) && !seesMirrors(0,-2.7,0) && !seesMirrors(view.x,view.y,Math.PI));
  let seen = 0;
  for (const { model, ai } of [...steps,{ model:always, ai:always }]) {
    const all = images([model,ai]);
    [[-1,model],[1,ai]].forEach(([side, miss], k) => {
      const [a, b] = all.slice(2*k,2*k+2).map(({ x }) => x-side*ends.at);
      assert.ok(Math.abs(a+b) < 1e-12, "the images lean to one side");
      assert.ok(Math.abs((b-a)/miss-2*parted(1)) < 1e-12, "a mirror has a scale of its own");
      assert.ok(b+.45 < ends.half, "an image leaves its glass");
    });
    assert.ok(all.every(({ x, y }) => y === hall.north+beyond && Math.abs(x) > hidden(y)), "the figure hides the middle of an image");
    // Whoever is not led there sees them as well: no image hidden, no mirror outside even a tall phone's picture (.75 to either side).
    for (let x = -2.2; x <= 2.2; x += .05) for (let y = -6; y < 3; y += .1) for (let angle = -.8; angle <= .8; angle += .05) if (seesMirrors(x,y,angle)) {
      seen++;
      const beside = at => x+(at-x)*(all[0].y-y)/(figure.y-y);
      assert.ok(all.every(image => image.x < beside(figure.x-broad) || image.x > beside(figure.x+broad)), "an image is hidden from "+[x,y]);
      for (const at of [-1,1].map(s => s*(ends.at+ends.half))) assert.ok(Math.abs(Math.tan(Math.atan2(at-x,hall.north-y)-angle)) < .75, "a mirror is off the picture from "+[x,y,angle]);
    }
  }
  assert.ok(seen > 0, "nobody sees the mirrors from anywhere");
  assert.ok(!seesMirrors(1.2,2.1,.4), "a mirror that is off a phone's picture counts as seen");
});

test("the crowd stands in the mirrors as three columns each, from zero on one scale, clear of the frame and the figure", async () => {
  const { crowd, columns, ends, view, figure, hall } = await museum("mirrors");
  for (const counts of Object.values(crowd)) for (const [i, count] of counts.entries()) {
    const across = Math.abs(columns.at-ends.at+(i-1)*columns.apart)+columns.half*1.35, top = columns.foot+count*columns.tall;
    // Seen from where a visitor is taken, the glass lets through a little more than its own breadth at that depth.
    assert.ok(across < ends.half && (top < ends.spring || Math.hypot(across,top-ends.spring) < ends.half), "a column leaves its glass");
  }
  const inner = columns.at-columns.apart-columns.half, hidden = .33*(columns.y-view.y)/(figure.y-view.y);
  assert.ok(inner > hidden, "the figure hides a column");
  assert.ok(columns.y > hall.north);
});

test("what the hall of mirrors says holds every number it shows, and claims no more than the study does", async () => {
  const { steps, always, written, crowd, told, gathered } = await museum("mirrors");
  // Each number stands behind the one it belongs to, with nobody else named in between.
  steps.forEach(({ model, ai }, k) => {
    for (const [who, n] of [["model",model],["AI",ai],["average",always]]) assert.match(told[k].note, new RegExp("\\b"+who+"\\b(?:(?!\\bmodel\\b|\\bAI\\b|\\baverage[,:]).)*?[,: ]+"+n.toFixed(2).replace(".","\\."),"i"), told[k].note+" lacks "+who+" "+n);
    assert.ok(told[k].name.startsWith(k+1+" of 4"));
  });
  assert.ok(told[3].note.includes(written.toFixed(2)));
  for (const [who, counts] of [["the model said",crowd.model],["the AI",crowd.ai],["people said of themselves:",crowd.people]]) assert.ok(gathered.note.includes(who+" "+counts[0]+", "+counts[1]+" and "+counts[2]), gathered.note+" lacks "+who);
  // The AI's counts are one short of the others, and the words say why.
  assert.equal(crowd.model.reduce((a,b) => a+b)-crowd.ai.reduce((a,b) => a+b), 1);
  assert.match(gathered.note, /one answer unreadable/);
  assert.equal(crowd.ai[2], 0);
  const words = [...told,gathered].map(({ name, note }) => name+". "+note);
  for (const text of words) { assert.ok(text.length < 210, text); assert.doesNotMatch(text, /beat|won\b|wins|prove|knows/i); }
  // No reading of the third step makes the AI better than the average: the two are level.
  assert.match(told[2].note, /level with always guessing the average/);
});

test("a line of sight finds the figure and the two end mirrors, and not the floor, the vault or the side walls", async () => {
  const { onTwin, figure, ends, hall } = await museum("mirrors"), eye = [0,.9,1.62];
  const toward = (x, y, z) => onTwin(eye,[x-eye[0],y-eye[1],z-eye[2]]);
  for (const s of [-1,1]) assert.ok(toward(s*ends.at,hall.north,1.4) && toward(s*ends.at,hall.north,2.9));
  assert.ok(toward(figure.x,figure.y,1.2));
  for (const at of [[0,hall.north,4.6],[hall.half,2,1.4],[-1.5,2.5,0],[ends.at,hall.north,3.4],[0,-7,1.6],[2.7,hall.north,1.5]]) assert.ok(!toward(...at), at.join());
});
