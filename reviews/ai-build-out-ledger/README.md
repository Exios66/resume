# AI Build-out Ledger case study and site-wide layout fixes (#225)

Taken on commit `cb06f5a`; the before and after pairs on `cfd5797` from a local build of `docs/`, in Chromium, with reduced motion.

- `case-study-<width>-<theme>.png`: the whole case study at 375 and 1280 px, light and dark.
- `projects-finance-<width>-<theme>.png`: its card under Quantitative finance, with the title link focused.
- `<part>-<width>-<theme>-before.png` and `-after.png`: `baf1b9b` against `cfd5797`, for the projects
  introduction (`intro`), a phone chart, a phone table and the previous/next links (`pager`).

No console errors, failed requests or sideways scrolling in the case-study runs.
`ai_build_out_ledger_numbers.py`: 49 checks, 0 failed, against bubble-tracker `4ed8a44`.

Not checked: real phones, Safari on a device, screen readers.
