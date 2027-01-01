// The museum's lower level, without a browser: the ride down to it, where one can walk, and what its four sites say, which
// is what their case studies say.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("node:path"), { readFileSync } = require("node:fs");
const ROOT = path.resolve(__dirname, "..", ".."), museum = name => import("../../assets/emergence/"+name+".js");
const study = slug => readFileSync(path.join(ROOT,"projects",slug+".qmd"),"utf8"), { hypot, abs, sin, cos } = Math;
const near = (a, b, by, says) => assert.ok(abs(a-b) <= by, says+": "+a+", not "+b);

test("the lift goes down and up again smoothly, and no doors stand open where the cab is not", async () => {
  const { descent, lift, ride } = await museum("lift"), whole = 2*ride.doors+ride.travel;
  for (const up of [true,false]) {
    let was = descent(up,0);
    assert.deepEqual([was.ground,was.done],[up ? 0 : lift.deep,false]);
    for (let t = .05; t <= whole+.2; t += .05) {
      const now = descent(up,t), [height,hall,above,lower] = now.hoist;
      near(height+lift.deep,now.ground,1e-9,"whoever rides stands on the cab's floor");
      if (height < -.02) assert.equal(hall,0,"the hall's doors are open over the shaft");
      if (now.ground > .02) assert.equal(lower,0,"the lower doors are open under a cab that has left");
      assert.equal(above,0,"the gallery's doors have no part in it");
      assert.ok(abs(now.ground-was.ground) <= .11 && (up ? now.ground >= was.ground : now.ground <= was.ground),"the cab jumps or turns back");
      was = now;
    }
    assert.deepEqual([was.done,was.ground,was.hoist[up ? 1 : 3]],[true,up ? lift.deep : 0,1]);
  }
});

test("the whole floor can be walked, never through the lift, a wall or a barrier, and each site can be looked into", async () => {
  const { cellar, sites, landing, lookout, cellarPath, cellarWay, siteBefore } = await museum("undercroft"), { lift } = await museum("lift");
  assert.ok(cellarPath(landing.x,landing.y));
  const key = (i,j) => i+","+j, queue = [[0,20]], seen = new Set(["0,20"]);
  for (const [i,j] of queue) for (const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]) if (!seen.has(key(a,b)) && cellarPath(a/10,b/10)) { seen.add(key(a,b)); queue.push([a,b]); }
  let open = 0;
  for (let i=-80;i<=80;i++) for (let j=-80;j<=80;j++) if (cellarPath(i/10,j/10)) {
    open++;
    assert.ok(seen.has(key(i,j)),"cut off at "+i/10+", "+j/10);
    for (const { turn } of sites) assert.ok(i/10*sin(turn)+j/10*cos(turn) < cellar.wall-.4,"through a barrier");
    // The cage is open to the north only.
    if (abs(i) > 3 || j < -2) assert.ok(hypot(i,j)/10 > lift.shaft+.3,"through the lift's cage at "+i/10+", "+j/10);
  }
  assert.ok(open > 4000);
  for (const site of sites) {
    const [x,y] = lookout(site);
    assert.ok(cellarPath(x,y));
    assert.equal(siteBefore(x,y,site.turn),sites.indexOf(site));
    assert.equal(siteBefore(x,y,site.turn+Math.PI),-1);
  }
  // The way from any corner to any other never leaves the floor.
  const spots = [[-5.2,-.5],[-4.4,1.9],[0,4.8],[4.4,1.9],[5.2,-.5],[1.6,-.6],[-1.6,-.6],[0,2.05],[0,0]];
  for (const [x,y] of spots) for (const [u,v] of spots) {
    let [a,b] = [x,y];
    const way = cellarWay(x,y,u,v);
    assert.ok(way.length);
    assert.deepEqual(way.at(-1),[u,v]);
    for (const [p,q] of way) {
      for (let t=0;t<=1;t+=.02) assert.ok(cellarPath(a+(p-a)*t,b+(q-b)*t),[x,y,"to",u,v,"leaves the floor at",a+(p-a)*t,b+(q-b)*t].join(" "));
      [a,b] = [p,q];
    }
  }
});

test("a tap inside an arch goes up to its barrier, and one on the brick round it does not", async () => {
  const { lowerroom } = await museum("lowerroom"), { sites, lookout, inSite, arch } = await museum("undercroft"), went = [];
  const room = await lowerroom({ furnish:() => ({ state:{} }) },{ go:spot => went.push(spot), ride:() => assert.fail("rode the lift") });
  for (const site of sites) {
    const [x,y] = lookout(site), eye = [x,y,1.6];
    // Aimed at a place on the face of the arch's stones.
    const at = (across,high) => {
      const [u,v] = inSite(site,across,-.05);
      went.length = 0;
      return room.tap(0,0,eye,[u-x,v-y,high-eye[2]]);
    };
    for (const [across,high] of [[0,1],[0,2.7],[1.7,1],[-1.7,1],[1.2,2.3]]) {
      assert.ok(at(across,high),site.slug+" "+across+", "+high);
      assert.deepEqual([went[0].x,went[0].y,went[0].face],[x,y,site.turn]);
    }
    for (const [across,high] of [[2,1],[-2,1],[0,3],[1.7,2.6],[-1.7,2.6],[0,arch.spring+arch.rise+.03]]) assert.ok(!at(across,high) && !went.length,site.slug+" "+across+", "+high);
  }
});

test("the pieces stand inside their halls, behind the barrier, and every point of them is somewhere", async () => {
  const { pieces, closed } = await museum("worksites"), { bay, arch } = await museum("undercroft"), { meshed } = await museum("rooms");
  assert.equal(pieces.length,4);
  pieces.concat(closed).forEach((piece,k) => {
    const mesh = meshed(piece);
    assert.ok(mesh.length > 6000 && mesh.length%12 === 0 && mesh.every(Number.isFinite),"piece "+k);
    if (piece === closed) return;
    for (let i=0;i<mesh.length;i+=4) {
      const [x,y,z] = [mesh[i]/1000,mesh[i+1]/1000,mesh[i+2]/1000];
      assert.ok(abs(x) < bay.half+.02 && y > -arch.thick && y < bay.deep+.02 && z > -.02 && z < bay.spring+bay.rise,"piece "+k+" at "+[x,y,z]);
    }
  });
});

test("the ledger's columns are the worked example the project reproduces, to the dollar", async () => {
  const { paid, filled } = await museum("undercroft"), whole = filled(paid);
  assert.deepEqual(paid.map(row => row.length),[10,9,8,7,6,5,4,3,2,1]);
  for (const row of paid) for (let k=1;k<row.length;k++) assert.ok(row[k] > row[k-1]);
  const total = Math.round(whole.reduce((sum,row) => sum+row[9],0));
  assert.match(study("loss-ledger"),new RegExp("ultimate "+total.toLocaleString("en-US")));
});

test("each site says what its case study says, that it is not open, and claims nothing more", async () => {
  const { sites, tiers } = await museum("undercroft"), { stands, boards } = await museum("siteboards");
  assert.deepEqual(sites.map(site => site.slug),["loss-ledger","telematics-risk","llm-island","degen-llms"]);
  // What is painted on the boards, gathered word by word.
  const painted = boards.prints.map(print => {
    const words = [], ctx = new Proxy({}, { get:(_,name) => name === "fillText" ? text => words.push(text) : name === "measureText" ? text => ({ width:text.length*14, actualBoundingBoxAscent:10, actualBoundingBoxDescent:3 }) : /Gradient/.test(name) ? () => ({ addColorStop() {} }) : name === "font" ? "16px x" : () => {}, set:() => true });
    print.draw(ctx,1000,1000*print.h/print.w);
    return words.join(" ");
  }), all = painted.join(" | ");
  assert.equal(stands.length,4);
  assert.equal(all.match(/Not open yet/g).length,4);
  const ledger = study("loss-ledger"), drive = study("telematics-risk"), island = study("llm-island"), casino = study("degen-llms");
  const figures = [
    [[/76%/,/intervals caught 76% of what was actually paid/],[/332/,/332 real US insurer books/]],
    [[/60%/,/discounts 60% of drivers/]],
    [[/7 kinds of shock/,/\[7\]\{.stat-value\} \[kinds of shock/],[/10 questionnaires/,/\[10\]\{.stat-value\} \[questionnaires/]],
    [[/37 slot machines/,/37 slot machines/]]
  ];
  for (const [i,source] of [ledger,drive,island,casino].entries()) {
    const board = painted[boards.prints.indexOf(stands[i])];
    for (const [words,proof] of figures[i]) {
      assert.match(board,words);
      assert.match(source,proof);
    }
  }
  assert.equal(tiers.length,5);
  const firstPrice = boards.prints.indexOf(stands.at(-1))+1;
  for (const [i,tier] of tiers.entries()) {
    assert.ok(painted[firstPrice+i].includes(tier),tier);

  }
  assert.ok(drive.includes("It files "+tiers.slice(0,-1).join(", ")+" and "+tiers.at(-1)));
  const every = all+JSON.stringify(sites);
  assert.match(every,/Not affiliated with (MGM|the real Mandalay Bay)/);
  assert.match(every,/no findings/);
  assert.match(every,/synthetic|made up/);
  assert.doesNotMatch(every,/american family|amfam/i);
  for (const { note } of sites) assert.ok(note.length < 215,note);
});

test("the lower level has its own place in the stamp, the guest book and the music", async () => {
  const { ROOMS } = await museum("guestbook-rules"), { spaces, spaceOf } = await museum("scores"), { spaces:named } = await museum("rooms");
  assert.equal(ROOMS.at(-1),"lower");
  assert.equal(spaceOf(13),"lower");
  // Every room is in the list but the last: the court before the museum is no stop on the tour, and its music is its own.
  assert.equal(spaces.length,named.length-1);
  assert.equal(spaceOf(named.length-1),"forecourt");
  assert.match(readFileSync(path.join(ROOT,"assets/emergence/room-marks.js"),"utf8"),/lower:\["The lower level"/);
});
