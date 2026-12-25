---
title: Wave room
summary: The museum's pool hall. Its plan, its simulated water, the shader that draws it, its four hours and its music.
tags: [area, feature, emergence, museum]
updated: 2026-12-25
---

# Wave room

Room 9 of the museum in [Studies in Emergence](emergence.md), after the Poolrooms presets of the owner's
`wave-gen` repository. It opens with its own button and from the map, like the aquarium and the garden, and is a
place to rest: there is no project behind it. **The owner approves the finished room before it goes to `main`.**

## Where things are

- `poolroom.js` is the plan, with no drawing in it: the hall, the pool and its steps, the alcoves, piers and desk,
  where a visitor can walk (`wavePath`) and sit (`waveSeat`), what can be seen from where (`overlooks`), the four
  hours and their colours, when a swell laps and a drop falls, and where the eight bells lie.
- `ripples.js` is the water: a wave equation on cells of a tenth of a metre, driven by swells from the far wall.
  A touch, a drop and a swell all go through the same water. It is stepped by the walk's clock.
- `waveroom.js` draws. A fragment shader follows each line of sight to the walls, alcoves, piers, desk and water,
  with one reflection, one refraction into the pool and the light the water throws on the walls. There is no mesh,
  no shadow map and no depth. A second pass smooths edges. It compiles on the first visit only.
- The bed `waves` in `scores.js` is the sound, with the chords and tuning of the owner's soundtrack.

## Rules worth knowing

- The names of the uniforms `eye`, `stature`, `lift` and `clockTime` are shared with the other rooms, because the
  browser tests read the visitor's position from them.
- It uses texture units 16 to 18. The reef keeps 3 and 4.
- `museum_chaos.py` holds the floor and the seats a second time, written without `poolroom.js`. Change both.
- The computer's button is **Change the hour** (`turnHour()` in `walk.js`). The light takes five seconds to go over;
  the music takes the next chord in the new tuning.
- `lapsBy()` and `dripsBy()` count from the water's own clock, so the swell is heard as it reaches the steps.

## Proof

`tests/node/waves.test.cjs` covers the plan, the seats and the water. The browser suite has the wave room in every
test that goes through all spaces, and two of its own: touching the water and the hours, and the seats.
