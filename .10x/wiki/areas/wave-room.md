---
title: Wave room
summary: The museum's pool hall. Its plan, its simulated water, the shader that draws it, its four hours, its sound and its two old computers.
tags: [area, feature, emergence, museum]
updated: 2026-12-25
---

# Wave room

Room 9 of the museum in [Studies in Emergence](emergence.md), after the Poolrooms presets of the owner's
`wave-gen` repository. It opens with its own button and from the map, like the aquarium and the garden, and is a
place to rest. It shipped with #243.

## Where things are

- `poolroom.js` is the plan, with no drawing in it: the hall, the pool and its steps, the alcoves, piers and desks,
  where a visitor can walk (`wavePath`) and sit (`waveSeat`), what can be seen from where (`sees`, `overlooks`), the
  way round the pool to a seat (`waveWay`), the four hours and their colours, when a swell laps and a drop falls, and where the eight bells lie.
- `ripples.js` is the water: a wave equation on cells of a tenth of a metre, driven by swells from the far wall.
  A touch, a drop and a swell all go through the same water. It is stepped by the walk's clock.
- `waveroom.js` draws. A fragment shader follows each line of sight to the walls, alcoves, piers, desk and water,
  with one reflection, one refraction into the pool and the light the water throws on the walls. There is no mesh,
  no shadow map and no depth. A second pass smooths edges. It compiles on the first visit only.
- The bed `waves` in `scores.js` is the sound. Water leads it, at the owner's request: each swell gathers, turns
  over on the steps and drains away to nothing, with slaps under the pool's lip and drips between. The chords of the owner's
  soundtrack lie far under them. No noise runs on without a pause ([why](emergence.md)).
- The old computer plays the WAVE GEN screen saver (`saver()` in `waveroom.js`) until someone uses it. `terminal.js` is
  what opens then: the Morningstar terminal as the museum's guide, loaded on first use. It lists all eleven places, tells
  about each, goes there, opens what is written about an exhibit, and turns the hour. The list itself is `around()` in
  `rotunda.js`, with `routes` in `rooms.js`.
- The slate computer across from it is the Wave Laboratory's (`desks[1]` in `poolroom.js`). Its screen saver is a rolling sea with a
  ship (`sea()` in `waveroom.js`). **Wave Lab**, a tap on it, or `lab` in the terminal opens `wavelab.js`: the live simulator in a
  frame, whose address is `data-laboratory` in `emergence.qmd`. The frame is made on use and removed on the way out, and the room
  stands still meanwhile, so a phone draws one sea at a time.

## Rules worth knowing

- The names of the uniforms `eye`, `stature`, `lift` and `clockTime` are shared with the other rooms, because the
  browser tests read the visitor's position from them.
- It uses texture units 16 to 18. The reef keeps 3 and 4. A pass leaves unit 0 chosen: the hall's medallions rely on it.
- `museum_chaos.py` holds the floor and the seats a second time, written without `poolroom.js`. Change both.
- **Use the computer** walks to `keyboard` in `poolroom.js` and opens the terminal (`useComputer()` in `walk.js`). The hour
  is one of its commands (`turnHour()`). The light takes five seconds to go over; the music takes the next chord in the
  new tuning.
- In the terminal, what a visitor types is only ever added as text, never as markup.
- A tap is for what the visitor sees. The computer comes before the door behind it, and walls and piers hide the door, the
  computer and the seats (`onDoor()`, `onMachine()`). A tap on a desk is one on its computer.
- The laboratory is a page of its own, on the same host. While its frame has the focus, Escape belongs to it. **Back to the
  pool** and the browser's Back always lead out.
- A bench is on offer only from in front of its alcove or inside it, so nobody sits down through a wall.
- `lapsBy()` and `dripsBy()` count from the water's own clock, so the swell is heard as it reaches the steps.

## Proof

`tests/node/waves.test.cjs` covers the plan, the seats, the water, the screen saver and how the terminal finds a place. The
browser suite has the wave room in every test that goes through all spaces, and nine of its own: touching the water and
the hours, the two computers, the seats, its shape on the map, what a tap means, leaving it, a computer slow to load, and the
graphics it leaves behind.
