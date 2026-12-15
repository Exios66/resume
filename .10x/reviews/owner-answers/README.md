# Owner answers: employment, capstone results, featured projects, LLM Island, Alignment-Gym (15 December 2026)

The owner answered the open questions from the graduation and gallery work. This records what changed and how
each change was checked.

## What changed

| Answer | Change | Source of the facts |
|---|---|---|
| GPA 3.85 is current; final grades pending | None. The pages keep 3.85. | Owner |
| Capstone results may be published as they are developed | Digital-Mailroom and its appendix no longer say the capstone's results are unpublished. They say the sorter comparison is the first published result and other experiments are still in development and testing. No new numbers were added. | Owner; the comparison already on the page |
| Recreation & Wellbeing is current; so is Avis, driver and logistics | Résumé gains "Avis Budget Group — Driver & Logistics, Madison, WI, Jun 2026 – Present" with one bullet. README "Now" names both jobs. | Owner; start date and the 500+ fleet from issue #71 |
| Feature the best new projects | Home features Telematics Risk Model, Claims Desk MCP and Crypto Signal Research (seven cards: one wide, two rows of three). The résumé gains Telematics Risk Model. | The three case studies |
| Add LLM Island as a project in development | New case study `projects/llm-island.qmd`, cover, social image, card under LLM agent design, pager entry, README row. | `Exios66/llm-island` at `e5d48fc` |
| Document Alignment-Gym | The one-line Research entry is now a section: the world, the test, the conditions, the scoring, the engineering and the status. No repository link, no scenario text. | `Exios66/alignment-gym` (private) at `99dd5b3` |

The résumé now prints at 9pt / 1.27 (was 9.2pt / 1.28). With a fourth job at the old size, the last job moved to
a third page. Page 1 has 10 to 25 px of slack in Linux Chromium at the new size.

## Checks I ran in the source repositories

- LLM Island, `e5d48fc`: `pytest -q -m "not viz_browser"` gave 2,033 passed, 1 skipped, 59 deselected in 85 s.
  `pytest --collect-only` lists 2,093 tests. `llm-island run configs/smoke_mock.yaml` twice gave the same
  SHA-256 for `events.jsonl` and for `measures.jsonl`. The lead figure is a screenshot of `llm-island viz` on
  that run (see `projects/llm-island/figures/MANIFEST.txt`).
- Alignment-Gym, `99dd5b3`: `uv run pytest -q` gave 1,462 passed, 1 xfailed in 55 s.
- Not run: LLM Island's 59 browser tests (they need Node 22 and Playwright 1.63), any real-model experiment in
  either repository, Alignment-Gym's lint and build commands.

## Checks on the site

- `scripts/hillclimb/hc.sh checks` on the final tree: see the pull request for the result on its head commit.
- `bash autoresearch.sh`: `polish_defects=0`, `excellence_gaps=6`, `first_load_kb_max=147`.
- `python scripts/hillclimb/kpi.py`: `experience_gaps=5`, `pages_over_budget=0`.
- The résumé PDF has 2 pages, and `assets/` and `docs/assets/` hold the same file.

## Screenshots (`shots/`)

Opened and reviewed in full: `live2-index-1280-light.png`, `live2-projects_llm-island-1280-light.png`,
`live2-projects_llm-island-375-dark.png`, `live2-research-1280-light.png`. Captured but not opened:
`live2-index-375-dark.png`, `live2-projects_llm-island-1280-dark.png`, `live2-projects_llm-island-375-light.png`,
`live2-research-375-dark.png`, `live2-resume-1280-light.png`, `live2-projects_index-375-dark.png`.
They were taken before two later text edits: the LLM Island page description was shortened (not visible on the
page) and one résumé sentence was split in two.

### After review fixes

`final-<page>-<width>-<theme>.png` covers Home, Projects, Research, Résumé and LLM Island at 375 and 1280 px in
light and dark (20 files), taken on the final tree. Opened and reviewed: `final-index-375-dark.png`,
`final-index-1280-dark.png`, and the home page at 600, 768 and 1280 px light (`fix7-index-600-light.png`,
`fix7-index-768-light.png`; the 1280 px light capture predates three card wording fixes). The other 18 were
captured but not opened. `hc.sh checks` on that tree: 482 passed, 2238 subtests passed.

## Not checked

Firefox and WebKit beyond the gate's targeted cases, real devices, screen readers, and the printed résumé on
macOS, where text lays out differently. The Avis start date and the fleet size come from issue #71, not from a
document.

## Left for the owner

- Issue #71 also lists a Wisconsin Union facilities role (Jan 2026 – Present) and separate Meijer loader and
  coordinator dates. Neither was changed here.
- Whether three more featured projects on the home page is the right number.
