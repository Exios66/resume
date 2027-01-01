# The doorway at the Tide hall: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A visitor to the Tide hall arrives inside an ivory and bronze doorway, walks out over an apron that shows a wave group, and leaves through the same passage.

**Architecture:** A new module, `threshold.js`, builds the doorway and says which rooms have it; every other room keeps today's. The shared stones of `materials.js`, compiled only into the hall today,
are compiled into those rooms too. Arrival and leaving use the walk that is there (`walkTo`, `follow`), with two new places to walk between.

**Tech Stack:** WebGL2 ES modules in `assets/emergence/`, no build step; Node's test runner; pytest with Playwright; Quarto 1.10.19 copies assets to `docs/`.

**Spec:** [2027-01-01-museum-architecture-design.md](2027-01-01-museum-architecture-design.md), approved by the owner on 1 January 2027. This is step 2 of its order of work.

## Global Constraints

- One room only: the Tide hall, number 3. Every other room draws exactly as before.
- The opening stays 2.16 m wide and 3.23 m high. Nothing on the floor stands more than 4 mm proud of what was there.
- Arriving takes at most 2.5 seconds, and any key, tap or drag ends it at once.
- Less motion: arrival is as today, at once, at the stopping place (y = -4.4), with no walk.
- In the passage no more than 1% of the stone has a colour channel at 250 or more, and its average is darker than the world's in the first picture.
- No extra draw calls, at most 4,000 more corners (179,589 today), at most 5% more time a frame, measured side by side in one run.
- The pattern is worked out from its rule. No plaque claims a result.
- Commits carry the owner's git identity, no AI credit lines and no session links. Push each one as it is made. `docs/` only by rendering. Screenshots only on the `evidence` branch.
- Two flat faces over each other are at least 0.4 mm apart (`emergence.test.cjs`, "no two floors lie at one height").

## Review Focus

1. A key pressed while arriving: the visitor stands in the passage and can walk either way out of it. Task 4.
2. Turning round in the passage, half a metre from the lit doors: they are drawn whole, and a tap on them leaves. Tasks 4 and 5.
3. Leaving from the side of the pier: the way goes round the fluted shaft, not into it. Task 5.
4. A slow device: the walk out ends by the clock, not by the number of frames. Task 4.
5. A phone held upright: the arch is in the first picture and the lintel can be read on the way back. Tasks 2 and 3.

## Files

| File | What it is for |
| --- | --- |
| Create `assets/emergence/threshold.js` | Which rooms have the new doorway, where its passage can be walked, and its stone, bronze and words |
| Create `assets/emergence/patterns.js` | One function for each room's pattern; here, the wave group |
| Modify `assets/emergence/inscription.js` | Words in a straight line, on a wall or a floor |
| Modify `assets/emergence/landmarks.js` | Lends its lit doors; the door can be tapped from inside the passage |
| Modify `assets/emergence/rooms.js` | Picks the doorway; the passage is walkable; the pier's seams stop at the apron; a sentence on the pattern |
| Modify `assets/emergence/walk.js` | Library stone in these rooms, the passage's light, arrival and leaving |
| Modify `assets/emergence/compass.js` | The passage on the small plan |
| Modify `scripts/hillclimb/museum-views.cjs` | Three new places to photograph |
| Create `tests/node/threshold.test.cjs`; modify `autoresearch.checks.sh` | Geometry, pattern and walking rules, in the gate |
| Modify `tests/browser/test_browser.py`, `tests/browser/museum_chaos.py` | Light, arrival, leaving, and the random walks' own copy of the floor |

Heights over the pier, whose seams top out at 13 mm: bed 14.0 mm, stones and passage floor 15.0, bronze 16.0, letters 16.5.

---

### Task 1: The doorway in stone and bronze

**Files:** create `threshold.js`, `tests/node/threshold.test.cjs`; modify `landmarks.js`, `rooms.js` (`doorway(id,kit)`, near line 649, and `pier`), `walk.js` (the three `#if hall<0 && PLAIN` blocks at lines 266, 525 and 588), `autoresearch.checks.sh`.

**Interfaces:**
- Consumes: `made(name, cut)`, `librarySource` (materials.js); `door` (landmarks.js); the kit of `rooms.js` (`box, rod, quad, tri, bud`).
- Produces: `built: Set<number>` = `new Set([3])`; `threshold({ name, pattern }, kit): void`; `glazing(kit, y): void` exported by `landmarks.js`; the shader define `STONE`, true for `PLAIN` in the hall and in every room of `built`.

- [ ] **Step 1: Write the failing tests.** `mesh` is `interior(3, line, [])` as in `emergence.test.cjs`; `inDoorway` keeps triangles with every y below -4.9.

```js
test("the Tide hall's doorway is ivory and bronze, and only there", () => {
  const names = room => new Set(inDoorway(interior(room,line,[])).filter(m => m >= 256).map(m => (m-256)&15));
  assert.deepEqual([...names(3)].sort(), [0,1,2]);                 // verde joints, ivory, bronze
  for (const room of [0,1,2,4,5,6,7,8]) assert.equal(names(room).size, 0);
});
test("the opening keeps its size", () => { /* no vertex with -9<y<-7.1, |x|<.93 and .02<z<door.spring */ });
test("nothing in the doorway's floor is more than 4 mm over the pier", () => { /* flat faces, |x|<1.45, y<-4.9, z<.1: max z <= .017 */ });
test("the doorway costs at most 4,000 corners", () => assert.ok(mesh.length/4 <= 179589+4000));
```

- [ ] **Step 2: Run** `node --test tests/node/threshold.test.cjs`. Expected: fails, no module `threshold.js`.
- [ ] **Step 3: Build `threshold`.** It keeps the outline of `doorway` (wall 4.5 m wide, stepped head, fluted shafts, lit doors through `glazing`). Every face that was material 1 becomes `made("ivory",cut)`, every face that was 0 becomes `made("bronze")`.
  The jambs have five courses, the arch nine wedge-shaped stones, and the passage two rings of each; every stone is drawn in by 3 mm over a bed of `made("verde")`, and takes the next `cut` so that no two neighbours share a grain. The rim is 75 mm. The sill is a bronze slab, |x| ≤ 1.08, y -7.15 to -6.85.
- [ ] **Step 4: Put it in.** `rooms.js`: `built.has(id) ? threshold({ name:spaces[id][0], pattern:patterns[id] },kit) : doorway(id,kit)`. The pier's cross seams start at `i=-19` so none lies under the apron.
  `walk.js`: `STONE` replaces `hall<0 && PLAIN` round `librarySource` and round `quarried`; in the block at 525 the part that rounds the hall's plinths stays `hall<0`.
- [ ] **Step 5: Add** the test file to the `node --test` line in `autoresearch.checks.sh`, run it and `node --test tests/node/emergence.test.cjs`. Expected: all pass.
- [ ] **Step 6: Prove the other rooms did not change.** `museum-views.cjs` with `--root` on the parent commit and on this one, for `hall twin flight axon spiral lattice garden mailroom`. Expected: identical pictures, apart from moving things.
- [ ] **Step 7: Commit and push** "Give the Tide hall's doorway jointed ivory and bronze".

### Task 2: The words

**Files:** modify `inscription.js`, `threshold.js`; test `threshold.test.cjs`.

**Interfaces:** Produces `along(text, { at, tall, bold, material }, { quad }): void`, where `at(u, v)` gives the point `u` metres right of the line's middle and `v` metres over its feet.

- [ ] **Step 1: Write the failing tests.**

```js
test("words in a line are centred and as tall as asked", () => {
  const points = []; along("TIDE HALL",{ at:(u,v) => [u,v,0], tall:.16, bold:.022, material:1 },{ quad:(...p) => points.push(...p.slice(0,4)) });
  const us = points.map(p => p[0]), vs = points.map(p => p[1]);
  assert.ok(Math.abs(Math.min(...us)+Math.max(...us)) < .002);
  assert.ok(Math.max(...vs)-Math.min(...vs) > .155 && Math.max(...vs)-Math.min(...vs) < .19);
});
test("every room's name can be cut in its sill", () => { /* for all names in spaces, upper-cased: along() does not throw, and is under 1.9 m wide at .16 */ });
```

- [ ] **Step 2: Run.** Expected: fails, `along` is not exported.
- [ ] **Step 3: Implement** `along`, and lay two lines with it: `MUSEUM OF EMERGENCE`, 120 mm tall in verde, 2 mm in front of the lintel's north face, read by someone facing south; and the room's name in capitals, 160 mm tall in ivory on the bronze sill, read by someone walking in.
  A name that holds a character without a letter gets that letter added to `letters`.
- [ ] **Step 4: Run.** Expected: pass, and the corner limit of Task 1 still holds.
- [ ] **Step 5: Look at it** from `0,-4.4,180,3,0` at 375 and 1280 px. The lintel reads left to right and no letter is under 12 px tall. If it is, make the letters taller, up to the 180 mm of the lintel.
- [ ] **Step 6: Commit and push** "Cut the museum's name over the door and the room's in its sill".

### Task 3: The wave group in the apron

**Files:** create `patterns.js`; modify `threshold.js`, `rooms.js` (`routes[3]`); test `threshold.test.cjs`.

**Interfaces:** Produces `waveGroup = { length:.21, speed:.25, reach:.38, widest:.075 }`; `crest(n, t): number`; `swelling(n, t): number` (half the breadth of crest n); `patterns: { [room]: (kit, { half, from, to }) => void }`.

The apron is |x| ≤ 1.40, y -7.00 to -4.90. Across it runs time, `t = x`; along it runs distance, `s = y+5.95`. The group's middle lies at `s = speed*t`. In deep water the crests run twice as fast as the group:
`crest(n,t) = n*length + 2*speed*t`, and `swelling(n,t) = widest*exp(-((crest(n,t)-speed*t)/reach)**2)`. Crests are verde in ivory, cut off at the apron's edge; the group's path is one line of bronze, 8 mm wide.

- [ ] **Step 1: Write the failing tests.**

```js
test("the crests run twice as fast as their group", () => {
  const { length, speed, widest } = waveGroup, near = (a,b) => assert.ok(Math.abs(a-b) < 1e-9, a+" is not "+b);
  for (const t of [-1.4,0,1.4]) near(crest(3,t)-crest(2,t),length);
  near((crest(0,1)-crest(0,0))/speed,2);
  near(swelling(0,0),widest);                                        // tallest where the crest meets the group's middle
  assert.ok(swelling(0,1.4) < swelling(0,0) && swelling(0,-1.4) < swelling(0,0));   // it grows, passes and dies away
  assert.ok(2*widest < length);                                      // crests never touch
});
test("the pattern stays inside its apron", () => { /* every vertex of patterns[3]: |x|<=1.40+1e-6, -7.00<=y<=-4.90, .0140<=z<=.0165 */ });
```

- [ ] **Step 2: Run.** Expected: fails, no module `patterns.js`.
- [ ] **Step 3: Implement** the three functions and `patterns[3]`, 24 steps across, with an ivory field over a bronze bed and a 30 mm bronze border.
- [ ] **Step 4: Say what it is.** Add to `routes[3]`, which the museum's computers read out (and from Task 4 the small plan too): `The floor at the door shows a group of waves: each crest runs through it at twice its speed.`
- [ ] **Step 5: Run** both Node files. Expected: pass, corner limit included.
- [ ] **Step 6: Look at it** from `0,-7.4,0,3,.45` and `0,-8.5,0,3,0` at 375 and 1280 px.
- [ ] **Step 7: Commit and push** "Set a wave group in the floor at the Tide hall's door".

### Task 4: The passage: its light, its floor and arriving in it

**Files:** modify `threshold.js`, `rooms.js` (`roomPath`), `walk.js` (the door light near line 805; `enter` near 3382; `onpointermove`), `museum_chaos.py` (`in_a_room`, `entry_points`), `compass.js` (`views`, `roomPlan`); test `threshold.test.cjs`, `test_browser.py`.

**Interfaces:** Produces `passage = { half:.62, start:-8.5, end:-8.55 }`; `inPassage(room, x, y): boolean`, true for `built` rooms with |x| < half and end < y ≤ -5.86. `goal.arriving: true` marks the walk out.

- [ ] **Step 1: Write the failing tests.** Node: `roomPath(3,0,y)` holds for every y from -8.5 to -4.4 in steps of .05; it is false at (.7,-7), (0,-8.6) and, for room 0, at (0,-7). Browser, in Chromium:

```python
def test_the_tide_halls_passage_is_dim_and_its_world_is_bright(site, width, height):  # 375x812 and 1280x800
    # draw(0, -8.5, 0, 3, ...); a pixel is stone when its line of sight misses the opening at y = door.at(3)
    assert seen["burnt"] <= .01 and seen["stone"] < seen["world"]
def test_a_visitor_arrives_inside_the_tide_halls_doorway(site):
    # first pose y < -8; within 2.5 s of the page's clock y is within .05 of -4.4
def test_any_input_ends_the_walk_out(site, how):   # "key", "tap", "drag"
    # within .3 s of the input the walk has stopped or follows it; held forward, and held back, both move the visitor
def test_with_less_motion_the_visitor_is_at_the_stopping_place_at_once(site):
    # first pose is (0, -4.4)
def test_the_walk_out_keeps_to_the_clock_on_a_slow_device(site):
    # frames held to 4 a second: still at -4.4 within 2.5 s plus one frame
```

- [ ] **Step 2: Run them.** Expected: all fail but the less-motion one, which passes already and guards what must not change.
- [ ] **Step 3: The floor.** `roomPath` returns true where `inPassage` does. Mirror the rule in `museum_chaos.py` and add (0, -8.5) to the Tide hall's entry points.
- [ ] **Step 4: The light.** In `built` rooms the light at the door keeps its colour; for `world.y<front` its strength drops from 3.2, tuned until the test passes, with the bronze rim the brightest thing in the passage.
- [ ] **Step 5: Arriving.** With motion on, `enter` starts a `built` room at `passage.start` and calls `walkTo({ x:0, y:stop, arriving:true })`. A drag that has turned the view ends a goal that is `arriving`; keys and taps already do.
- [ ] **Step 6: The small plan.** Give the Tide hall a view of its own in `views`: `3:{ zoom:18, middle:-.9, shift:0, draw:roomPlan, route:routes[3] }`. In `built` rooms `roomPlan` draws the passage as a path 1.24 m wide down to y = -8.55, so the visitor's mark is on the paper from the first moment.
- [ ] **Step 7: Run** the new tests, both Node files, and `-k "museum and not seeded_chaos_run"`. Expected: pass.
- [ ] **Step 8: Commit and push** "Arrive inside the Tide hall's doorway and walk out of it".

### Task 5: Leaving through the passage

**Files:** modify `walk.js` (`depart`, `follow`), `landmarks.js` (`throughDoor`); test `threshold.test.cjs`, `test_browser.py` (`test_museum_room_door_leads_back_to_the_hall` takes the Tide hall as a second room).

**Interfaces:** Consumes `passage`, `built`. `throughDoor(room,x,y,dx,dy,dz,eye)` keeps its signature; from y at or below `door.at(room)` it tests the lit doors, 1.9 m further in.

- [ ] **Step 1: Write the failing tests.** Node: `throughDoor(3,0,-8.5,0,-1,0)` is true and `throughDoor(3,0,-8.5,0,1,0)` false. Browser:

```python
def test_leaving_the_tide_hall_goes_through_its_passage(site, start):   # (0, -4.4), (1.4, -5), (0, 3)
    # tap the door; the lowest y seen before the hall returns is under -8, data-space becomes -1 within 8 s, no page error
def test_the_lit_doors_can_be_tapped_from_inside_the_passage(site):
    # stop the walk out with a key, turn round, tap the glass: data-space becomes -1
```

- [ ] **Step 2: Run them.** Expected: fail; the visitor turns back at y = -5.8 today.
- [ ] **Step 3: Implement.** In a `built` room `depart` walks to (0, -5.8) with `passing:true` and the turn to the south, then on to `passage.start`, then leaves; from inside the passage it goes straight to the second leg. `follow` lets a `passing` goal go by before its turn is finished.
- [ ] **Step 4: Run.** Expected: pass, and the door's old test still passes for the first room.
- [ ] **Step 5: Commit and push** "Leave the Tide hall through its doorway".

### Task 6: Measure, photograph, review

**Files:** modify `museum-views.cjs` (`places`: `"tide-arrival":[0,-8.5,0,3,0]`, `"tide-apron":[0,-7.4,0,3,.45]`, `"tide-door":[0,-4.4,180,3,0]`), `scripts/hillclimb/README.md`, `.github/BUILDING.md`.

- [ ] **Step 1: Cost.** Parent and head in turn, five rounds, at `tide` and `tide-arrival`. Expected: the same draw calls, at most 4,000 more corners, and a median frame at most 5% longer.
- [ ] **Step 2: Engines.** The three places in Chromium, in Firefox (headed, under `xvfb-run`) and in WebKit. Expected: no WebGL error.
- [ ] **Step 3: Render**, restore `docs/sitemap.xml`, run `bash autoresearch.checks.sh` and `kpi.py` on the pushed commit. Expected: exit 0, and no page over its budget.
- [ ] **Step 4: Evidence.** Before and after at 375 and 1280 px, and a recording of arriving and leaving, to `reviews/museum-doorway-tide/` on the `evidence` branch.
- [ ] **Step 5: Review** the whole branch against the spec and this plan, and fix what holds up.
- [ ] **Step 6: Pull request** on the template, based on #304 until that lands. Show the owner the pictures. Step 3 of the spec waits for their yes.

## Where this differs from the spec

- The Tide hall links to a case study and has no Study notes; only Twin orbits, the Axon grove and the Spiral pavilion have them. The line about the pattern goes into the room's directions instead, which the small plan and the museum's computers give to everyone, screen readers included.
- "4 mm proud" is measured from the pier's seams, which already stand 13 mm over its boards.

## What this needs first

- #304, for the stones. This is built on top of it and moves to `main` when it lands.
- A branch of its own, `claude/museum-doorway-tide`.
- If #300 lands first, its picture of the Tide hall is taken again.
