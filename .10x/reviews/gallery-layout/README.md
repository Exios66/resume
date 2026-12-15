# Gallery layout: projects, research and home use the full frame (15 December 2026)

Owner request: upgrade the design; it has to be immaculate. Work stays inside the 29 November redesign spec
(`.10x/specs/2026-11-29-bold-redesign.md`): nothing beside the name in the hero, structure from alignment and
hairlines, no new decoration.

## What was wrong (from screenshots and `hc.sh probe`)

- `cover_empty=12`: on the projects index a project alone in its group had a small drawing floating in a tall,
  mostly empty panel.
- Home "Now" and "What I'm interested in", and the projects introduction, left about 40% of the frame blank.
- The ecosystem diagram hung 48 px outside the left edge of the index.

## What changed

- **Gallery pages.** Projects and Research run the 1120 px frame at 960 px and up. A lone card is a wide card
  whose drawing fills a side panel; a group of four sits two by two. Below 960 px a lone card keeps its cover as
  a band across the top (the side panel used to start at 640 px and left the drawing small on tablets).
- **Editorial splits.** On home, each of the two prose sections has its heading in a left rail under a hairline.
  On the projects index and Research, an introduction sits beside its note or list.
- **Research.** The graduate research cards use the gallery width, and the Psychometric card now scopes its two
  figures (5.02 pooled across tiers, 4.93 for the cohort mean, 4.49 for Ridge at its best tier), as a review of
  PR #187 asked.
- **Weight.** Neuron Atlas was the heaviest phone page, at the 150 KB bar with no headroom, so the new CSS
  pushed it to 151. Its 720 px lead screenshot is re-encoded at WebP quality 70 (33,692 to 29,680 bytes; compared
  side by side with the old file, no visible difference), `make-srcset.py` gains `--quality`, and rules no page
  uses are gone from `styles.css`. The page is back within the bar.
- Home "Explore" describes Research as graduate research and cognitive neuroscience. The index says
  Digital-Mailroom "is designed to send" documents to the cheapest step, matching the case study.

- **Separators.** The polish audit on this branch found three defects that PR #187 introduced: at 414 px the
  degree line on About and the résumé, and the résumé role line, could end a line on a separator. The degree
  line now reads "M.S., Psychology: Data Science in Human Behavior. GPA: 3.85". The résumé role line is split
  into parts again (one per line on phones), and print uses an unsplit copy of it, because the PDF text drops
  a space at the edge of an element. The résumé PDF is regenerated: two pages, role line extracts as spaced words.

## Measured

`bash autoresearch.sh`: `polish_defects=0` (3 on `main`).

`hc.sh checks`: 481 passed, 2,220 subtests. `excellence.cjs --skip engines`: `excellence_gaps=6` (the same six), first load max 147 KB. `kpi.py`: `experience_gaps=5`, `pages_over_budget=0`. `hc.sh probe`: `cover_empty=0` (was 12), `type_sprawl=3`. Screenshots are in `shots/`: home,
projects and research at 375, 768 and 1280 px in light and dark (the projects index in dark at 1280 only, to keep the folder small). Home and Research were reviewed at all six; the projects index in full at 1280 in both themes and at the top of the page at 768 light.

## References used

Mobbin was requested but its connector needs a paid plan, so no Mobbin screens were consulted. The
modern-web-guidance catalogue was searched (cross-document transitions, adaptive cards); the site already uses
those patterns, so nothing was added from it. A web search of 2026 portfolio roundups was read for direction.

## Not checked

Firefox and WebKit beyond the suite's targeted cases; a real phone or tablet; a screen reader.
