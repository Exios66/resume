---
title: The lower level and the project rooms
summary: Room 13 under the museum's hall, its four halls under construction, and what #299 put in the project rooms (review desk, computers, panels, labels).
tags: [area, feature, emergence]
updated: 2027-01-01
---

# The lower level and the project rooms

Shipped in #299. Part of [Studies in Emergence](emergence.md); the lift's other end is [the second floor](second-floor.md).

## The lower level (room 13)

- Reached by the same lift (`lift.deep` is how far down). Its frame: the lift at the origin, y north.
- `undercroft.js` is the plan and the words: where things are, where a visitor can walk, and what each site says. `cellar.js` draws it,
  `worksites.js` builds the pieces, `siteboards.js` prints the boards, `lowerroom.js` is what a visitor does there. It loads on the first ride down.
- Four sites behind barriers: Loss Ledger, the Telematics Risk Model, LLM Island and The Mandalay Bay. Projects that fit "Minds and machines"
  belong upstairs; the others come here. To open one, take its barrier away and give it a room of its own.
- Their words stay true to the case studies: LLM Island has no findings, the Mandalay Bay is satire and not affiliated, the drivers are made up.
- Nobody sits here: `seating[13]` does not exist, so code that reads `seating[room]` must allow for that.

## The project rooms

- **Themes.** The sorting hall's terminal wears MAILROOM (`mailshell.js`); every other terminal wears MORNINGSTAR. Both are `terminal.js`.
- The review desk (`review.js`) shows six papers written for the museum, each marked as not a real record. Never put a document from the dataset there.
- The lattice's computer runs the live Langton's ant in a frame, as the Tide hall's runs the Wave Laboratory.
- `panels.js` holds each room's panel and keeps visitors out of it (`beside()`); `origins.js` the project histories; `label-reader.js` the Labels
  dialog. The museum's files never name the capstone's partner: `test_the_museum_names_no_partner` checks it.
- The owner's rule for new pieces: each has to earn its place, and none is there to fill space.

## Pitfalls met here

- A new space takes a turn of the seeded random numbers and so changes what every other room plays in the sound test. A score's `first` names its
  opening chord and avoids the draw.
- A new control or panel in a room has to be added to `_Hands.names()` and `_ROUTES` in `test_browser.py` and to `museum_chaos.py`.
- The steps in and out of the lift carry the `seated` class though nobody sits (`stepping()` in `museum_chaos.py`).
- CodeFactor fails a function above a complexity of about 15: split drawing code by what it draws.
