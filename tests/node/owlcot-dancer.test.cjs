// The small pixel-art Hermes is plain, even and in the colours of the room, and dances while the chat loads.
// The seven groups of film tests are listed in owlcot-film.cjs.
const assert = require('node:assert/strict');
const { test, before } = require('node:test');
const { film, record, words, frame, small, skin } = require('./owlcot-film.cjs');

let sprite;
before(async () => { ({ sprite } = await film); });

/** A colour as [hue in degrees, relative luminance]. */
function read(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)/255), high = Math.max(r, g, b), span = high - Math.min(r, g, b);
  const hue = span ? 60*(high === r ? ((g - b)/span + 6)%6 : high === g ? (b - r)/span + 2 : (r - g)/span + 4) : NaN;
  const [x, y, z] = [r, g, b].map((v) => (v <= .04045 ? v/12.92 : ((v + .055)/1.055)**2.4));
  return [hue, .2126*x + .7152*y + .0722*z];
}

/** One step of the dance, as rows of the letters its parts are set in. */
function drawn({ wide, high, cells }) {
  return Array.from({ length: high }, (_, y) => Array.from(cells.slice(y*wide, (y + 1)*wide), (ink) => ' CDWKGBLMN'[ink]).join(''));
}

test('the small Hermes is a few flat blocks, as plain as the film round him, and never leaves his screen', () => {
  // His coat, wings, face, eyes, beak and blush each have one colour, so there is no shading on him.
  assert.equal(new Set(sprite.INKS.night.slice(1, 7)).size, 6);
  assert.equal(sprite.INKS.night.length, 10, 'and three for the meter');
  for (let step = 3; step < sprite.LENGTH; step++) {
    const rows = drawn(sprite.dance(step, .5)), his = rows.flatMap((row, y) => [...row].flatMap((part, x) => ('CDWKGB'.includes(part) ? [[x, y, part]] : [])));
    assert.ok(his.every(([x, y]) => x > 2 && x < sprite.WIDE - 3 && y > 2), `inside the screen at step ${step}`);
    const parts = new Set(his.map(([, , part]) => part)), turning = step >= 43 && step <= 49;
    if (!turning) assert.equal([...parts].sort().join(''), 'BCDGKW', `his whole face at step ${step}`);
    // He is plain inside: at most three in ten neighbouring squares of his differ in colour. Texture or shading would make it more.
    const pairs = rows.flatMap((row) => [...row].map((part, x) => part + (row[x + 1] || ' '))).filter(([one, two]) => 'CDWKGB'.includes(one) && 'CDWKGB'.includes(two));
    const edges = pairs.filter(([one, two]) => one !== two).length/pairs.length;
    assert.ok(edges <= .3, `${edges.toFixed(2)} of his squares meet another colour at step ${step}`);
    // Two ears stand at the corners of a broad head, with nothing between them.
    const top = rows.findIndex((row) => row.includes('C')), ears = rows[top].match(/C+/g);
    assert.equal(ears.length, 2, `two ears at step ${step}`);
    // The film's top edge fades while the camera is close, so he dances lower then.
    if (step > 54) assert.ok(Math.min(...his.map(([, y]) => y)) >= 7, `his ears at step ${step}`);
  }
  assert.ok(!drawn(sprite.dance(sprite.LENGTH + 3, 1)).join('').match(/[CDWKGB]/), 'he has left over the top');
});

test('he wears the colours of the room, by night and by day, and stands clear of the screen in both', () => {
  // The darkest dots of each wall, which his screen is made of
  const screens = { night: '#06191f', day: '#12525a' }, skins = { night: skin('night'), day: skin('day') };
  for (const [room, screen] of Object.entries(screens)) {
    const { C, D, W, K, G, L, N } = skins[room], bright = (hex) => read(hex)[1] + .05, against = (one, two = screen) => Math.max(bright(one)/bright(two), bright(two)/bright(one));
    for (const hex of [C, D]) assert.ok(read(hex)[0] > 170 && read(hex)[0] < 200, `${hex} is one of the teals of the film`);
    assert.ok(read(G)[0] > 15 && read(G)[0] < 45, `${G} is warm`);
    assert.ok(against(C) >= 3, `coat ${against(C).toFixed(1)}:1 by ${room}`);
    assert.ok(against(W) >= 7, `face ${against(W).toFixed(1)}:1 by ${room}`);
    assert.ok(against(W, K) >= 7 && against(L, N) >= 3, `eyes on his face and lit cells beside dark ones, by ${room}`);
  }
  for (const part of 'CDW') assert.ok(read(skins.night[part])[1] < read(skins.day[part])[1], 'dimmer at night');
  const [dark, light] = [true, false].map((night) => new Set(small(record(9000, night)).canvas.squares.map(([colour]) => colour.split(' ')[0])));
  assert.ok(dark.size >= 6 && light.size >= 6, 'he is drawn in both');
  assert.ok([...dark].every((hex) => sprite.INKS.night.includes(hex)) && [...light].every((hex) => sprite.INKS.day.includes(hex)), 'each theme uses its own skin');
});

test('his squares are enlarged by a whole number and only ever taken down, so they stay even as the camera moves', () => {
  for (const [width, size] of [[184, 5], [224, 5], [224, 10]]) for (const ms of [4400, 5400, 7000, 9000, 12000]) {
    const shot = record(ms, true, width, size), him = small(shot), room = frame(shot, 'chat');
    const across = him.dancing ? sprite.WIDE : 10, by = him.canvas.width/across, on = him.wide*(room.right - room.left)/36*size;
    assert.ok(Number.isInteger(by), `${by} pixels to a square`);
    assert.ok(him.canvas.width >= on - 1 && him.canvas.width < on + across + 1, `${him.canvas.width} pixels taken down to ${on.toFixed(1)}`);
    assert.ok(him.canvas.squares.length > 20, `he is drawn at ${ms} ms`);
    assert.ok(him.canvas.squares.every(([, ...at]) => at.every((value) => value%by === 0)), 'whole squares');
  }
});

test('he is drawn no finer than the film: one of his squares is always larger than a dot of the wall', () => {
  for (const width of [184, 224]) for (const ms of [8200, 9000, 9700]) {
    const shot = record(ms, true, width), him = small(shot), room = frame(shot, 'chat');
    const dots = him.wide*(room.right - room.left)/36/sprite.WIDE;
    assert.ok(dots > 1.1 && dots < 2, `a square covers ${dots.toFixed(2)} dots at ${ms} ms on a wall of ${width}`);
  }
});

/** Which squares of a picture are inked, whatever their colours: as laid on the screen, and as made. */
const squares = ({ wide, cells }) => [...cells].map((ink, i) => (ink ? `${i % wide},${Math.floor(i/wide)},${sprite.INKS.night[ink]}` : '')).filter(Boolean).join(' ');
function seen(ms) {
  const { canvas } = small(record(ms)), by = canvas.width/10, found = [];
  for (const [colour, x, y, wide] of canvas.squares) for (let i = 0; i < wide/by; i++) found.push(`${x/by + i},${y/by},${colour.split(' ')[0]}`);
  return found.join(' ');
}

test('he dances until the chat opens, then a smaller one stands beside its name', () => {
  assert.equal(small(record(3400)), null, 'the screen is off until the fans turn');
  const poses = new Set();
  for (let ms = 3900; ms < 9800; ms += 50) {
    const shot = record(ms), him = small(shot);
    assert.ok(him?.dancing, `he dances at ${ms} ms`);
    assert.equal(words(shot).chat.length, 0, `no chat yet at ${ms} ms`);
    poses.add(him.look);
  }
  assert.ok(poses.size >= 45, `${poses.size} pictures`);
  // Then a smaller one stands beside the name, and stays there while the chat is on.
  for (const width of [184, 224]) for (const ms of [10500, 12000, 14300]) {
    const shot = record(ms, true, width), him = small(shot);
    assert.ok(him && !him.dancing, `he is there at ${ms} ms`);
    const { chat } = words(shot), room = frame(shot, 'chat'), zoom = (room.right - room.left)/36;
    assert.equal(chat.length, 4, `open at ${ms} ms`);
    assert.ok(room.left + (him.x + him.wide - 281)*zoom < chat[0].left, 'beside the name');
    assert.ok(him.x > 281 + 1.5 && him.y > -49.5 + 1.5, 'inside the screen');
  }
  assert.equal(record(29900).fine.chat, undefined);
  // He hops for the heart, and his eyes smile.
  assert.notEqual(squares(sprite.corner('glad')), squares(sprite.corner('open')), 'a smile looks like one');
  assert.equal(seen(12900), squares(sprite.corner('glad')), 'glad of the heart');
  assert.equal(seen(12300), squares(sprite.corner('open')), 'and calm before it');
});

test('he spins once: only then does he turn his back, and it lasts three steps', () => {
  const back = Array.from({ length: sprite.LENGTH }, (_, step) => step).filter((step) => step > 2 && !drawn(sprite.dance(step, .5)).join('').includes('W'));
  assert.deepEqual(back, [45, 46, 47]);
});
