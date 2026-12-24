# Threads that were resolved without a reply

36 inline threads on #206 and the pull requests merged into it had been resolved with no answer.
Each finding was checked again on 24 December against the source, not against its "resolved" mark.

| Thread | Finding | What the source does now, and the test |
|---|---|---|
| #206 · 4986881199, 4986881201 | `smoothstep` with its edges reversed is undefined in GLSL ES 3.00 | **Fixed in this pass.** The two named calls had been corrected, but later shaders used the pattern again: 102 calls. All now name the lower edge first. `every smoothstep in the shaders names its lower edge first` |
| #206 · 4981529569 | A width exemption and an `if` could skip the "not started" check | **Fixed in this pass.** Each width now states what must happen: on a phone the figure waits; on a desktop it is in reach at login and starts without scrolling. `test_terminal_studies_in_emergence_draws_on_scroll_and_by_hand` |
| #206 · 4986478448 | "Every destination" was said to work without 3D | `museum.md` names what stays: the map, the panoramas, the study controls and the case studies |
| #206 · 4986478456 | An old exhibit stays up while a close-up loads | `fetchView` clears the picture and its targets. `test_museum_close_up_clears_while_loading` |
| #206 · 4986478458 | Short screens hide the caption | Kept at 13 px, three lines. `test_museum_sound_marker_and_short_caption` |
| #206 · 4986478461 | A late sky paints the logged-out prompt | `sky.onload` checks that the field is showing |
| #206 · 4986478463 | The museum can open during logout | `visit` returns while `leaving` |
| #206 · 4986478470 | A second finger takes over the sky | One `pointerId` owns the drag. `test_sky_rotation_keeps_its_first_pointer` |
| #206 · 4986478472 | Releasing W on Render quality keeps walking | `keyup` is handled before the menu check. `test_aquarium_drag_release_keys_and_failed_target` |
| #206 · 4986478474 | Resolution stays low on return | `regain` redraws once |
| #206 · 4986478475 | The canvas keeps its old name on the map | Renamed with the map. `test_museum_map_names_and_aquarium_label` |
| #206 · 4986478481 | The Node tests need module detection | Node 20.19+ or 22.7+ is required by set-up and by `hc.sh doctor` |
| #206 · 4986881194 | The capture clicks a faded control | `aquarium-life.cjs` moves the mouse first |
| #206 · 4986881204 | Frame times mix two buffer sizes | The frame budget starts its samples again when the size changes, with Node tests |
| #206 · 4986881209 | Rounding passes the UHD pixel cap | `bufferSize`. `the UHD buffer never exceeds its pixel budget after rounding` |
| #206 · 4986881210 | A failed resize leaves a dead view | `paint` retires the view and returns to the guide. `test_aquarium_drag_release_keys_and_failed_target` |
| #206 · 4986881211 | Animals behind walls can be chosen | `clearSight`, with Node tests for walls, windows and the tunnel |
| #206 · 4986881213 | Controls fade while a button is held | Held input stops the fade and its release restarts the wait. `test_aquarium_idle_fade_resumes_after_blur_drops_a_held_key` |
| #206 · 4986881218 | A drag out and back counts as a tap | `drag.turned`. `test_aquarium_drag_release_keys_and_failed_target` |
| #206 · 4989423900 | Capture timestamps are rounded | `tour-encode.py` sets a 1 ms time base on every entry |
| #206 · 4989423906 | Sound starts in a hidden tab | `play` suspends when the tab is hidden |
| #206 · 4989423912 | UHD keeps the light kelp bed | The light setting only counts on Auto |
| #206 · 4989423914 | Sound's state is colour only in forced colours | Underlined. `test_museum_sound_marker_and_short_caption` |
| #207 · 4979718819 | Text over the drawing in forced colours | `Canvas` behind `CanvasText`. `test_terminal_forced_colors` |
| #207 · 4979751543 | `roundRect` has no fallback | No longer used |
| #211 · 4985493872 | An old load resumes after reopening | Each request can be aborted. `test_walk_reopen_and_second_pointer` |
| #211 · 4985493876 | A second pointer replaces the drag | Ignored while one is active. `test_walk_reopen_and_second_pointer` |
| #211 · 4986442808, 4986442817 | `drawHall` culls what is visible | Not valid; answered on #211 with the reason |
| #214 · 4989575058 | The hand-off note calls unmerged numbers merged | That file is archived; #209 has since reached `main` |
| #215 · 4989720532 | The Aquarium label misses its target | `test_museum_map_names_and_aquarium_label` |
| #215 · 4989720538 | The garden gate covers the visitor | The map was redrawn. `test_museum_map_visitor_tap_selects_the_room_beneath` |
| #217 · 4990421732 | Phone labels under 13 px | 13 px. `test_owlcot_terminal_uses_the_owlcot_tui_design` |
| #217 · 4990421734 | The dawn beat ignores a new motion setting | `test_dawn_beat_settles_when_motion_preferences_change` |
| #217 · 4990421737 | A pending unlock can undo a logout | `test_failed_room_image_cannot_unlock_after_logout` |

Found while checking the shader threads, and fixed with them: `pow` was given numbers that can be negative, which GLSL ES 3.00
also leaves undefined. `every pow in the shaders has a base that cannot be negative` keeps it that way.

# Findings that were only in a review's body

CodeRabbit's reviews of 19 December on #206 (05:53, 07:49 and 18:49 UTC) also listed findings outside any thread, and these had no written answer.

| Finding | What the source does now |
|---|---|
| The still is unreachable without JavaScript | The page shows it, under a line asking for JavaScript |
| Two keys for one direction share one entry (`walk.js`) | Each key and finger is tracked by itself. Releasing one keeps the other going |
| A late timer can clear a newer direction (`walk.js`) | There are no such timers: a short press is counted in the walk's own time |
| The cached reef keeps old lighting after a quality change | The water is lit in every frame. Paused, a round trip through UHD gives the same picture, 0 of 256,000 pixels different. Only the kelp changes, once, if Auto had thinned it on a slow machine |
| `make-rotunda.py` empties the file before checking it | It packs everything first, then replaces the file |
| Sound's timers and a cancelled first load | Only the latest stop suspends; a cancelled load suspends too. Node test for the 700 ms fade, `test_museum_ignores_right_clicks_and_quiets_sound_while_it_loads` |
| `check.cjs firefx` passes without testing | **Fixed in this pass:** an unknown browser is an error |
| `fps.cjs` reports a rate for a walk that failed | **Fixed in this pass:** it stops with an error. It also visits all seven exhibits now; it had been written for six |
| `handoff.cjs` times the boot from outside the page | **Fixed in this pass:** marked where the page opens and closes the dialog |
| The arrival README gives one number for two measures | **Fixed in this pass:** gaps over 40 ms add up to 117–167 ms at 1280 px and 50–67 ms at 390 px, as recorded |
| A fade is read once after a fixed wait (`test_browser.py`) | **Fixed in this pass:** the test waits for the fade to end |
| Rewritten tests should be listed | They are new on this branch, so against `main` nothing was rewritten; the pull request lists the tests that were |
| Four "unverified" notes with no detail (`fps.cjs`, `render-passes.js`, `tour-encode.py`, `walk.js`) | Nothing to check: the reviewer named a line but no fault |
