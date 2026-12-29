---
title: Projects
summary: The 20 case studies, their source repositories, and how their numbers are checked.
tags: [content, projects]
updated: 2026-12-22
---

# Projects

Each case study is `projects/<slug>.qmd`; several have a technical report and an appendix in
`projects/<slug>/`. Every figure comes from the source repository at a pinned commit, named on the
page. Re-pin and re-check when the repository moves; say what was not re-run.

| Slug | Page title | Repository (Exios66/…) |
| --- | --- | --- |
| `aeroglobe` | AeroGlobe | aeroglobe |
| `ai-build-out-ledger` | AI Build-out Ledger | bubble-tracker |
| `claims-desk-mcp` | Claims Desk MCP | claims-desk-mcp |
| `crypto-signal-research` | Crypto Signal Research | crypto-signal-research |
| `degen-llms` | The Mandalay Bay | degen-llms |
| `digital-mailroom` | Digital-Mailroom (capstone) | local-mailroom-sandbox |
| `langtons-ant` | Langton's Ant | langtons-ant |
| `llm-island` | LLM Island | llm-island |
| `llm-personas` | MORNINGSTAR | LLM_Personas |
| `loss-ledger` | Loss Ledger | insurance-sql |
| `mailroom-corpus-eda` | Mailroom-Corpus-EDA | Mailroom-Corpus-EDA |
| `mailroom-ml` | Mailroom-ML | (several; see the page) |
| `mailroom-reloaded` | Mailroom Reloaded | mailroom-reloaded |
| `mapreduce-reloaded` | MapReduce-Reloaded | MapReduce-Reloaded |
| `natd` | The Neural Architecture of Truth and Deception | truth-deception-architecture |
| `neuron-atlas` | Neuron Atlas | LLM_Viz |
| `psychometric-digital-twin` | Psychometric Digital Twin | psych755-jjb |
| `rvl-cdip-classifier` | RVL-CDIP-Classifier | RVL-CDIP-Classifier |
| `telematics-risk` | Telematics Risk Model | telematics-risk |
| `wave-laboratory` | Wave Laboratory | wave-laboratory |

The five hyphenated repository names now show as professional titles (owner-approved, #205); keep
`repo_style_titles` at 0 and never invent titles ([Owner](owner.md)). Card ids differ from slugs for `natd`,
`llm-personas`, `degen-llms` and `telematics-risk`.

## What the pages feature

The owner chose quality over quantity (2026-12-22). A full card needs a measured result or a strong demo, evidence
behind it, a fit with the site's aim, and no overlap with another card.

- **Home (7):** Digital Mailroom, Mailroom ML, Neuron Atlas, Claims Desk MCP, Loss Ledger, Telematics Risk Model and
  AeroGlobe (owner, 2026-12-22, once its redesign was finished).
- **Projects, full cards (13):** those seven, RVL-CDIP Classifier, Crypto Signal Research, AI Build-out Ledger,
  MapReduce Reloaded, Psychometric Digital Twin and Wave Laboratory.
- **More work, compact cards (4):** LLM Island until it has results; MORNINGSTAR
  until it is compared with a plain prompt; Langton's Ant; The Mandalay Bay.
- **No card (3):** Mailroom Corpus EDA and Mailroom Reloaded are linked from the capstone's section, and the
  truth-and-deception pilot from Research and More work. `WITHOUT_CARD` in `scripts/build/check_versions.py` lists them.

Every case study keeps its URL.

## Checking numbers

- Loss Ledger: `python3 -I scripts/content/loss_ledger_numbers.py <insurance-sql results/results.json> projects/loss-ledger.qmd <insurance-sql results/performance.json>`
  (90 checks at `4b5a186`, M3a to M6c. The five M6a checks and two M6b checks hold facts about the
  report, console and Postgres run that are in neither results file; the ten M6c checks read
  `performance.json`). The script asserts the directions the prose states, so a result that flips
  fails it rather than leaving a stale sentence.
- AI Build-out Ledger: `python3 -I scripts/content/ai_build_out_ledger_numbers.py tests/fixtures/ai-build-out-ledger-cb79884.json projects/ai-build-out-ledger.qmd`
  (62 checks at `cb79884`). The checker fails if the bubble test ever becomes clear (a printed 5% or less of like random walks), because the
  page, card and README say it is not. The live site gains a session each weekday, so the page stays pinned to one close. To re-pin:
  1. Check out the new bubble-tracker commit, run the script with `--extract <checkout>` and save the output as
     `tests/fixtures/ai-build-out-ledger-<sha>.json`; delete the old fixture.
  2. Move the page's commit links to the new commit, run the checker against the new fixture, and correct every figure
     it fails on the page, its card in `projects/index.qmd` and the `README.md` row.
  3. Update the figures quoted in `tests/python/test_ai_build_out_ledger_numbers.py`.
  4. Recapture the lead image at the same commit (four sizes, `figures/MANIFEST.txt`) and update its caption and alt text.
  5. Change the commit in this entry and its command.
- Telematics: `python3 -I scripts/content/telematics_numbers.py <data dir> projects/telematics-risk.qmd`
  (78 checks). The data dir for the pinned commit is `tests/fixtures/telematics-risk-<sha>/`, written with the script's
  `--extract`; `tests/python/test_telematics_numbers.py` runs it in the gate.
- Résumé PDF: after changing `resume.qmd`, render, run `scripts/build/make-resume-pdf.py`, then render again.
- Release tags: `scripts/build/check_versions.py` runs in the gate and fails on a stale tag; update
  the `[Version X.Y.Z]{.tag .status}` on the case study and the cards.
  The release tag wins over the package file: on 28 December 2026 AeroGlobe's `package.json` said 2.0.0 against release 1.0.0, and
  Claims Desk MCP's and bubble-tracker's `pyproject.toml` said 0.1.0 against 1.0.0.

## Adding a project

Case study page, card on `projects/index.qmd` in its group (or under More work, by the rule above), cover via `scripts/build/make-covers.py`
([Visuals](areas/visuals.md)), social card via `make-og.py --project`, pager entry, README row,
and `PROTECTED_NAMES` for its name ([Build](areas/build.md)). Write it for a recruiter first:
what it is, what each headline number measures, terms explained.
