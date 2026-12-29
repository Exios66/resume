---
title: Studies in Emergence
summary: The attractor artwork (spec #199, released with the museum in #206) and the Owlcot terminal gateway (#207), with its boot and boot-down scenes.
tags: [area, feature, emergence]
updated: 2026-12-28
---

# Studies in Emergence

In the rotunda, swipe sideways to turn. Vertical touch drags cancel a tap. In the 3D walk, slide a finger between arrows to change direction without lifting. The original button keeps pointer capture until release or cancellation. Run `test_museum_touch_swipes_and_sliding_direction` for the Chromium touch regression and see [Sustained aquarium rendering](../../../scripts/hillclimb/README.md#sustained-aquarium-rendering) for the desktop and emulated phone benchmark.

A mathematical artwork: three dynamical systems integrated live and drawn on a canvas. Spec [.10x/specs/emergence/](../../specs/emergence/README.md) (merged in #199, nothing published).

## The studies (#206)

- `assets/js/emergence.js`: RK4 integration of Hindmarsh–Rose (neuron), Lorenz (two seeds 1e-6
  apart, "The Eternal Return") and Rössler (with tilt), drawn in a 640×405 space. Exports its maths
  to Node for `tests/node/emergence.test.cjs`.
- Scroll draws the run from 25% to 100%; a time slider, follow toggle and study picker take over by
  hand. Starts only when the figure nears the viewport.
- Reduced motion or forced colours: manual time with the whole run drawn.
- No JavaScript: the terminal asks the visitor to enable it and shows the finished Eternal Return still
  (dark SVG, `.scope-still` in `emergence.qmd`). Print and the moment before
  the canvas starts: a still SVG in light and dark from
  `scripts/build/make-emergence-still.cjs` (`--check` mode), lazy-loaded to stay in the Home budget.
- `partials/emergence/_studies.qmd` holds the markup; equations are static MathML at 1.25rem.

## Gateway (#207, `feature/emergence-gateway` → #206's branch)

`emergence.qmd` is the Owlcot terminal (host `guest@owlcot`, then `morningstar@unlimited`). Home links to it instead
of showing the section. Code: `assets/emergence/scope.js` and `scope.css`.

- Locked until `login` (no password). The studies stay in an inert `<template>` (out of search) until then.
- Login unlocks Morningstar Unlimited, holds the rising star briefly and plays a skippable CRT boot on an AI-generated workstation plate: a boot log, a progress
  bar whose pixels scatter into the sky, then the full-screen view.
- Logged in: rotate by slider, drag or `rotate N`; `ls`, `open <study>`, `math`, pause motion.
- Logout (button, Escape, `logout`) returns to the login prompt in place, with no reload. The
  boot-down: the view pixelates into the CRT, the camera pulls back, Morningstar types its shutdown while
  the bar drains, the owl closes its eyes, and the tube collapses to a line. The prompt then shows
  "Connection to unlimited closed" and the last login. The next login resumes the last study.
- Reduced motion and forced colours skip both scenes.
- Tests: `-k "emergence or terminal or observation or gateway"`; cross-engine check
  `node .10x/reviews/gateway/check.cjs` on that branch.

## Pitfalls met here

Zero-size canvas `drawImage` errors (guard in `draw()`); the picker stays hidden until the figure
starts, so terminal commands sync the study text through `data-study`; MathML accents need 1.25rem.
The dawn beat redraws every frame, so `scope.js` paints the stars and pines once per size and palette
(`night` layers) and draws only the rising star; `test_dawn_beat_reuses_the_painted_night` guards it.
The museum's 4608×2304 panorama is read back and remapped in a worker (`panorama()` in `rotunda.js`);
inline it held the main thread for 240–300 ms as the hall opened. Firefox's hall canvas is not
bit-stable between loads, so compare it by eye, not by hash. Login warms that panorama (`warmMuseum()`,
skipped under Save-Data) but never the walk assets. Opening the museum pushes one history entry so
Back closes it. That Back is asynchronous: a visitor who leaves and reopens before it lands keeps the
museum open (`returning` in `scope.js`). A lost WebGL context drops the walk, and the next room builds a
fresh one; a start that fails or is abandoned mid-download releases its context at once (`renderer()`).
Closing the museum hands focus back to its opener or the entry button, since Safari leaves it in the
closed dialog. The build stamps every module import and data file inside the museum with its content
hash (`stamp_museum_modules()`), so a deploy never pairs a new module with a cached old one; tests that
intercept museum assets match `**/name*`, not `**/name`.
The garden chart draws `gardenChart()` from `rooms.js`, the same area `gardenPath()` allows (crossings cut at the
north and south edges); a Node test samples the two against each other on a grid.

The renderer (`walk.js`) compiles its shader once per room and part: `hall` and `part` are `#define`s, not
uniforms, so new material code belongs inside the `#if` of the room and part that use it (`partOf()` sorts
materials into plain, ground, and sky or water). Before this, every room paid for every other room's
branches, and a garden frame cost seven times what it should in software rendering. Read the current
program afresh in tests, and take the room from its source (`#define hall (7)`), not from a uniform.
`exhibits.js` holds what each study room's exhibit does when set going: its shader movement, trace geometry,
captions and timing. `bays.js` is the one list of the hall's exhibits: where each hangs, where a visitor stands,
which room it opens and the order they are met in. Rooms 6 and 7 are the aquarium and the garden; ask
`isGallery(room)` rather than comparing numbers, because the sorting hall is room 8. `aquarium.js` and `garden.js`
are each the single source of their plan: where a visitor can stand, what hides what, and what the chart draws.
`airport.js` is the Flight deck's plan and timetable in one: `fleet(time)` gives the shader every moving airliner, `lamps()` every
light and `heard(time)` what to play, so picture and sound cannot part. `bones.js` holds the aquarium's skeletons; **Identify** meets
them after the animals. The signs are one picture, `signs.webp`, drawn by `scripts/build/make-signs.cjs`. Each study room's music is its
entry in `scores.js`; a new space needs one of its own, since the sound test compares every pair.
`clock.js` keeps the terminal and room clocks on Chicago time. Their hands still update when exhibit motion is paused.
`emergence.html#museum` logs in and opens the museum by itself, once (`bound` in `scope.js`). The card that links to it from
About and Research is `partials/emergence/_door.qmd`; its three pictures are stills of the walk, taken again when those rooms change.
`reader.js` is the reading panel: a second dialog beside the museum's that shows a project's own page, fetched from
`docs/`, so a change to a case study needs nothing here. While it is open `walk.hold(true)` stops the room.
On a wide screen the exhibit steps aside for it, so the panel stays in the top layer and slides out with the exhibit
(`--away` in `scope.css`); closed at once, it left a bare strip while the exhibit slid back.
In `ambience.js` make every envelope with `gain(0)`: a gain node starts at 1, and one sample of that is a click. Slow chords carry every space but the wave room, where the water leads. Water is `wash()` and `lap()`, made of bubbles; `breath()` is filtered noise, which is heard as hiss, so keep it far below the notes and dark. The garden is the quietest place. On returning after a missed phrase, regular parts restart one second into the crossfade. Keep irregular sounds staggered. The sound test holds each of these.
The Tide hall's boat floats on `sea()` in `render-passes.js`, the same waves the water is drawn from; `shelter()` and
`undrawn` in `exhibits.js` keep the water out of its hull. The computer near it (`helm.js`) opens the terminal, whose `lab` runs the live Wave Laboratory in a frame (`wavelab.js`, `data-laboratory`): never a copy, asked for anew each time so no kept page is shown, made on use, removed on leaving, with the hall still meanwhile.
`guestbook.js` is the guest book on the lectern, a third dialog that loads when it is first opened. It exists only
where `data-guest-book` on the museum's dialog holds an address. Its rules (`guestbook-rules.js`) are checked again by
the store, `scripts/guestbook/Code.gs`; a Node test keeps the two copies the same, and
`node tests/node/guestbook-store.cjs 8740` runs the store locally. A signature carries a stamp: a mark from `room-marks.js` for
each room in `ROOMS`, whose order is the museum's space numbers, so a new room goes at the end of that list in both copies of the
rules and gets a mark; the owner must then paste the new `Code.gs`.
A visitor can sit in the aquarium: `seatBy()` in `aquarium.js` gives the place, and `eyes` in `walk.js` the height of the camera,
which every shader reads as `stature`. A shader must not write 1.8 for the eye. The eye button and the H key hide the museum's controls (`bare()` in `rotunda.js`); a new control must go away with
them. A Node test finds two garden floors in one place, or a gap between them. The metal in the aquarium is dark steel or pewter, never gold: the owner found that gold drew the eye from the fish. `hallPath()` in `bays.js` is where the hall can be walked.
The hall opens with a line that says what emergence is (`welcome` in `exhibits.js`), then shows each exhibit's own line (`captions`): the simple rule and what comes of it. "Drag to turn" stays in the caption for screen readers, so a test looks for it with `includes`. The Axon grove's `spikes` are times from the study's own run, and the AeroGlobe figure is its case study's; Node tests hold both. The map names a project under its room, and `drafting()` in `floor-plan.js` leaves it room above a phone's placard. `BUILDING.md` lists every module. The guided hall is baked from the walk's renderer by
`scripts/build/make-hall.cjs`; rerun it after changing the hall's look.
`dispose()` in `walk.js` and `retireWorker()` in `rotunda.js` run a minute after the museum closes.
More in [Pitfalls](../pitfalls.md).

## Chaos testing

`tests/browser/museum_chaos.py` drives seeded random visitors through the museum: commands, hall drags
and map taps, rooms, held and overlapping keys, touch arrows, quality changes, resizes, reduced motion,
blur, hidden tabs, context loss, Back and logout, with optional network faults. After every action it
checks that nothing errs, the camera stays finite, walkable and no faster than walking pace (or lands on
an entry point), input never sticks, a closed museum stops drawing and falls silent, focus leaves the
closed dialog and GPU contexts never pile up. Four seeds run in the gate, after the rest of the suite
(`test_museum_survives_a_seeded_chaos_run`); `.10x/reviews/museum/chaos.py` soaks any engine, phone
size, fault mode or base URL (including the live site). [chaos.md](../../reviews/museum/chaos.md) lists
the invariants and the planted bugs each seed set catches. Add new rooms, controls or invariants to the
harness when the museum grows.

## Release review

Open Home → Explore → Open the Owlcot terminal → Log in → Museum. No password is required. The terminal is at `emergence.html`. The garden and aquarium require WebGL 2; the guided museum does not.
The [development plan](../../specs/emergence/museum.md) tracks physical-device checks, [owner approval](../owner.md), [evidence](../evidence.md), Pages deployment and recovery. The consolidated release is #206.
