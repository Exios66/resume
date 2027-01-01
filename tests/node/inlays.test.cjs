// The sixteen round stones in the path to the museum: where they lie, that there is one for every room and hall, and the rules that the
// four patterns made for them are worked out from.
const test = require("node:test"), assert = require("node:assert/strict");
const museum = name => import("../../assets/emergence/"+name+".js"), { abs, hypot, PI } = Math;
const near = (a, b, by, says) => assert.ok(abs(a-b) <= by,says+": "+a+", not "+b);
// Everything a pattern lays, as shapes with a material.
const drawn = draw => { const shapes = []; draw({ quad:(a,b,c,d,w) => shapes.push([w,a,b,c,d]), tri:(a,b,c,w) => shapes.push([w,a,b,c]), box:() => assert.fail("an inlay is flat") }); return shapes; };

test("sixteen stones lie two by two between the compass and the steps, inside the green bands, and no two touch", async () => {
  const { pathway, laid, placeOf } = await museum("inlays"), { steps, entrancePath } = await museum("portico"), edge = laid.radius+laid.rim;
  assert.equal(pathway.length,16);
  const at = pathway.map((_,k) => placeOf(k));
  for (const [k,[x,y]] of at.entries()) {
    assert.ok(hypot(x,y+23.4)-edge > 2.62,"stone "+k+" lies on the compass");
    assert.ok(y+edge < steps.foot-.5 && abs(x)+edge < 2.75,"stone "+k);
    assert.ok(entrancePath(x,y),"one can stand on stone "+k);
    for (const [u,v] of at.slice(0,k)) assert.ok(hypot(x-u,y-v) > 2*edge,"stone "+k+" touches another");
  }
});

test("the path shows every room with a door off the hall once, and each of the four halls below", async () => {
  const { pathway } = await museum("inlays"), { spaces } = await museum("rooms"), { sites } = await museum("undercroft");
  assert.deepEqual(pathway.slice(12).map(({ room, site }) => [room,site]),sites.map((_,k) => [13,k]));
  const rooms = pathway.slice(0,12).map(({ room }) => room);
  assert.equal(new Set(rooms).size,12); assert.ok(rooms.every(room => room < 13 && spaces[room]));
  // The gallery upstairs has none: it is a floor of the hall and no exhibit of its own.
  assert.deepEqual([...Array(13).keys()].filter(room => !rooms.includes(room)),[10]);
});

test("every pattern fills its stone, in the three materials that the sheet has a colour for", async () => {
  const { pathway, inlay } = await museum("inlays"), { made } = await museum("materials"), colours = [made("ivory",1),made("verde"),inlay,0];
  for (const [k,{ draw, middle:[x,y], wide }] of pathway.entries()) {
    const shapes = drawn(draw), reach = Math.max(...shapes.flatMap(([,...points]) => points.map(([u,v]) => hypot(u-x,v-y))));
    assert.ok(shapes.length >= 30 && reach > wide*.95,"stone "+k+" is bare: "+shapes.length+", "+reach/wide);
    for (const [w,...points] of shapes) { assert.ok(colours.includes(w),"stone "+k+" has material "+w); assert.ok(points.flat().every(Number.isFinite)); }
  }
});

test("the nautilus keeps its shape as it grows", async () => {
  const { shell, shellAt } = await museum("inlays");
  for (const t of [-2,-1.3,-.5]) near(shellAt(t+1)/shellAt(t),shell.grows,1e-9,"each turn against the last");
  const step = shellAt(0)/shellAt(-1/shell.chambers); for (const i of [3,9,15]) near(shellAt(-i/shell.chambers)/shellAt(-(i+1)/shell.chambers),step,1e-9,"each chamber against the last");
});

test("a brass point lies wherever two rings cross, and nowhere else", async () => {
  const { crossings, touches, pathway, inlay } = await museum("inlays"), { apart, length, rings } = touches, found = crossings();
  // Walk once round each ring of the left touch, and see where it passes over a ring of the right one.
  const walked = [], steps = 7200;
  for (let i=1;i<=rings;i++) for (let j=1;j<=rings;j++) {
    const at = a => [i*length*Math.cos(a)-apart,i*length*Math.sin(a)], over = a => { const [x,y] = at(a); return hypot(x-apart,y)-j*length; };
    for (let n=0;n<steps;n++) {
      let [a,b] = [(n+.5)*2*PI/steps,(n+1.5)*2*PI/steps]; if (over(a)*over(b) >= 0) continue;
      for (let k=0;k<40;k++) { const m = (a+b)/2; if (over(a)*over(m) <= 0) b = m; else a = m; }
      walked.push(at(a));
    }
  }
  assert.ok(walked.length > 80); assert.equal(found.length,walked.length);
  for (const [x,y] of walked) assert.equal(found.filter(([u,v]) => hypot(x-u,y-v) < 1e-6).length,1,"no point at "+[x,y]);
  // The stone has one on each crossing that it is wide enough for, of eight triangles, and a larger one of fourteen on each touch.
  const inside = walked.filter(([x,y]) => hypot(x,y) < 1.05).length, brass = drawn(pathway.find(({ room }) => room===9).draw).filter(([w,...points]) => w===inlay && points.length===3);
  assert.ok(inside > 40); assert.equal(brass.length,8*inside+2*14);
});

test("every place inside a realm is nearest to its own star, and the realms cover the stone", async () => {
  const { stars, realms } = await museum("inlays"), area = shape => abs(shape.reduce((sum,[x,y],i) => { const [u,v] = shape[(i+1)%shape.length]; return sum+(x*v-u*y)/2; },0));
  realms.forEach((shape,k) => shape.forEach(([x,y]) => { const own = hypot(x-stars[k][0],y-stars[k][1]); for (const [u,v] of stars) assert.ok(own <= hypot(x-u,y-v)+1e-9,"realm "+k); }));
  near(realms.reduce((sum,shape) => sum+area(shape),0),2.6*2.6,1e-9,"nothing is left over and nothing is shared");
});

test("the mirrors show one wedge eight times, each copy the mirror image of the one beside it", async () => {
  const { copies, splinters, shown } = await museum("inlays");
  assert.equal(copies,8); assert.equal(splinters.length,7);
  for (const [,...corners] of splinters) {
    assert.ok(corners.length >= 3);
    for (const c of corners) {
      assert.ok(abs(c[0]) <= 1 && c[1] > 0 && c[1] < 1);
      for (let k=0;k<copies;k++) {
        // The mirror between two copies stands half way from one's middle to the other's, counted from north by way of east.
        const [x,y] = shown(k,c), [u,v] = shown(k+1,c), twice = (2*k+1)*2*PI/copies;
        near(u,y*Math.sin(twice)-x*Math.cos(twice),1e-9,"across, in copy "+k); near(v,x*Math.sin(twice)+y*Math.cos(twice),1e-9,"along, in copy "+k);
      }
    }
  }
});
