// The sixteen round stones in the path to the museum: where they lie, that there is one for every room and hall, and the rules that the
// four patterns made for them are worked out from.
const test = require("node:test"), assert = require("node:assert/strict");
const museum = name => import("../../assets/emergence/"+name+".js"), { abs, hypot, atan2, PI } = Math;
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

test("a brass point lies wherever two rings of equal age cross, and nowhere else", async () => {
  const { crossings, touches } = await museum("inlays"), found = crossings();
  assert.ok(found.length > 80);
  for (const [x,y] of found) for (const s of [-1,1]) { const rings = hypot(x-s*touches.apart,y)/touches.length; near(rings,Math.round(rings),1e-6,"rings from a touch"); assert.ok(rings < touches.rings+.01 && rings > .99); }
});

test("every place inside a realm is nearest to its own star, and the realms cover the stone", async () => {
  const { stars, realms } = await museum("inlays"), area = shape => abs(shape.reduce((sum,[x,y],i) => { const [u,v] = shape[(i+1)%shape.length]; return sum+(x*v-u*y)/2; },0));
  realms.forEach((shape,k) => shape.forEach(([x,y]) => { const own = hypot(x-stars[k][0],y-stars[k][1]); for (const [u,v] of stars) assert.ok(own <= hypot(x-u,y-v)+1e-9,"realm "+k); }));
  near(realms.reduce((sum,shape) => sum+area(shape),0),2.6*2.6,1e-9,"nothing is left over and nothing is shared");
});

test("the mirrors show one wedge eight times, each copy the mirror image of the one beside it", async () => {
  const { copies, splinters, shown } = await museum("inlays");
  for (const [,...corners] of splinters) for (const c of corners) {
    assert.ok(abs(c[0]) <= 1 && c[1] < 1);
    for (let k=0;k<copies;k++) {
      const [x,y] = shown(k,c), [u,v] = shown(k+1,c), mirror = (k+.5)*2*PI/copies;
      near(hypot(x,y),hypot(u,v),1e-9,"as far out");
      const turn = (atan2(x,y)+atan2(u,v))/2-mirror; near(abs(Math.sin(2*turn)),0,1e-9,"as far from the mirror between them");
    }
  }
});
