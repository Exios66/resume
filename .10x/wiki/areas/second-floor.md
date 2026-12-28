---
title: The second floor
summary: The museum's upstairs, minds and machines. The lift, the gallery round the hall, the planetarium and the Neuron Atlas data it tells, and the hall of mirrors.
tags: [area, feature, emergence, museum]
updated: 2026-12-28
---

# The second floor

Upstairs in the museum of [Studies in Emergence](emergence.md) is about minds and machines, where the ground floor is about
nature and simple rules. The owner chose the theme and its first exhibit. Rooms 10 (the gallery), 11 (the planetarium)
and 12 (the hall of mirrors).

## Where things are

- `lift.js`: the lift's place by the northeast pier, its model and glass, and a ride as a function of time (`journey()`), so
  the cab, the doors and the floor under the visitor can never disagree.
- `upper.js`: the gallery round the hall's cornice, its walls, benches and bronzes, where one can walk (`upperPath`) and the way
  round (`upperWay`). It is loaded on the first trip up. It is lit and drawn as part of the hall, so one looks down on the living hall.
- `drawings.js`: a line drawing over each bench: a network, a tape machine, a punched card, a game tree, an adder and attention.
- `planetarium.js`: the plan, the sky, the console and everything it says (`guide()`), with no drawing in it. `dome.js` draws.
  `starroom.js` loads the sky and answers the console. In the room, Case study opens the Neuron Atlas reader on phones and desktops.
- `steering.js` loads only in that reader. Its styles are under `.sweep`: `.steering` is the group of movement buttons. It diagrams the selected star and replays the sweep’s shared opening with no push,
  the selected neuron and the first random control in its layer. Keep the control fixed for repeat visits. The dome’s curated
  stories can use other settings. The network lines are schematic and do not represent measured weights.
- `atlas/`: the data, made by `scripts/build/make-atlas.py` from a checkout of the owner's `LLM_Viz` (commit in `stories.json`).
  `sky.bin` has four bytes a star. A layer's stories are fetched when a star of that layer is first chosen.
- `mirrors.js`: the hall of mirrors' plan and words. `glasshouse.js` draws it, `mirrorroom.js` is its controller and holds its styles.
  `mirror-data.js` has the numbers, made by `scripts/build/make-mirrors.py` from four summary tables of the owner's `psych755-jjb`.
- In `walk.js`: `chambers` lists the rooms off the gallery, and `opened` holds what each one gives once it is loaded: title, buttons,
  path, seats, tap. `portals` in `upper.js` lists the doors. A new room upstairs is one line in each, and no test for its number.
- The steering is one group in the page (`.steering`, named Movement), drawn like the tools at the top, in every room. A room's own
  buttons go beside or above it, never inside, and never move it. `test_the_steering_is_one_instrument_in_every_room` holds all fourteen spaces to that.
- Whoever asks for less motion half way through a walk or a ride is at its end at once (`hurry` in `walk.js`).
- `studies` in `rotunda.js`: the case study behind each door. The class `living` marks the rooms with the lighter controls.
- `prepare()` fetches, `takeLift()`, `setOff()`, `travel()` and `land()` are the ride, `toPortal()` the door.

## Rules worth knowing

- Every story is a recording. No model runs on a visitor's device. The numbers are those of the case study, and
  `tests/python/test_atlas.py` compares them. TinyStories-8M's card names no licence, so only its recorded output is used, with credit.
- The point of the room is a caution: a random push gives a theme as often as a neuron does (78% against 75%), and luck alone
  would leave about 32 of the 41. Never word it as proof that a neuron holds an idea.
- A story hangs upright before the visitor (`pane` in `dome.js`), never on the dome: the lens keeps upright things square, and the
  dome bent the letters. `laid()` sets it as large as the space the controls leave (`space()` in `walk.js`), under labels that say
  which part was given and which the AI wrote.
- The height of the eyes is `ground + eyes`. The shaders know it as `stature`, and the browser tests read it.
- `museum_chaos.py` holds the floor, the benches and the lift's doorway a second time, written without the modules. Change both.
- With reduced motion there is no ride: `land()` puts the visitor upstairs, or down again, at once.
- A room chosen during a ride drops the ride (`trip = null` in `enter()`). Otherwise the ride would end after the new room opened.
- The hall's still pictures show the lift: bake them again with `make-hall.cjs` after changing it.
- The hall of mirrors (Psychometric Digital Twin, [plan](../../specs/2026-12-27-hall-of-mirrors-design.md)) shows published averages only, never a
  person's answers. Each end mirror parts its two images evenly, from zero, on one scale; `tests/python/test_mirrors.py` compares the numbers with the case study
  and holds the script to whole-group rows. Never word step 3 as the AI beating the average: the two are level.

## Proof

`tests/node/upstairs.test.cjs`, `tests/python/test_atlas.py`, `tests/python/test_mirrors.py`, and in the browser suite the section "The second floor" along with every
test that goes through all spaces.
