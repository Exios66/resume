<!--
A reviewer should be able to check every claim in this PR from what you link here, without rerunning your work.
Replace each _italic_ prompt. Delete rows that do not apply, but keep every section: write "None" when it is empty.
Do not include session links or Claude-Session/Co-Authored-By trailers, and do not add a "Generated with" footer yourself (AGENTS.md).
-->

## Summary

_One or two sentences: what changes for someone reading the site, and why._

Closes #___ <!-- Use "Closes" only when the issue's whole acceptance scope ships here. Otherwise write "Refs #___" and list what remains under "Not checked, and known limits". -->

## What ships, and the proof

<!--
One row per feature, enhancement or fix a reader would notice. A row without proof is not ready for review.
Use the strongest proof that applies, in this order:
  1. a test or `hc.sh compare` record that fails on the parent commit and passes on this one;
  2. an `hc.sh verify` record (engines, widths, themes, steps), checked by `hc.sh verify-evidence`;
  3. a measured metric (`kpi.py`, `excellence.cjs`, page budgets) with its value on main and on this branch.
A screenshot supports a row. It never replaces an assertion for behaviour.
-->

| # | Claim: what a reader sees or can do | Proof: test, record or measure | Parent → this PR | Evidence |
|---|---|---|---|---|
| 1 | _Stat values count up once when they scroll into view_ | _`test_motion_matrix_control_sees_motion_when_allowed`; `hc.sh compare run-208-settles`_ | _fails → passes_ | _`.autoresearch/evidence/verify/run-208-settles.json`, frames below_ |

## Visual and interaction evidence

<!--
Required for any change to layout, styling, motion, figures, covers or controls.
Capture into the gitignored `.10x/evidence/<task>/`, run `python3 scripts/evidence/publish.py .10x/evidence/<task> --push`, and paste the permalinks it prints; or drag images or a recording into the PR. Never commit captures to the source branch (`.10x/wiki/evidence.md`).
Name each capture by page, width, theme and state. Open every capture and check it shows no private data before sharing it.
-->

| Page and state | 375 px | 1280 px |
|---|---|---|
| _projects/ · light · card focused, mid-animation_ | _image_ | _image_ |
| _projects/ · dark · card focused, mid-animation_ | _image_ | _image_ |

- [ ] Every changed page at 375 and 1280 px, in light and dark (add 768 px when the acceptance asks for it)
- [ ] The changed state is shown (hover, focus, open menu, mid-animation, error), not only the page at rest
- [ ] Before and after side by side where the difference is subtle
- [ ] Not applicable: nothing visual or interactive changed

## Verification

<!-- Paste the commands you ran and their final result lines, on the head commit named here. Pick the focused commands from the table in scripts/hillclimb/README.md. -->

Head commit: `_sha_`

```text
$ . .autoresearch-tools/env.sh && scripts/hillclimb/hc.sh doctor
_All tools present._
$ "$QUARTO" render --quiet
$ bash autoresearch.checks.sh
_N passed, M subtests passed … All checks passed._
$ .venv/bin/python scripts/hillclimb/kpi.py
_experience_gaps=…  pages_over_budget=…_
```

- [ ] `docs/` was regenerated from source with the pinned Quarto; nothing under `docs/` is edited by hand
- [ ] The full gate passes on the head commit, or the focused checks above suit this change and I say why
- [ ] Each new or changed behaviour has a test or verify record that fails without the change
- [ ] No page is over its weight budget; if a page type got heavier, its gz size is in the table below
- [ ] Anything that moves or changes colour stays still under reduced motion, forced colours and print
- [ ] New controls work from the keyboard, show focus, and have accessible names; the audit's axe pass is clean
- [ ] Hill-climb keeps: each run has `hc.sh evidence`, passes `hc.sh verify-evidence <N> --strict`, and is logged and snapshotted (`hc.sh snapshot`), so its records and screenshots are committed under `.autoresearch/`

Engines actually exercised: _e.g. Chromium for the full gate; Firefox and WebKit for translated pages, charts and recordings_ <!-- Name only engines that ran tests, not those that are merely installed. -->

| Metric | main | this PR |
|---|---|---|
| `polish_defects` | | |
| `experience_gaps` | | |
| `excellence_gaps` | | |
| Heaviest page, gz (type) | | |

## Tests changed on purpose

<!-- Every existing expectation you edited, removed, skipped or loosened, and why. Never skip or weaken a test to get a green run. -->

_None._

## Not checked, and known limits

<!-- Required. For example: real phones and tablets, Safari or iOS, screen readers, Windows High Contrast, external sites, and any intermittent failure you saw (with its rerun result). -->

## Reviewer guide

- Start with: _the file or behaviour that carries the most risk_
- Generated, no line-by-line review needed: _`docs/`, `partials/covers/*.svg`, `assets/og/*.png`, `.autoresearch/`_
- Hand-off docs: [ ] `.10x/wiki/` updated (`now.md` rewritten, a `history.md` line, `kg.py check` passes)  [ ] `README.md` or `.github/BUILDING.md` updated if commands or layout changed  [ ] not needed
