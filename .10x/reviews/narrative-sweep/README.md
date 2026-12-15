# Plain-language sweep of every case study

Date: 2026-12-15. Commit `fb73290` on `claude/inspiring-newton-xjsra5`. Owner request: apply the RVL-CDIP treatment
to every other project, so a recruiter or employer with no prior knowledge can read each page.

## The standard, and what changed

1. **The page opens by saying what the project is.** Seven pages opened with the repository name, the course, the
   lab or a list of frameworks (Mandalay Bay, MORNINGSTAR, NATD, Psychometric Digital Twin, Wave Laboratory,
   Digital-Mailroom, Mailroom Reloaded). Each now opens with what the project does and what it found.
2. **Headline numbers say what they measure.** Stat labels on all 16 other case studies were rewritten where they
   leaned on a code name or an undefined metric (for example "M9c", "FFT cascades", "Gini lift", "F1–F23").
   Neuron Atlas gained the "At a glance" heading the other pages have. No stat value changed.
3. **Specialist terms are explained where they are used.** Telematics has a "Terms used on this page" list (GLM,
   gradient boosting, Gini, A/E, relativity, off-balance, credibility). Elsewhere a short gloss sits beside the
   first use: calibration, ECE, F1, AUC/AUROC, MAE, SHAP, hash chain, write-ahead log, straggler, LATE, steering,
   ablation, state vector, basis point, pre-registered, non-inferior.
4. **An "In short" line** after the headline numbers on pages that lacked one (Digital-Mailroom, Mailroom-ML,
   Mailroom Reloaded, Telematics, Neuron Atlas, MapReduce).
5. **Projects index cards** for nine projects got the same plain wording.

Every explanation restates a fact already on the page or its report, or defines a standard term. No result,
count or claim about a source repository was added. One definition was corrected against the source before
commit: the 55 strata are the subclasses (6 + 8 + 26 + 10 + 5).

## Tests and limits

- New `tests/python/test_case_study_narrative.py` (4 tests, 79 subtests): every case study has a plain opening of
  at least 15 words that is not one of the old openers, an "At a glance" heading, at least two headline numbers
  whose labels have six or more words, and the listed explanations. On the pre-sweep sources it fails 50 checks.
- Size budgets raised by 2,000 gzip bytes each, at the owner's request, so pages can carry the explanations:
  projects index 26,000 → 28,000 (now 25,397), case study 20,000 → 22,000 (19,733), technical report 22,000 →
  24,000 (21,981). Reason and measurements are in `.10x/metrics.md`, "Page transfer budgets".
- Unchanged on purpose: the 35-word sentence bar and the 150 KB first-load bar. Five explanations first broke the
  sentence bar and were split, not exempted.

## Verification on `fb73290` (same tree as the checked commit `36cc309`, author reset only)

```text
$ . .autoresearch-tools/env.sh && scripts/hillclimb/hc.sh checks
481 passed, 2220 subtests passed in 335.91s
All checks passed.
$ node scripts/hillclimb/excellence.cjs --pages <18 project pages> --skip engines
2 findings, both older than this sweep: MapReduce nested-list measure artefact; NATD title 65 characters
$ .venv/bin/python scripts/hillclimb/kpi.py
experience_gaps=5  pages_over_budget=0
```

Screenshots opened and reviewed (`shots/`): Telematics top at 375 light and 1280 dark and its terms list at 375
light; Mailroom-ML at 1280 light and 375 dark; Mandalay Bay at 375 light; Psychometric Digital Twin at 1280 light.

## Not checked

- The other eleven changed pages were not screenshotted; they are covered by the gate's layout, overflow and axe
  checks, not by eye.
- Technical reports and appendices were not rewritten; they keep their specialist wording.
- Firefox and WebKit beyond the gate's targeted cases, real phones, screen readers.
- The wording has not been read by the owner. Titles, the home page's featured list and the résumé are unchanged.
