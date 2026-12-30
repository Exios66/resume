// Where it happens: the city, the kitchen, the machines and the light.
// The seven groups of film tests are listed in owlcot-film.cjs.
const assert = require('node:assert/strict');
const { test, before } = require('node:test');
const { film, record, wings } = require('./owlcot-film.cjs');

let scene;
before(async () => { ({ scene } = await film); });

// One stroke that only this part of the skyline makes, how far it reaches across the city, and which of a frame's four cameras it is seen through.
const SKYLINE = {
  'the needle tower': ['fillRect,76,-68.2,16,1.5', 76, 92, 2], 'the pyramid': ['moveTo,234,0', 234, 302, 2],
  'the wheel': ['ellipse,236,-52,21,21', 215, 257, 2], 'the Capitol': ['ellipse,157,-38,9,12', 129, 185, 2], 'the Sphere and its glow': ['ellipse,116,-15,13,13', 90, 142, 2],
  'the lake': ['fillRect,-400,-8,1300,10', -400, 900, 3], 'the koi screen': ['roundRect,112,-73,21,36', 112, 133, 3], 'the coffee screen': ['roundRect,186,-57,31,25', 186, 217, 3],
};
const drawn = (calls) => new Set(calls.map((call) => call.slice(0, 5).join()));

test('the whole skyline is there while he looks out, by night and by day', () => {
  for (const night of [true, false]) for (let ms = 16600; ms <= 20200; ms += 400) {
    const strokes = drawn(record(ms, night, 280).calls);
    for (const [name, [stroke]] of Object.entries(SKYLINE)) assert.ok(strokes.has(stroke), `${name} is missing at ${ms} ms, ${night ? 'night' : 'day'}`);
  }
});

test('a landmark is only left out while it is off the frame', () => {
  const seen = {};
  for (const width of [184, 224, 280]) for (let ms = 0; ms < scene.cycle; ms += 100) {
    const { calls } = record(ms, true, width), strokes = drawn(calls);
    const cameras = calls.filter(([name, scale]) => name === 'setTransform' && scale !== 1);
    for (const [name, [stroke, from, to, camera]] of Object.entries(SKYLINE)) {
      const [, zoom, , , , dx] = cameras[camera];
      if (to*zoom + dx <= 0 || from*zoom + dx >= width) continue;
      seen[name] = (seen[name] || 0) + 1;
      assert.ok(strokes.has(stroke), `${name} is missing at ${width} dots, ${ms} ms`);
    }
  }
  for (const name of Object.keys(SKYLINE)) assert.ok(seen[name] > 100, `${name} was only in the frame ${seen[name]} times`);
});

test('the espresso machine stands in a kitchen, which never covers the window he looks out of', () => {
  const wall = (calls) => calls.some(([name, x, y, w, h]) => name === 'fillRect' && [x, y, w, h].join() === '346,-98,86,98');
  for (const night of [true, false]) assert.ok(wall(record(9000, night).calls), 'the stone wall behind the machine');
  // The camera's right edge while he looks out at the city
  for (const width of [184, 224, 280]) for (let ms = 16600; ms <= 20200; ms += 200) {
    const { calls } = record(ms, true, width), at = calls.findIndex(([name, x, , w]) => name === 'fillRect' && x === 346 && w === 86);
    assert.ok(at > 0, `the kitchen is drawn at ${ms} ms`);
    const [, zoom, , , , dx] = calls.slice(0, at).findLast(([name, scale, , , , x]) => name === 'setTransform' && scale !== 1 && x !== 0);
    assert.ok(346*zoom + dx >= width, `the kitchen is out of the frame at ${ms} ms on a wall of ${width}`);
  }
});

test('the racks turn while they work, the coffee steams, and the floor mirrors the room', () => {
  // The blades of the first fan, by how far round they are
  const blades = (ms) => record(ms).calls.flatMap(([name, x, y], i, calls) => (name === 'translate' && Math.abs(x - 225.4) < 1e-6 && y === -43.5 ? [calls[i + 1][1]] : [])).join();
  assert.equal(blades(1000), blades(2000), 'still before the job');
  assert.notEqual(blades(8000), blades(8030), 'turning at work');
  assert.equal(blades(18000), blades(19000), 'still again after it');
  // Steam is the only thing filled in this tone.
  const steam = (ms) => record(ms).calls.filter(([name, value]) => name === 'fillStyle' && /^rgba\(242,0,0,0\.\d/.test(String(value))).length;
  assert.ok(steam(6500) >= 5, 'over the machine as it pours');
  assert.equal(steam(3700), 0, 'and not before');
  for (const width of [184, 224]) assert.ok(record(9000, true, width).calls.some(([name, what, , , wide]) => name === 'drawImage' && what === 'itself' && wide === width), 'the mirror');
});

test('by day a haze calms the scene while the camera sweeps, and Hermes stays in front of it', () => {
  // Everything painted over the whole frame, after the blank wall it starts from
  const hazes = (ms, night) => record(ms, night).calls.flatMap(([name, ...at], i) => (name === 'fillRect' && at.join() === '0,0,224,90' ? [i] : [])).slice(1);
  for (const ms of [5800, 14500, 27900]) {
    const { calls } = record(ms, false), found = hazes(ms, false), hermes = wings(calls.slice(found[1])).cups;
    assert.equal(found.length, 2, `over the city and over the room at ${ms} ms`);
    assert.ok(hermes.length, `he and his cup come after the haze at ${ms} ms`);
    // The camera has to come back after the haze, or everything after it lands off the wall.
    assert.ok(calls[found[1] + 1][0] === 'setTransform' && calls[found[1] + 1][1] !== 1, `the camera is back at ${ms} ms`);
    assert.equal(hazes(ms, true).length, 0, 'none at night');
  }
  // The first pan to the racks has a dimming of its own, over the city alone, so MORNINGSTAR stays in view.
  for (const ms of [2500, 3000]) assert.equal(hazes(ms, false).length, 1, `only the city dims at ${ms} ms`);
  for (const ms of [500, 9000, 12000, 18000]) assert.equal(hazes(ms, false).length, 0, `clear at ${ms} ms`);
});
