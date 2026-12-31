---
title: Pitfalls
summary: Mistakes earlier sessions made or nearly made, one line each, with the fix.
tags: [gotchas]
updated: 2026-12-30
---

# Pitfalls

## Build and render

- `docs/sitemap.xml` changes on every render. Restore it when its `<loc>` set is unchanged; keep real URL changes.
- Source `.autoresearch-tools/env.sh` first: the bundled Quarto Lua needs the C locale it sets.
- Published JS and CSS lose their comments in post-render ([Build](areas/build.md)). Put JS comments
  on their own lines and avoid template literals in cache-busted scripts.
- A new name that a translator must not touch (a project or person) goes in `PROTECTED_NAMES` in
  `scripts/build/post-render.py`.
- Quarto replaces Lua's `error()` with one that logs and exits 0, so a faulty chart still publishes. Use `assert`
  in filters, and never pipe a render through `tail` without checking its exit code.
- Quarto does not copy `srcset` variants: list them under `resources:` in the page front matter.
- Never hand-edit cover SVGs; `make-covers.py` owns them and a test compares them to it.
- `check_versions.py` needs GitHub; `VERSIONS_OFFLINE=1` skips it and says so. A new release tag in
  a project repository fails the gate until the page and card show it.

## Shell and git

- Do not `git stash` or switch branches while a background job reads the tree; it measures the wrong code.
- macOS has no `timeout`; zsh treats `path` as `PATH`, so never use it as a loop variable.
- Two agents can push the same branch. Fetch and compare before pushing; never force over another's commit.
- Concurrent `git fetch` runs fail with "cannot lock ref"; rerun one.

## Tests and evidence

- A test that clicks "empty space" by coordinates can hit a link once the words wrap differently; the page then leaves and WebKit reports
  `TargetClosedError`. Click a heading instead.
- Rooms 0 and 8 of the museum have a real clock on the wall. A test that compares two pictures of them has to fix the time (`page.clock.set_fixed_time`), or it fails when the minute changes.
- "Camera drifted" from `museum_chaos.py` was a room that opened during the check for rest; since #283 the test lets it open first.
- Never call `WEBGL_lose_context.loseContext()` to free memory. It exists to simulate a fault, and an owner's phone restarted at the moment
  the museum did it. Delete what was made, a few objects a frame, and drop every reference (`returnable` in `render-passes.js`).
- A handler set on a control that outlives a view (`button.onclick = …`) keeps the whole view in memory. Clear it when the view goes.
- An automated browser keeps every object that was logged, so driver warnings hold a canvas and look like a leak. Count what is left in a
  browser with no automation attached: let the page drive itself and report to a local server.
- Playwright's `wait_for_function("window.x")` calls `x` if it is a function. Write `"!!window.x"`.
- In WebKit, fading the *old* half of a named view transition while a script lists `document.getAnimations()` crashed the page's process.
- A scroll test that clicks a control may scroll the page; scroll back before measuring.
- Revealing controls grows the page at 375 px; scroll to the bottom again after they appear.
- A zero-size canvas makes `drawImage` throw. Return early when `clientWidth` or `clientHeight` is 0
  (print and hidden panels).
- On recording pages a live `failed count == 0` check trips on the browser cancelling the visible
  take's `.mp4`; allow that one request and check status codes instead.
- Live Firefox cannot run behind a proxy whose CA it does not trust. Do not disable TLS; run it on
  the local build, whose `docs/` equals what Pages serves.
- Freeze view-transition evidence with `document.getAnimations()` at one shared time.

- A slow frame is not always the picture's fault. A phone may hold a page to 30 frames a second, or stall while a room is set
  up. `frameBudget()` in `walk.js` once answered both with ever fewer pixels, for good (352 on the owner's iPhone, #249).
  Lower the detail only while that makes frames quicker, and give it back afterwards.

## Content and claims

- Do not invent display titles, employment, results or a project's stage ([Owner](owner.md)).
- Pin every number to the repository commit it came from and say what was not re-run.
- MathML accents under 14 px trip the small-text bar; equations sit at 1.25rem.
- A sentence over 35 words, a prose paragraph over 160 characters outside 45–80 characters per
  line, and a title over 60 characters each count against `excellence_gaps` ([Quality bars](quality-bars.md)).

## Process

- After a quick swipe, Chrome ignores taps for about a second unless the page prevents the `touchmove`. A test that swipes slowly to
  get past this hides it from readers too (#291).
- Browsers fetch `loading="lazy"` images several screens ahead. `content-visibility: auto` with an `aspect-ratio` on the `picture`
  holds one back until the reader is near.
- A published script is minified, so a test that swaps words in it finds nothing. Change the source and minify that
  (`_published_with` in `tests/browser/test_browser.py`). Never assert inside a route handler: the request, and the suite, wait for good.
- A pull request that adds sound runs `test_museum_sound_stays_gentle`, and one that adds a new kind of file runs
  `test_render_blueprint.py`. #289 skipped both, and `main` failed until #288.
- Never edit the audit, the checks or `kpi.py` to rescue a result, and never in the same pull
  request that improves the number they measure.
- A skipped or rate-limited review is not a pass (CodeRabbit skips pull requests over 100 files).
- GitHub app tokens could not edit issues in November (403); trust merged code over unticked boxes.
