// The player keeps pace, lays the fine print over the dots, and works for readers with their own settings.
// The seven groups of film tests are listed in owlcot-film.cjs.
const assert = require('node:assert/strict');
const { test, before } = require('node:test');
const { film, text, play, skin } = require('./owlcot-film.cjs');

before(() => film);

test('a slow machine drops to 30 frames a second and still resumes after a pause', async () => {
  const times = [];
  const player = await play((ms) => { times.push(ms); return 12; });
  for (let i = 0; i < 120; i++) player.step(17);
  const before = times.length;
  for (let i = 0; i < 60; i++) player.step(17);
  const drawn = times.length - before;
  assert.ok(drawn >= 29 && drawn <= 31, `${drawn} frames drawn in 60`);
  player.button.click(); player.button.click();
  const paused = times.at(-1);
  for (let i = 0; i < 10; i++) player.step(17);
  assert.ok(times.at(-1) > paused, 'the clock moves again');
});

test('the player lays the fine print over the wall, keeps what the wall shows of it, and wipes it for the next frame', async () => {
  const drawn = [];
  const part = { name: 'sign', left: 10.4, top: 20.2, width: 8, height: 4, draw(context, shade, size) { drawn.push([shade(1, .5, 0), shade('#de7d52', 1, 0), size]); context.fill('the word'); } };
  const player = await play(() => 1, [part]);
  player.log.length = 0;
  player.step(17);
  const [ink, clay, size] = drawn.at(-1), names = player.log.map(([name]) => name);
  // By day the brightest tone is the paper, and a colour of its own stays that colour.
  assert.equal(ink, 'rgba(238,247,245,0.5)');
  assert.equal(clay, 'rgba(222,125,82,1)');
  // From dot 9 to dot 20 across and 19 to 26 down, in the glass's own pixels.
  const spot = [9, 19, 11, 7].map((value) => value*size);
  assert.deepEqual(player.log[names.indexOf('clearRect')].slice(1), spot, 'the last frame is wiped');
  assert.deepEqual(player.log[names.indexOf('rect')].slice(1), spot, 'it stays inside its own frame');
  const word = names.indexOf('fill'), kept = names.indexOf('drawImage', word);
  assert.ok(word > names.indexOf('clip') && kept > word);
  assert.deepEqual(player.log[kept].slice(2), [9, 19, 11, 7, ...spot], 'cut to what the wall shows');
  assert.deepEqual(player.log[kept - 1], ['globalCompositeOperation', 'destination-in']);
  player.log.length = 0;
  const { log } = await play(() => 1);
  assert.ok(log.some(([name]) => name === 'putImageData'), 'the wall is drawn');
  assert.ok(log.every(([name]) => name !== 'clip'), 'nothing to print');
});

test('readers who set their own colours see a pale face on a dark screen, on dark pages and light ones', async () => {
  for (const [back, text] of [['rgb(0,0,0)', 'rgb(255,255,255)'], ['rgb(255,255,255)', 'rgb(0,0,0)']]) {
    const seen = [], part = { left: 10, top: 20, width: 8, height: 4, draw(context, shade) { seen.push([skin('night').W, skin('night').K, skin('night').C].map((ink) => shade(ink, 1, 0))); } };
    await play(() => 1, [part], { backgroundColor: back, color: text, borderTopColor: 'rgb(96,0,0)', outlineColor: 'rgb(0,0,159)' });
    assert.deepEqual(seen.at(-1), ['rgba(255,255,255,1)', 'rgba(0,0,0,1)', 'rgba(96,0,0,1)'], `face, eye and coat on ${back}`);
  }
});

test('the label for screen readers tells of the chatbot, on both pages and as built', () => {
  for (const file of ['projects/index.qmd', 'resume.qmd', 'docs/projects/index.html', 'docs/resume.html']) {
    const [canvas] = text(file).match(/<canvas[^>]*aria-label="[^"]*"[^>]*>/) || [];
    assert.ok(canvas, `${file} has a labelled canvas`);
    assert.match(canvas, /aria-label="[^"]*chatbot[^"]*"/, file);
  }
});
