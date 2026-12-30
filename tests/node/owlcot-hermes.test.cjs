// Hermes himself: his wings, his eyes, his cups and his hearts.
// The seven groups of film tests are listed in owlcot-film.cjs.
const assert = require('node:assert/strict');
const { test, before } = require('node:test');
const { film, record, all, tiltedCup, wings } = require('./owlcot-film.cjs');

let scene;
before(async () => { ({ scene } = await film); });

/** The furthest any point of a wing's edge moves from its shoulder, in pixels of the wall. */
const jump = (now, old) => Math.max(...now.edge.map(([x, y], n) => Math.hypot(x - now.shoulder[0] - old.edge[n][0] + old.shoulder[0], y - now.shoulder[1] - old.edge[n][1] + old.shoulder[1])))*now.zoom;

/** Is a point inside a closed edge? */
const within = (edge, [x, y]) => edge.reduce((inside, [ax, ay], i) => {
  const [bx, by] = edge.at(i - 1);
  return (ay > y) !== (by > y) && x < (bx - ax)*(y - ay)/(by - ay) + ax ? !inside : inside;
}, false);

test('his wings never jump between frames, from one loop into the next', () => {
  assert.ok(jump({ zoom: 1.7, edge: [[4, 0]], shoulder: [0, 0] }, { edge: [[0, 0]], shoulder: [0, 0] }) > 6, 'the camera counts');
  let before = wings(record(0).calls), rode = 0;
  for (let frame = 1; frame <= 1800; frame += 1) {
    const now = wings(record((frame % 1800)*1000/60).calls);
    assert.ok(now[0] && now[1], `both wings at frame ${frame}`);
    now.forEach((wing, i) => {
      const old = before[i], { shoulder, shown } = wing;
      assert.ok(jump(wing, old) < 6, `wing ${i} jumps ${jump(wing, old).toFixed(1)} at ${(frame/60).toFixed(2)} s`);
      // A shoulder rides with him, and changes sides only while its wing is out of sight.
      if (!shown || !old.shown) return;
      assert.ok(Math.hypot(shoulder[0] - old.shoulder[0], shoulder[1] - old.shoulder[1]) < 7, `shoulder ${i} jumps at ${(frame/60).toFixed(2)} s`);
      rode += 1;
    });
    before = now;
  }
  assert.ok(rode > 1800, `only ${rode} shoulders followed`);
});

test('his wings keep clear of his eyes', () => {
  let checked = 0;
  for (let ms = 0; ms < scene.cycle; ms += 50) {
    const now = wings(record(ms).calls);
    assert.ok(now[0] && now[1], `both wings at ${ms} ms`);
    // As he turns or leans, an eye slides out of sight past the root of the near wing, where the wing has melted away.
    for (const { edge, front, solid } of now) for (const eye of front ? now.eyes : []) {
      const over = [...edge.filter(eye.inside), ...within(edge, eye.centre) ? [eye.centre] : []];
      const cover = Math.max(0, ...over.map(solid));
      assert.ok(cover < .6, `a wing covers an eye at ${ms} ms, ${cover.toFixed(2)} solid`);
      checked += 1;
    }
  }
  assert.ok(checked > 200, `only ${checked} pairs compared`);
});

test('a wing is on the cup whenever he carries it on foot', () => {
  const far = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by);
  const gap = ({ edge }, cup) => Math.min(...edge.map((point) => far(point, cup)));
  // One wing puts the empty cup down, fetches the full one, lifts it off the sill and sets it on the desk. The carried cup is the one that moves.
  for (const [side, start, end] of [[0, 4500, 4850], [1, 7300, 7800], [1, 20800, 21100], [0, 28450, 28750]]) {
    for (let ms = start; ms <= end; ms += 50) {
      const now = wings(record(ms).calls), before = wings(record(ms - 20).calls).cups;
      const moved = now.cups.map((cup, i) => far(cup, before[i])), carried = now.cups[moved.indexOf(Math.max(...moved))];
      assert.ok(Math.max(...moved) > .02, `a cup moves at ${ms} ms`);
      assert.ok(gap(now[side], carried) < 6, `${gap(now[side], carried).toFixed(1)} away at ${ms} ms`);
    }
  }
  // He has a wingtip on the full cup before he has steadied from the landing, and lifts it clear of the edge of the bar.
  // Each cup is measured two above its base, and the bar's top is at -15.
  const [tray, him] = [wings(record(7100).calls), wings(record(7850).calls)];
  const middle = (him[0].shoulder[0] + him[1].shoulder[0])/2;
  let full = tray.cups.reduce((a, b) => (b[0] > a[0] ? b : a));
  const checked = { eye: 0, wingtip: 0, bar: 0 };
  for (let ms = 7100; ms <= 7850; ms += 25) {
    const now = wings(record(ms).calls), last = full;
    full = now.cups.toSorted((a, b) => far(a, last) - far(b, last))[0];
    // His right eye, as we see it, reaches to 8 beside the middle and down to -13. A cup is ten wide and six high.
    if (full[1] - 4.4 < -13) { checked.eye += 1; assert.ok(full[0] - 5 - middle > 8, `the cup passes his eye at ${ms} ms`); }
    if (ms <= 7450) { checked.wingtip += 1; assert.ok(gap(now[1], full) < 1.5, `${gap(now[1], full).toFixed(1)} away at ${ms} ms`); }
    // It only comes down once it is beside him, clear of everything on the bar, and never passes his eyes.
    if (full[0] - middle > 15) { checked.bar += 1; assert.ok(full[1] + 2 < -15, `the cup dips to ${(full[1] + 2).toFixed(1)} at ${ms} ms`); }
  }
  for (const [what, times] of Object.entries(checked)) assert.ok(times > 5, `the ${what} was only checked ${times} times`);
  assert.ok(full[0] - middle < 10 && full[1] > -10, 'the full cup reaches his side');
  // Both hold it for each sip, between his shoulders.
  for (const ms of [8500, 9000, 9700, 21600, 22300, 25400, 26200]) {
    const now = wings(record(ms).calls), chest = [0, 1].map((axis) => (now[0].shoulder[axis] + now[1].shoulder[axis])/2);
    const held = now.cups.toSorted((a, b) => far(a, chest) - far(b, chest))[0];
    for (const wing of [now[0], now[1]]) assert.ok(gap(wing, held) < 7, `${gap(wing, held).toFixed(1)} away at ${ms} ms`);
  }
});

test('between sips the cup stays out at his side, with one wing on it and its handle in view', () => {
  // Straight under his beak, a cup looks like an open mouth.
  const away = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by);
  let faces = 0, backs = 0;
  for (const [side, start, end] of [[1, 7850, 8050], [1, 10250, 13150], [1, 21150, 21250], [0, 22850, 24850], [0, 26750, 27050]]) {
    for (let ms = start; ms <= end; ms += 50) {
      const now = wings(record(ms).calls), [left, right] = now;
      const middle = (left.shoulder[0] + right.shoulder[0])/2, height = left.shoulder[1];
      const held = now.cups.toSorted((a, b) => away(a, [middle, height + 10]) - away(b, [middle, height + 10]))[0];
      const out = (held[0] - middle)*(side ? 1 : -1);
      assert.ok(out > 8 && out < 12, `the cup is ${out.toFixed(1)} out at ${ms} ms`);
      const holding = now[side];
      assert.ok(Math.min(...holding.edge.map((point) => away(point, held))) < 5, `no wing on the cup at ${ms} ms`);
      // From behind he has no beak to keep clear of, and the wing is on the far side of him.
      if (!now.eyes.length) { backs += 1; continue; }
      faces += 1;
      assert.ok(holding.front, `the wing is behind him at ${ms} ms`);
      const beak = now.eyes.reduce((sum, { centre }) => sum + centre[0], 0)/now.eyes.length;
      assert.ok(Math.abs(held[0] - beak) > 7, `the cup is under his beak at ${ms} ms`);
    }
  }
  assert.ok(faces > 50 && backs > 20, `${faces} from the front, ${backs} from behind`);
});

test('all three sips tilt around the beak and level the cup before lowering', () => {
  for (const [start, end] of [[8450, 9750], [21540, 22460], [25300, 26300]]) {
    assert.equal(tiltedCup(start), undefined);
    for (let ms = start+150; ms < end-100; ms += 50) {
      const cup = tiltedCup(ms);
      assert.ok(cup && cup.angle < -.05, `tilted at ${ms} ms`);
      assert.ok(Math.abs(cup.rimX) < .1 && Math.abs(cup.rimY + 11.2) < .4, `rim at beak at ${ms} ms`);
    }
    assert.equal(tiltedCup(end), undefined);
  }
});

test('Hermes leaves the cup on the sill throughout the pivot', () => {
  for (let ms = 15700; ms <= 20650; ms += 50) {
    const { calls } = record(ms);
    const onSill = calls.findIndex(([op, x, y]) => op === 'translate' && x === 179 && y === 0);
    assert.ok(onSill >= 0, `cup moved at ${ms} ms`);
    assert.deepEqual(calls[onSill + 1], ['rotate', 0]);
    assert.ok(calls.slice(onSill + 2, onSill + 20).some(([op, x, y]) =>
      op === 'ellipse' && x === 5.2 && y === -3.6), 'cup handle');
  }
});

test('he leaves the empty cup on the counter as he lands, and it stays there until the camera has gone', () => {
  const empty = wings(record(7060).calls).cups[0];
  // Beside the machine, with its base above the bar's top at -15. Each cup is measured two above its base.
  assert.ok(empty[0] > 345 && empty[0] < 362 && empty[1] + 2 < -15, `set down at ${empty}`);
  for (let ms = 7060; ms < 16500; ms += 40) {
    const { cups } = wings(record(ms).calls);
    assert.ok(cups.some((cup) => Math.hypot(cup[0] - empty[0], cup[1] - empty[1]) < 1e-6), `the empty cup moves at ${ms} ms`);
  }
});

test('he looks out at the city for a good while', () => {
  // The collar across his back shows only while he faces the glass.
  for (let ms = 16600; ms <= 20200; ms += 100) {
    assert.ok(record(ms).calls.some(([name, x, y]) => name === 'moveTo' && x === -9 && y === -17.4), `he faces the glass at ${ms} ms`);
  }
});

// The city's neon stays a shade under full pink, so the hearts still stand out.
test('the purest pink belongs to the coffee: it is on the still and on no frame before the sip', () => {
  const pink = (ms) => all(record(ms)).some(([name, value]) => name === 'fillStyle' && /^rgba\(\d+,255,0,(1|0\.[1-9])/.test(String(value)));
  assert.ok(pink(scene.poster));
  for (let ms = 0; ms < 8400; ms += 100) assert.ok(!pink(ms), `${ms} ms`);
});

test('a big heart beats over him at the first sip, on the still too, and he blinks now and then', () => {
  const heart = (ms) => record(ms).calls.some(([name, x, y], i, calls) => name === 'translate' && x === 335 && y < -35 && calls.slice(i, i + 5).some((call) => String(call) === 'moveTo,0,3.6'));
  assert.deepEqual([8400, 8800, scene.poster, 10400].map(heart), [false, true, true, false]);
  // An open eye is an oval. Shut, it is a line.
  const open = (ms) => wings(record(ms).calls).eyes.length;
  for (const ms of [1200, 7600, 23900, 24700]) assert.deepEqual([ms - 50, ms + 60, ms + 180].map(open), [2, 0, 2], `a blink at ${ms} ms`);
});
