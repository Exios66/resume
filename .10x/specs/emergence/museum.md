# Museum of Emergence development plan

[Progress and review in #211](https://github.com/Exios66/resume/pull/211) · [Build instructions](../../../.github/BUILDING.md#museum-of-emergence) · [Capture set](../../reviews/museum/)

A visitor starts at the old monitor, opens a local Owlcot session, and explores a museum of experiments and project case studies. The six exhibits share a central hall. Each opens a dedicated 3D space. The map center opens the grand aquarium and a separate path leads to the glass garden. A visitor who cannot use 3D can still reach every destination.

## Checkpoint ledger

A check means implemented and exercised on the branch. Only the release section records merge and deployment. For each follow-up, add the commit or PR, command, outcome, evidence and any remaining limits before checking its box. Keep the PR checklist synchronized with this ledger.

| Checkpoint | Source and dependency | Acceptance and proof |
|---|---|---|
| A · Entrance | [#206](https://github.com/Exios66/resume/pull/206) → [#207](https://github.com/Exios66/resume/pull/207) at ab692873 | Existing Home link, CRT boot, local login, study picker and shutdown. Inherited from the parent. See test_emergence_gateway. |
| B · Guided museum | 19b9cd6b | Login unlocks Museum and the museum command. Drag, arrow controls, floor plan and six destinations work. See test_rotunda at 375 and 1280. |
| C · Continuous walk | fd872362 | The camera translates between arbitrary positions on a bounded floor. Test actual shader coordinates, forward clearance, strafing, turning and exit in test_rotunda_walk. |
| D · Recovery | fd872362 | Block the mesh request and open AeroGlobe from the map with test_rotunda_walk_fallback. |
| F · Fidelity and frame rate | This checkpoint | Shadow-mapped lighting, a cached reef pass, three instanced animal batches, sharper Blender panoramas and an Auto/UHD quality control. See test_rotunda_walk (UHD buffer 3840×2160) and the [frame-time script](../../reviews/museum/fps.cjs). |
| E · Review | [Walkthrough](../../reviews/museum/walk.cjs) and PR checks | Record head-specific results on #211. Local verification and hosted checks are separate. |

## Completed work

- [x] Inspect the current parent and use its login, pause, selection and logout behavior. Keep the public entry on Home and the gallery inside the authenticated local view. Login is an interaction, not access control.
- [x] Build a Roman rotunda in Blender with fluted columns, radial brass inlays, six Art Deco bays and a central lantern. Bake an atrium and plinth panorama. Quantize the images and use nearest-neighbor pixel scaling.
- [x] Derive study medallions from the actual normalized trajectories. Give project exhibits distinct motifs and direct links to full case studies. Keep the guide usable by keyboard, pointer and touch.
- [x] Add a top-down plan, visitor sprite and selectable plinths. Match the guided camera and floor plan by bay and distance.
- [x] Export indexed geometry from the same Blender mesh. Load the 408,348-byte mesh and WebGL 2 renderer only when a 3D view is requested.
- [x] Add continuous forward, backward, lateral and turning inputs, pointer drag, on-screen hold controls, time-based speed, collision limits, and automatic proximity prompts. Clear held input on blur, visibility changes and exit.
- [x] Return to the guided tour with End walk, to the sky with Escape, and to a live study or full case study from the relevant display. Retain the guided route on a failed mesh request.
- [x] Capture the tour, map, walk and nearby exhibit at 375 and 1280 pixels under both system themes. Exercise the approach, study and exit in Chromium, Firefox and WebKit. These are desktop browsers with emulated viewports.

## Exhibit inventory

| Clockwise bay | Display | Action |
|---|---|---|
| 1 | The Eternal Return | Lorenz, study index 1 |
| 2 | AeroGlobe | projects/aeroglobe.html |
| 3 | Between bursts | Hindmarsh–Rose, index 0 |
| 4 | Wave Laboratory | projects/wave-laboratory.html |
| 5 | A fold in time | Rössler, index 2 |
| 6 | Langton’s Ant | projects/langtons-ant.html |

In the guide, select a medallion or step closer. In Free walk, use W/S or up/down to walk, A/D to strafe, left/right to turn, or drag to look. Hold the on-screen arrows on touch devices. Approach and face the object to reveal the action. The sky retains rotation, time controls, equations and study details. The map represents the guided stops and the central tank. End walk returns to the last selected display, without saving an exact camera pose.

## Environment checkpoint

- [x] Replace the checker floor and plain colonnade with a Blender compass floor, recessed murals, lamps, marble, patterned brass and inset light. Use the portfolio’s Newsreader, Inter and JetBrains Mono typography for the collection labels and controls.
- [x] Give each project a walkable room. Choose **Enter room** from a selected exhibit. Use the project or study action inside it. **Hall** returns to the guided exhibit and Escape returns to the sky.
- [x] Open **Aquarium** from the header or the pool at the center of the map. **Garden** changes to the conservatory. Hold arrows to move or turn, use WASD to move and strafe, or drag to look around.
- [x] Keep the guide functional if the mesh fails. Cancel a load when the dialog closes. Ignore a second pointer while a drag is active. See test_walk_reopen_and_second_pointer and test_rotunda_walk_fallback.
- [x] Test room identity, project routes, aquarium play and pause, and the central map route with test_museum_rooms_and_living_collections. Check the visible states with the [capture script](../../reviews/museum/spaces.cjs).

| Destination | Spatial design and connection to the work |
|---|---|
| Twin orbits | Paired brass vaults frame a luminous section of the Lorenz trajectory. A star field replaces the masonry backdrop. |
| Flight deck | A runway leads toward a wire globe with intersecting geographic and orbital lines. The routes are illustrative. |
| Axon grove | Forked fibers surround a three-dimensional section of the Hindmarsh–Rose trajectory. |
| Tide hall | A wooden pier cuts through two illustrative wave fields with ribs, deck lights and a sail. This scene is separate from the validated project simulator. |
| Spiral pavilion | A rising helix surrounds the Rössler trace. The steps are architectural, with walking confined to the ground floor. |
| The lattice | A black and white path winds visually through a stepped grid to a mosaic of cells after 11,000 ant steps. |
| Grand aquarium | A dark viewing lobby, broad tank window, reef shelf and open water give two whale sharks, three rays and 94 smaller fish room to swim. |
| Glass garden | A planted aisle passes pools, bamboo, flowering trees, ground cover and low lanterns beneath a curved glasshouse frame. |

### Living collections and limits

The aquarium takes inspiration from the wide viewing panel and open swimming space of [Okinawa Churaumi Aquarium’s Kuroshio Sea](https://churaumi.okinawa/en/area/the-kuroshio/kuroshio/). The geometry, markings, reef and motion are original. The sharks use station-based body profiles, paired fins, asymmetric tails, gill slits and a spot pattern attached to local coordinates. Rays flex their wings. The smaller fish follow coordinated paths. This is an animated habitat with scripted swimming, not a biological simulation.

The aquarium starts still under reduced motion or forced colors. Play and Pause control its clock. Other rooms redraw on input. The walkable areas have individual ground-level boundaries. The new interiors need WebGL 2. The guided map, panoramas, study controls and case studies remain available without it.

## Fidelity and frame-rate checkpoint

- [x] Light every walkable space with a shared shadow map, reused while the camera holds still. Shadows use depth comparison in the same pass as the materials.
- [x] Cache the aquarium's reef color and depth while the camera is still, then draw only the animals. Two whale sharks, three rays and 94 fish draw in three instanced batches, each facing along its path (tests/node/emergence.test.cjs).
- [x] Re-render the Blender panoramas and plinth views at higher resolution. Fix the guided view so the panorama is read before the canvas clears (test_rotunda_walk checks the rendered wall).
- [x] **Auto** lowers resolution only while moving and returns to full device density when still. **UHD** holds a 3840-pixel long side (3840×2160 at 16:9) and never drops during a turn. [UHD check](../../reviews/museum/uhd.cjs) and screenshots `uhd-walk.png`, `uhd-aquarium.png`, `uhd-garden.png`.

Frame timing in headless Chromium on SwiftShader (software rendering, 1280×800, Auto quality, holding a turn; the aquarium playing with the camera still). Software rendering is a relative comparison only; it is not a device measurement.

| Space | Before FPS / p95 ms / pixels | After FPS / p95 ms / pixels |
|---|---|---|
| Rotunda | 28.1 / 50 / 420×263 | 55.7 / 33.3 / 409×256 |
| Twin orbits | 60 / 16.7 / 420×263 | 52.9 / 33.3 / 741×463 |
| Flight deck | 60 / 16.7 / 420×263 | 51.0 / 33.4 / 622×389 |
| Axon grove | 60 / 16.8 / 420×263 | 55.7 / 33.3 / 550×344 |
| Tide hall | 57.6 / 16.8 / 420×263 | 58.6 / 16.8 / 353×221 |
| Spiral pavilion | 60 / 16.7 / 420×263 | 60 / 16.7 / 353×221 |
| The lattice | 49.6 / 33.4 / 420×263 | 53.9 / 33.3 / 352×220 |
| Grand aquarium (playing) | 12.9 / 83.4 / 760×475 | 59.1 / 16.8 / 1280×800 |
| Glass garden | 51.5 / 33.4 / 420×263 | 54.3 / 33.3 / 352×220 |

Three project rooms trade some frame rate for up to 3× the pixels while turning. Real GPU timing on phones is still open below.

## How the 3D walk works

1. The generator writes a little-endian vertex count, four signed 16-bit values per vertex (millimeter XYZ and palette index), then 16-bit triangle indices. Regenerate with the pinned Blender environment when changing architecture. Update all three assets together for a geometry change.
2. The walk module draws depth-tested triangles and the same exhibit tiles as the guide. The camera starts facing its selected bay at eye height 1.8. Walking speed is 2.7 units per second, turn speed 1.85 radians per second. Diagonal input is normalized. Limit catch-up to 150 ms and collision substeps to 40 ms. During movement, lower the drawing resolution to limit GPU work.
3. Keep the camera within 5.65 units of the center and at least 1.82 units from every plinth center. Axis-by-axis movement allows sliding. Display an action within 3.2 units when the facing dot product exceeds 0.92. This is level-floor movement with yaw, without flight, jumping or pitch.
4. The default guided view avoids WebGL. The walk requests frames during input, redraws on resize and returns to the guide if setup fails or the context is lost. No server, account, location data or external 3D service is required.

## Repeatable review

From the repository root, source the agent environment. Run the commands below after rendering. The capture script overwrites the local review PNGs, so review the diff before committing them.

```sh
. .autoresearch-tools/env.sh
scripts/hillclimb/hc.sh doctor
"$QUARTO" render emergence.qmd
RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q tests/browser -k 'rotunda or museum_rooms or walk_reopen'
RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q tests/browser -n 4
node --test tests/node/emergence.test.cjs
.venv/bin/python -m http.server 8729 --bind 127.0.0.1 -d docs
# In a second shell with the same environment
node .10x/reviews/museum/spaces.cjs
git diff --check
```

## Remaining work and acceptance

### Release of the first gallery

- [ ] Review #211 against #207. Recheck all review surfaces and required checks at the current tip. A skipped bot is not a review. Block release on lost navigation, a blank walk with no fallback or a wrong destination.
- [ ] Check a physical iPhone and Android device for held input, drag, orientation changes, low-power behavior and context loss. Check keyboard focus, screen-reader announcements, forced colors and reduced motion. Record device and browser versions, failures and screenshots.
- [ ] Profile frame timing and transfer sizes on those devices. Confirm no walk assets load before opt-in. Record median and slow-frame timing during a full lap before deciding whether to simplify geometry.
- [ ] With merge authorization, land parents in order, rebase each child onto the landed base using the exact former parent tip and a pinned lease, retarget and repeat checks. Squash only. Verify the deployed subpath, binary response, navigation and study links before marking live.
- [ ] If the walk fails in production, disable its entry and lazy import in source, render, test the guided route and ship a reviewed rollback. Preserve the gallery and terminal.

### Later expansion, separate from the first release

- [ ] Give the floor plan a live position and heading. Preserve the exact camera coordinates across guide and map changes. Verify return within one movement step and reject stale poses outside the floor.
- [ ] Extend the current button transitions into continuous doorway crossings. Extract stable exhibit IDs, room transforms and saved spawn points before exceeding six bays. Test both directions and add static room previews for visitors without WebGL.
- [ ] Add new exhibits only with a verified destination, a source for each result, a distinct tile, an accessible caption and a route back. Keep quantitative results on the source case study unless an automated comparison checks the gallery copy.
- [ ] Compare the new room against the first on low-power hardware. Attach fresh screenshots, measurements and regression results to its own PR before enabling the doorway.
