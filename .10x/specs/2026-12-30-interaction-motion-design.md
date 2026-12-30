---
title: Interaction and motion pass
summary: Search bar in the header, a theme icon swap on an arc, an unfolding category menu, staggered buttons, rolling digits and two still edge lights, all calm by rule.
tags: [spec, motion]
updated: 2026-12-30
---

# Interaction and motion pass

Owner's brief (30 December 2026): clean, modern UI motion: a magnifying glass that swaps to a search bar, icon swap
animations, edge glow, arc paths, Disney's principles, text morphing, genie effects and staggered button menus, each only
where it fits. The owner approved this design the same day, with Enter opening the search page.

## What changes

| Moment | Behaviour | Principles |
| --- | --- | --- |
| Header search | The Search link gains a magnifying glass and stretches into a field; the glass becomes a close button. Escape, the button, a click outside or leaving the field closes it. `/` opens it anywhere. Enter opens the search page with the query. On phones it covers the first header row | staging, follow-through, overlap |
| Theme button | The old icon sets and the new one rises on an arc | arcs, slow in and out |
| Category menu, phones | Unfolds from its button and folds back; the cards below move with its edge | staging, overlap |
| Home buttons | The three hero buttons rise one after another with the page's entrance | overlap, slow in and out |
| Forecast on Home | 76% and 31% roll digit by digit when the target changes | secondary action, timing |
| Edge glow | The open search field, and the dark forecast panel's top corner; both still. Nowhere else | appeal, exaggeration kept small |

Solid drawing and straight-ahead or pose-to-pose action concern drawn frames; pose-to-pose is how the keyframes are written.

## Calm by rule

The owner asked for restraint on 30 December: no genie to the point of tackiness, no excess motion in a calm scene. So a
movement answers something the visitor did (or the page's arrival), ends within 420 ms, never overshoots, never loops and
never follows the pointer. `CalmMotionTests` enforces it. Removed for it: the menu's genie taper, the cards' curved swing,
the icon hop, every spring curve and the forecast light that followed the pointer. The swing's fade of the old title and
cover also crashed WebKit's page process whenever a script called `document.getAnimations()` during a page transition.

## Constraints

- Instant under reduced motion, forced colours and print. Motion under half a second, apart from the page entrance.
- No page markup in the header: technical reports have 11 bytes of budget left. `site.js` builds the field; without it the
  Search link still opens the search page.
- `styles.css` 24,000 and `site.js` 10,000 gzip bytes are the limits, raised on the owner's word while #283 was open.
- Out of scope: the résumé, the museum's rooms, glows on cards (rejected in the 29 November redesign).

## Approaches

1. CSS transitions with a little script (chosen): the global reduced-motion rule covers all of it, and it costs about 2 KB.
2. An animation library: heavier than the site's whole script budget.
3. Results inside the header field: repeats the search page and fetches its index on every page. Not chosen.
