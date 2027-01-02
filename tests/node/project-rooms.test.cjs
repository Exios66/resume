// What the project rooms of the museum hold: the sorting hall's pieces, its desk and its papers, and the panels and computers
// of the others. Their numbers are the case studies'.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { readFileSync } = require("node:fs");
const ROOT = path.resolve(__dirname, "..", "..");
const study = name => readFileSync(path.join(ROOT, "projects", name+".qmd"), "utf8");
const module_ = name => import("../../assets/emergence/"+name+".js");

// A drawing context that keeps the words and checks that they stay on the sheet.
function pen(w, h) {
  const words = [], gradient = { addColorStop() {} };
  let depth = 0, moved = [0,0,1];
  const stack = [], own = { font:"16px x" };
  // There are no fonts here. Half the size of the type is about what a letter takes, and its spacing comes on top.
  const wide = text => text.length*(.5*parseFloat(own.font.match(/([\d.]+)px/)[1])+(parseFloat(own.letterSpacing) || 0));
  const calls = { createLinearGradient:() => gradient, createRadialGradient:() => gradient,
    save() { depth++; stack.push([...moved]); }, restore() { depth--; moved = stack.pop(); },
    translate(x,y) { moved = [moved[0]+x*moved[2],moved[1]+y*moved[2],moved[2]]; }, scale(k) { moved[2] *= k; },
    measureText:text => ({ width:wide(text), actualBoundingBoxAscent:10, actualBoundingBoxDescent:3 }),
    fillText(text,x,y) {
      words.push(text);
      const long = wide(text), from = x-long*({ center:.5, right:1, end:1 }[own.textAlign] ?? 0);
      const [a,b,c] = [moved[0]+from*moved[2],moved[0]+(from+long)*moved[2],moved[1]+y*moved[2]];
      assert.ok(a >= -1 && b <= w+1 && c >= 0 && c <= h, text+" from "+a+" to "+b+", at "+c);
    } };
  const ctx = new Proxy({}, { get:(_,name) => calls[name] ?? own[name] ?? (() => {}), set:(_,name,value) => { own[name] = value; return true; } });
  return { ctx, words, level:() => depth };
}

test("the sorters' plate and the terminal give the case study's own numbers", async () => {
  const { sorters } = await module_("mailpieces");
  const rows = [...study("digital-mailroom").matchAll(/^\| ([^|]+?)(?: \([^|]*\))? \| ([\d.]+) \| ([\d.]+)% \| (\d+) \| (\d+) \|/gm)].map(m => [m[1],+m[2],+m[4],+m[5]]);
  assert.equal(rows.length,4);
  const order = (a,b) => a[0].localeCompare(b[0]);
  assert.deepEqual([...sorters].sort(order),rows.sort(order));
});

test("every paper on the desk is made up, says so, and is of a kind the mailroom knows", async () => {
  const { cases } = await module_("cases"), { kinds } = await module_("mailroom");
  assert.equal(cases.length,6);
  assert.equal(new Set(cases.map(paper => paper.kind)).size,kinds.length,"each kind comes up");
  for (const paper of cases) {
    assert.ok(kinds[paper.kind], paper.title);
    for (const part of ["title","head","doubt","tell"]) assert.ok(paper[part]?.length > 5, paper.title+" has no "+part);
    assert.ok(paper.body.length >= 3, paper.title+" has too little on it");
    assert.doesNotMatch(JSON.stringify(paper),/enron|american family|amfam|@(?!example\.)/i);
  }
});

test("the papers add up, and each fits on its sheet on the desk", async () => {
  const { cases } = await module_("cases"), { lying, claim } = await module_("mailpieces");
  const money = text => Math.round(100*Number(text.replace(/[$,]/g,"")));
  const [bill] = cases, { rows, total } = bill.body.find(part => part.table).table;
  for (const column of [1,2]) assert.equal(rows.reduce((sum,row) => sum+money(row[column]),0),money(total[column]));
  const said = Object.fromEntries(bill.body.flatMap(part => part.fields ?? []));
  assert.equal(money(said["Medicare paid"])+money(said["Your deductible"]),money(total[2]),"what was allowed is paid by one or the other");
  // The worked example by the desk is the same claim.
  for (const fact of ["0000-EXAMPLE","SYN-00417",total[1].slice(1),said["Medicare paid"].slice(1)]) assert.ok(claim.join().includes(fact),fact);
  for (const paper of cases) for (const stamp of ["","Merger agreement"]) {
    const page = pen(1000,1306);
    lying(paper,stamp)(page.ctx,1000,1306);
    assert.equal(page.level(),0);
    const words = page.words.join(" ");
    assert.ok(words.includes("Not a real record") && words.includes(paper.head),paper.title);
  }
});

test("the desk's monitor stands on the desk, clear of the tray, the lamp and the paper, and can be seen over", async () => {
  const { monitor, standby } = await module_("mailscreen"), { desk, seat } = await module_("mailroom");
  const [w,h] = monitor.tube.glass;
  assert.ok(Math.abs(monitor.x-desk[0])+w < .72 && Math.abs(monitor.y-desk[1]) < .42);
  assert.ok(monitor.z+h < seat.eye, "the wall is seen over it");
  // The letters nobody was sure of still land in their tray.
  assert.ok(monitor.x-.2 > desk[0]-.44+.17, "clear of the tray");
  const { width, height } = monitor.tube.setting, all = [];
  for (const [t,awake] of [...Array(60).keys()].map(k => [k*.5,false]).concat([[3,true]])) {
    const page = pen(width,height);
    standby(page.ctx,t,awake);
    assert.equal(page.level(),0);
    all.push(...page.words);
  }
  for (const words of ["mailroom@floor","[ ok ] pigeonholes · 3,302 documents","type 'help' to begin."]) assert.ok(all.includes(words),words);
});

test("the lattice's computer is out of the way in, and its ant takes the steps the exhibit's does", async () => {
  const { anthill, trail } = await module_("anthill"), { roomPath } = await module_("rooms"), { painted } = await module_("panels");
  assert.ok(roomPath(5,anthill.keys.x,anthill.keys.y) && !roomPath(5,anthill.x,anthill.y));
  assert.ok(Math.sin(anthill.keys.face)*(anthill.x-anthill.keys.x)+Math.cos(anthill.keys.face)*(anthill.y-anthill.keys.y) > 1, "it is straight ahead");
  for (let y=-5.8;y<3.9;y+=.1) assert.ok(roomPath(5,0,y) && roomPath(5,.9,y), "straight on to the highway");
  assert.ok(anthill.y < -4 && anthill.x > 1.5, "beside the visitor as they come in, not before them");
  // The squares it has painted on the glass, against the panel's own ant.
  for (const [time,awake] of [[3,false],[36,true]]) {
    const page = pen(320,240), squares = [];
    const ctx = new Proxy(page.ctx,{ get:(own,name) => name==="fillRect" ? (x,y,w,h) => { if (w<3 && h<3) squares.push([x,y]); } : own[name], set:(own,name,value) => { own[name] = value; return true; } });
    trail(ctx,time,awake);
    const steps = Math.floor(time*330), told = "step "+steps.toLocaleString("en-US");
    assert.ok(page.words.includes(told),told);
    assert.equal(squares.length,painted(steps).size);
  }
});

test("each panel's words stay on it, and it leaves the walk open", async () => {
  const { panels } = await module_("panels"), { roomPath } = await module_("rooms");
  assert.deepEqual(Object.keys(panels),["1","3","5"]);
  for (const [room,panel] of Object.entries(panels)) {
    const high = 1000*panel.h/panel.w, page = pen(1000,high);
    panel.draw(page.ctx,1000,high);
    assert.equal(page.level(),0);
    assert.ok(page.words.length > 5);
    assert.equal(roomPath(+room,panel.at[0],panel.at[1]),false);
    for (let y=-5.8;y<.9;y+=.1) assert.ok(roomPath(+room,0,y));
  }
});

test("flight labels keep the cohorts and both baselines from the case study", async () => {
  const { ahead } = await module_("panels");
  const rows = study("aeroglobe").split("\n").filter(row => /^\| \d+ minute/.test(row));
  assert.equal(rows.length,4);
  assert.deepEqual(ahead,rows.map(row => row.split("|").slice(1,-1).map(cell => cell.trim())));
});

test("every project plaque has a study and a printable backstory", async () => {
  const { origins, origin } = await module_("origins");
  assert.equal(Object.keys(origins).length,10);
  for (const slug of Object.keys(origins)) {
    const { title, notes, print } = origin(slug), page = pen(1000,500);
    assert.ok(study(slug).length > 100);
    print.draw(page.ctx,1000,500);
    assert.equal(page.words[1],title);
    assert.equal(page.words.slice(2).join(" "),notes[0]);
  }
});

test("a wall label opens only through the front and within the frame", async () => {
  const { hitsPrint } = await module_("prints");
  const { mailLabels } = await module_("mailpieces");
  const print = mailLabels.find(label => label.title==="The cost of fewer reviews").print;
  const [x,y,z] = print.at;
  assert.ok(hitsPrint(print,[x-1,y+2,z],[.5,-1,0]));
  assert.ok(!hitsPrint(print,[x,y-1,z],[0,1,0]));
  assert.ok(!hitsPrint(print,[x+print.w/2+.01,y+1,z],[0,-1,0]));
  assert.ok(!hitsPrint(print,[x,y+1,z+print.h/2+.01],[0,-1,0]));
});

test("each original study uses the displayed simulation's own equations and interval", async () => {
  const { studyLabels } = await module_("panels"), { studies } = require("../../assets/js/emergence.js");
  const labels = studyLabels(studies);
  for (const [room,study] of [[0,1],[2,0],[4,2]]) {
    const [label] = labels[room], model = studies[study], page = pen(1000,500);
    label.print.draw(page.ctx,1000,500);
    assert.equal(page.words[1],model.title);
    assert.equal(label.dt,model.dt);
    assert.deepEqual(label.rates.map(rate => rate.split(" = ")[1]),model.equations);
  }
});
