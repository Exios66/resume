# Emergence Museum — Architectural and Material Masterplan

Status: Proposed design RFC; no runtime changes. The ambition is a centuries-old scientific institution housing discoveries from the future. **Monumental scientific neoclassicism** is our working design label, not a claim of an established historical movement: classical proportion and craftsmanship, contemporary museum restraint, computational ornament and scientific exhibition design.

## Signature architectural language
Use a coherent hierarchy of monumental rotunda, intimate galleries and transitional thresholds. Layer recessed arches, pilasters, fluted columns, cornices, coffered ceilings, beveled stone edges, bronze balustrades and inlaid floors. Repeat proportions, trim profiles, plaque typography and door surrounds across rooms; vary palette and lighting by exhibit. Preserve existing circulation, sightlines, interactions, collision geometry and accessible navigation. Avoid indiscriminate ornament: focal exhibits should dominate.

## Shared material library
Build a reusable material registry alongside assets/emergence/surfaces.js, integrated incrementally with the existing WebGL renderer rather than replacing it. Proposed descriptors: stable material ID, base color, world-space scale, roughness, metallic response, normal/relief strength, anisotropy where appropriate, reflectance, pattern seed, wear mask and quality tier. Keep existing IDs compatible; use a shared texture atlas or procedural grain where beneficial. Define:
- Honed ivory travertine/limestone: walls, piers, pores and restrained bedding.
- Patinated brushed bronze: railings, plaques, inlays, fittings; directional grain and localized oxidation.
- Verde marble: plinths and thresholds; coherent veins, polished edges, variable roughness.
- Walnut and teak: cabinetry and maritime decking; directional grain, joinery and subtle finish variation.
- Terrazzo: aggregate, polished binder, bronze or stone geometric inlays.
- Glazed ceramic: tile glaze, recessed grout, edge highlights and moisture response.
- Architectural glass: fluting, thickness cues, seams and restrained reflection/refraction.
- Wrought iron, plaster and aged brass as supporting materials.
Macro variation (veins, discoloration), meso detail (joints, seams, wear), micro detail (pores, scratches), optical response (roughness, sheen, anisotropy). Use consistent meter-scale mapping, mipmaps and distance-dependent relief; avoid noisy surfaces and repeated obvious tiles. Preserve current creased normals and existing relief behavior; add bevel geometry selectively at silhouettes. Calibrate color space and lighting before tuning material values. Use a swatch scene with identical lighting for comparisons.

## Lighting and architectural depth
Layer ambient fill, architectural cove lighting, wall grazing, focused exhibit spots, contact shadows and localized reflections. Introduce shadowed reveals, layered arch profiles, recessed panels, baseboards, cornice depth, glazing gaskets and physically plausible joints. Use baked or analytic occlusion for static geometry where cheaper than screen-space effects; evaluate screen-space contact shadows only if justified. Establish warm stone/bronze light against cooler exhibit accents, with restrained exposure, bloom and haze; avoid crushed blacks, excessive specular and flicker. Preserve room-specific ambience and day/night behavior. Use reflection proxies or existing environment response where practical; test against existing render-passes.js and walk.js. Wave Room's specialized ray-based water/tile shading is a reference, not a mandate to replace other renderers. Tide Hall must preserve its distinct wave fields and boat display while improving water normals, Fresnel response, absorption and reflected light where supported.

## Computational ornament as thesis
- Penrose tiling: aperiodic floor inlays, generated from a valid substitution or matching-rule algorithm; explain nonperiodic order.
- Turing-inspired patterns: adapt the local activation/longer-range inhibition approach in skins.js to seeded bronze perforation, grille motifs and friezes. Distinguish this existing pattern generator from a validated reaction-diffusion PDE; if claiming a specific Turing model, implement and document its equations and parameters.
- Voronoi geometry: seeded cellular ceiling coffers, glazing subdivisions and screens; use distance-to-site construction, optional Lloyd relaxation, consistent borders and structural plausibility.
- Fractal branching: ornamental column capitals and Axon Grove supports; deterministic branching rules, bounded depth and readable scale.
Include unobtrusive interpretive plaques with actual algorithms, equations, parameters and philosophical ties to the museum's thesis. Distinguish inspiration from shipped project evidence; exhibits without project histories are thesis pieces, not invented case studies. Keep patterns subordinate to navigation and exhibit legibility.

## Room-specific proposals
| Space | Architectural and material direction |
|---|---|
| Central rotunda | Monumental stone piers, coffered dome, concentric mathematical inlays, bronze balustrades, layered cornice, chandelier lighting and thesis frieze; retain sightlines and lift access. |
| Twin Orbits | Restrained sculpture gallery, paired plinths, Lorenz equations engraved in stone, focused light on the two lobes; avoid visual competition with trajectories. |
| Flight Deck | Art Deco aviation terminal vocabulary, brushed metal, dark stone, runway-inspired floor inlays, observation rail and subtle wayfinding; retain aircraft visibility and night lighting. |
| Axon Grove | Branching bronze or stone supports, warm diffuse light, neural-inspired perforations and a trace interpretation plaque; keep fibers readable and paths clear. |
| Tide Hall | Teak pier, brass cleats, maritime lanterns, boat as centerpiece, navigational instruments, bathymetric charts, ropes and joinery; Wave Laboratory terminal is access to the demo, not a claim of shipped results. Preserve pier clearance and wave patterns. |
| Spiral Pavilion | Refined column ring, curved cornice, Rössler equation inlay, restrained uplighting and precise plinth detailing; retain open entry and helix visibility. |
| The Lattice | Tiled canyon with crisp joints, geometric bronze trim and a readable Langton's ant rule plaque; maintain contrast and collision clearances. |
| Grand Aquarium | Structural tunnel ribs, glazing seams, brass specimen plaques, stone surrounds, subtle underwater caustics; retain animal visibility, jelly gallery and identification controls. |
| Glass Garden | Victorian conservatory ironwork with Japanese garden restraint, articulated glazing, mossy stone, bridge joinery, tea pavilion detailing and soft daylight; preserve koi, lily pools and paths. |
| Sorting Hall | Walnut pigeonholes, brass numbering, archival cabinets, mechanical sorting motifs and task lighting; preserve dataset mapping and sorting-tree interaction. |
| Wave Room | Art Deco bathhouse, glazed tile, recessed grout, vaulted alcoves, ventilation grilles, soft coves and refined benches; preserve water interaction, soundscape and terminal. |
| The Gallery | Museum-grade frames, walnut/bronze railings, consistent interpretive plaques, controlled wall grazing and clear routes to upper exhibits. |
| Planetarium | Historical observatory vocabulary, dark walnut, aged brass, celestial coordinate engravings and a visually receding dome; preserve neural star selection and case-study interaction. |
| Hall of Mirrors | Refined dark timber, bronze frames, calibrated mirror lighting, restrained stone floor and legible interpretation of model disagreement; avoid misleading reflections and preserve accessibility. |

## Reference institutions
- [Victoria and Albert Museum](https://www.vam.ac.uk/): architectural ornament, craftsmanship and material detailing.
- [Natural History Museum, London](https://www.nhm.ac.uk/): Hintze Hall monumentality, scientific storytelling and architectural rhythm.
- [Salk Institute](https://www.salk.edu/): Louis Kahn's material restraint, travertine, symmetry and daylight.
- [Musée des Arts et Métiers](https://www.arts-et-metiers.net/): historic scientific instruments, display cabinetry and exhibition hierarchy.
Additional typological references: historic maritime museums, Art Deco bathhouses, Victorian conservatories and astronomical observatories. Draw principles, not replicas; use original or appropriately licensed assets and record provenance.

## Implementation roadmap
| Priority | Work package | Acceptance gate |
|---|---|---|
| P0 | Baseline and shared material registry | Capture fixed-camera screenshots, frame timings, draw calls and memory on desktop/mobile; swatch scene; no regression to existing IDs. |
| P0 | Architectural primitives | Reusable bevels, arches, moldings, panels, balustrades; validate normals, seams, collision and sightlines. |
| P0 | Lighting/depth | Compare controlled before/after views; contact grounding, readable exhibits, stable exposure and quality-tier fallback. |
| P1 | Rotunda pilot | Approve signature palette, proportions and trim before wider rollout. |
| P1 | Tide Hall pilot | Nautical craftsmanship, terminal integration and distinct wave rendering; verify traversal. |
| P1 | Mathematical ornament | Seeded Penrose, Turing-inspired, Voronoi and branching motifs with accurate interpretation and LOD. |
| P1 | Museum signage | Consistent hierarchy, legible labels, thesis/project distinction. |
| P2 | Remaining room passes | Room-specific palette, furniture, cabinetry, transitions and subtle wear; review each independently. |
| P2 | Final integration | Full browser walkthrough, performance soak, accessibility and mobile review; release only after approval. |

## Source-informed integration map
Existing files under assets/emergence/: surfaces.js (creased normals, relief and material shading), skins.js (procedural biological patterns), rooms.js (gallery definitions and geometry), rotunda.js, ceiling.js, landmarks.js, render-passes.js, walk.js, waveroom.js, poolroom.js, ripples.js, water.js, helm.js, exhibits.js, room-marks.js, scope.css. Inspect each fully before implementation. lights.js is currently airfield-specific, not a general lighting system. Verify source/generated docs asset synchronization using the repository's actual build workflow. Existing tests include tests/browser/museum_chaos.py, museum_soak.py, tests/node/waves.test.cjs, tests/python/test_museum_door.py and test_museum_versions.py, plus scripts/hillclimb/museum_performance.py.

## Validation and delivery
- Establish baseline before changing runtime; define measurable frame-time, memory and draw-call budgets from observed baseline rather than inventing thresholds.
- Capture matched camera views per room, close-up material swatches, mobile/desktop, day/night where applicable; include screenshots and rationale in implementation PRs.
- Verify collisions, doors, lift, navigation, keyboard/touch, reduced motion, text contrast, terminal functionality, audio and existing exhibit behavior.
- Run existing relevant tests, shader compilation checks, visual regression and performance soak; add deterministic pattern tests and material registry validation.
- Split implementation into reviewable PRs; no blanket merge or deployment without evidence and review.
- This RFC is documentation only. Source inspection was partial; no live visual audit, benchmark or implementation test has been performed. All new architectural details and material choices are proposals for review.
